import type {
  MarkNotificationsReadInput,
  NotificationNewEvent,
  NotificationsPage,
} from '@supporters/shared';
import type { InfiniteData, QueryClient } from '@tanstack/react-query';
import { notificationKeys } from './notifications-api';

type Pages = InfiniteData<NotificationsPage, string | undefined>;

/** Marks rows read in every cached list and lowers the badge, so the tab shows it at once. */
export function markReadInCache(
  client: QueryClient,
  input: MarkNotificationsReadInput,
  now = new Date(),
) {
  const stamp = now.toISOString();
  const isTarget = (id: string) => ('all' in input ? true : input.ids.includes(id));
  let newlyRead = 0;
  client.setQueriesData<Pages>({ queryKey: notificationKeys.lists }, (data) => {
    if (!data) return data;
    return {
      ...data,
      pages: data.pages.map((page) => ({
        ...page,
        data: page.data.map((item) => {
          if (item.readAt !== null || !isTarget(item.id)) return item;
          newlyRead += 1;
          return { ...item, readAt: stamp };
        }),
      })),
    };
  });
  const unread = client.getQueryData<number>(notificationKeys.unread);
  if (unread === undefined) return;
  // "Mark all" clears the badge; for single ids, the best count we have is the rows we saw.
  const next = 'all' in input ? 0 : Math.max(0, unread - Math.min(newlyRead, input.ids.length));
  client.setQueryData(notificationKeys.unread, next);
}

/** A `notification:new` event: set the badge, and refetch lists so the new row appears. */
export function applyNotificationEvent(client: QueryClient, event: NotificationNewEvent) {
  client.setQueryData(notificationKeys.unread, event.unreadCount);
  void client.invalidateQueries({ queryKey: notificationKeys.lists });
}

/** The part of the chat socket this file needs. */
interface NotificationEvents {
  on(event: 'notification', listener: (event: NotificationNewEvent) => void): () => void;
  on(event: 'reconnected', listener: () => void): () => void;
}

/** Feeds the socket's `notification:new` events into the cache. Returns the unbind. */
export function bindNotificationsToCache(source: NotificationEvents, client: QueryClient) {
  const offs = [
    source.on('notification', (event) => applyNotificationEvent(client, event)),
    // Events missed while offline: ask the API for the truth again.
    source.on('reconnected', () => {
      void client.invalidateQueries({ queryKey: notificationKeys.all });
    }),
  ];
  return () => {
    for (const off of offs) off();
  };
}
