import type { NotificationCategory } from '@supporters/shared';

export const notificationKeys = {
  all: ['notifications'] as const,
  list: (viewer: string, category: NotificationCategory | 'all') =>
    ['notifications', 'list', viewer, category] as const,
  lists: ['notifications', 'list'] as const,
  unread: (viewer: string) => ['notifications', 'unread', viewer] as const,
  prefs: (viewer: string) => ['notifications', 'prefs', viewer] as const,
};
