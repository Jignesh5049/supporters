import type { Metadata } from 'next';
import Link from 'next/link';
import { redirect } from 'next/navigation';
import { Suspense } from 'react';
import { PageSkeleton } from '@/components/catalog/page-skeleton';
import { requireSession } from '@/dal/session';
import { CREATE_OPTIONS, legacyTabHref } from '@/features/create/create-options';

export const metadata: Metadata = { title: 'Create', robots: { index: false } };

async function Create({ searchParams }: { searchParams: Promise<{ tab?: string | string[] }> }) {
  await requireSession('/create');
  const { tab } = await searchParams;
  const legacy = legacyTabHref(typeof tab === 'string' ? tab : undefined);
  if (legacy) redirect(legacy);

  return (
    <div className="mx-auto max-w-3xl space-y-5 pb-12">
      <div>
        <h1 className="text-title font-bold text-foreground">Create</h1>
        <p className="text-body-sm text-muted-foreground">What would you like to add?</p>
      </div>
      <ul className="grid gap-3 sm:grid-cols-2">
        {CREATE_OPTIONS.map(({ id, title, description, href, icon: Icon }) => (
          <li key={id}>
            <Link
              href={href}
              className="flex h-full items-start gap-3 rounded-2xl border border-border bg-card p-4 transition-colors hover:bg-muted"
            >
              <span className="flex size-11 shrink-0 items-center justify-center rounded-xl bg-primary text-primary-foreground">
                <Icon className="size-5" aria-hidden />
              </span>
              <span>
                <span className="block text-body font-bold text-foreground">{title}</span>
                <span className="block text-body-sm text-muted-foreground">{description}</span>
              </span>
            </Link>
          </li>
        ))}
      </ul>
      <p className="text-caption text-muted-foreground">
        Products, services and updates belong to your business page. You will be asked to create one
        first if you have none.
      </p>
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
