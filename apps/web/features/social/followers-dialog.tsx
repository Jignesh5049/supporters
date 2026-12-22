'use client';

import { Button } from '@supporters/ui-web/components/button';
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from '@supporters/ui-web/components/dialog';
import { Skeleton } from '@supporters/ui-web/components/skeleton';
import { useInfiniteQuery } from '@tanstack/react-query';
import { Users } from 'lucide-react';
import { type ReactNode, useState } from 'react';
import { initials } from '@/lib/catalog/format';
import { socialApi } from './social-api';

interface FollowersDialogProps {
  businessId: string;
  businessName?: string;
  trigger: ReactNode;
}

const formatFollowedAt = (iso: string) =>
  new Date(iso).toLocaleDateString('en-IN', {
    day: 'numeric',
    month: 'short',
    year: 'numeric',
  });

export function FollowersDialog({ businessId, businessName, trigger }: FollowersDialogProps) {
  const [open, setOpen] = useState(false);

  const query = useInfiniteQuery({
    queryKey: ['followers', businessId],
    enabled: open,
    initialPageParam: undefined as string | undefined,
    queryFn: ({ pageParam }) => socialApi.followers(businessId, pageParam),
    getNextPageParam: (lastPage) => lastPage.nextCursor ?? undefined,
  });

  const followers = query.data?.pages.flatMap((page) => page.data) ?? [];

  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogTrigger asChild>{trigger}</DialogTrigger>
      <DialogContent className="sm:max-w-md rounded-2xl">
        <DialogHeader>
          <DialogTitle>Followers</DialogTitle>
          <DialogDescription>
            {businessName
              ? `People following ${businessName} on Supporters.`
              : 'People following this business page.'}
          </DialogDescription>
        </DialogHeader>

        {query.isPending ? (
          <div className="space-y-2 py-2">
            {[0, 1, 2].map((i) => (
              <div
                key={i}
                className="flex items-center gap-3 rounded-xl border border-border p-2.5"
              >
                <Skeleton className="size-9 rounded-full" />
                <div className="flex-1 space-y-1.5">
                  <Skeleton className="h-3.5 w-32" />
                  <Skeleton className="h-3 w-20" />
                </div>
              </div>
            ))}
          </div>
        ) : query.isError ? (
          <p className="py-4 text-body-sm text-destructive">Could not load followers right now.</p>
        ) : followers.length === 0 ? (
          <div className="flex flex-col items-center justify-center gap-2 py-8 text-center">
            <span className="flex size-10 items-center justify-center rounded-full bg-muted text-muted-foreground">
              <Users className="size-5" aria-hidden />
            </span>
            <p className="text-body-sm font-semibold text-foreground">No followers yet</p>
            <p className="text-caption text-muted-foreground">
              Followers will show here as buyers connect with this page.
            </p>
          </div>
        ) : (
          <div className="max-h-80 space-y-2 overflow-y-auto pr-1">
            <ul className="space-y-2">
              {followers.map(({ user, followedAt }) => (
                <li
                  key={user.id}
                  className="flex items-center justify-between gap-3 rounded-xl border border-border bg-card px-3 py-2.5"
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
                    {formatFollowedAt(followedAt)}
                  </span>
                </li>
              ))}
            </ul>
            {query.hasNextPage && (
              <Button
                type="button"
                variant="outline"
                size="sm"
                className="w-full"
                disabled={query.isFetchingNextPage}
                onClick={() => query.fetchNextPage()}
              >
                {query.isFetchingNextPage ? 'Loading...' : 'Load more'}
              </Button>
            )}
          </div>
        )}
      </DialogContent>
    </Dialog>
  );
}
