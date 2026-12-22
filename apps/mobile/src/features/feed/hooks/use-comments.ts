import {
  useInfiniteQuery,
  useMutation,
  useQueryClient,
  type InfiniteData,
  type QueryClient,
} from '@tanstack/react-query';
import type { Comment, CreateCommentInput, Page } from '@supporters/shared';
import { socialApi } from '../../../lib/api';
import { updatePostInCaches } from '../../social/post-cache';
import { socialKeys } from '../../social/query-keys';

type CommentPages = InfiniteData<Page<Comment>, string | undefined>;

/** Top-level comments of a post, or the replies of `parentId`, newest first. */
export function useComments(postId: string, parentId?: string, enabled = true) {
  return useInfiniteQuery({
    queryKey: socialKeys.comments(postId, parentId),
    queryFn: ({ pageParam }) => socialApi.comments(postId, { cursor: pageParam, parentId }),
    initialPageParam: undefined as string | undefined,
    getNextPageParam: (lastPage) => lastPage.nextCursor ?? undefined,
    enabled: Boolean(postId) && enabled,
  });
}

function editComments(
  queryClient: QueryClient,
  postId: string,
  parentId: string | undefined,
  edit: (comments: Comment[], pageIndex: number) => Comment[],
) {
  queryClient.setQueryData<CommentPages>(socialKeys.comments(postId, parentId), (data) =>
    data
      ? { ...data, pages: data.pages.map((page, i) => ({ ...page, data: edit(page.data, i) })) }
      : data,
  );
}

function adjustCommentCount(queryClient: QueryClient, postId: string, delta: number) {
  updatePostInCaches(queryClient, postId, (post) => ({
    ...post,
    commentCount: Math.max(0, post.commentCount + delta),
  }));
}

function adjustReplyCount(
  queryClient: QueryClient,
  postId: string,
  parentId: string,
  delta: number,
) {
  queryClient.setQueriesData<CommentPages>(
    { queryKey: socialKeys.postComments(postId) },
    (data) => {
      if (!data) return data;
      let changed = false;
      const pages = data.pages.map((page) => {
        let pageChanged = false;
        const items = page.data.map((comment) => {
          if (comment.id !== parentId) return comment;
          pageChanged = true;
          return { ...comment, replyCount: Math.max(0, comment.replyCount + delta) };
        });
        if (!pageChanged) return page;
        changed = true;
        return { ...page, data: items };
      });
      return changed ? { ...data, pages } : data;
    },
  );
}

function purgeCommentSubtree(queryClient: QueryClient, comment: Comment): number {
  let removed = 0;
  const queue: Comment[] = [comment];
  const seen = new Set<string>();

  while (queue.length > 0) {
    const node = queue.shift()!;
    if (seen.has(node.id)) continue;
    seen.add(node.id);
    removed += 1;

    const queryKey = socialKeys.comments(node.postId, node.id);
    const cached = queryClient.getQueryData<CommentPages>(queryKey);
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
      queryClient.removeQueries({ queryKey, exact: true });
      queue.push(...loadedChildren);
    } else {
      removed += node.replyCount;
    }
  }

  return removed;
}

export function useAddComment(postId: string) {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (input: CreateCommentInput) => socialApi.addComment(postId, input),
    onSuccess: (comment) => {
      const parentId = comment.parentId ?? undefined;
      queryClient.setQueryData<CommentPages>(socialKeys.comments(postId, parentId), (data) => {
        if (!data) return data;
        if (data.pages.some((p) => p.data.some((existing) => existing.id === comment.id))) {
          return data;
        }
        return {
          ...data,
          pages: data.pages.map((page, i) =>
            i === 0 ? { ...page, data: [comment, ...page.data] } : page,
          ),
        };
      });
      if (parentId) adjustReplyCount(queryClient, postId, parentId, 1);
      adjustCommentCount(queryClient, postId, 1);
    },
  });
}

/** Authors delete their own comments; post owners delete any on their posts. */
export function useDeleteComment(postId: string) {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (comment: Comment) => socialApi.removeComment(comment.id),
    onSuccess: (_result, comment) => {
      const parentId = comment.parentId ?? undefined;
      editComments(queryClient, postId, parentId, (comments) =>
        comments.filter((c) => c.id !== comment.id),
      );
      if (parentId) adjustReplyCount(queryClient, postId, parentId, -1);
      const removed = purgeCommentSubtree(queryClient, comment);
      adjustCommentCount(queryClient, postId, -removed);
      if (comment.replyCount > 0) {
        void queryClient.invalidateQueries({ queryKey: socialKeys.post(postId) });
      }
    },
  });
}
