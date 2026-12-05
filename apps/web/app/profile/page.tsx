import { Button } from '@supporters/ui-web/components/button';
import { Bookmark, Building2, FileQuestion, Settings, Users, Wallet } from 'lucide-react';
import type { Metadata } from 'next';
import Link from 'next/link';
import { Suspense } from 'react';
import { BusinessLogo } from '@/components/catalog/business-logo';
import { EmptyPanel } from '@/components/catalog/empty-panel';
import { PageSkeleton } from '@/components/catalog/page-skeleton';
import { requireMe } from '@/dal/me';
import { getMyBusiness } from '@/dal/my-business';
import { getStates } from '@/dal/reference';
import { listMyFollowing } from '@/dal/social';
import { ProfileEditDialog } from '@/features/settings/profile-edit-dialog';
import { initials } from '@/lib/catalog/format';

export const metadata: Metadata = { title: 'My profile', robots: { index: false } };

const memberSince = (iso: string) =>
  new Date(iso).toLocaleDateString('en-IN', { month: 'long', year: 'numeric' });

const SHORTCUTS = [
  { href: '/saved', label: 'Saved items', icon: Bookmark },
  { href: '/enquiries', label: 'Sent enquiries', icon: FileQuestion },
  { href: '/wallet', label: 'Wallet', icon: Wallet },
] as const;

async function Profile() {
  const me = await requireMe('/profile');
  const [business, following, states] = await Promise.all([
    getMyBusiness(),
    listMyFollowing(),
    getStates(),
  ]);

  return (
    <div className="mx-auto max-w-3xl space-y-6 pb-12">
      <header className="flex flex-wrap items-center justify-between gap-4 rounded-2xl border border-border bg-card p-6">
        <div className="flex items-center gap-4">
          <span
            aria-hidden
            className="flex size-16 items-center justify-center rounded-full bg-primary text-title font-black text-primary-foreground"
          >
            {initials(me.name)}
          </span>
          <div>
            <h1 className="text-title font-bold text-foreground">{me.name}</h1>
            <p className="text-body-sm text-muted-foreground">
              Member since {memberSince(me.createdAt)}
              {me.dateOfBirth
                ? ` · Born ${new Date(`${me.dateOfBirth}T00:00:00`).toLocaleDateString('en-IN', {
                    day: 'numeric',
                    month: 'short',
                    year: 'numeric',
                  })}`
                : ''}
            </p>
          </div>
        </div>
        <div className="flex flex-wrap gap-2">
          <ProfileEditDialog me={me} states={states} />
          <Button asChild variant="outline">
            <Link href="/settings">
              <Settings aria-hidden />
              Account settings
            </Link>
          </Button>
        </div>
      </header>

      <section aria-labelledby="my-business" className="space-y-3">
        <h2 id="my-business" className="text-body font-bold text-foreground">
          My business
        </h2>
        {business ? (
          <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-border bg-card p-4">
            <div className="flex items-center gap-3">
              <BusinessLogo name={business.name} url={business.logo?.url} className="size-12" />
              <div>
                <p className="text-body font-bold text-foreground">{business.name}</p>
                <p className="text-body-sm text-muted-foreground">
                  {business.category.name} · {business.city.name}
                </p>
              </div>
            </div>
            <div className="flex gap-2">
              <Button asChild variant="outline" size="sm">
                <Link href={`/business/${business.slug}`}>Public page</Link>
              </Button>
              <Button asChild size="sm">
                <Link href="/business/manage">Business Hub</Link>
              </Button>
            </div>
          </div>
        ) : (
          <EmptyPanel
            icon={Building2}
            title="No business page yet"
            description="Create a page to list products and services and receive enquiries."
            action={
              <Button asChild>
                <Link href="/onboarding/business">Create business page</Link>
              </Button>
            }
          />
        )}
      </section>

      <section aria-labelledby="shortcuts" className="space-y-3">
        <h2 id="shortcuts" className="sr-only">
          Shortcuts
        </h2>
        <ul className="grid gap-2 sm:grid-cols-3">
          {SHORTCUTS.map(({ href, label, icon: Icon }) => (
            <li key={href}>
              <Link
                href={href}
                className="flex items-center gap-2 rounded-xl border border-border bg-card px-3 py-3 text-body-sm font-semibold text-foreground hover:bg-muted"
              >
                <Icon className="size-4 text-primary" aria-hidden />
                {label}
              </Link>
            </li>
          ))}
        </ul>
      </section>

      <section aria-labelledby="following" className="space-y-3">
        <h2 id="following" className="flex items-center gap-2 text-body font-bold text-foreground">
          <Users className="size-4" aria-hidden />
          Following
        </h2>
        {following.data.length === 0 ? (
          <p className="text-body-sm text-muted-foreground">
            You are not following any business yet.{' '}
            <Link href="/discover" className="font-semibold text-primary underline">
              Discover businesses
            </Link>
          </p>
        ) : (
          <ul className="grid gap-2 sm:grid-cols-2">
            {following.data.map(({ business: followed }) => (
              <li key={followed.id}>
                <Link
                  href={`/business/${followed.slug}`}
                  className="flex items-center gap-3 rounded-xl border border-border bg-card p-3 hover:bg-muted"
                >
                  <BusinessLogo name={followed.name} url={followed.logo?.url} />
                  <span className="min-w-0">
                    <span className="block truncate text-body-sm font-semibold text-foreground">
                      {followed.name}
                    </span>
                    <span className="block truncate text-caption text-muted-foreground">
                      {followed.city.name}
                    </span>
                  </span>
                </Link>
              </li>
            ))}
          </ul>
        )}
        {following.nextCursor && (
          <p className="text-caption text-muted-foreground">Showing your first 50 businesses.</p>
        )}
      </section>
    </div>
  );
}

export default function ProfilePage() {
  return (
    <Suspense fallback={<PageSkeleton />}>
      <Profile />
    </Suspense>
  );
}
