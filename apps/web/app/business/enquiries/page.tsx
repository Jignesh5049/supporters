import { FileQuestion } from 'lucide-react';
import type { Metadata } from 'next';
import { Suspense } from 'react';
import { PageSkeleton } from '@/components/catalog/page-skeleton';
import { requireMyBusiness } from '@/dal/my-business';
import { HubHeader } from '@/features/business/hub-header';
import { toHubBusiness } from '@/features/business/hub-mappers';
import { BusinessEnquiries } from '@/features/messaging/enquiry-list';

export const metadata: Metadata = { title: 'Enquiries', robots: { index: false } };

async function Enquiries() {
  const business = await requireMyBusiness('/business/enquiries');
  return (
    <div className="space-y-6 pb-12">
      <HubHeader business={toHubBusiness(business)} />
      <section className="space-y-5 rounded-3xl border border-border bg-card p-6 shadow-xs">
        <div className="flex items-center gap-3.5 border-b border-border/70 pb-4">
          <span className="flex size-10 shrink-0 items-center justify-center rounded-2xl bg-primary-soft text-primary">
            <FileQuestion className="size-5" aria-hidden />
          </span>
          <div>
            <h1 className="text-xl font-semibold tracking-tight text-foreground">Enquiries</h1>
            <p className="text-sm text-muted-foreground">
              Contact Supplier requests from buyers. Your first reply marks an enquiry Responded.
            </p>
          </div>
        </div>
        <BusinessEnquiries />
      </section>
    </div>
  );
}

export default function BusinessEnquiriesPage() {
  return (
    <Suspense fallback={<PageSkeleton />}>
      <Enquiries />
    </Suspense>
  );
}
