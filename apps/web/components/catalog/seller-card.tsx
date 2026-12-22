import type { BusinessSummary } from '@supporters/shared';
import { Button } from '@supporters/ui-web/components/button';
import { ArrowRight, BadgeCheck, MapPin } from 'lucide-react';
import Link from 'next/link';
import { businessPath } from '@/lib/catalog/seo';
import { BusinessLogo } from './business-logo';

/** The supplier box beside a listing. */
export function SellerCard({ business }: { business: BusinessSummary }) {
  return (
    <section
      aria-label="Supplier"
      className="space-y-3.5 rounded-2xl border border-border bg-muted/60 p-4"
    >
      <p className="text-xs font-medium text-muted-foreground">Supplier</p>
      <div className="flex items-center gap-3">
        <BusinessLogo
          name={business.name}
          url={business.logo?.url}
          isPremium={business.isPremium}
          className="size-11 rounded-2xl"
        />
        <div className="min-w-0">
          <Link
            href={businessPath(business.slug)}
            className="line-clamp-1 text-sm font-bold text-foreground hover:text-primary"
          >
            {business.name}
          </Link>
          {business.isVerified && (
            <p className="flex items-center gap-1 text-xs font-semibold text-highlight mt-0.5">
              <BadgeCheck className="size-3.5" aria-hidden />
              Verified supplier
            </p>
          )}
        </div>
      </div>
      <p className="flex items-center gap-2 text-xs text-muted-foreground">
        <MapPin className="size-3.5 text-primary shrink-0" aria-hidden />
        {business.city.name}
      </p>
      <Button asChild variant="outline" size="sm" className="w-full rounded-xl bg-card">
        <Link href={businessPath(business.slug)}>
          View business profile
          <ArrowRight aria-hidden />
        </Link>
      </Button>
    </section>
  );
}
