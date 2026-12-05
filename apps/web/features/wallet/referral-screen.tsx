'use client';

import { REFERRAL, type Referral } from '@supporters/shared';
import { Badge } from '@supporters/ui-web/components/badge';
import { Button } from '@supporters/ui-web/components/button';
import { Skeleton } from '@supporters/ui-web/components/skeleton';
import { useInfiniteQuery } from '@tanstack/react-query';
import {
  ArrowRight,
  Copy,
  Gem,
  Info,
  Link2,
  Share2,
  ShoppingCart,
  Star,
  Ticket,
  Users,
} from 'lucide-react';
import Link from 'next/link';
import { EmptyPanel } from '@/components/catalog/empty-panel';
import { ReferralIllustration } from '@/components/common/Illustrations';
import { notify } from '@/lib/notify';
import { errorMessage } from '@/lib/api/errors';
import { referralsQueryOptions } from './wallet-api';
import {
  REFERRAL_REASON_LABELS,
  REFERRAL_STATUS_LABELS,
  formatDate,
  formatRupees,
} from './wallet-format';

const STATUS_VARIANT = {
  pending: 'secondary',
  successful: 'default',
  ineligible: 'destructive',
  failed: 'outline',
} as const;

/** `/referral`: my code, what it has earned, and each referral with the reason for its status. */
export function ReferralScreen() {
  const query = useInfiniteQuery(referralsQueryOptions);

  if (query.isPending) {
    return (
      <div className="space-y-4" aria-busy="true">
        <Skeleton className="h-56 w-full rounded-3xl" />
        <div className="grid gap-4 sm:grid-cols-3">
          <Skeleton className="h-24 w-full rounded-2xl" />
          <Skeleton className="h-24 w-full rounded-2xl" />
          <Skeleton className="h-24 w-full rounded-2xl" />
        </div>
      </div>
    );
  }
  if (query.isError) {
    return (
      <p role="alert" className="text-body-sm text-destructive">
        {errorMessage(query.error)}
      </p>
    );
  }

  const [first] = query.data.pages;
  if (!first) return null;
  const { code, stats } = first;
  const referrals = query.data.pages.flatMap((page) => page.data);
  const origin = typeof window !== 'undefined' ? window.location.origin : '';
  const shareUrl = `${origin}/register?ref=${code}`;
  const shareText = `Join me on Supporters, the business network. Use my code ${code}: ${shareUrl}`;

  const handleCopy = async (text: string, done: string) => {
    try {
      await navigator.clipboard.writeText(text);
      notify(done, 'success');
    } catch {
      notify('Could not copy. Select the text and copy it yourself.', 'error');
    }
  };

  const handleShare = async () => {
    if (typeof navigator.share !== 'function') {
      await handleCopy(shareText, 'Invite message copied');
      return;
    }
    try {
      await navigator.share({ title: 'Join Supporters', text: shareText });
    } catch {
      // The user closed the share sheet.
    }
  };

  return (
    <div className="space-y-6">
      {/* Ice-blue Hero Banner with Embedded White Code Box */}
      <section
        aria-labelledby="referral-code-heading"
        className="relative overflow-hidden rounded-3xl border border-primary/10 bg-gradient-to-br from-[#EEF4FF] via-[#E4EEFF] to-[#D8E7FF] p-6 sm:p-8 shadow-xs"
      >
        <div className="relative z-10 flex flex-col lg:flex-row lg:items-center lg:justify-between gap-6">
          <div className="space-y-5 flex-1">
            <div className="space-y-1.5">
              <h1 className="text-2xl sm:text-3xl font-semibold tracking-tight text-foreground">
                Refer and earn
              </h1>
              <p className="text-sm text-muted-foreground">
                Invite a business to Supporters. When they buy Premium, you earn.
              </p>
            </div>

            <div className="rounded-2xl bg-card border border-border/80 p-4 sm:p-5 shadow-sm space-y-3 max-w-2xl">
              <div className="flex flex-wrap items-center justify-between gap-3">
                <div className="space-y-1.5">
                  <span
                    id="referral-code-heading"
                    className="inline-flex items-center gap-1.5 rounded-full bg-primary-soft px-2.5 py-0.5 text-xs font-medium text-primary"
                  >
                    <Ticket className="size-3" aria-hidden />
                    Your referral code
                  </span>
                  <div className="flex items-center gap-2">
                    <p
                      className="font-mono text-2xl sm:text-3xl font-semibold tracking-normal text-foreground tabular-nums"
                      aria-label={`Your referral code is ${code.split('').join(' ')}`}
                    >
                      {code}
                    </p>
                    <button
                      type="button"
                      onClick={() => void handleCopy(code, 'Code copied')}
                      aria-label="Copy referral code"
                      className="inline-flex size-8 items-center justify-center rounded-lg bg-muted text-muted-foreground hover:bg-primary-soft hover:text-primary transition-colors"
                    >
                      <Copy className="size-4" />
                    </button>
                  </div>
                </div>

                <div className="flex flex-wrap items-center gap-2">
                  <Button
                    type="button"
                    onClick={() => void handleShare()}
                    className="rounded-full px-5 shadow-xs"
                  >
                    <Share2 aria-hidden />
                    Share invite
                  </Button>
                  <Button
                    type="button"
                    variant="outline"
                    onClick={() => void handleCopy(shareUrl, 'Invite link copied')}
                    className="rounded-full bg-muted/70 border-border hover:bg-muted"
                  >
                    <Link2 aria-hidden />
                    Copy link
                  </Button>
                </div>
              </div>

              <p className="flex items-center gap-1.5 text-xs text-muted-foreground pt-1 border-t border-border/60">
                <Info className="size-3.5 shrink-0 text-muted-foreground" aria-hidden />
                <span>
                  Your friend enters the code when they sign up. It cannot be added to an account
                  later.
                </span>
              </p>
            </div>
          </div>

          <div className="hidden md:flex shrink-0 items-center justify-center">
            <ReferralIllustration />
          </div>
        </div>
      </section>

      {/* How you earn */}
      <section aria-labelledby="referral-rewards-heading" className="space-y-3">
        <h2 id="referral-rewards-heading" className="text-lg font-bold text-foreground">
          How you earn
        </h2>
        <ol className="grid gap-4 sm:grid-cols-3">
          <li className="flex items-center gap-3.5 rounded-2xl border border-border bg-card p-5 shadow-xs">
            <span className="flex size-11 shrink-0 items-center justify-center rounded-2xl bg-primary-soft text-primary">
              <ShoppingCart className="size-5" aria-hidden />
            </span>
            <div>
              <p className="text-xs font-medium text-muted-foreground">First successful referral</p>
              <p className="font-mono text-2xl font-semibold tabular-nums text-foreground">
                {formatRupees(REFERRAL.rewardsPaise[0])}
              </p>
            </div>
          </li>

          <li className="flex items-center gap-3.5 rounded-2xl border border-border bg-card p-5 shadow-xs">
            <span className="flex size-11 shrink-0 items-center justify-center rounded-2xl bg-muted text-muted-foreground">
              <Star className="size-5" aria-hidden />
            </span>
            <div>
              <p className="text-xs font-medium text-muted-foreground">
                Second successful referral
              </p>
              <p className="font-mono text-2xl font-semibold tabular-nums text-foreground">
                {formatRupees(REFERRAL.rewardsPaise[1])}
              </p>
            </div>
          </li>

          <li className="flex items-center gap-3.5 rounded-2xl border border-border bg-card p-5 shadow-xs">
            <span className="flex size-11 shrink-0 items-center justify-center rounded-2xl bg-success-soft text-success">
              <Gem className="size-5" aria-hidden />
            </span>
            <div>
              <p className="text-xs font-medium text-muted-foreground">Total earned</p>
              <p className="font-mono text-2xl font-semibold tabular-nums text-foreground">
                {formatRupees(stats.totalEarned.amountPaise)}
              </p>
              <p className="text-[11px] text-muted-foreground">
                {stats.remainingToCap.amountPaise > 0
                  ? `${formatRupees(stats.remainingToCap.amountPaise)} left of ${formatRupees(REFERRAL.lifetimeCapPaise)} limit`
                  : `Reached the ${formatRupees(REFERRAL.lifetimeCapPaise)} limit`}
              </p>
            </div>
          </li>
        </ol>
        <p className="text-xs text-muted-foreground">
          A referral is successful when your friend&apos;s business buys Premium and{' '}
          {REFERRAL.pendingDays} days pass without a refund. The reward then goes to your{' '}
          <Link href="/wallet" className="font-semibold text-primary hover:underline">
            wallet
          </Link>
          .
        </p>
      </section>

      {/* Your referrals */}
      <section aria-labelledby="referral-history-heading" className="space-y-3">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <h2 id="referral-history-heading" className="text-lg font-bold text-foreground">
            Your referrals
          </h2>
          <p className="inline-flex items-center gap-1.5 text-xs font-medium text-muted-foreground">
            <span>
              {stats.successful} successful · {stats.pending} pending · {stats.ineligible} not
              eligible
            </span>
            <ArrowRight className="size-3.5 text-primary" aria-hidden />
          </p>
        </div>
        {referrals.length === 0 ? (
          <EmptyPanel
            icon={Users}
            title="No referrals yet"
            description="Share your referral code and start earning rewards!"
          />
        ) : (
          <ul className="space-y-2.5">
            {referrals.map((referral) => (
              <ReferralRow key={referral.id} referral={referral} />
            ))}
          </ul>
        )}
        {query.hasNextPage && (
          <Button
            type="button"
            variant="outline"
            disabled={query.isFetchingNextPage}
            onClick={() => void query.fetchNextPage()}
          >
            {query.isFetchingNextPage ? 'Loading...' : 'Load more'}
          </Button>
        )}
      </section>
    </div>
  );
}

function ReferralRow({ referral }: { referral: Referral }) {
  return (
    <li className="flex flex-wrap items-start justify-between gap-3 rounded-2xl border border-border bg-card p-4 shadow-xs">
      <div className="space-y-1">
        <p className="text-body-sm font-bold text-foreground">{referral.referredName}</p>
        <p className="text-caption text-muted-foreground">
          {REFERRAL_REASON_LABELS[referral.reason]}
        </p>
        <p className="text-caption text-muted-foreground">
          Joined {formatDate(referral.createdAt)}
          {referral.status === 'pending' && referral.eligibleAt
            ? ` · decided after ${formatDate(referral.eligibleAt)}`
            : ''}
        </p>
      </div>
      <div className="space-y-1 text-right">
        <Badge variant={STATUS_VARIANT[referral.status]}>
          {REFERRAL_STATUS_LABELS[referral.status]}
        </Badge>
        {referral.reward && referral.reward.amountPaise > 0 && (
          <p className="text-body-sm font-bold text-foreground">
            +{formatRupees(referral.reward.amountPaise)}
          </p>
        )}
      </div>
    </li>
  );
}
