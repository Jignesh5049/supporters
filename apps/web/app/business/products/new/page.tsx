import { ArrowLeft, Package } from 'lucide-react';
import type { Metadata } from 'next';
import Link from 'next/link';
import { Suspense } from 'react';
import { Button } from '@supporters/ui-web/components/button';
import { PageSkeleton } from '@/components/catalog/page-skeleton';
import { HubHeader } from '@/features/business/hub-header';
import { toHubBusiness, toListingLimit } from '@/features/business/hub-mappers';
import { ListingForm } from '@/features/business/listing-form';
import { EMPTY_PRODUCT_FORM } from '@/features/business/listing-form-values';
import { requireMyBusiness } from '@/dal/my-business';
import { getCategories, getStates } from '@/dal/reference';

export const metadata: Metadata = { title: 'Add a product', robots: { index: false } };

async function NewProduct() {
  const business = await requireMyBusiness('/business/products/new');
  const [categories, states] = await Promise.all([getCategories(), getStates()]);
  return (
    <div className="space-y-6 pb-12">
      <HubHeader business={toHubBusiness(business)} />
      <header className="flex flex-col justify-between gap-3 sm:flex-row sm:items-center">
        <div className="flex items-center gap-3.5">
          <span className="flex size-10 shrink-0 items-center justify-center rounded-2xl bg-primary-soft text-primary">
            <Package className="size-5" aria-hidden />
          </span>
          <div>
            <h1 className="text-2xl font-semibold tracking-tight text-foreground">Add a product</h1>
            <p className="text-sm text-muted-foreground">
              Add details, photos, pricing and shipping availability
            </p>
          </div>
        </div>
        <Button
          asChild
          variant="outline"
          size="sm"
          className="self-start rounded-full px-4 sm:self-auto"
        >
          <Link href="/business/products">
            <ArrowLeft aria-hidden />
            Back to products
          </Link>
        </Button>
      </header>
      <ListingForm
        kind="products"
        listingId={null}
        initialValues={{ ...EMPTY_PRODUCT_FORM, categoryId: business.category.id }}
        categories={categories}
        states={states}
        limit={toListingLimit(business)}
      />
    </div>
  );
}

export default function NewProductPage() {
  return (
    <Suspense fallback={<PageSkeleton />}>
      <NewProduct />
    </Suspense>
  );
}
