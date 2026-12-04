import {
  COMMENT_LIMITS,
  type Comment,
  type CommentsQuery,
  type CreateCommentInput,
  type Page,
  RATE_LIMITS,
} from '@supporters/shared';
import type { Prisma, PrismaClient } from '../../generated/prisma/client';
import { AppError, ErrorCode, invalidField, notFound, rateLimited } from '../../lib/errors';
import { pageArgs, splitPage } from '../../lib/pagination';
import { recordEvent } from '../notifications/outbox';
import type { SlidingWindowLimiter } from '../../lib/sliding-window';
import { PUBLIC_POST, type PostsService } from '../posts/posts.service';

const commentInclude = {
  user: { select: { id: true, name: true } },
  post: { select: { business: { select: { ownerUserId: true } } } },
} satisfies Prisma.CommentInclude;
type CommentRow = Prisma.CommentGetPayload<{ include: typeof commentInclude }>;

const forbidden = () =>
  new AppError(403, ErrorCode.Forbidden, 'Only the author or the post owner can delete this');

function toComment(row: CommentRow): Comment {
  return {
    id: row.id,
    postId: row.postId,
    parentId: row.parentId,
    body: row.body,
    author: row.user,
    isByBusiness: row.userId === row.post.business.ownerUserId,
    replyCount: row.replyCount,
    createdAt: row.createdAt.toISOString(),
  };
}

/** Text comments with nested threaded replies up to COMMENT_LIMITS.maxDepth levels. */
export class CommentsService {
  constructor(
    private readonly prisma: PrismaClient,
    private readonly posts: PostsService,
    private readonly limiter: SlidingWindowLimiter,
  ) {}

  /** Top-level comments of a public post, or the direct replies of `parentId`; newest first. */
  async list(postId: string, query: CommentsQuery): Promise<Page<Comment>> {
    await this.posts.requirePublicId(postId);
    const page = pageArgs(query.cursor, query.limit);
    const rows = await this.prisma.comment.findMany({
      ...page,
      where: {
        ...page.where,
        postId,
        parentId: query.parentId ?? null,
        ...(query.parentId
          ? { parent: { deletedAt: null, hiddenAt: null, user: { status: 'active' } } }
          : {}),
        deletedAt: null,
        hiddenAt: null,
        user: { status: 'active' },
      },
      include: commentInclude,
    });
    const split = splitPage(rows, query.limit);
    return { data: split.rows.map(toComment), nextCursor: split.nextCursor };
  }

  /**
   * Adds a comment or a nested reply (up to `COMMENT_LIMITS.maxDepth` levels).
   * A reply's parent and all ancestors must be live comments of the same post.
   * The post's comment count (and the parent's reply count) move in the same transaction.
   */
  async create(userId: string, postId: string, input: CreateCommentInput): Promise<Comment> {
    await this.posts.requirePublicId(postId);
    const limit = await this.limiter.hit(`comments:${userId}`, RATE_LIMITS.commentsPerHour, 3_600);
    if (!limit.allowed) throw rateLimited(limit.resetMs / 1000);

    const row = await this.prisma.$transaction(async (tx) => {
      if (input.parentId) {
        const [chain] = await tx.$queryRaw<{ chainLength: number; allLive: boolean | null }[]>`
          WITH RECURSIVE ancestors AS (
            SELECT id, parent_id, deleted_at, hidden_at, 0 AS hops
            FROM comments
            WHERE id = ${input.parentId}::uuid AND post_id = ${postId}::uuid
            UNION ALL
            SELECT c.id, c.parent_id, c.deleted_at, c.hidden_at, a.hops + 1
            FROM comments c
            JOIN ancestors a ON c.id = a.parent_id
            WHERE a.hops <= ${COMMENT_LIMITS.maxDepth}
          )
          SELECT
            count(*)::int AS "chainLength",
            bool_and(deleted_at IS NULL AND hidden_at IS NULL) AS "allLive"
          FROM ancestors
        `;
        if (!chain || chain.chainLength === 0 || !chain.allLive) {
          throw invalidField('body.parentId', 'Unknown comment');
        }
        if (chain.chainLength > COMMENT_LIMITS.maxDepth) {
          throw invalidField('body.parentId', 'Maximum reply depth reached');
        }

        // Locks the direct parent, and fails if it was deleted or hidden concurrently.
        const { count } = await tx.comment.updateMany({
          where: { id: input.parentId, deletedAt: null, hiddenAt: null },
          data: { replyCount: { increment: 1 } },
        });
        if (count === 0) throw invalidField('body.parentId', 'Unknown comment');
      }
      const comment = await tx.comment.create({
        data: { postId, userId, parentId: input.parentId ?? null, body: input.body },
        include: commentInclude,
      });
      await this.posts.adjustCounter(tx, postId, 'commentCount', 1);
      await recordEvent(tx, 'comment.created', { commentId: comment.id });
      return comment;
    });
    return toComment(row);
  }

  /**
   * Soft delete by the author, or by the owner of the post's business.
   * Deleting a comment recursively deletes all of its nested replies too.
   * Counters only move by rows this call actually deleted, so concurrent deletes can't double-count.
   */
  async remove(userId: string, id: string): Promise<void> {
    const comment = await this.prisma.comment.findFirst({
      where: { id, deletedAt: null, post: PUBLIC_POST },
      include: commentInclude,
    });
    if (!comment) throw notFound();
    const isAuthor = comment.userId === userId;
    const isPostOwner = comment.post.business.ownerUserId === userId;
    if (!isAuthor && !isPostOwner) throw forbidden();

    await this.prisma.$transaction(async (tx) => {
      const now = new Date();
      const deleted = await tx.$queryRaw<{ id: string }[]>`
        WITH RECURSIVE subtree AS (
          SELECT id FROM comments WHERE id = ${id}::uuid AND deleted_at IS NULL
          UNION ALL
          SELECT c.id FROM comments c
          JOIN subtree s ON c.parent_id = s.id
          WHERE c.deleted_at IS NULL
        )
        UPDATE comments
        SET deleted_at = ${now}
        WHERE id IN (SELECT id FROM subtree) AND deleted_at IS NULL
        RETURNING id
      `;
      if (deleted.length === 0) return;

      if (comment.parentId !== null) {
        await tx.comment.updateMany({
          where: { id: comment.parentId, replyCount: { gt: 0 } },
          data: { replyCount: { decrement: 1 } },
        });
      }
      await this.posts.adjustCounter(tx, comment.postId, 'commentCount', -deleted.length);
    });
  }
}
