import { Button } from '@supporters/ui-web/components/button';
import { ArrowRight, Store } from 'lucide-react';
import type { Metadata } from 'next';
import Link from 'next/link';
import { redirect } from 'next/navigation';
import { Suspense } from 'react';
import { PageSkeleton } from '@/components/catalog/page-skeleton';
import { getMyBusiness } from '@/dal/my-business';
import { requireSession } from '@/dal/session';
import { CREATE_OPTIONS, legacyTabHref } from '@/features/create/create-options';

export const metadata: Metadata = { title: 'Create', robots: { index: false } };

async function Create({ searchParams }: { searchParams: Promise<{ tab?: string | string[] }> }) {
  await requireSession('/create');
  const [{ tab }, business] = await Promise.all([searchParams, getMyBusiness()]);
  const legacy = legacyTabHref(typeof tab === 'string' ? tab : undefined);
  if (legacy) redirect(legacy);

  return (
    <div className="mx-auto max-w-3xl space-y-6 pb-12">
      <header className="space-y-1">
        <h1 className="text-2xl font-semibold tracking-tight text-foreground">Create</h1>
        <p className="text-sm text-muted-foreground">What would you like to add?</p>
      </header>

      {!business && (
        <div className="flex flex-wrap items-center justify-between gap-4 rounded-3xl border border-primary/15 bg-gradient-to-r from-[#EEF4FF] to-[#E2ECFF] p-5 shadow-xs">
          <div className="flex items-start gap-3.5 max-w-lg">
            <span className="flex size-11 shrink-0 items-center justify-center rounded-2xl bg-card text-primary shadow-xs">
              <Store className="size-5" aria-hidden />
            </span>
            <div className="space-y-0.5">
              <h2 className="text-sm font-bold text-foreground">Add your business page first</h2>
              <p className="text-xs leading-relaxed text-muted-foreground">
                Products, services, and updates belong to your business page. Posting a buyer
                requirement works right away.
              </p>
            </div>
          </div>
          <Button asChild className="rounded-full px-5 shadow-xs">
            <Link href="/onboarding/business">
              Add Business
              <ArrowRight aria-hidden />
            </Link>
          </Button>
        </div>
      )}

      <ul className="grid gap-3.5 sm:grid-cols-2">
        {CREATE_OPTIONS.map(({ id, title, description, href, icon: Icon }) => (
          <li key={id}>
            <Link
              href={href}
              className="flex h-full items-start gap-3.5 rounded-2xl border border-border bg-card p-4 shadow-xs transition-[border-color,background-color] hover:border-primary/30 hover:bg-primary-soft/35"
            >
              <span className="flex size-11 shrink-0 items-center justify-center rounded-xl bg-primary-soft text-primary">
                <Icon className="size-5" aria-hidden />
              </span>
              <span>
                <span className="block text-sm font-bold text-foreground">{title}</span>
                <span className="block text-xs leading-relaxed text-muted-foreground mt-0.5">
                  {description}
                </span>
              </span>
            </Link>
          </li>
        ))}
      </ul>
    </div>
  );
}

export default function CreatePage({ searchParams }: PageProps<'/create'>) {
  return (
    <Suspense fallback={<PageSkeleton />}>
      <Create searchParams={searchParams} />
    </Suspense>
  );
}
