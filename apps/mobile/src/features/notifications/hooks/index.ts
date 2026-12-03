import {
  useInfiniteQuery,
  useMutation,
  useQuery,
  useQueryClient,
  type InfiniteData,
  type QueryClient,
} from '@tanstack/react-query';
import type { NotificationCategory, NotificationsPage } from '@supporters/shared';
import { notificationsApi } from '../../../lib/api';
import { useViewerId } from '../../social/use-viewer';
import { notificationKeys } from '../query-keys';

type ListData = InfiniteData<NotificationsPage, string | undefined>;

/** The notification list (GET /v1/notifications), newest first, optionally one category. */
export function useNotifications(category: NotificationCategory | 'all' = 'all') {
  const viewerId = useViewerId();
  return useInfiniteQuery({
    queryKey: notificationKeys.list(viewerId ?? 'guest', category),
    queryFn: ({ pageParam }) =>
      notificationsApi.list({
        cursor: pageParam,
        category: category === 'all' ? undefined : category,
      }),
    initialPageParam: undefined as string | undefined,
    getNextPageParam: (lastPage) => lastPage.nextCursor ?? undefined,
    enabled: viewerId !== null,
  });
}

/** The badge: unread across every category. The socket keeps it current. */
export function useUnreadCount(): number {
  const viewerId = useViewerId();
  const query = useQuery({
    queryKey: notificationKeys.unread(viewerId ?? 'guest'),
    queryFn: async () => (await notificationsApi.list({ limit: 1 })).unreadCount,
    enabled: viewerId !== null,
    staleTime: 60_000,
  });
  return viewerId ? (query.data ?? 0) : 0;
}

function patchLists(
  queryClient: QueryClient,
  patch: (page: NotificationsPage) => NotificationsPage,
) {
  queryClient.setQueriesData<ListData>({ queryKey: notificationKeys.lists }, (data) =>
    data ? { ...data, pages: data.pages.map(patch) } : data,
  );
}

/** Marks some notifications read; the row and badge update at once and roll back on failure. */
export function useMarkNotificationsRead() {
  const queryClient = useQueryClient();
  const viewerId = useViewerId() ?? 'guest';
  return useMutation({
    mutationFn: (ids: string[]) => notificationsApi.markRead({ ids }),
    onMutate: async (ids) => {
      await queryClient.cancelQueries({ queryKey: notificationKeys.all });
      const previous = queryClient.getQueriesData<ListData>({ queryKey: notificationKeys.lists });
      const previousCount = queryClient.getQueryData<number>(notificationKeys.unread(viewerId));
      const now = new Date().toISOString();
      let newlyRead = 0;
      patchLists(queryClient, (page) => ({
        ...page,
        data: page.data.map((n) => {
          if (!ids.includes(n.id) || n.readAt) return n;
          newlyRead += 1;
          return { ...n, readAt: now };
        }),
      }));
      if (previousCount !== undefined) {
        queryClient.setQueryData(
          notificationKeys.unread(viewerId),
          Math.max(0, previousCount - newlyRead),
        );
      }
      return { previous, previousCount };
    },
    onError: (_error, _ids, context) => {
      for (const [key, data] of context?.previous ?? []) queryClient.setQueryData(key, data);
      if (context?.previousCount !== undefined) {
        queryClient.setQueryData(notificationKeys.unread(viewerId), context.previousCount);
      }
    },
    onSuccess: ({ unreadCount }) =>
      queryClient.setQueryData(notificationKeys.unread(viewerId), unreadCount),
  });
}

/** Marks everything read (POST /v1/notifications/read with `{ all: true }`). */
export function useMarkAllNotificationsRead() {
  const queryClient = useQueryClient();
  const viewerId = useViewerId() ?? 'guest';
  return useMutation({
    mutationFn: () => notificationsApi.markRead({ all: true }),
    onSuccess: ({ unreadCount }) => {
      const now = new Date().toISOString();
      patchLists(queryClient, (page) => ({
        ...page,
        unreadCount,
        data: page.data.map((n) => (n.readAt ? n : { ...n, readAt: now })),
      }));
      queryClient.setQueryData(notificationKeys.unread(viewerId), unreadCount);
    },
  });
}
