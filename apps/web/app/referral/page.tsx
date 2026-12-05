import type { Metadata } from 'next';
import { Suspense } from 'react';
import { PageSkeleton } from '@/components/catalog/page-skeleton';
import { requireSession } from '@/dal/session';
import { ReferralScreen } from '@/features/wallet/referral-screen';

export const metadata: Metadata = { title: 'Refer and earn', robots: { index: false } };

async function Referral() {
  await requireSession('/referral');
  return (
    <div className="mx-auto max-w-5xl space-y-6 pb-12">
      <ReferralScreen />
    </div>
  );
}

export default function ReferralPage() {
  return (
    <Suspense fallback={<PageSkeleton />}>
      <Referral />
    </Suspense>
  );
}
