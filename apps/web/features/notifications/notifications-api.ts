import {
  type MarkNotificationsReadInput,
  type NotificationCategory,
  type NotificationPrefs,
  type UpdateNotificationPrefsInput,
  notificationPrefsSchema,
  notificationsPageSchema,
  unreadCountSchema,
} from '@supporters/shared';
import { infiniteQueryOptions, queryOptions } from '@tanstack/react-query';
import { api } from '@/lib/api/client';

export const PAGE_SIZE = 20;

export const notificationKeys = {
  all: ['notifications'] as const,
  lists: ['notifications', 'list'] as const,
  list: (category?: NotificationCategory) => ['notifications', 'list', category ?? 'all'] as const,
  unread: ['notifications', 'unread'] as const,
  prefs: ['notification-prefs'] as const,
};

export const notificationsApi = {
  list: async (
    category: NotificationCategory | undefined,
    cursor: string | undefined,
    limit: number,
  ) => {
    const params = new URLSearchParams({ limit: String(limit) });
    if (category) params.set('category', category);
    if (cursor) params.set('cursor', cursor);
    return notificationsPageSchema.parse(await api.request(`/v1/notifications?${params}`));
  },
  markRead: async (body: MarkNotificationsReadInput) =>
    unreadCountSchema.parse(await api.request('/v1/notifications/read', { method: 'POST', body })),
  prefs: async () => notificationPrefsSchema.parse(await api.request('/v1/me/notification-prefs')),
  savePrefs: async (body: UpdateNotificationPrefsInput): Promise<NotificationPrefs> =>
    notificationPrefsSchema.parse(
      await api.request('/v1/me/notification-prefs', { method: 'PUT', body }),
    ),
};

export const notificationsQueryOptions = (category?: NotificationCategory) =>
  infiniteQueryOptions({
    queryKey: notificationKeys.list(category),
    queryFn: ({ pageParam }) => notificationsApi.list(category, pageParam, PAGE_SIZE),
    initialPageParam: undefined as string | undefined,
    getNextPageParam: (last) => last.nextCursor ?? undefined,
  });

/** The badge: one item is enough, the page carries the unread count across every category. */
export const unreadCountQueryOptions = queryOptions({
  queryKey: notificationKeys.unread,
  queryFn: async () => (await notificationsApi.list(undefined, undefined, 1)).unreadCount,
  staleTime: 60_000,
});

export const notificationPrefsQueryOptions = queryOptions({
  queryKey: notificationKeys.prefs,
  queryFn: notificationsApi.prefs,
});
