import { LISTING_LIMITS } from '@supporters/shared';
import { ArrowRight, CheckCircle2, ImageOff, MapPin } from 'lucide-react';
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
import { getPublicService, listBusinessServices } from '@/dal/catalog';
import { serverEnv } from '@/dal/config';
import {
  ASK_FOR_PRICE,
  SERVICE_AVAILABILITY_LABELS,
  areaLabel,
  formatMoney,
  priceUnitLabel,
} from '@/lib/catalog/format';
import {
  NOT_FOUND_METADATA,
  businessPath,
  listingMetadata,
  serviceJsonLd,
  servicePath,
} from '@/lib/catalog/seo';

export async function generateMetadata({ params }: PageProps<'/service/[id]'>): Promise<Metadata> {
  const service = await getPublicService((await params).id);
  return service ? listingMetadata(service, serverEnv.APP_ORIGIN) : NOT_FOUND_METADATA;
}

export default function ServiceDetailPage({ params }: PageProps<'/service/[id]'>) {
  return (
    <Suspense fallback={<PageSkeleton />}>
      <ServiceDetail params={params} />
    </Suspense>
  );
}

async function ServiceDetail({ params }: { params: Promise<{ id: string }> }) {
  const service = await getPublicService((await params).id);
  if (!service) notFound();

  const origin = serverEnv.APP_ORIGIN;
  const more = (
    await listBusinessServices(service.business.id, LISTING_LIMITS.relatedListings + 1)
  ).data
    .filter((other) => other.id !== service.id)
    .slice(0, LISTING_LIMITS.relatedListings);

  return (
    <div className="space-y-6 pb-12">
      <JsonLd data={serviceJsonLd(service, origin)} />

      <div className="grid grid-cols-1 gap-7 rounded-3xl border border-border bg-card p-6 shadow-sm sm:p-8 lg:grid-cols-12">
        <div className="lg:col-span-5">
          <ListingGallery
            title={service.title}
            images={service.images}
            badge={SERVICE_AVAILABILITY_LABELS[service.availability]}
          />
        </div>

        <div className="space-y-4 lg:col-span-4">
          <div>
            <p className="mb-1 text-xs font-medium text-primary">{service.category.name}</p>
            <h1 className="text-2xl font-semibold tracking-tight text-foreground">
              {service.title}
            </h1>
          </div>

          <div className="rounded-2xl border border-primary/10 bg-primary-soft/65 p-4 sm:p-5">
            {service.price ? (
              <p className="flex flex-wrap items-baseline gap-2">
                <span className="text-xs text-muted-foreground">Starting from</span>
                <span className="font-mono text-3xl font-semibold tabular-nums text-primary">
                  {formatMoney(service.price)}
                </span>
                {service.priceUnit && (
                  <span className="text-xs text-muted-foreground">
                    {priceUnitLabel(service.priceUnit)}
                  </span>
                )}
              </p>
            ) : (
              <p className="text-xl font-semibold text-foreground">{ASK_FOR_PRICE}</p>
            )}
            {service.turnaround && (
              <dl className="mt-3 border-t border-primary/10 pt-3 text-xs">
                <dt className="text-muted-foreground">Turnaround</dt>
                <dd className="font-bold text-foreground mt-0.5">{service.turnaround}</dd>
              </dl>
            )}
          </div>

          <section>
            <h2 className="mb-1.5 text-xs font-medium text-muted-foreground">Service overview</h2>
            <p className="text-sm leading-relaxed whitespace-pre-line text-muted-foreground">
              {service.description}
            </p>
          </section>

          <div className="flex items-start gap-2.5 rounded-xl border border-primary/10 bg-primary-soft/50 p-3 text-xs">
            <MapPin className="mt-0.5 size-4 shrink-0 text-primary" aria-hidden />
            <p>
              <span className="font-bold text-primary">Service area: </span>
              <span className="text-muted-foreground">{areaLabel(service.serviceArea)}</span>
            </p>
          </div>
        </div>

        <div className="space-y-4 lg:col-span-3 lg:border-l lg:border-border lg:pl-6">
          <SellerCard business={service.business} />
          <ContactActions
            subject={service.title}
            businessName={service.business.name}
            businessId={service.business.id}
            listing={{ type: 'service', id: service.id }}
            shareUrl={`${origin}${servicePath(service.id)}`}
          />
        </div>
      </div>

      {service.features.length > 0 && (
        <section className="space-y-4 rounded-3xl border border-border bg-card p-6 shadow-xs sm:p-8">
          <h2 className="border-b border-border pb-3 text-base font-bold text-foreground">
            What&apos;s included
          </h2>
          <ul className="grid grid-cols-1 gap-3 text-sm md:grid-cols-2">
            {service.features.map((feature) => (
              <li key={feature} className="flex items-start gap-2 text-foreground">
                <CheckCircle2 className="mt-0.5 size-4 shrink-0 text-success" aria-hidden />
                {feature}
              </li>
            ))}
          </ul>
        </section>
      )}

      <section className="space-y-4 rounded-3xl border border-border bg-card p-6 shadow-xs">
        <div className="flex items-center justify-between gap-3">
          <h2 className="text-base font-bold text-foreground">More from {service.business.name}</h2>
          <Link
            href={businessPath(service.business.slug)}
            className="inline-flex items-center gap-1 text-xs font-semibold text-primary hover:underline"
          >
            <span>View catalog</span>
            <ArrowRight className="size-3.5" aria-hidden />
          </Link>
        </div>

        {more.length > 0 ? (
          <div className="grid grid-cols-1 gap-5 sm:grid-cols-2 lg:grid-cols-3">
            {more.map((listing) => (
              <ListingCard key={listing.id} kind="service" listing={listing} showBusiness={false} />
            ))}
          </div>
        ) : (
          <EmptyPanel
            icon={ImageOff}
            title="No more services available right now."
            description={`Check back later for more from ${service.business.name}.`}
          />
        )}
      </section>
    </div>
  );
}
