import { Info } from 'lucide-react';

/** Published products plus services against the plan's cap (null: Premium, no cap). */
export interface ListingLimit {
  published: number;
  limit: number | null;
}

export const isAtLimit = ({ published, limit }: ListingLimit) =>
  limit !== null && published >= limit;

/** "12 of 25 published" for the Hub lists; null on Premium. */
export function listingUsage({ published, limit }: ListingLimit): string | null {
  return limit === null ? null : `${published} of ${limit} published listings used`;
}

/**
 * The free-plan limit message (product spec: 25 published listings,
 * Decisions #7). The API enforces it; this explains it before a save fails.
 */
export function ListingLimitNotice({ limit }: { limit: ListingLimit }) {
  if (!isAtLimit(limit)) return null;
  return (
    <div
      role="status"
      className="flex items-start gap-3 rounded-2xl border border-warning/30 bg-warning-soft/80 p-4 text-sm text-foreground"
    >
      <span className="flex size-8 shrink-0 items-center justify-center rounded-xl bg-warning/15 text-warning">
        <Info className="size-4" aria-hidden />
      </span>
      <p>
        You have published {limit.published} of {limit.limit} listings, the free plan limit for
        products and services combined. Save new listings as drafts, unpublish or archive one, or
        upgrade to Premium for unlimited listings.
      </p>
    </div>
  );
}
