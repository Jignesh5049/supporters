import {
  NotificationCategory,
  NotificationTargetType,
  NotificationType,
  type Notification,
} from '@supporters/shared';
import { dayGroup, groupByDay, notificationHref, notificationText, relativeTime } from './present';

const ID = '0190a3b0-0000-7000-8000-000000000001';

function make(overrides: Partial<Notification> = {}): Notification {
  return {
    id: ID,
    type: NotificationType.MessageNew,
    category: NotificationCategory.Messages,
    actor: { id: ID, name: 'Ravi' },
    actorCount: 1,
    target: { type: NotificationTargetType.Conversation, id: ID },
    readAt: null,
    createdAt: '2026-12-03T10:00:00.000Z',
    updatedAt: '2026-12-03T10:00:00.000Z',
    ...overrides,
  };
}

describe('notificationHref', () => {
  it('opens each target in the app', () => {
    expect(notificationHref({ type: NotificationTargetType.Conversation, id: ID })).toBe(
      `/messages/${ID}`,
    );
    expect(notificationHref({ type: NotificationTargetType.Post, id: ID })).toBe(`/post/${ID}`);
    expect(notificationHref({ type: NotificationTargetType.Requirement, id: ID })).toBe(
      `/requirements/${ID}`,
    );
    expect(notificationHref({ type: NotificationTargetType.Wallet, id: null })).toBe('/wallet');
    expect(notificationHref({ type: NotificationTargetType.Account, id: null })).toBe('/settings');
    expect(notificationHref({ type: NotificationTargetType.Enquiry, id: ID })).toBe(
      '/hub/enquiries',
    );
  });

  it('opens a business by slug, or the owner hub without one', () => {
    expect(
      notificationHref({ type: NotificationTargetType.Business, id: ID, slug: 'asha-traders' }),
    ).toBe('/business/asha-traders');
    expect(notificationHref({ type: NotificationTargetType.Business, id: ID })).toBe('/hub');
  });

  it('has no destination for a post without an id', () => {
    expect(notificationHref({ type: NotificationTargetType.Post, id: null })).toBeNull();
  });
});

describe('notificationText', () => {
  it('names the actor and counts batched people', () => {
    expect(notificationText(make({ type: NotificationType.PostLiked })).body).toBe(
      'Ravi liked your post',
    );
    expect(notificationText(make({ type: NotificationType.PostLiked, actorCount: 13 })).body).toBe(
      'Ravi and 12 others liked your post',
    );
    expect(notificationText(make({ type: NotificationType.FollowNew, actor: null })).body).toBe(
      'Someone started following you',
    );
  });
});

describe('grouping', () => {
  const now = new Date(2026, 11, 3, 12, 0, 0);
  it('puts items under Today, Yesterday and Earlier', () => {
    expect(dayGroup(new Date(2026, 11, 3, 1).toISOString(), now)).toBe('Today');
    expect(dayGroup(new Date(2026, 11, 2, 23).toISOString(), now)).toBe('Yesterday');
    expect(dayGroup(new Date(2026, 10, 20).toISOString(), now)).toBe('Earlier');
  });

  it('keeps API order inside a group and skips empty groups', () => {
    const a = make({ id: 'a', updatedAt: new Date(2026, 11, 3, 9).toISOString() });
    const b = make({ id: 'b', updatedAt: new Date(2026, 11, 3, 8).toISOString() });
    const c = make({ id: 'c', updatedAt: new Date(2026, 10, 1).toISOString() });
    const sections = groupByDay([a, b, c], now);
    expect(sections.map((s) => s.group)).toEqual(['Today', 'Earlier']);
    expect(sections[0]?.items.map((n) => n.id)).toEqual(['a', 'b']);
  });
});

describe('relativeTime', () => {
  it('is short', () => {
    const now = new Date('2026-12-03T12:00:00.000Z');
    expect(relativeTime('2026-12-03T11:59:40.000Z', now)).toBe('now');
    expect(relativeTime('2026-12-03T11:55:00.000Z', now)).toBe('5m');
    expect(relativeTime('2026-12-03T09:00:00.000Z', now)).toBe('3h');
    expect(relativeTime('2026-12-01T12:00:00.000Z', now)).toBe('2d');
  });
});
