import { ArrowLeft, Package } from 'lucide-react';
import type { Metadata } from 'next';
import Link from 'next/link';
import { Suspense } from 'react';
import { Button } from '@supporters/ui-web/components/button';
import { PageSkeleton } from '@/components/catalog/page-skeleton';
import { notFound } from 'next/navigation';
import { HubHeader } from '@/features/business/hub-header';
import { toHubBusiness, toListingLimit } from '@/features/business/hub-mappers';
import { ListingForm } from '@/features/business/listing-form';
import { productToFormValues } from '@/features/business/listing-form-values';
import { getMyProduct, requireMyBusiness } from '@/dal/my-business';
import { getCategories, getStates } from '@/dal/reference';

export const metadata: Metadata = { title: 'Edit product', robots: { index: false } };

async function EditProduct({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const business = await requireMyBusiness(`/business/products/${id}/edit`);
  const [product, categories, states] = await Promise.all([
    getMyProduct(id),
    getCategories(),
    getStates(),
  ]);
  if (!product) notFound();
  return (
    <div className="space-y-6 pb-12">
      <HubHeader business={toHubBusiness(business)} />
      <header className="flex flex-col justify-between gap-3 sm:flex-row sm:items-center">
        <div className="flex items-center gap-3.5">
          <span className="flex size-10 shrink-0 items-center justify-center rounded-2xl bg-primary-soft text-primary">
            <Package className="size-5" aria-hidden />
          </span>
          <div>
            <h1 className="text-2xl font-semibold tracking-tight text-foreground">Edit product</h1>
            <p className="text-sm text-muted-foreground">
              Update pricing, specifications, images and visibility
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
        listingId={product.id}
        initialValues={productToFormValues(product)}
        categories={categories}
        states={states}
        limit={toListingLimit(business)}
      />
    </div>
  );
}

export default function EditProductPage({ params }: PageProps<'/business/products/[id]/edit'>) {
  return (
    <Suspense fallback={<PageSkeleton />}>
      <EditProduct params={params} />
    </Suspense>
  );
}
