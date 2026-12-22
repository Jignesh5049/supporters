'use client';

import type { LedgerEntry, Withdrawal } from '@supporters/shared';
import { Badge } from '@supporters/ui-web/components/badge';
import { Button } from '@supporters/ui-web/components/button';
import { Skeleton } from '@supporters/ui-web/components/skeleton';
import { useInfiniteQuery, useQuery } from '@tanstack/react-query';
import {
  ArrowDownLeft,
  ArrowUpRight,
  CalendarClock,
  Info,
  Receipt,
  TrendingUp,
  Wallet,
  Zap,
} from 'lucide-react';
import Link from 'next/link';
import { EmptyPanel } from '@/components/catalog/empty-panel';
import { WalletIllustration } from '@/components/common/Illustrations';
import { errorMessage } from '@/lib/api/errors';
import { ledgerQueryOptions, walletQueryOptions, withdrawalsQueryOptions } from './wallet-api';
import {
  WITHDRAWAL_STATUS_LABELS,
  formatDate,
  formatDateTime,
  formatRupees,
} from './wallet-format';

const WITHDRAWAL_VARIANT = {
  pending: 'secondary',
  processing: 'secondary',
  completed: 'default',
  rejected: 'destructive',
  failed: 'destructive',
} as const;

/** `/wallet`: the balance, withdrawals and the ledger (backend spec: balance is SUM of the ledger). */
export function WalletScreen() {
  const wallet = useQuery(walletQueryOptions);
  const withdrawals = useInfiniteQuery(withdrawalsQueryOptions);
  const ledger = useInfiniteQuery(ledgerQueryOptions);

  if (wallet.isPending) {
    return (
      <div className="space-y-4" aria-busy="true">
        <Skeleton className="h-52 w-full rounded-3xl" />
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
          <Skeleton className="h-28 w-full rounded-2xl" />
          <Skeleton className="h-28 w-full rounded-2xl" />
        </div>
      </div>
    );
  }
  if (wallet.isError) {
    return (
      <p role="alert" className="text-body-sm text-destructive">
        {errorMessage(wallet.error)}
      </p>
    );
  }

  const { balance, reserved, lifetimeEarned, minWithdrawal } = wallet.data;
  const withdrawalRows = withdrawals.data?.pages.flatMap((page) => page.data) ?? [];
  const entries = ledger.data?.pages.flatMap((page) => page.data) ?? [];
  const canWithdraw = balance.amountPaise >= minWithdrawal.amountPaise;

  return (
    <div className="space-y-6">
      {/* Vivid Royal-Blue Balance Hero */}
      <section
        aria-labelledby="wallet-balance-heading"
        className="relative overflow-hidden rounded-3xl bg-gradient-to-r from-[#1D4ED8] via-[#2563EB] to-[#3B82F6] p-6 sm:p-8 text-white shadow-sm"
      >
        <div className="relative z-10 flex flex-col md:flex-row md:items-center md:justify-between gap-6">
          <div className="space-y-4">
            <div className="flex items-center gap-2 text-xs font-medium text-blue-100">
              <Wallet className="size-4" aria-hidden />
              <h2 id="wallet-balance-heading">Available to withdraw</h2>
            </div>

            <p className="font-mono text-4xl sm:text-5xl font-semibold tabular-nums tracking-tight">
              {formatRupees(balance.amountPaise)}
            </p>

            <div className="flex flex-wrap items-center gap-3 pt-1">
              <Button
                asChild
                className="rounded-full bg-white text-primary hover:bg-blue-50 font-bold shadow-sm px-5 h-10"
              >
                <Link href="/wallet/withdraw">
                  <Zap className="size-4" aria-hidden />
                  Withdraw Money
                </Link>
              </Button>
              <a
                href="#withdrawals-heading"
                className="inline-flex items-center justify-center rounded-full bg-white/15 hover:bg-white/25 px-5 h-10 text-sm font-semibold text-white backdrop-blur-xs transition-colors"
              >
                View History
              </a>
            </div>

            <p className="flex flex-wrap items-center gap-1.5 text-xs text-blue-100">
              <Info className="size-3.5 shrink-0" aria-hidden />
              <span>
                Minimum withdrawal: {formatRupees(minWithdrawal.amountPaise)}
                {!canWithdraw ? ' · ' : ''}
              </span>
              <Link
                href="/referral"
                className="font-semibold text-white underline underline-offset-2"
              >
                Earn more with referrals
              </Link>
            </p>
          </div>

          <div className="hidden sm:flex shrink-0 items-center justify-center">
            <WalletIllustration />
          </div>
        </div>
      </section>

      {/* 2-Column Stat Cards */}
      <dl className="grid grid-cols-1 gap-4 sm:grid-cols-2">
        <div className="rounded-2xl border border-border bg-card p-5 shadow-xs flex items-center gap-3.5">
          <span className="flex size-11 shrink-0 items-center justify-center rounded-2xl bg-primary-soft text-primary">
            <TrendingUp className="size-5" aria-hidden />
          </span>
          <div>
            <dt className="text-xs font-medium text-muted-foreground">Total Earned</dt>
            <dd className="font-mono text-2xl font-semibold tabular-nums text-foreground">
              {formatRupees(lifetimeEarned.amountPaise)}
            </dd>
          </div>
        </div>

        <div className="rounded-2xl border border-border bg-card p-5 shadow-xs flex items-center gap-3.5">
          <span className="flex size-11 shrink-0 items-center justify-center rounded-2xl bg-muted text-muted-foreground">
            <CalendarClock className="size-5" aria-hidden />
          </span>
          <div>
            <dt className="text-xs font-medium text-muted-foreground">Pending Withdrawal</dt>
            <dd className="font-mono text-2xl font-semibold tabular-nums text-foreground">
              {formatRupees(reserved.amountPaise)}
            </dd>
          </div>
        </div>
      </dl>

      {/* Withdrawal History */}
      <section aria-labelledby="withdrawals-heading" className="space-y-3">
        <h2 id="withdrawals-heading" className="text-lg font-bold text-foreground">
          Withdrawal History
        </h2>
        {withdrawals.isError ? (
          <p role="alert" className="text-body-sm text-destructive">
            {errorMessage(withdrawals.error)}
          </p>
        ) : withdrawalRows.length === 0 ? (
          <EmptyPanel
            icon={Receipt}
            title="No withdrawal history yet"
            description={
              withdrawals.isPending
                ? 'Loading your withdrawal history...'
                : "Once you withdraw your earnings, they'll appear here."
            }
          />
        ) : (
          <ul className="space-y-2.5">
            {withdrawalRows.map((withdrawal) => (
              <WithdrawalRow key={withdrawal.id} withdrawal={withdrawal} />
            ))}
          </ul>
        )}
        {withdrawals.hasNextPage && (
          <Button
            type="button"
            variant="outline"
            disabled={withdrawals.isFetchingNextPage}
            onClick={() => void withdrawals.fetchNextPage()}
          >
            {withdrawals.isFetchingNextPage ? 'Loading...' : 'Load more'}
          </Button>
        )}
      </section>

      {/* Ledger History */}
      <section aria-labelledby="ledger-heading" className="space-y-3">
        <h2 id="ledger-heading" className="text-lg font-bold text-foreground">
          Transaction History
        </h2>
        {ledger.isError ? (
          <p role="alert" className="text-body-sm text-destructive">
            {errorMessage(ledger.error)}
          </p>
        ) : entries.length === 0 && !ledger.isPending ? (
          <EmptyPanel
            icon={Receipt}
            title="Nothing here yet"
            description="Referral rewards and withdrawals show up here."
          />
        ) : (
          <ul className="divide-y divide-border rounded-3xl border border-border bg-card shadow-xs">
            {entries.map((entry) => (
              <LedgerRow key={entry.id} entry={entry} />
            ))}
          </ul>
        )}
        {ledger.hasNextPage && (
          <Button
            type="button"
            variant="outline"
            disabled={ledger.isFetchingNextPage}
            onClick={() => void ledger.fetchNextPage()}
          >
            {ledger.isFetchingNextPage ? 'Loading...' : 'Load more'}
          </Button>
        )}
      </section>
    </div>
  );
}

