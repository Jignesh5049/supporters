import { ChevronRight, Settings } from 'lucide-react';
import type { Metadata } from 'next';
import Link from 'next/link';
import { Suspense } from 'react';
import { PageSkeleton } from '@/components/catalog/page-skeleton';
import { requireMyBusiness } from '@/dal/my-business';
import { DeleteBusinessCard } from '@/features/business/delete-business-card';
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
      <header className="flex items-center gap-3.5">
        <span className="flex size-10 shrink-0 items-center justify-center rounded-2xl bg-primary-soft text-primary">
          <Settings className="size-5" aria-hidden />
        </span>
        <div>
          <h1 className="text-2xl font-semibold tracking-tight text-foreground">Page settings</h1>
          <p className="text-sm text-muted-foreground">
            Manage public contact visibility, billing shortcuts, and page deletion
          </p>
        </div>
      </header>

      <section className="space-y-3 rounded-3xl border border-border bg-card p-6 shadow-xs">
        <h2 className="text-base font-semibold tracking-tight text-foreground">Visibility</h2>
        <ContactVisibility
          business={{ name: business.name, isContactPublic: business.isContactPublic }}
        />
      </section>

      <section className="space-y-3 rounded-3xl border border-border bg-card p-6 shadow-xs">
        <h2 className="text-base font-semibold tracking-tight text-foreground">More</h2>
        <div className="space-y-2">
          {LINKS.map(({ href, label }) => (
            <Link
              key={href}
              href={href}
              className="flex items-center justify-between rounded-2xl border border-border/80 px-4 py-3 text-sm font-medium text-foreground transition-colors hover:border-primary/30 hover:bg-primary-soft/30"
            >
              {label}
              <ChevronRight className="size-4 text-muted-foreground" aria-hidden />
            </Link>
          ))}
        </div>
      </section>

      <DeleteBusinessCard businessName={business.name} />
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
