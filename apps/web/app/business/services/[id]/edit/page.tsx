import { ArrowLeft, Wrench } from 'lucide-react';
import type { Metadata } from 'next';
import Link from 'next/link';
import { Suspense } from 'react';
import { Button } from '@supporters/ui-web/components/button';
import { PageSkeleton } from '@/components/catalog/page-skeleton';
import { notFound } from 'next/navigation';
import { HubHeader } from '@/features/business/hub-header';
import { toHubBusiness, toListingLimit } from '@/features/business/hub-mappers';
import { ListingForm } from '@/features/business/listing-form';
import { serviceToFormValues } from '@/features/business/listing-form-values';
import { getMyService, requireMyBusiness } from '@/dal/my-business';
import { getCategories, getStates } from '@/dal/reference';

export const metadata: Metadata = { title: 'Edit service', robots: { index: false } };

async function EditService({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const business = await requireMyBusiness(`/business/services/${id}/edit`);
  const [service, categories, states] = await Promise.all([
    getMyService(id),
    getCategories(),
    getStates(),
  ]);
  if (!service) notFound();
  return (
    <div className="space-y-6 pb-12">
      <HubHeader business={toHubBusiness(business)} />
      <header className="flex flex-col justify-between gap-3 sm:flex-row sm:items-center">
        <div className="flex items-center gap-3.5">
          <span className="flex size-10 shrink-0 items-center justify-center rounded-2xl bg-primary-soft text-primary">
            <Wrench className="size-5" aria-hidden />
          </span>
          <div>
            <h1 className="text-2xl font-semibold tracking-tight text-foreground">Edit service</h1>
            <p className="text-sm text-muted-foreground">
              Update coverage, starting prices, photos and visibility
            </p>
          </div>
        </div>
        <Button
          asChild
          variant="outline"
          size="sm"
          className="self-start rounded-full px-4 sm:self-auto"
        >
          <Link href="/business/services">
            <ArrowLeft aria-hidden />
            Back to services
          </Link>
        </Button>
      </header>
      <ListingForm
        kind="services"
        listingId={service.id}
        initialValues={serviceToFormValues(service)}
        categories={categories}
        states={states}
        limit={toListingLimit(business)}
      />
    </div>
  );
}

export default function EditServicePage({ params }: PageProps<'/business/services/[id]/edit'>) {
  return (
    <Suspense fallback={<PageSkeleton />}>
      <EditService params={params} />
    </Suspense>
  );
}
