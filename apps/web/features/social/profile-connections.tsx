'use client';

import type { FollowingItem, Page } from '@supporters/shared';
import { Button } from '@supporters/ui-web/components/button';
import { Skeleton } from '@supporters/ui-web/components/skeleton';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@supporters/ui-web/components/tabs';
import { useInfiniteQuery } from '@tanstack/react-query';
import { Users } from 'lucide-react';
import Link from 'next/link';
import { useState } from 'react';
import { BusinessLogo } from '@/components/catalog/business-logo';
import { initials } from '@/lib/catalog/format';
import { socialApi } from './social-api';

interface ProfileConnectionsProps {
  initialFollowing: Page<FollowingItem>;
  myBusiness: {
    id: string;
    name: string;
    followerCount: number;
  } | null;
}

const formatDate = (iso: string) =>
  new Date(iso).toLocaleDateString('en-IN', {
    day: 'numeric',
    month: 'short',
    year: 'numeric',
  });

export function ProfileConnections({ initialFollowing, myBusiness }: ProfileConnectionsProps) {
  const [tab, setTab] = useState<'following' | 'followers'>('following');

  const followingQuery = useInfiniteQuery({
    queryKey: ['me', 'following'],
    initialData: { pages: [initialFollowing], pageParams: [undefined] },
    initialPageParam: undefined as string | undefined,
    queryFn: ({ pageParam }) => socialApi.following(pageParam),
    getNextPageParam: (lastPage) => lastPage.nextCursor ?? undefined,
  });

  const followersQuery = useInfiniteQuery({
    queryKey: ['followers', myBusiness?.id],
    enabled: myBusiness !== null && tab === 'followers',
    initialPageParam: undefined as string | undefined,
    queryFn: ({ pageParam }) => socialApi.followers(myBusiness!.id, pageParam),
    getNextPageParam: (lastPage) => lastPage.nextCursor ?? undefined,
  });

  const following = followingQuery.data?.pages.flatMap((page) => page.data) ?? [];
  const followers = followersQuery.data?.pages.flatMap((page) => page.data) ?? [];

  return (
    <section aria-labelledby="connections-heading" className="space-y-3">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <h2
          id="connections-heading"
          className="flex items-center gap-2 text-body font-bold text-foreground"
        >
          <Users className="size-4" aria-hidden />
          Network
        </h2>
      </div>

      <Tabs
        value={tab}
        onValueChange={(value) => setTab(value as 'following' | 'followers')}
        className="space-y-3"
      >
        <TabsList>
          <TabsTrigger value="following">
            Following ({following.length}
            {followingQuery.hasNextPage ? '+' : ''})
          </TabsTrigger>
          {myBusiness && (
            <TabsTrigger value="followers">
              Followers ({myBusiness.followerCount.toLocaleString('en-IN')})
            </TabsTrigger>
          )}
        </TabsList>

        <TabsContent value="following" className="space-y-3">
          {following.length === 0 ? (
            <p className="text-body-sm text-muted-foreground">
              You are not following any business yet.{' '}
              <Link href="/discover" className="font-semibold text-primary underline">
                Discover businesses
              </Link>
            </p>
          ) : (
            <ul className="grid gap-2 sm:grid-cols-2">
              {following.map(({ business: followed }) => (
                <li key={followed.id}>
                  <Link
                    href={`/business/${followed.slug}`}
                    className="flex items-center gap-3 rounded-xl border border-border bg-card p-3 hover:bg-muted transition-colors"
                  >
                    <BusinessLogo name={followed.name} url={followed.logo?.url} />
                    <span className="min-w-0">
                      <span className="block truncate text-body-sm font-semibold text-foreground">
                        {followed.name}
                      </span>
                      <span className="block truncate text-caption text-muted-foreground">
                        {followed.city.name}
                      </span>
                    </span>
                  </Link>
                </li>
              ))}
            </ul>
          )}

          {followingQuery.hasNextPage && (
            <Button
              type="button"
              variant="outline"
              size="sm"
              disabled={followingQuery.isFetchingNextPage}
              onClick={() => followingQuery.fetchNextPage()}
            >
              {followingQuery.isFetchingNextPage ? 'Loading...' : 'Load more'}
            </Button>
          )}
        </TabsContent>

        {myBusiness && (
          <TabsContent value="followers" className="space-y-3">
            {followersQuery.isPending ? (
              <div className="grid gap-2 sm:grid-cols-2">
                {[0, 1].map((i) => (
                  <Skeleton key={i} className="h-14 rounded-xl" />
                ))}
              </div>
            ) : followers.length === 0 ? (
              <p className="text-body-sm text-muted-foreground">
                No followers on {myBusiness.name} yet.
              </p>
            ) : (
              <ul className="grid gap-2 sm:grid-cols-2">
                {followers.map(({ user, followedAt }) => (
                  <li
                    key={user.id}
                    className="flex items-center justify-between gap-3 rounded-xl border border-border bg-card p-3"
                  >
                    <div className="flex min-w-0 items-center gap-3">
                      <span
                        aria-hidden
                        className="flex size-9 shrink-0 items-center justify-center rounded-full bg-primary-soft text-xs font-bold text-primary"
                      >
                        {initials(user.name)}
                      </span>
                      <span className="truncate text-body-sm font-semibold text-foreground">
                        {user.name}
                      </span>
                    </div>
                    <span className="shrink-0 text-caption text-muted-foreground">
                      {formatDate(followedAt)}
                    </span>
                  </li>
                ))}
              </ul>
            )}

            {followersQuery.hasNextPage && (
              <Button
                type="button"
                variant="outline"
                size="sm"
                disabled={followersQuery.isFetchingNextPage}
                onClick={() => followersQuery.fetchNextPage()}
              >
                {followersQuery.isFetchingNextPage ? 'Loading...' : 'Load more'}
              </Button>
            )}
          </TabsContent>
        )}
      </Tabs>
    </section>
  );
}
