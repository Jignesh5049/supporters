import {
  markNotificationsReadSchema,
  notificationPrefsSchema,
  notificationsPageSchema,
  unreadCountSchema,
  updateNotificationPrefsSchema,
  type MarkNotificationsReadInput,
  type NotificationCategory,
  type NotificationPrefs,
  type NotificationsPage,
  type UnreadCount,
  type UpdateNotificationPrefsInput,
} from '@supporters/shared';
import type { ApiClient } from './client';
import { toQueryString } from './query-string';

export interface NotificationsQueryInput {
  cursor?: string;
  limit?: number;
  category?: NotificationCategory;
}

export interface NotificationsApi {
  /** GET /v1/notifications: newest first, with the unread count across every category. */
  list(query?: NotificationsQueryInput): Promise<NotificationsPage>;
  /** GET /v1/notifications/unread-count: one cheap count for the badge. */
  unreadCount(): Promise<number>;
  /** POST /v1/notifications/read with ids or `{ all: true }`; answers the new unread count. */
  markRead(input: MarkNotificationsReadInput): Promise<UnreadCount>;
  getPrefs(): Promise<NotificationPrefs>;
  updatePrefs(input: UpdateNotificationPrefsInput): Promise<NotificationPrefs>;
}

export function createNotificationsApi(client: ApiClient): NotificationsApi {
  return {
    list: (query = {}) =>
      client.request(`/notifications${toQueryString({ ...query })}`, {
        schema: notificationsPageSchema,
      }),
    unreadCount: async () =>
      (await client.request('/notifications/unread-count', { schema: unreadCountSchema }))
        .unreadCount,
    markRead: (input) =>
      client.request('/notifications/read', {
        method: 'POST',
        body: markNotificationsReadSchema.parse(input),
        schema: unreadCountSchema,
      }),
    getPrefs: () => client.request('/me/notification-prefs', { schema: notificationPrefsSchema }),
    updatePrefs: (input) =>
      client.request('/me/notification-prefs', {
        method: 'PUT',
        body: updateNotificationPrefsSchema.parse(input),
        schema: notificationPrefsSchema,
      }),
  };
}
