import { type Notification, NotificationTargetType, NotificationType } from '@supporters/shared';
import { z } from 'zod';

/** In-app copy and deep links for notifications. The API sends ids and types, never text. */

const uuid = z.uuid();

interface Copy {
  title: string;
  /** `who` is "Ravi", "Ravi and 12 others" or null when the event has no person behind it. */
  body: (who: string | null) => string;
}

const COPY: Record<NotificationType, Copy> = {
  [NotificationType.MessageNew]: {
    title: 'New message',
    body: (who) => `${who ?? 'Someone'} sent you a message`,
  },
  [NotificationType.EnquiryNew]: {
    title: 'New enquiry',
    body: (who) => `${who ?? 'A buyer'} sent your business an enquiry`,
  },
  [NotificationType.EnquiryReplied]: {
    title: 'Enquiry answered',
    body: (who) => `${who ?? 'A business'} replied to your enquiry`,
  },
  [NotificationType.FollowNew]: {
    title: 'New followers',
    body: (who) => `${who ?? 'Someone'} followed your business`,
  },
  [NotificationType.PostLiked]: {
    title: 'New likes',
    body: (who) => `${who ?? 'Someone'} liked your post`,
  },
  [NotificationType.PostCommented]: {
    title: 'New comments',
    body: (who) => `${who ?? 'Someone'} commented on your post`,
  },
  [NotificationType.CommentReplied]: {
    title: 'New replies',
    body: (who) => `${who ?? 'Someone'} replied to your comment`,
  },
  [NotificationType.ReviewNew]: {
    title: 'New reviews',
    body: (who) => `${who ?? 'Someone'} reviewed your business`,
  },
  [NotificationType.RequirementMatched]: {
    title: 'New buyer requirement',
    body: () => 'A buyer needs something your business offers',
  },
  [NotificationType.RequirementQuoted]: {
    title: 'New quote',
    body: (who) => `${who ?? 'A business'} quoted on your requirement`,
  },
  [NotificationType.SecurityLogin]: {
    title: 'New sign-in',
    body: () => "Your account was just signed in to. If this wasn't you, reset your password.",
  },
  [NotificationType.SecurityPasswordChanged]: {
    title: 'Password changed',
    body: () => "Your password was changed. If this wasn't you, contact support.",
  },
  [NotificationType.BusinessVerified]: {
    title: 'Business verified',
    body: () => 'Your business now shows the Verified badge',
  },
  [NotificationType.BusinessVerificationRejected]: {
    title: 'Verification not approved',
    body: () => 'Your verification request was not approved. See the reason and try again.',
  },
  [NotificationType.ContentHidden]: {
    title: 'Content hidden',
    body: () => 'Something you posted was hidden for breaking our community guidelines',
  },
  [NotificationType.AccountWarned]: {
    title: 'Account warning',
    body: () => 'Content you posted was reported and reviewed. Please follow our guidelines.',
  },
  [NotificationType.PremiumRenewing]: {
    title: 'Premium renews soon',
    body: () => 'Your Supporters Premium renews in 7 days',
  },
  [NotificationType.PremiumRenewed]: {
    title: 'Premium renewed',
    body: () => 'Your Supporters Premium was renewed. Your invoice is in the Business Hub.',
  },
  [NotificationType.PremiumPaymentFailed]: {
    title: 'Premium payment failed',
    body: () => 'We could not renew Premium. It stays on for 7 days while we retry.',
  },
  [NotificationType.PremiumExpired]: {
    title: 'Premium ended',
    body: () => 'Your Premium has ended. Your content is safe. Renew to get the perks back.',
  },
  [NotificationType.ReferralPending]: {
    title: 'Referral pending',
    body: () =>
      'Your referral bought Premium. Your reward is credited after the 7-day refund window.',
  },
  [NotificationType.ReferralCredited]: {
    title: 'Referral reward credited',
    body: () => 'A referral reward was added to your wallet',
  },
  [NotificationType.ReferralIneligible]: {
    title: 'Referral not eligible',
    body: () => 'One of your referrals did not qualify for a reward. See the reason in Referrals.',
  },
  [NotificationType.WithdrawalApproved]: {
    title: 'Withdrawal approved',
    body: () => 'Your withdrawal was approved and is being paid out',
  },
  [NotificationType.WithdrawalPaid]: {
    title: 'Withdrawal paid',
    body: () => 'Your withdrawal was paid to your account',
  },
  [NotificationType.WithdrawalRejected]: {
    title: 'Withdrawal not approved',
    body: () => 'Your withdrawal was not approved and the amount is back in your wallet',
  },
  [NotificationType.WithdrawalFailed]: {
    title: 'Withdrawal failed',
    body: () => 'The payout could not be completed. The amount is back in your wallet.',
  },
  [NotificationType.SecurityPayoutDetailsChanged]: {
    title: 'Payout details changed',
    body: () =>
      "Your payout details were changed. Withdrawals are paused for 24 hours. If this wasn't you, contact support.",
  },
};

