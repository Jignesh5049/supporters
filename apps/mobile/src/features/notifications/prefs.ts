import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import {
  LOCKED_NOTIFICATION_CATEGORIES,
  NotificationCategory,
  NotificationChannel,
  type NotificationPref,
  type NotificationPrefs,
} from '@supporters/shared';
import { notificationsApi } from '../../lib/api';
import { useViewerId } from '../social/use-viewer';
import { notificationKeys } from './query-keys';

/** The order and wording of the preferences screen. */
export const PREF_ROWS: { category: NotificationCategory; title: string; subtitle: string }[] = [
  {
    category: NotificationCategory.Messages,
    title: 'Messages',
    subtitle: 'New chat messages from buyers and sellers',
  },
  {
    category: NotificationCategory.Enquiries,
    title: 'Enquiries',
    subtitle: 'New enquiries and answers to yours',
  },
  {
    category: NotificationCategory.Business,
    title: 'Business activity',
    subtitle: 'Followers, likes, comments, reviews and matching requirements',
  },
  {
    category: NotificationCategory.Referrals,
    title: 'Referrals and wallet',
    subtitle: 'Rewards, withdrawals and payouts',
  },
  {
    category: NotificationCategory.Subscription,
    title: 'Premium',
    subtitle: 'Renewals, payment problems and expiry',
  },
  {
    category: NotificationCategory.Account,
    title: 'Security',
    subtitle: 'Sign-ins, password and payout changes. Always on.',
  },
];

export const isLockedCategory = (category: NotificationCategory): boolean =>
  LOCKED_NOTIFICATION_CATEGORIES.includes(category);

/** Whether a category is on for a channel; a missing entry counts as on (the API default). */
export function isEnabled(
  prefs: NotificationPref[] | undefined,
  category: NotificationCategory,
  channel: NotificationChannel,
): boolean {
  if (isLockedCategory(category)) return true;
  return prefs?.find((p) => p.category === category && p.channel === channel)?.enabled ?? true;
}

export function useNotificationPrefs() {
  const viewerId = useViewerId();
  return useQuery({
    queryKey: notificationKeys.prefs(viewerId ?? 'guest'),
    queryFn: () => notificationsApi.getPrefs(),
    enabled: viewerId !== null,
  });
}

interface PrefChange {
  category: Exclude<NotificationCategory, 'account'>;
  channel: NotificationChannel;
  enabled: boolean;
}

/** Flips one switch at once and puts it back if the API refuses. */
export function useUpdateNotificationPref() {
  const queryClient = useQueryClient();
  const key = notificationKeys.prefs(useViewerId() ?? 'guest');
  return useMutation({
    mutationFn: (change: PrefChange) => notificationsApi.updatePrefs({ prefs: [change] }),
    onMutate: async (change) => {
      await queryClient.cancelQueries({ queryKey: key });
      const previous = queryClient.getQueryData<NotificationPrefs>(key);
      if (previous) {
        const exists = previous.prefs.some(
          (p) => p.category === change.category && p.channel === change.channel,
        );
        queryClient.setQueryData<NotificationPrefs>(key, {
          prefs: exists
            ? previous.prefs.map((p) =>
                p.category === change.category && p.channel === change.channel
                  ? { ...p, enabled: change.enabled }
                  : p,
              )
            : [...previous.prefs, { ...change, isLocked: false }],
        });
      }
      return { previous };
    },
    onError: (_error, _change, context) => {
      if (context?.previous) queryClient.setQueryData(key, context.previous);
    },
    onSuccess: (prefs) => queryClient.setQueryData(key, prefs),
  });
}

export const PREF_CHANNELS = [
  { channel: NotificationChannel.Push, label: 'Push' },
  { channel: NotificationChannel.Email, label: 'Email' },
] as const;
