import type { NotificationsPage } from '@supporters/shared';
import { QueryClient } from '@tanstack/react-query';
import { describe, expect, it } from 'vitest';
import {
  applyNotificationEvent,
  bindNotificationsToCache,
  markReadInCache,
} from './notification-cache';
import { notificationKeys } from './notifications-api';

const id = (n: number) => `0190a1b2-c3d4-7e5f-8a9b-${String(n).padStart(12, '0')}`;
const row = (n: number, readAt: string | null = null) => ({
  id: id(n),
  type: 'post.liked' as const,
  category: 'business' as const,
  actor: null,
  actorCount: 1,
  target: { type: 'post' as const, id: id(99) },
  readAt,
  createdAt: '2026-11-04T10:00:00.000Z',
  updatedAt: '2026-11-04T10:00:00.000Z',
});

function seeded() {
  const client = new QueryClient();
  const page: NotificationsPage = {
    data: [row(1), row(2), row(3, '2026-11-04T11:00:00.000Z')],
    nextCursor: null,
    unreadCount: 2,
  };
  client.setQueryData(notificationKeys.list(), { pages: [page], pageParams: [undefined] });
  client.setQueryData(notificationKeys.unread, 2);
  return client;
}

const readFlags = (client: QueryClient) =>
  client
    .getQueryData<{ pages: NotificationsPage[] }>(notificationKeys.list())!
    .pages[0]!.data.map((n) => n.readAt !== null);

describe('notification cache', () => {
  it('marks single rows read and lowers the badge', () => {
    const client = seeded();
    markReadInCache(client, { ids: [id(1)] });
    expect(readFlags(client)).toEqual([true, false, true]);
    expect(client.getQueryData(notificationKeys.unread)).toBe(1);
  });

  it('marks everything read and clears the badge', () => {
    const client = seeded();
    markReadInCache(client, { all: true });
    expect(readFlags(client)).toEqual([true, true, true]);
    expect(client.getQueryData(notificationKeys.unread)).toBe(0);
  });

  it('does not lower the badge for rows that were already read', () => {
    const client = seeded();
    markReadInCache(client, { ids: [id(3)] });
    expect(client.getQueryData(notificationKeys.unread)).toBe(2);
  });

  it('takes the badge from a realtime event and refreshes lists', () => {
    const client = seeded();
    applyNotificationEvent(client, { notificationId: id(4), unreadCount: 7 });
    expect(client.getQueryData(notificationKeys.unread)).toBe(7);
    expect(client.getQueryState(notificationKeys.list())?.isInvalidated).toBe(true);
  });

  it('binds the socket events and unbinds them', () => {
    const client = seeded();
    const listeners = new Map<string, (arg?: unknown) => void>();
    const source = {
      on: (event: string, listener: (arg?: unknown) => void) => {
        listeners.set(event, listener);
        return () => listeners.delete(event);
      },
    } as Parameters<typeof bindNotificationsToCache>[0];
    const unbind = bindNotificationsToCache(source, client);
    listeners.get('notification')?.({ notificationId: id(5), unreadCount: 9 });
    expect(client.getQueryData(notificationKeys.unread)).toBe(9);
    unbind();
    expect(listeners.size).toBe(0);
  });
});
