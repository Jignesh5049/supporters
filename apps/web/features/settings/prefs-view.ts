import {
  type NotificationCategory,
  type NotificationChannel,
  type NotificationPref,
  type UpdateNotificationPrefsInput,
} from '@supporters/shared';

/** Notification preferences as a table: one row per category, a cell per channel. */

export const PREF_CATEGORIES: readonly {
  category: NotificationCategory;
  label: string;
  hint: string;
}[] = [
  { category: 'messages', label: 'Messages', hint: 'New chat messages' },
  { category: 'enquiries', label: 'Enquiries', hint: 'Enquiries sent to you and answers to yours' },
  {
    category: 'business',
    label: 'Business activity',
    hint: 'Followers, likes, comments, reviews and verification',
  },
  { category: 'referrals', label: 'Referrals and wallet', hint: 'Rewards and withdrawals' },
  { category: 'subscription', label: 'Premium', hint: 'Renewals, payment problems and invoices' },
  {
    category: 'account',
    label: 'Account security',
    hint: 'Sign-ins and password changes. Always on.',
  },
];

export const PREF_CHANNELS: readonly { channel: NotificationChannel; label: string }[] = [
  { channel: 'push', label: 'Push' },
  { channel: 'email', label: 'Email' },
];

export interface PrefCell {
  enabled: boolean;
  isLocked: boolean;
}

/** The cell for a category and channel; off and unlocked when the API did not list it. */
export function prefCell(
  prefs: readonly NotificationPref[],
  category: NotificationCategory,
  channel: NotificationChannel,
): PrefCell {
  const found = prefs.find((p) => p.category === category && p.channel === channel);
  return { enabled: found?.enabled ?? false, isLocked: found?.isLocked ?? false };
}

/** The change one switch makes. Locked categories are never sent (the API rejects them). */
export function prefChange(
  category: NotificationCategory,
  channel: NotificationChannel,
  enabled: boolean,
): UpdateNotificationPrefsInput | null {
  if (category === 'account') return null;
  return { prefs: [{ category, channel, enabled }] };
}
