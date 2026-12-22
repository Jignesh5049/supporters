import {
  NotificationTargetType,
  NotificationType,
  type Notification,
  type NotificationCategory,
} from '@supporters/shared';
import { pathSegment, safeInternalPath } from '../../lib/push/safe-route';

/** Where a notification opens, or null when it has no safe in-app destination. */
export function notificationHref(target: Notification['target']): string | null {
  const id = target.id ? pathSegment(target.id) : null;
  let path: string | null = null;
  switch (target.type) {
    case NotificationTargetType.Conversation:
      path = id ? `/messages/${id}` : '/messages';
      break;
    // The enquiry inbox is the business owner's; buyers see replies in their thread list.
    case NotificationTargetType.Enquiry:
      path = '/hub/enquiries';
      break;
    case NotificationTargetType.Post:
      path = id ? `/post/${id}` : null;
      break;
    case NotificationTargetType.Requirement:
      path = id ? `/requirements/${id}` : '/requirements';
      break;
    case NotificationTargetType.Wallet:
      path = '/wallet';
      break;
    // The page slug is sent for business targets; without it (page gone) the owner hub is the fallback.
    case NotificationTargetType.Business:
      path = target.slug ? `/business/${pathSegment(target.slug)}` : '/hub';
      break;
    case NotificationTargetType.Account:
      path = '/settings';
      break;
  }
  return safeInternalPath(path);
}

function who(notification: Notification): string {
  const name = notification.actor?.name ?? 'Someone';
  const others = notification.actorCount - 1;
  return others > 0 ? `${name} and ${others} other${others === 1 ? '' : 's'}` : name;
}

/** The line shown for a notification; the API sends facts, the app words them. */
export function notificationText(n: Notification): { title: string; body: string } {
  switch (n.type) {
    case NotificationType.MessageNew:
      return { title: 'New message', body: `${who(n)} sent you a message` };
    case NotificationType.EnquiryNew:
      return { title: 'New enquiry', body: `${who(n)} sent an enquiry to your business` };
    case NotificationType.EnquiryReplied:
      return { title: 'Enquiry answered', body: 'A business replied to your enquiry' };
    case NotificationType.FollowNew:
      return { title: 'New follower', body: `${who(n)} started following you` };
    case NotificationType.PostLiked:
      return { title: 'Post liked', body: `${who(n)} liked your post` };
    case NotificationType.PostCommented:
      return { title: 'New comment', body: `${who(n)} commented on your post` };
    case NotificationType.CommentReplied:
      return { title: 'New reply', body: `${who(n)} replied to your comment` };
    case NotificationType.ReviewNew:
      return { title: 'New review', body: `${who(n)} reviewed your business` };
    case NotificationType.RequirementMatched:
      return { title: 'Buyer requirement', body: 'A new requirement matches your business' };
    case NotificationType.RequirementQuoted:
      return { title: 'New quote', body: `${who(n)} quoted on your requirement` };
    case NotificationType.SecurityLogin:
      return { title: 'New sign-in', body: 'Your account was signed in on a device' };
    case NotificationType.SecurityPasswordChanged:
      return { title: 'Password changed', body: 'Your password was changed' };
    case NotificationType.SecurityPayoutDetailsChanged:
      return { title: 'Payout details changed', body: 'Your payout details were updated' };
    case NotificationType.BusinessVerified:
      return { title: 'Business verified', body: 'Your business now has the verified badge' };
    case NotificationType.BusinessVerificationRejected:
      return { title: 'Verification not approved', body: 'Open your business to see why' };
    case NotificationType.ContentHidden:
      return { title: 'Content hidden', body: 'Moderation hid something you posted' };
    case NotificationType.AccountWarned:
      return { title: 'Account warning', body: 'Your account was warned about reported content' };
    case NotificationType.PremiumRenewing:
      return { title: 'Premium renews soon', body: 'Your Premium renews in 7 days' };
    case NotificationType.PremiumRenewed:
      return { title: 'Premium renewed', body: 'Your Premium subscription was renewed' };
    case NotificationType.PremiumPaymentFailed:
      return { title: 'Payment failed', body: 'Premium continues for a 7-day grace period' };
    case NotificationType.PremiumExpired:
      return { title: 'Premium expired', body: 'Your Premium subscription has ended' };
    case NotificationType.ReferralPending:
      return { title: 'Referral reward pending', body: 'A referred business bought Premium' };
    case NotificationType.ReferralCredited:
      return { title: 'Referral reward added', body: 'Your referral reward is in your wallet' };
    case NotificationType.ReferralIneligible:
      return { title: 'Referral not eligible', body: 'A referral did not qualify for a reward' };
    case NotificationType.WithdrawalApproved:
      return { title: 'Withdrawal approved', body: 'Your withdrawal was approved' };
    case NotificationType.WithdrawalPaid:
      return { title: 'Withdrawal paid', body: 'Your withdrawal was paid out' };
    case NotificationType.WithdrawalRejected:
      return { title: 'Withdrawal rejected', body: 'Your withdrawal was not approved' };
    case NotificationType.WithdrawalFailed:
      return { title: 'Withdrawal failed', body: 'The amount is back in your wallet' };
  }
}

export type DayGroup = 'Today' | 'Yesterday' | 'Earlier';

function startOfDay(date: Date): number {
  return new Date(date.getFullYear(), date.getMonth(), date.getDate()).getTime();
}

export function dayGroup(iso: string, now: Date = new Date()): DayGroup {
  const day = startOfDay(new Date(iso));
  const today = startOfDay(now);
  if (day >= today) return 'Today';
  const yesterday = new Date(today);
  yesterday.setDate(yesterday.getDate() - 1);
  return day >= yesterday.getTime() ? 'Yesterday' : 'Earlier';
}

export interface NotificationSection {
  group: DayGroup;
  items: Notification[];
}

/** Today, Yesterday and Earlier, in the order the API sent them inside each. */
export function groupByDay(items: Notification[], now: Date = new Date()): NotificationSection[] {
  const sections: NotificationSection[] = [];
  for (const group of ['Today', 'Yesterday', 'Earlier'] as const) {
    const inGroup = items.filter((item) => dayGroup(item.updatedAt, now) === group);
    if (inGroup.length > 0) sections.push({ group, items: inGroup });
  }
  return sections;
}

export const CATEGORY_LABELS: Record<NotificationCategory, string> = {
  messages: 'Messages',
  enquiries: 'Enquiries',
  business: 'Business',
  referrals: 'Referrals',
  subscription: 'Subscription',
  account: 'Account',
};

/** "5m", "3h", "2d" or a date. */
export function relativeTime(iso: string, now: Date = new Date()): string {
  const seconds = Math.max(0, Math.round((now.getTime() - new Date(iso).getTime()) / 1000));
  if (seconds < 60) return 'now';
  if (seconds < 3600) return `${Math.floor(seconds / 60)}m`;
  if (seconds < 86_400) return `${Math.floor(seconds / 3600)}h`;
  if (seconds < 7 * 86_400) return `${Math.floor(seconds / 86_400)}d`;
  return new Date(iso).toLocaleDateString();
}
