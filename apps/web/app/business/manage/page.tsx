import type { VerificationStatus } from '@supporters/shared';
import { Badge } from '@supporters/ui-web/components/badge';
import { Button } from '@supporters/ui-web/components/button';
import {
  BadgeCheck,
  BarChart3,
  ChevronRight,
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
  {
    href: '/business/settings',
    label: 'Page settings',
    hint: 'Visibility & delete page',
    icon: Settings,
  },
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

      <dl className="grid grid-cols-2 gap-4 lg:grid-cols-4">
        <FollowersDialog
          businessId={business.id}
          businessName={business.name}
          trigger={
            <button
              type="button"
              className="w-full rounded-3xl text-left transition [&>div]:transition-[border-color,background-color] hover:[&>div]:border-primary/30 hover:[&>div]:bg-primary-soft/20"
            >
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
        <div className="flex flex-wrap items-center justify-between gap-4 rounded-3xl border border-primary/15 bg-gradient-to-r from-[#EEF4FF] to-[#E2ECFF] p-5 shadow-xs">
          <div className="flex items-center gap-3.5">
            <span className="flex size-10 shrink-0 items-center justify-center rounded-2xl bg-card text-primary shadow-xs">
              <Pencil className="size-4" aria-hidden />
            </span>
            <p className="text-sm font-medium text-foreground">
              A complete profile ranks better and gets more enquiries.
            </p>
          </div>
          <Button asChild size="sm" className="rounded-full px-5 shadow-xs">
            <Link href="/business/edit">Complete profile</Link>
          </Button>
        </div>
      )}

      {business.verificationStatus !== 'verified' && (
        <div className="flex flex-wrap items-center justify-between gap-4 rounded-3xl border border-border bg-card p-5 shadow-xs">
          <div className="flex items-center gap-3.5">
            <span className="flex size-10 shrink-0 items-center justify-center rounded-2xl bg-primary-soft text-primary">
              <BadgeCheck className="size-4" aria-hidden />
            </span>
            <p className="flex flex-wrap items-center gap-2 text-sm text-muted-foreground">
              <span>Verification is free and adds a badge buyers trust.</span>
              <Badge variant="secondary" className="rounded-full">
                {VERIFICATION_LABELS[business.verificationStatus]}
              </Badge>
            </p>
          </div>
          <Button asChild size="sm" variant="outline" className="rounded-full px-5">
            <Link href="/business/verification">Verification</Link>
          </Button>
        </div>
      )}

      <ul className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
        {SECTIONS.map(({ href, label, hint, icon: Icon }) => (
          <li key={href}>
            <Link
              href={href}
              className="flex items-center gap-3.5 rounded-3xl border border-border bg-card p-5 shadow-xs transition-[border-color,background-color] hover:border-primary/30 hover:bg-primary-soft/30"
            >
              <span className="flex size-11 shrink-0 items-center justify-center rounded-2xl bg-primary-soft text-primary">
                <Icon className="size-5" aria-hidden />
              </span>
              <span className="min-w-0">
                <span className="block text-sm font-semibold text-foreground">{label}</span>
                <span className="block text-xs text-muted-foreground">{hint}</span>
              </span>
              <ChevronRight className="ml-auto size-4 shrink-0 text-muted-foreground" aria-hidden />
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
    <div className="space-y-2 rounded-3xl border border-border bg-card p-5 shadow-xs">
      <dt className="flex items-center gap-2 text-xs font-medium text-muted-foreground">
        <span className="flex size-9 items-center justify-center rounded-xl bg-primary-soft text-primary">
          <Icon className="size-4" aria-hidden />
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
