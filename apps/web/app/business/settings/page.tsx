import { ChevronRight } from 'lucide-react';
import type { Metadata } from 'next';
import Link from 'next/link';
import { Suspense } from 'react';
import { PageSkeleton } from '@/components/catalog/page-skeleton';
import { requireMyBusiness } from '@/dal/my-business';
import { HubHeader } from '@/features/business/hub-header';
import { toHubBusiness } from '@/features/business/hub-mappers';
import { ContactVisibility } from '@/features/settings/contact-visibility';

export const metadata: Metadata = { title: 'Business page settings', robots: { index: false } };

const LINKS = [
  { href: '/business/edit', label: 'Business details, address and hours' },
  { href: '/business/verification', label: 'Verification' },
  { href: '/business/premium', label: 'Premium, invoices and billing' },
  { href: '/settings', label: 'Account and notification settings' },
] as const;

async function BusinessSettings() {
  const business = await requireMyBusiness('/business/settings');
  return (
    <div className="space-y-6 pb-12">
      <HubHeader business={toHubBusiness(business)} />
      <h1 className="text-title font-bold text-foreground">Page settings</h1>

      <section className="space-y-3 rounded-2xl border border-border bg-card p-5">
        <h2 className="text-body font-bold text-foreground">Visibility</h2>
        <ContactVisibility
          business={{ name: business.name, isContactPublic: business.isContactPublic }}
        />
      </section>

      <section className="space-y-2 rounded-2xl border border-border bg-card p-5">
        <h2 className="text-body font-bold text-foreground">More</h2>
        {LINKS.map(({ href, label }) => (
          <Link
            key={href}
            href={href}
            className="flex items-center justify-between rounded-xl border border-border px-3 py-2.5 text-body-sm font-medium text-foreground hover:bg-muted"
          >
            {label}
            <ChevronRight className="size-4 text-muted-foreground" aria-hidden />
          </Link>
        ))}
      </section>

      {/*
        TODO(web-real-data): "Deactivate page" and "Delete page" need API routes that do not exist
        (the business can only be created, updated and verified). The earlier mock buttons did
        nothing, so they are gone rather than faked.
      */}
    </div>
  );
}

export default function BusinessSettingsPage() {
  return (
    <Suspense fallback={<PageSkeleton />}>
      <BusinessSettings />
    </Suspense>
  );
}
