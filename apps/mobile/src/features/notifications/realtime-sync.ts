import { useEffect } from 'react';
import { useQueryClient } from '@tanstack/react-query';
import type { RealtimeClient } from '../../lib/socket';
import { notificationKeys } from './query-keys';

/**
 * `notification:new` carries the new unread count: the badge updates at once and the list
 * reloads (a batched item moves up when someone else joins it). A reconnect may have missed
 * events, so it reloads both.
 */
export function useRealtimeNotificationSync(realtime: RealtimeClient, viewerId: string | null) {
  const queryClient = useQueryClient();
  useEffect(() => {
    if (!viewerId) return undefined;
    const subscriptions = [
      realtime.on('notification', ({ unreadCount }) => {
        queryClient.setQueryData(notificationKeys.unread(viewerId), unreadCount);
        void queryClient.invalidateQueries({ queryKey: notificationKeys.lists });
      }),
      realtime.on('connected', ({ isReconnect }) => {
        if (isReconnect) void queryClient.invalidateQueries({ queryKey: notificationKeys.all });
      }),
    ];
    return () => {
      for (const unsubscribe of subscriptions) unsubscribe();
    };
  }, [queryClient, realtime, viewerId]);
}
