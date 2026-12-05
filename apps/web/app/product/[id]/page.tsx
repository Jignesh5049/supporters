import { LISTING_LIMITS } from '@supporters/shared';
import { ArrowRight, ImageOff, Layers, Truck } from 'lucide-react';
import type { Metadata } from 'next';
import Link from 'next/link';
import { notFound } from 'next/navigation';
import { Suspense } from 'react';
import { ContactActions } from '@/components/catalog/contact-actions';
import { EmptyPanel } from '@/components/catalog/empty-panel';
import { JsonLd } from '@/components/catalog/json-ld';
import { PageSkeleton } from '@/components/catalog/page-skeleton';
import { ListingCard } from '@/components/catalog/listing-card';
import { ListingGallery } from '@/components/catalog/listing-gallery';
import { SellerCard } from '@/components/catalog/seller-card';
import { getPublicProduct, listBusinessProducts } from '@/dal/catalog';
import { serverEnv } from '@/dal/config';
import {
  ASK_FOR_PRICE,
  PRODUCT_AVAILABILITY_LABELS,
  areaLabel,
  formatMoney,
  unitLabel,
} from '@/lib/catalog/format';
import {
  NOT_FOUND_METADATA,
  businessPath,
  listingMetadata,
  productJsonLd,
  productPath,
} from '@/lib/catalog/seo';

export async function generateMetadata({ params }: PageProps<'/product/[id]'>): Promise<Metadata> {
  const product = await getPublicProduct((await params).id);
  return product ? listingMetadata(product, serverEnv.APP_ORIGIN) : NOT_FOUND_METADATA;
}

export default function ProductDetailPage({ params }: PageProps<'/product/[id]'>) {
  return (
    <Suspense fallback={<PageSkeleton />}>
      <ProductDetail params={params} />
    </Suspense>
  );
}

async function ProductDetail({ params }: { params: Promise<{ id: string }> }) {
  const product = await getPublicProduct((await params).id);
  if (!product) notFound();

  const origin = serverEnv.APP_ORIGIN;
  const unit = product.unit ? unitLabel(product.unit) : null;
  const more = (
    await listBusinessProducts(product.business.id, LISTING_LIMITS.relatedListings + 1)
  ).data
    .filter((other) => other.id !== product.id)
    .slice(0, LISTING_LIMITS.relatedListings);

  return (
    <div className="space-y-6 pb-12">
      <JsonLd data={productJsonLd(product, origin)} />

      <div className="grid grid-cols-1 gap-7 rounded-3xl border border-border bg-card p-6 shadow-sm sm:p-8 lg:grid-cols-12">
        <div className="lg:col-span-5">
          <ListingGallery
            title={product.title}
            images={product.images}
            badge={PRODUCT_AVAILABILITY_LABELS[product.availability]}
          />
        </div>

        <div className="space-y-4 lg:col-span-4">
          <div>
            <p className="mb-1 text-xs font-medium text-primary">{product.category.name}</p>
            <h1 className="text-2xl font-semibold tracking-tight text-foreground">
              {product.title}
            </h1>
          </div>

          <div className="rounded-2xl border border-primary/10 bg-primary-soft/65 p-4 sm:p-5">
            {product.price ? (
              <p className="flex flex-wrap items-baseline gap-2">
                <span className="font-mono text-3xl font-semibold tabular-nums text-primary">
                  {formatMoney(product.price)}
                </span>
                {product.originalPrice && (
                  <s className="font-mono text-sm tabular-nums text-muted-foreground">
                    {formatMoney(product.originalPrice)}
                  </s>
                )}
                {unit && <span className="text-xs text-muted-foreground">/ {unit}</span>}
              </p>
            ) : (
              <p className="text-xl font-semibold text-foreground">{ASK_FOR_PRICE}</p>
            )}
            {(product.moq || product.deliveryTime) && (
              <dl className="mt-3 grid grid-cols-2 gap-3 border-t border-primary/10 pt-3 text-xs">
                {product.moq && (
                  <div>
                    <dt className="text-muted-foreground">Minimum order</dt>
                    <dd className="font-bold text-foreground mt-0.5">
                      {product.moq} {unit}
                    </dd>
                  </div>
                )}
                {product.deliveryTime && (
                  <div>
                    <dt className="text-muted-foreground">Delivery time</dt>
                    <dd className="font-bold text-foreground mt-0.5">{product.deliveryTime}</dd>
                  </div>
                )}
              </dl>
            )}
          </div>

          <section>
            <h2 className="mb-1.5 text-xs font-medium text-muted-foreground">Product overview</h2>
            <p className="text-sm leading-relaxed whitespace-pre-line text-muted-foreground">
              {product.description}
            </p>
          </section>

          <div className="flex items-start gap-2.5 rounded-xl border border-primary/10 bg-primary-soft/50 p-3 text-xs">
            <Truck className="mt-0.5 size-4 shrink-0 text-primary" aria-hidden />
            <p>
              <span className="font-bold text-primary">Ships to: </span>
              <span className="text-muted-foreground">{areaLabel(product.shippingArea)}</span>
            </p>
          </div>
        </div>

        <div className="space-y-4 lg:col-span-3 lg:border-l lg:border-border lg:pl-6">
          <SellerCard business={product.business} />
          <ContactActions
            subject={product.title}
            businessName={product.business.name}
            businessId={product.business.id}
            listing={{ type: 'product', id: product.id }}
            shareUrl={`${origin}${productPath(product.id)}`}
          />
        </div>
      </div>

      {product.specs.length > 0 && (
        <section className="space-y-4 rounded-3xl border border-border bg-card p-6 shadow-xs sm:p-8">
          <h2 className="flex items-center gap-2 border-b border-border pb-3 text-base font-bold text-foreground">
            <Layers className="size-5 text-primary" aria-hidden />
            Specifications
          </h2>
          <dl className="grid grid-cols-1 gap-x-8 gap-y-3 text-sm md:grid-cols-2">
            {product.specs.map((spec) => (
              <div
                key={spec.key}
                className="flex justify-between gap-4 border-b border-border py-2"
              >
                <dt className="font-medium text-muted-foreground">{spec.key}</dt>
                <dd className="text-right font-semibold text-foreground">{spec.value}</dd>
              </div>
            ))}
          </dl>
        </section>
      )}

      <section className="space-y-4 rounded-3xl border border-border bg-card p-6 shadow-xs">
        <div className="flex items-center justify-between gap-3">
          <h2 className="text-base font-bold text-foreground">More from {product.business.name}</h2>
          <Link
            href={businessPath(product.business.slug)}
            className="inline-flex items-center gap-1 text-xs font-semibold text-primary hover:underline"
          >
            <span>View catalog</span>
            <ArrowRight className="size-3.5" aria-hidden />
          </Link>
        </div>

        {more.length > 0 ? (
          <div className="grid grid-cols-1 gap-5 sm:grid-cols-2 lg:grid-cols-3">
            {more.map((listing) => (
              <ListingCard key={listing.id} kind="product" listing={listing} showBusiness={false} />
            ))}
          </div>
        ) : (
          <EmptyPanel
            icon={ImageOff}
            title="No more products available right now."
            description={`Check back later for more from ${product.business.name}.`}
          />
        )}
      </section>
    </div>
  );
}
