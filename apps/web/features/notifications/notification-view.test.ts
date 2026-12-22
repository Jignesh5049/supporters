import { type Notification, NotificationType } from '@supporters/shared';
import { describe, expect, it } from 'vitest';
import {
  groupByTime,
  notificationHref,
  notificationText,
  relativeTime,
  timeGroup,
  whoText,
} from './notification-view';

const ID = '0190a1b2-c3d4-7e5f-8a9b-0c1d2e3f4a5b';

const item = (overrides: Partial<Notification> = {}): Notification => ({
  id: ID,
  type: NotificationType.MessageNew,
  category: 'messages',
  actor: { id: ID, name: 'Ravi' },
  actorCount: 1,
  target: { type: 'conversation', id: ID },
  readAt: null,
  createdAt: '2026-11-04T10:00:00.000Z',
  updatedAt: '2026-11-04T10:00:00.000Z',
  ...overrides,
});

describe('notification copy', () => {
  it('names the actor and counts the rest of a batch', () => {
    expect(whoText({ id: ID, name: 'Ravi' }, 1)).toBe('Ravi');
    expect(whoText({ id: ID, name: 'Ravi' }, 2)).toBe('Ravi and 1 other');
    expect(whoText({ id: ID, name: 'Ravi' }, 13)).toBe('Ravi and 12 others');
    expect(whoText(null, 1)).toBeNull();
  });

  it('reads for people and for system events', () => {
    expect(notificationText(item({ type: NotificationType.PostLiked, actorCount: 13 }))).toEqual({
      title: 'New likes',
      body: 'Ravi and 12 others liked your post',
    });
    expect(
      notificationText(item({ type: NotificationType.BusinessVerified, actor: null })).title,
    ).toBe('Business verified');
  });
});

describe('notificationHref', () => {
  it('opens in-app screens by type and target', () => {
    expect(notificationHref(item())).toBe(`/messages/${ID}`);
    expect(
      notificationHref(
        item({ type: NotificationType.PostLiked, target: { type: 'post', id: ID } }),
      ),
    ).toBe(`/post/${ID}`);
    expect(
      notificationHref(
        item({
          type: NotificationType.RequirementMatched,
          target: { type: 'requirement', id: ID },
        }),
      ),
    ).toBe(`/requirements/${ID}`);
    expect(
      notificationHref(
        item({ type: NotificationType.SecurityLogin, target: { type: 'account', id: null } }),
      ),
    ).toBe('/settings');
    expect(
      notificationHref(
        item({ type: NotificationType.WithdrawalPaid, target: { type: 'wallet', id: null } }),
      ),
    ).toBe('/wallet');
    expect(
      notificationHref(
        item({ type: NotificationType.EnquiryNew, target: { type: 'enquiry', id: ID } }),
      ),
    ).toBe('/business/enquiries');
  });

  it('never builds a path from an id that is not a uuid', () => {
    const withId = (type: Notification['target']['type'], id: string) =>
      notificationHref(item({ type: NotificationType.PostLiked, target: { type, id } }));
    expect(withId('conversation', '../../admin')).toBe('/messages');
    expect(withId('conversation', '//evil.example')).toBe('/messages');
    expect(withId('post', 'x?y')).toBe('/notifications');
    expect(withId('requirement', '..')).toBe('/requirements');
  });
});

describe('time groups', () => {
  const now = new Date(2026, 10, 4, 15, 0);

  it('groups by local calendar day', () => {
    expect(timeGroup(new Date(2026, 10, 4, 0, 5).toISOString(), now)).toBe('Today');
    expect(timeGroup(new Date(2026, 10, 3, 23, 59).toISOString(), now)).toBe('Yesterday');
    expect(timeGroup(new Date(2026, 10, 1, 12, 0).toISOString(), now)).toBe('Earlier');
  });

  it('keeps order and drops empty groups', () => {
    const today = item({ id: 'a', updatedAt: new Date(2026, 10, 4, 9).toISOString() });
    const old = item({ id: 'b', updatedAt: new Date(2026, 9, 1).toISOString() });
    expect(groupByTime([today, old], now).map((g) => g.group)).toEqual(['Today', 'Earlier']);
  });

  it('labels age', () => {
    const at = (ms: number) => new Date(now.getTime() - ms).toISOString();
    expect(relativeTime(at(10_000), now)).toBe('Just now');
    expect(relativeTime(at(5 * 60_000), now)).toBe('5m ago');
    expect(relativeTime(at(3 * 3_600_000), now)).toBe('3h ago');
    expect(relativeTime(at(2 * 86_400_000), now)).toBe('2d ago');
  });
});