/** "Ravi", "Ravi and 12 others", or null when no person is behind the event. */
export function whoText(actor: Notification['actor'], actorCount: number): string | null {
  if (!actor) return null;
  if (actorCount <= 1) return actor.name;
  const others = actorCount - 1;
  return `${actor.name} and ${others} ${others === 1 ? 'other' : 'others'}`;
}

export function notificationText(item: Notification): { title: string; body: string } {
  const copy = COPY[item.type];
  return { title: copy.title, body: copy.body(whoText(item.actor, item.actorCount)) };
}

export const NOTIFICATIONS_PATH = '/notifications';

const BY_TYPE: Partial<Record<NotificationType, string>> = {
  [NotificationType.EnquiryNew]: '/business/enquiries',
  [NotificationType.EnquiryReplied]: '/enquiries',
  [NotificationType.FollowNew]: '/business/manage',
  [NotificationType.ReviewNew]: '/business/manage',
  [NotificationType.ContentHidden]: '/business/manage',
  [NotificationType.BusinessVerified]: '/business/verification',
  [NotificationType.BusinessVerificationRejected]: '/business/verification',
  [NotificationType.PremiumRenewing]: '/business/premium',
  [NotificationType.PremiumRenewed]: '/business/premium',
  [NotificationType.PremiumPaymentFailed]: '/business/premium',
  [NotificationType.PremiumExpired]: '/business/premium',
  [NotificationType.ReferralPending]: '/referral',
  [NotificationType.ReferralCredited]: '/referral',
  [NotificationType.ReferralIneligible]: '/referral',
  [NotificationType.SecurityPayoutDetailsChanged]: '/wallet/withdraw',
};

/**
 * Where a notification opens. Built only from a fixed map of in-app paths plus an id that
 * passes `uuid`, never from API text, so a malformed item can't open anything else.
 * Anything unrecognised opens the list itself.
 */
export function notificationHref(item: Notification): string {
  const fixed = BY_TYPE[item.type];
  if (fixed) return fixed;
  const { type, id } = item.target;
  const validId = uuid.safeParse(id).success;
  switch (type) {
    case NotificationTargetType.Account:
      return '/settings';
    case NotificationTargetType.Wallet:
      return '/wallet';
    case NotificationTargetType.Conversation:
      return validId ? `/messages/${id}` : '/messages';
    case NotificationTargetType.Post:
      return validId ? `/post/${id}` : NOTIFICATIONS_PATH;
    case NotificationTargetType.Requirement:
      return validId ? `/requirements/${id}` : '/requirements';
    default:
      return NOTIFICATIONS_PATH;
  }
}

export type TimeGroup = 'Today' | 'Yesterday' | 'Earlier';
const TIME_GROUPS: readonly TimeGroup[] = ['Today', 'Yesterday', 'Earlier'];

const startOfDay = (date: Date) =>
  new Date(date.getFullYear(), date.getMonth(), date.getDate()).getTime();

/** Local calendar day, so "Today" matches the reader's clock. */
export function timeGroup(iso: string, now: Date): TimeGroup {
  const days = Math.round((startOfDay(now) - startOfDay(new Date(iso))) / 86_400_000);
  if (days <= 0) return 'Today';
  return days === 1 ? 'Yesterday' : 'Earlier';
}

export function groupByTime(items: readonly Notification[], now: Date) {
  const groups = new Map<TimeGroup, Notification[]>();
  for (const item of items) {
    const group = timeGroup(item.updatedAt, now);
    groups.set(group, [...(groups.get(group) ?? []), item]);
  }
  return TIME_GROUPS.flatMap((group) => {
    const rows = groups.get(group);
    return rows ? [{ group, items: rows }] : [];
  });
}

export function relativeTime(iso: string, now: Date): string {
  const minutes = Math.max(0, Math.floor((now.getTime() - new Date(iso).getTime()) / 60_000));
  if (minutes < 1) return 'Just now';
  if (minutes < 60) return `${minutes}m ago`;
  const hours = Math.floor(minutes / 60);
  if (hours < 24) return `${hours}h ago`;
  const days = Math.floor(hours / 24);
  if (days < 7) return `${days}d ago`;
  return new Date(iso).toLocaleDateString('en-IN', { day: 'numeric', month: 'short' });
}

export const CATEGORY_TABS = [
  { value: undefined, label: 'All' },
  { value: 'business', label: 'Business' },
  { value: 'messages', label: 'Messages' },
  { value: 'enquiries', label: 'Enquiries' },
  { value: 'referrals', label: 'Referrals' },
  { value: 'subscription', label: 'Subscription' },
  { value: 'account', label: 'Account' },
] as const;
