import { Button } from '@supporters/ui-web/components/button';
import { Building2, Compass } from 'lucide-react';
import type { Metadata } from 'next';
import Link from 'next/link';
import { Suspense } from 'react';
import { requireSession } from '@/dal/session';

export const metadata: Metadata = { title: 'Welcome', robots: { index: false } };

async function Welcome() {
  const session = await requireSession('/onboarding');
  const firstName = session.name.split(' ')[0] ?? session.name;

  return (
    <div className="mx-auto w-full max-w-2xl space-y-4 px-4 py-10 sm:px-6">
      <div className="space-y-6 rounded-2xl border border-border bg-card p-6 sm:p-8">
        <div className="space-y-1 text-center">
          <p className="text-caption font-bold uppercase text-primary">Your account is ready</p>
          <h1 className="text-title-lg font-black text-foreground">Welcome, {firstName}</h1>
          <p className="text-body-sm text-muted-foreground">
            How would you like to start? You can always do both later.
          </p>
        </div>

        <ul className="grid gap-3 sm:grid-cols-2">
          <li className="flex flex-col gap-3 rounded-2xl border border-border p-4">
            <span className="flex size-10 items-center justify-center rounded-xl bg-primary-soft text-primary">
              <Compass className="size-5" aria-hidden />
            </span>
            <div className="space-y-1">
              <h2 className="text-body font-bold text-foreground">Find suppliers</h2>
              <p className="text-body-sm text-muted-foreground">
                Browse the feed, search products and services, and send enquiries.
              </p>
            </div>
            <Button asChild variant="outline" className="mt-auto">
              <Link href="/">Explore Supporters</Link>
            </Button>
          </li>
          <li className="flex flex-col gap-3 rounded-2xl border border-border p-4">
            <span className="flex size-10 items-center justify-center rounded-xl bg-primary-soft text-primary">
              <Building2 className="size-5" aria-hidden />
            </span>
            <div className="space-y-1">
              <h2 className="text-body font-bold text-foreground">Sell to businesses</h2>
              <p className="text-body-sm text-muted-foreground">
                Create your business page to list products and services and get found.
              </p>
            </div>
            <Button asChild className="mt-auto">
              <Link href="/onboarding/business">Create business page</Link>
            </Button>
          </li>
        </ul>
      </div>
    </div>
  );
}

export default function OnboardingPage() {
  return (
    <Suspense fallback={null}>
      <Welcome />
    </Suspense>
  );
}
