import { myVerificationSchema } from '@supporters/shared';
import { BadgeCheck } from 'lucide-react';
import type { Metadata } from 'next';
import { Suspense } from 'react';
import { PageSkeleton } from '@/components/catalog/page-skeleton';
import { apiGet } from '@/dal/api-fetch';
import { requireMyBusiness } from '@/dal/my-business';
import { HubHeader } from '@/features/business/hub-header';
import { toHubBusiness } from '@/features/business/hub-mappers';
import { VerificationRequest } from '@/features/business/verification-request';

export const metadata: Metadata = { title: 'Verification', robots: { index: false } };

async function Verification() {
  const business = await requireMyBusiness('/business/verification');
  const verification = (await apiGet('/v1/me/business/verification', myVerificationSchema, {
    withSession: true,
  })) ?? { status: business.verificationStatus, request: null };
  return (
    <div className="space-y-6 pb-12">
      <HubHeader business={toHubBusiness(business)} />
      <section className="space-y-5 rounded-3xl border border-border bg-card p-6 shadow-xs">
        <div className="flex items-center gap-3.5 border-b border-border/70 pb-4">
          <span className="flex size-10 shrink-0 items-center justify-center rounded-2xl bg-primary-soft text-primary">
            <BadgeCheck className="size-5" aria-hidden />
          </span>
          <div>
            <h1 className="text-xl font-semibold tracking-tight text-foreground">Verification</h1>
            <p className="text-sm text-muted-foreground">
              The Verified badge tells buyers we checked your registration. Only verified businesses
              can quote on buyer requirements.
            </p>
          </div>
        </div>
        <VerificationRequest initial={verification} />
      </section>
    </div>
  );
}

export default function BusinessVerificationPage() {
  return (
    <Suspense fallback={<PageSkeleton />}>
      <Verification />
    </Suspense>
  );
}