function WithdrawalRow({ withdrawal }: { withdrawal: Withdrawal }) {
  return (
    <li className="flex flex-wrap items-start justify-between gap-3 rounded-2xl border border-border bg-card p-4 shadow-xs">
      <div className="space-y-1">
        <p className="text-body-sm font-bold text-foreground">
          {formatRupees(withdrawal.amount.amountPaise)} to{' '}
          {withdrawal.method === 'upi' ? 'UPI' : 'bank account'}{' '}
          <span className="font-mono">{withdrawal.maskedDestination}</span>
        </p>
        <p className="text-caption text-muted-foreground">
          Requested {formatDateTime(withdrawal.createdAt)}
          {withdrawal.completedAt ? ` · paid ${formatDate(withdrawal.completedAt)}` : ''}
        </p>
        {withdrawal.reason && <p className="text-caption text-foreground">{withdrawal.reason}</p>}
      </div>
      <Badge variant={WITHDRAWAL_VARIANT[withdrawal.status]}>
        {WITHDRAWAL_STATUS_LABELS[withdrawal.status]}
      </Badge>
    </li>
  );
}

function LedgerRow({ entry }: { entry: LedgerEntry }) {
  const isCredit = entry.amount.amountPaise > 0;
  const Icon = isCredit ? ArrowDownLeft : ArrowUpRight;
  return (
    <li className="flex items-center justify-between gap-4 p-4">
      <div className="flex items-center gap-3">
        <span
          className={`flex size-10 shrink-0 items-center justify-center rounded-2xl ${isCredit ? 'bg-success-soft text-success' : 'bg-muted text-foreground'}`}
        >
          <Icon className="size-5" aria-hidden />
        </span>
        <div>
          <p className="text-body-sm font-bold text-foreground">{entry.description}</p>
          <p className="text-caption text-muted-foreground">{formatDateTime(entry.createdAt)}</p>
        </div>
      </div>
      <p
        className={`font-mono text-body font-semibold tabular-nums ${isCredit ? 'text-success' : 'text-foreground'}`}
      >
        <span className="sr-only">{isCredit ? 'Credit ' : 'Debit '}</span>
        {isCredit ? '+' : '−'}
        {formatRupees(Math.abs(entry.amount.amountPaise))}
      </p>
    </li>
  );
}
