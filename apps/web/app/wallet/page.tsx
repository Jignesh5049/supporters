import type { Metadata } from 'next';
import { Suspense } from 'react';
import { PageSkeleton } from '@/components/catalog/page-skeleton';
import { requireSession } from '@/dal/session';
import { WalletScreen } from '@/features/wallet/wallet-screen';

export const metadata: Metadata = { title: 'Wallet', robots: { index: false } };

async function Wallet() {
  await requireSession('/wallet');
  return (
    <div className="mx-auto max-w-5xl space-y-6 pb-12">
      <header className="space-y-1">
        <h1 className="text-2xl font-semibold tracking-tight text-foreground">Wallet</h1>
        <p className="text-sm text-muted-foreground">
          Manage your earnings, track your balance and withdraw your money.
        </p>
      </header>
      <WalletScreen />
    </div>
  );
}

export default function WalletPage() {
  return (
    <Suspense fallback={<PageSkeleton />}>
      <Wallet />
    </Suspense>
  );
}
