import React from 'react';
import { act, renderHook } from '@testing-library/react-native';
import { QueryClient, QueryClientProvider, type InfiniteData } from '@tanstack/react-query';
import type { Comment, Page, Post } from '@supporters/shared';
import { makePost, uuid } from '../../social/fixtures';
import { socialKeys } from '../../social/query-keys';
import { useAddComment, useDeleteComment } from './use-comments';

const mockSocialApi = {
  comments: jest.fn(),
  addComment: jest.fn(),
  removeComment: jest.fn(),
};

jest.mock('../../../lib/api', () => ({
  get socialApi() {
    return mockSocialApi;
  },
}));

const clients: QueryClient[] = [];

function setup() {
  const queryClient = new QueryClient({
    defaultOptions: { queries: { gcTime: Infinity, retry: false }, mutations: { retry: false } },
  });
  clients.push(queryClient);
  const wrapper = ({ children }: { children: React.ReactNode }) => (
    <QueryClientProvider client={queryClient}>{children}</QueryClientProvider>
  );
  return { queryClient, wrapper };
}

type CommentPages = InfiniteData<Page<Comment>, string | undefined>;
const commentPages = (data: Comment[]): CommentPages => ({
  pages: [{ data, nextCursor: null }],
  pageParams: [undefined],
});

const makeComment = (id: string, postId: string, over: Partial<Comment> = {}): Comment => ({
  id,
  postId,
  parentId: null,
  body: `Body ${id}`,
  author: { id: uuid(10), name: 'Asha' },
  isByBusiness: false,
  replyCount: 0,
  createdAt: '2026-11-01T10:00:00.000Z',
  ...over,
});

afterEach(() => {
  jest.clearAllMocks();
  clients.splice(0).forEach((client) => client.clear());
});

describe('nested comment mutations', () => {
  it('adds a nested reply (depth 1 -> depth 2), updates its parent replyCount, and increments post commentCount', async () => {
    const { queryClient, wrapper } = setup();
    const postId = uuid(1);
    const topId = uuid(101);
    const parentId = uuid(102);
    const childId = uuid(103);

    const postDetailKey = [...socialKeys.post(postId), 'u1'];
    queryClient.setQueryData<Post>(postDetailKey, makePost(1, { commentCount: 2 }));
    queryClient.setQueryData<CommentPages>(
      socialKeys.comments(postId, undefined),
      commentPages([makeComment(topId, postId, { replyCount: 1 })]),
    );
    queryClient.setQueryData<CommentPages>(
      socialKeys.comments(postId, topId),
      commentPages([makeComment(parentId, postId, { parentId: topId, replyCount: 0 })]),
    );
    queryClient.setQueryData<CommentPages>(socialKeys.comments(postId, parentId), commentPages([]));

    const created = makeComment(childId, postId, { parentId });
    mockSocialApi.addComment.mockResolvedValueOnce(created);

    const { result } = await renderHook(() => useAddComment(postId), { wrapper });
    await act(async () => {
      await result.current.mutateAsync({ body: 'Nested reply', parentId });
    });

    const childList = queryClient.getQueryData<CommentPages>(socialKeys.comments(postId, parentId));
    expect(childList?.pages[0]?.data.map((c) => c.id)).toEqual([childId]);

    const depth1List = queryClient.getQueryData<CommentPages>(socialKeys.comments(postId, topId));
    expect(depth1List?.pages[0]?.data[0]?.replyCount).toBe(1);

    const topList = queryClient.getQueryData<CommentPages>(socialKeys.comments(postId, undefined));
    expect(topList?.pages[0]?.data[0]?.replyCount).toBe(1);

    expect(queryClient.getQueryData<Post>(postDetailKey)?.commentCount).toBe(3);
  });

  it('deletes a nested reply with cached children, purges subtree caches, updates parent replyCount, and invalidates post', async () => {
    const { queryClient, wrapper } = setup();
    const postId = uuid(1);
    const topId = uuid(201);
    const midId = uuid(202);
    const leafId = uuid(203);

    const postDetailKey = [...socialKeys.post(postId), 'u1'];
    queryClient.setQueryData<Post>(postDetailKey, makePost(1, { commentCount: 4 }));
    queryClient.setQueryData<CommentPages>(
      socialKeys.comments(postId, undefined),
      commentPages([makeComment(topId, postId, { replyCount: 1 })]),
    );
    const midComment = makeComment(midId, postId, { parentId: topId, replyCount: 2 });
    queryClient.setQueryData<CommentPages>(
      socialKeys.comments(postId, topId),
      commentPages([midComment]),
    );
    // Cache only 1 of mid's 2 replies; leaf itself has 1 un-fetched reply.
    const leafComment = makeComment(leafId, postId, { parentId: midId, replyCount: 1 });
    queryClient.setQueryData<CommentPages>(
      socialKeys.comments(postId, midId),
      commentPages([leafComment]),
    );

    const invalidateSpy = jest.spyOn(queryClient, 'invalidateQueries');
    mockSocialApi.removeComment.mockResolvedValueOnce(undefined);

    const { result } = await renderHook(() => useDeleteComment(postId), { wrapper });
    await act(async () => {
      await result.current.mutateAsync(midComment);
    });

    // mid (1) + un-fetched direct reply under mid (1) + leaf (1) + leaf's reply (1) = 4 removed
    expect(
      queryClient.getQueryData<CommentPages>(socialKeys.comments(postId, topId))?.pages[0]?.data,
    ).toEqual([]);
    expect(queryClient.getQueryData(socialKeys.comments(postId, midId))).toBeUndefined();
    expect(
      queryClient.getQueryData<CommentPages>(socialKeys.comments(postId, undefined))?.pages[0]
        ?.data[0]?.replyCount,
    ).toBe(0);
    expect(queryClient.getQueryData<Post>(postDetailKey)?.commentCount).toBe(0);
    expect(invalidateSpy).toHaveBeenCalledWith({ queryKey: socialKeys.post(postId) });
  });
});
