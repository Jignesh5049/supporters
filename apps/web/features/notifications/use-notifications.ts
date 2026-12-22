'use client';

import type { MarkNotificationsReadInput, NotificationCategory } from '@supporters/shared';
import { useInfiniteQuery, useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { useConnectionStatus } from '@/features/messaging/use-chat';
import { markReadInCache } from './notification-cache';
import {
  notificationKeys,
  notificationsApi,
  notificationsQueryOptions,
  unreadCountQueryOptions,
} from './notifications-api';

/** Unread notifications for the nav badge. Zero while signed out (the socket doubles as the session signal). */
export function useUnreadNotifications(): number {
  const isEnabled = useConnectionStatus() !== 'idle';
  const { data } = useQuery({ ...unreadCountQueryOptions, enabled: isEnabled });
  return isEnabled ? (data ?? 0) : 0;
}

export function useNotifications(category?: NotificationCategory) {
  return useInfiniteQuery(notificationsQueryOptions(category));
}

/** Marks read optimistically; the API's own unread count replaces the guess when it answers. */
export function useMarkRead() {
  const client = useQueryClient();
  return useMutation({
    mutationFn: (input: MarkNotificationsReadInput) => notificationsApi.markRead(input),
    onMutate: (input) => markReadInCache(client, input),
    onSuccess: ({ unreadCount }) => client.setQueryData(notificationKeys.unread, unreadCount),
    onError: () => void client.invalidateQueries({ queryKey: notificationKeys.all }),
  });
}
