'use client';

import {
  COMMENT_LIMITS,
  type Comment,
  type Page,
  TEXT_LIMITS,
  createCommentSchema,
} from '@supporters/shared';
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
  AlertDialogTrigger,
} from '@supporters/ui-web/components/alert-dialog';
import { Avatar, AvatarFallback } from '@supporters/ui-web/components/avatar';
import { Badge } from '@supporters/ui-web/components/badge';
import { Button } from '@supporters/ui-web/components/button';
import { Label } from '@supporters/ui-web/components/label';
import { Textarea } from '@supporters/ui-web/components/textarea';
import { useInfiniteQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { ChevronDown, ChevronRight, MessageSquare, Trash2 } from 'lucide-react';
import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { type FormEvent, useId, useState } from 'react';
import { FormError } from '@/features/auth/form-field';
import { notify } from '@/lib/notify';
import { ReportButton } from '@/features/moderation/report-dialog';
import { loginUrlFor } from '@/lib/auth/session-cookies';
import { errorMessage } from '@/lib/api/errors';
import { initials } from '@/lib/catalog/format';
import {
  type CommentPages,
  adjustReplyCount,
  canDeleteComment,
  prependComment,
  purgeCommentSubtree,
  removeComment,
} from './comment-cache';
import { socialKeys, updatePostEverywhere } from './post-cache';
import { countLabel, formatPostTime } from './post-mappers';
import { socialApi } from './social-api';
import { cursorListOptions, flattenPages } from './use-feed';

export interface CommentViewer {
  /** Null for guests. */
  userId: string | null;
  /** The viewer owns the post's business, so may delete any comment on it. */
  isPostOwner: boolean;
}

interface CommentsProps {
  postId: string;
  initialPage: Page<Comment>;
  viewer: CommentViewer;
}

const commentsOptions = (postId: string, parentId: string | null, initialPage?: Page<Comment>) =>
  cursorListOptions(
    socialKeys.comments(postId, parentId),
    (cursor) => socialApi.comments(postId, parentId ?? undefined, cursor),
    initialPage,
  );

/** Comments on a post: nested threads up to `COMMENT_LIMITS.maxDepth` levels, newest first. */
export function Comments({ postId, initialPage, viewer }: CommentsProps) {
  const pathname = usePathname();
  const comments = useInfiniteQuery(commentsOptions(postId, null, initialPage));
  const items = flattenPages(comments.data);

  return (
    <section id="comments" aria-labelledby="comments-title" className="space-y-4">
      <h2 id="comments-title" className="text-body font-bold text-foreground">
        Comments
      </h2>
      {viewer.userId ? (
        <CommentComposer postId={postId} parentId={null} />
      ) : (
        <p className="rounded-xl border border-border bg-card p-4 text-body-sm text-muted-foreground">
          <Link href={loginUrlFor(pathname)} className="font-semibold text-primary">
            Sign in
          </Link>{' '}
          to comment.
        </p>
      )}

      {items.length === 0 ? (
        <p className="text-body-sm text-muted-foreground">
          No comments yet. Start the conversation.
        </p>
      ) : (
        <ul className="space-y-3">
          {items.map((comment) => (
            <li key={comment.id}>
              <CommentItem comment={comment} viewer={viewer} depth={0} />
            </li>
          ))}
        </ul>
      )}
      {comments.hasNextPage && (
        <Button
          type="button"
          variant="outline"
          size="sm"
          disabled={comments.isFetchingNextPage}
          onClick={() => comments.fetchNextPage()}
        >
          {comments.isFetchingNextPage ? 'Loading…' : 'Show more comments'}
        </Button>
      )}
    </section>
  );
}

function CommentItem({
  comment,
  viewer,
  depth = 0,
}: {
  comment: Comment;
  viewer: CommentViewer;
  depth?: number;
}) {
  const [isReplying, setReplying] = useState(false);
  const [showReplies, setShowReplies] = useState(false);
  const canReply = viewer.userId !== null && depth < COMMENT_LIMITS.maxDepth;

  return (
    <div className={depth === 0 ? 'rounded-xl border border-border bg-card p-3.5' : ''}>
      <article aria-label={`Comment by ${comment.author.name}`} className="flex gap-3">
        <Avatar className={depth === 0 ? 'size-8' : 'size-7'}>
          <AvatarFallback className="bg-primary-soft text-caption font-bold text-primary">
            {initials(comment.author.name)}
          </AvatarFallback>
        </Avatar>
        <div className="min-w-0 flex-1 space-y-1.5">
          <p className="flex flex-wrap items-center gap-2 text-caption">
            <span className="font-bold text-foreground">{comment.author.name}</span>
            {comment.isByBusiness && <Badge variant="secondary">Business</Badge>}
            <time dateTime={comment.createdAt} className="text-muted-foreground">
              {formatPostTime(comment.createdAt)}
            </time>
          </p>
          <p className="text-body-sm break-words whitespace-pre-line text-foreground">
            {comment.body}
          </p>
          <div className="flex flex-wrap items-center gap-1">
            {canReply && (
              <Button
                type="button"
                variant="ghost"
                size="xs"
                onClick={() => setReplying((v) => !v)}
              >
                <MessageSquare aria-hidden />
                Reply
              </Button>
            )}
            {comment.replyCount > 0 && (
              <Button
                type="button"
                variant="ghost"
                size="xs"
                aria-expanded={showReplies}
                onClick={() => setShowReplies((v) => !v)}
              >
                {showReplies ? <ChevronDown aria-hidden /> : <ChevronRight aria-hidden />}
                {showReplies
                  ? 'Hide replies'
                  : `View ${countLabel(comment.replyCount, 'reply', 'replies')}`}
              </Button>
            )}
            {canDeleteComment(comment, viewer) && <DeleteComment comment={comment} />}
            {viewer.userId && viewer.userId !== comment.author.id && (
              <ReportButton targetType="comment" targetId={comment.id} size="xs" />
            )}
          </div>
          {isReplying && (
            <CommentComposer
              postId={comment.postId}
              parentId={comment.id}
              replyingToName={comment.author.name}
              onCancel={() => setReplying(false)}
              onDone={() => {
                setReplying(false);
                setShowReplies(true);
              }}
            />
          )}
        </div>
      </article>
      {showReplies && comment.replyCount > 0 && (
        <Replies
          parent={comment}
          depth={depth + 1}
          viewer={viewer}
          onCollapse={() => setShowReplies(false)}
        />
      )}
    </div>
  );
}

function Replies({
  parent,
  depth,
  viewer,
  onCollapse,
}: {
  parent: Comment;
  depth: number;
  viewer: CommentViewer;
  onCollapse: () => void;
}) {
  const replies = useInfiniteQuery(commentsOptions(parent.postId, parent.id));
  const items = flattenPages(replies.data);
  const marginClass = depth === 1 ? 'ml-3.5' : depth <= 3 ? 'ml-3' : 'ml-2';

  return (
    <div className={`mt-3 flex gap-3 ${marginClass}`}>
      <button
        type="button"
        onClick={onCollapse}
        aria-label={`Collapse replies to ${parent.author.name}`}
        title="Collapse thread"
        className="group flex w-4 shrink-0 justify-center py-0.5 focus-visible:outline-none"
      >
        <span
          aria-hidden
          className="block h-full w-0.5 rounded-full bg-border transition-colors group-hover:bg-primary/60 group-focus-visible:bg-primary"
        />
      </button>
      <div className="min-w-0 flex-1 space-y-3">
        {replies.isPending ? (
          <p className="text-caption text-muted-foreground">Loading replies…</p>
        ) : replies.isError ? (
          <div className="flex items-center gap-2 text-caption text-destructive">
            <span>{errorMessage(replies.error)}</span>
            <Button type="button" variant="ghost" size="xs" onClick={() => replies.refetch()}>
              Retry
            </Button>
          </div>
        ) : (
          <>
            <ul className="space-y-3">
              {items.map((reply) => (
                <li key={reply.id}>
                  <CommentItem comment={reply} viewer={viewer} depth={depth} />
                </li>
              ))}
            </ul>
            {replies.hasNextPage && (
              <Button
                type="button"
                variant="ghost"
                size="xs"
                disabled={replies.isFetchingNextPage}
                onClick={() => replies.fetchNextPage()}
              >
                {replies.isFetchingNextPage ? 'Loading…' : 'Show more replies'}
              </Button>
            )}
          </>
        )}
      </div>
    </div>
  );
}

function CommentComposer({
  postId,
  parentId,
  replyingToName,
  onCancel,
  onDone,
}: {
  postId: string;
  parentId: string | null;
  replyingToName?: string;
  onCancel?: () => void;
  onDone?: () => void;
}) {
  const client = useQueryClient();
  const id = useId();
  const [body, setBody] = useState('');
  const [error, setError] = useState<string | null>(null);

  const create = useMutation({
    mutationFn: (input: { body: string; parentId?: string }) =>
      socialApi.createComment(postId, input),
    onSuccess: (comment) => {
      client.setQueryData<CommentPages>(socialKeys.comments(postId, parentId), (data) =>
        prependComment(data, comment),
      );
      if (parentId) {
        client.setQueriesData<CommentPages>({ queryKey: socialKeys.postComments(postId) }, (data) =>
          adjustReplyCount(data, parentId, 1),
        );
      }
      updatePostEverywhere(client, postId, (post) => ({
        ...post,
        commentCount: post.commentCount + 1,
      }));
      setBody('');
      onDone?.();
    },
    onError: (cause) => setError(errorMessage(cause)),
  });

  function handleSubmit(event: FormEvent) {
    event.preventDefault();
    setError(null);
    const input = createCommentSchema.safeParse({ body, parentId: parentId ?? undefined });
    if (!input.success) {
      setError('Write a comment first.');
      return;
    }
    create.mutate(input.data);
  }

  const label = parentId ? 'Write a reply' : 'Write a comment';
  return (
    <form onSubmit={handleSubmit} className="space-y-2" noValidate>
      {replyingToName && (
        <p className="text-caption text-muted-foreground">
          Replying to <span className="font-medium text-foreground">{replyingToName}</span>
        </p>
      )}
      <Label htmlFor={id} className="sr-only">
        {label}
      </Label>
      <Textarea
        id={id}
        value={body}
        onChange={(event) => setBody(event.target.value)}
        placeholder={parentId ? 'Write a reply…' : 'Add a comment…'}
        rows={parentId ? 2 : 3}
        maxLength={TEXT_LIMITS.comment.max}
        aria-invalid={error ? true : undefined}
      />
      <div className="flex items-center justify-between gap-3">
        <FormError message={error} />
        <div className="ml-auto flex items-center gap-2">
          {onCancel && (
            <Button type="button" variant="ghost" size="sm" onClick={onCancel}>
              Cancel
            </Button>
          )}
          <Button type="submit" size="sm" disabled={create.isPending}>
            {create.isPending ? 'Posting…' : parentId ? 'Reply' : 'Comment'}
          </Button>
        </div>
      </div>
    </form>
  );
}

function DeleteComment({ comment }: { comment: Comment }) {
  const client = useQueryClient();
  const remove = useMutation({
    mutationFn: () => socialApi.deleteComment(comment.id),
    onSuccess: () => {
      client.setQueryData<CommentPages>(
        socialKeys.comments(comment.postId, comment.parentId),
        (data) => removeComment(data, comment.id),
      );
      if (comment.parentId) {
        client.setQueriesData<CommentPages>(
          { queryKey: socialKeys.postComments(comment.postId) },
          (data) => adjustReplyCount(data, comment.parentId as string, -1),
        );
      }
      const removed = purgeCommentSubtree(client, comment);
      updatePostEverywhere(client, comment.postId, (post) => ({
        ...post,
        commentCount: Math.max(0, post.commentCount - removed),
      }));
      if (comment.replyCount > 0) {
        void client.invalidateQueries({ queryKey: socialKeys.post(comment.postId) });
      }
      notify('Comment deleted.', 'success');
    },
    onError: (error) => notify(errorMessage(error), 'error'),
  });

  return (
    <AlertDialog>
      <AlertDialogTrigger asChild>
        <Button type="button" variant="ghost" size="xs" className="text-destructive">
          <Trash2 aria-hidden />
          Delete
        </Button>
      </AlertDialogTrigger>
      <AlertDialogContent>
        <AlertDialogHeader>
          <AlertDialogTitle>Delete this comment?</AlertDialogTitle>
          <AlertDialogDescription>
            {comment.replyCount > 0
              ? 'Its replies are deleted too. This can’t be undone.'
              : 'This can’t be undone.'}
          </AlertDialogDescription>
        </AlertDialogHeader>
        <AlertDialogFooter>
          <AlertDialogCancel>Cancel</AlertDialogCancel>
          <AlertDialogAction variant="destructive" onClick={() => remove.mutate()}>
            Delete
          </AlertDialogAction>
        </AlertDialogFooter>
      </AlertDialogContent>
    </AlertDialog>
  );
}
