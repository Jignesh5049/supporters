'use client';

import type { Notification, NotificationCategory } from '@supporters/shared';
import { Button } from '@supporters/ui-web/components/button';
import { Skeleton } from '@supporters/ui-web/components/skeleton';
import { toast } from '@supporters/ui-web/components/sonner';
import { Bell, CheckCheck, ChevronRight } from 'lucide-react';
import Link from 'next/link';
import { useState } from 'react';
import { EmptyPanel } from '@/components/catalog/empty-panel';
import { errorMessage } from '@/lib/api/errors';
import {
  CATEGORY_TABS,
  groupByTime,
  notificationHref,
  notificationText,
  relativeTime,
} from './notification-view';
import { useMarkRead, useNotifications, useUnreadNotifications } from './use-notifications';

/** `/notifications`: the signed-in user's feed, grouped by day, with read state and deep links. */
export function NotificationsScreen() {
  const [category, setCategory] = useState<NotificationCategory | undefined>(undefined);
  const query = useNotifications(category);
  const unread = useUnreadNotifications();
  const markRead = useMarkRead();
  // Read once per render pass of fresh data; relative labels refresh whenever the list does.
  const [now] = useState(() => new Date());

  const items = query.data?.pages.flatMap((page) => page.data) ?? [];

  const markAll = () =>
    markRead.mutate(
      { all: true },
      {
        onSuccess: () => toast.success('All notifications marked as read'),
        onError: (error) => toast.error(errorMessage(error)),
      },
    );

  return (
    <div className="mx-auto max-w-3xl space-y-5 pb-12">
      <header className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-title font-bold text-foreground">Notifications</h1>
          <p className="text-body-sm text-muted-foreground" aria-live="polite">
            {unread > 0 ? `${unread} unread` : 'You are all caught up'}
          </p>
        </div>
        {unread > 0 && (
          <Button
            type="button"
            variant="outline"
            size="sm"
            disabled={markRead.isPending}
            onClick={markAll}
          >
            <CheckCheck aria-hidden />
            Mark all as read
          </Button>
        )}
      </header>

      <div
        className="flex gap-1.5 overflow-x-auto pb-1"
        role="group"
        aria-label="Filter by category"
      >
        {CATEGORY_TABS.map((tab) => (
          <Button
            key={tab.label}
            type="button"
            size="sm"
            variant={category === tab.value ? 'default' : 'secondary'}
            aria-pressed={category === tab.value}
            onClick={() => setCategory(tab.value)}
          >
            {tab.label}
          </Button>
        ))}
      </div>

      {query.isPending ? (
        <div className="space-y-2" aria-busy="true">
          <Skeleton className="h-20 w-full" />
          <Skeleton className="h-20 w-full" />
          <Skeleton className="h-20 w-full" />
        </div>
      ) : query.isError ? (
        <div role="alert" className="space-y-3 text-body-sm text-destructive">
          <p>{errorMessage(query.error)}</p>
          <Button type="button" variant="outline" size="sm" onClick={() => void query.refetch()}>
            Try again
          </Button>
        </div>
      ) : items.length === 0 ? (
        <EmptyPanel
          icon={Bell}
          title="No notifications here"
          description="Enquiries, messages, referrals and account alerts will show up as they happen."
        />
      ) : (
        <div className="space-y-6">
          {groupByTime(items, now).map(({ group, items: rows }) => (
            <section key={group} aria-label={group} className="space-y-2">
              <h2 className="px-1 text-caption font-bold uppercase text-muted-foreground">
                {group}
              </h2>
              <ul className="space-y-2">
                {rows.map((item) => (
                  <NotificationRow
                    key={item.id}
                    item={item}
                    now={now}
                    onOpen={() => {
                      if (!item.readAt) markRead.mutate({ ids: [item.id] });
                    }}
                  />
                ))}
              </ul>
            </section>
          ))}
          {query.hasNextPage && (
            <div className="flex justify-center">
              <Button
                type="button"
                variant="outline"
                disabled={query.isFetchingNextPage}
                onClick={() => void query.fetchNextPage()}
              >
                {query.isFetchingNextPage ? 'Loading...' : 'Load more'}
              </Button>
            </div>
          )}
        </div>
      )}
    </div>
  );
}

function NotificationRow({
  item,
  now,
  onOpen,
}: {
  item: Notification;
  now: Date;
  onOpen: () => void;
}) {
  const { title, body } = notificationText(item);
  const isUnread = item.readAt === null;
  return (
    <li>
      <Link
        href={notificationHref(item)}
        onClick={onOpen}
        className={`flex items-start gap-3 rounded-2xl border p-4 transition-colors ${
          isUnread ? 'border-primary/30 bg-primary/5' : 'border-border bg-card hover:bg-muted'
        }`}
      >
        <span
          aria-hidden
          className={`mt-1.5 size-2 shrink-0 rounded-full ${isUnread ? 'bg-primary' : 'bg-transparent'}`}
        />
        <div className="min-w-0 flex-1 space-y-0.5">
          <div className="flex items-baseline justify-between gap-2">
            <p className="text-body-sm font-bold text-foreground">
              {title}
              {isUnread && <span className="sr-only"> (unread)</span>}
            </p>
            <time dateTime={item.updatedAt} className="shrink-0 text-caption text-muted-foreground">
              {relativeTime(item.updatedAt, now)}
            </time>
          </div>
          <p className="text-body-sm text-muted-foreground">{body}</p>
        </div>
        <ChevronRight className="size-4 shrink-0 self-center text-muted-foreground" aria-hidden />
      </Link>
    </li>
  );
}
