import type { VerificationStatus } from '@supporters/shared';
import { Badge } from '@supporters/ui-web/components/badge';
import { Button } from '@supporters/ui-web/components/button';
import {
  BadgeCheck,
  BarChart3,
  Crown,
  FileQuestion,
  FileText,
  Package,
  Pencil,
  Settings,
  Users,
  Wrench,
} from 'lucide-react';
import type { Metadata } from 'next';
import Link from 'next/link';
import { Suspense } from 'react';
import { PageSkeleton } from '@/components/catalog/page-skeleton';
import { requireMyBusiness } from '@/dal/my-business';
import { HubHeader } from '@/features/business/hub-header';
import { toHubBusiness, toListingLimit } from '@/features/business/hub-mappers';
import { ListingLimitNotice, listingUsage } from '@/features/business/listing-limit';
import { FollowersDialog } from '@/features/social/followers-dialog';

export const metadata: Metadata = { title: 'Business Hub', robots: { index: false } };

const VERIFICATION_LABELS: Record<VerificationStatus, string> = {
  none: 'Not verified',
  pending: 'In review',
  verified: 'Verified',
  rejected: 'Not approved',
};

const SECTIONS = [
  { href: '/business/products', label: 'Products', hint: 'Your catalog', icon: Package },
  { href: '/business/services', label: 'Services', hint: 'What you offer', icon: Wrench },
  { href: '/business/posts', label: 'Posts', hint: 'Updates and offers', icon: FileText },
  {
    href: '/business/enquiries',
    label: 'Enquiries',
    hint: 'Buyers who contacted you',
    icon: FileQuestion,
  },
  { href: '/business/analytics', label: 'Analytics', hint: 'Views and leads', icon: BarChart3 },
  { href: '/business/settings', label: 'Page settings', hint: 'Visibility', icon: Settings },
] as const;

async function Hub() {
  const business = await requireMyBusiness('/business/manage');
  const limit = toListingLimit(business);
  const usage = listingUsage(limit);
  const premiumUntil = business.premiumUntil
    ? new Date(business.premiumUntil).toLocaleDateString('en-IN', {
        day: 'numeric',
        month: 'short',
        year: 'numeric',
      })
    : null;

  return (
    <div className="space-y-6 pb-12">
      <HubHeader business={toHubBusiness(business)} />

      <dl className="grid grid-cols-2 gap-3.5 lg:grid-cols-4">
        <FollowersDialog
          businessId={business.id}
          businessName={business.name}
          trigger={
            <button type="button" className="text-left transition hover:opacity-90">
              <Stat
                label="Followers"
                value={business.followerCount.toLocaleString('en-IN')}
                hint="View list"
                icon={Users}
              />
            </button>
          }
        />
        <Stat label="Profile complete" value={`${business.profileCompletion}%`} icon={Pencil} />
        <Stat
          label="Verification"
          value={VERIFICATION_LABELS[business.verificationStatus]}
          icon={BadgeCheck}
        />
        <Stat
          label="Plan"
          value={business.isPremium ? 'Premium' : 'Free'}
          hint={business.isPremium && premiumUntil ? `Until ${premiumUntil}` : (usage ?? undefined)}
          icon={Crown}
        />
      </dl>

      <ListingLimitNotice limit={limit} />

      {business.profileCompletion < 100 && (
        <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-primary/15 bg-primary-soft/50 p-4">
          <p className="text-sm text-foreground">
            A complete profile ranks better and gets more enquiries.
          </p>
          <Button asChild size="sm" className="rounded-full px-4">
            <Link href="/business/edit">Complete profile</Link>
          </Button>
        </div>
      )}

      {business.verificationStatus !== 'verified' && (
        <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-border bg-card p-4 shadow-xs">
          <p className="text-sm text-muted-foreground">
            Verification is free and adds a badge buyers trust.{' '}
            <Badge variant="secondary">{VERIFICATION_LABELS[business.verificationStatus]}</Badge>
          </p>
          <Button asChild size="sm" variant="outline" className="rounded-full px-4">
            <Link href="/business/verification">Verification</Link>
          </Button>
        </div>
      )}

      <ul className="grid gap-3.5 sm:grid-cols-2 lg:grid-cols-3">
        {SECTIONS.map(({ href, label, hint, icon: Icon }) => (
          <li key={href}>
            <Link
              href={href}
              className="flex items-center gap-3.5 rounded-2xl border border-border bg-card p-4 shadow-xs transition-[border-color,background-color] hover:border-primary/30 hover:bg-primary-soft/30"
            >
              <span className="flex size-11 items-center justify-center rounded-xl bg-primary-soft text-primary">
                <Icon className="size-5" aria-hidden />
              </span>
              <span>
                <span className="block text-sm font-bold text-foreground">{label}</span>
                <span className="block text-xs text-muted-foreground">{hint}</span>
              </span>
            </Link>
          </li>
        ))}
      </ul>
    </div>
  );
}

function Stat({
  label,
  value,
  hint,
  icon: Icon,
}: {
  label: string;
  value: string;
  hint?: string;
  icon: typeof Users;
}) {
  return (
    <div className="space-y-1.5 rounded-2xl border border-border bg-card p-4 shadow-xs">
      <dt className="flex items-center gap-1.5 text-xs text-muted-foreground">
        <span className="flex size-6 items-center justify-center rounded-lg bg-primary-soft text-primary">
          <Icon className="size-3.5" aria-hidden />
        </span>
        {label}
      </dt>
      <dd className="font-mono text-2xl font-semibold tabular-nums text-foreground">{value}</dd>
      {hint && <dd className="text-xs text-muted-foreground">{hint}</dd>}
    </div>
  );
}

export default function BusinessManagePage() {
  return (
    <Suspense fallback={<PageSkeleton />}>
      <Hub />
    </Suspense>
  );
}
