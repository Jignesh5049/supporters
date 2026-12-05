import type { Comment, Page } from '@supporters/shared';
import type { InfiniteData, QueryClient } from '@tanstack/react-query';
import { socialKeys } from './post-cache';

export type CommentPages = InfiniteData<Page<Comment>, string | undefined>;

/** Puts a new comment at the top of its list (lists are newest first), deduplicating by id. */
export function prependComment(data: CommentPages | undefined, comment: Comment) {
  if (!data) return data;
  if (data.pages.some((page) => page.data.some((existing) => existing.id === comment.id))) {
    return data;
  }
  const [first, ...rest] = data.pages;
  const head: Page<Comment> = first
    ? { ...first, data: [comment, ...first.data] }
    : { data: [comment], nextCursor: null };
  return { ...data, pages: [head, ...rest] };
}

export function removeComment(data: CommentPages | undefined, commentId: string) {
  if (!data) return data;
  let changed = false;
  const pages = data.pages.map((page) => {
    const filtered = page.data.filter((comment) => comment.id !== commentId);
    if (filtered.length === page.data.length) return page;
    changed = true;
    return { ...page, data: filtered };
  });
  return changed ? { ...data, pages } : data;
}

export function adjustReplyCount(data: CommentPages | undefined, parentId: string, by: number) {
  if (!data) return data;
  let changed = false;
  const pages = data.pages.map((page) => {
    let pageChanged = false;
    const items = page.data.map((comment) => {
      if (comment.id !== parentId) return comment;
      pageChanged = true;
      return { ...comment, replyCount: Math.max(0, comment.replyCount + by) };
    });
    if (!pageChanged) return page;
    changed = true;
    return { ...page, data: items };
  });
  return changed ? { ...data, pages } : data;
}

/** Comments removed by a delete: any comment takes its direct (and cached descendant) replies with it. */
export const removedByDelete = (comment: Comment) => 1 + comment.replyCount;

/**
 * Removes all cached descendant reply queries under `comment` and returns the
 * best-known count of deleted comments (including un-fetched subtrees via `replyCount`).
 */
export function purgeCommentSubtree(client: QueryClient, comment: Comment): number {
  let removed = 0;
  const queue: Comment[] = [comment];
  const seen = new Set<string>();

  while (queue.length > 0) {
    const node = queue.shift()!;
    if (seen.has(node.id)) continue;
    seen.add(node.id);
    removed += 1;

    const queryKey = socialKeys.comments(node.postId, node.id);
    const cached = client.getQueryData<CommentPages>(queryKey);
    if (cached) {
      const childIds = new Set<string>();
      const loadedChildren: Comment[] = [];
      for (const page of cached.pages) {
        for (const child of page.data) {
          if (!childIds.has(child.id)) {
            childIds.add(child.id);
            loadedChildren.push(child);
          }
        }
      }
      removed += Math.max(0, node.replyCount - loadedChildren.length);
      client.removeQueries({ queryKey, exact: true });
      queue.push(...loadedChildren);
    } else {
      removed += node.replyCount;
    }
  }

  return removed;
}

/**
 * Who may delete a comment (product spec, Feed and social): its author, or
 * the owner of the post's business. The API checks the same rule.
 */
export function canDeleteComment(
  comment: Comment,
  viewer: { userId: string | null; isPostOwner: boolean },
) {
  return viewer.isPostOwner || (viewer.userId !== null && comment.author.id === viewer.userId);
}
