import { PLAN_LIMITS, type Analytics, type AnalyticsBatch } from '@supporters/shared';
import type { PrismaClient } from '../../generated/prisma/client';
import { AppError, ErrorCode, invalidField } from '../../lib/errors';
import { type BusinessesService, PUBLIC_OWNER, isPremium } from '../businesses/businesses.service';
import { PUBLIC_POST } from '../posts/posts.service';
import { addDays, dayRange, dayValue, istDay } from './analytics.days';
import { type DayCounts, countDay, emptyCounts } from './analytics.rollup';

interface NewEvent {
  type: 'profile_view' | 'listing_click' | 'post_impression';
  businessId: string;
  targetId: string;
}

const PUBLIC_LISTING = { status: 'published', deletedAt: null, business: PUBLIC_OWNER } as const;
const withOwner = {
  select: { id: true, businessId: true, business: { select: { ownerUserId: true } } },
} as const;

const premiumRequired = () =>
  new AppError(403, ErrorCode.PremiumRequired, 'Premium shows more than 7 days of analytics');

export class AnalyticsService {
  constructor(
    private readonly prisma: PrismaClient,
    private readonly businesses: BusinessesService,
    private readonly now: () => Date = () => new Date(),
  ) {}

  /**
   * Stores a batch of client events. Events about anything that is not public, unknown ids, and the
   * owner's own views are dropped without an error (a client cannot tell them apart from a stale
   * page, and must not learn which ids exist). A repeat of an event the same viewer already sent
   * today is dropped by the unique index, so a retried batch cannot double count.
   */
  async ingest(userId: string | null, batch: AnalyticsBatch): Promise<void> {
    const viewerKey = userId ? `u:${userId}` : batch.sessionId ? `g:${batch.sessionId}` : null;
    if (!viewerKey) throw invalidField('sessionId', 'Required when you are signed out');

    const profileIds = new Set<string>();
    const listingIds = new Set<string>();
    const postIds = new Set<string>();
    for (const event of batch.events) {
      if (event.type === 'profile_view') profileIds.add(event.businessId);
      else if (event.type === 'listing_click') listingIds.add(event.listingId);
      else postIds.add(event.postId);
    }
    const [businesses, products, services, posts] = await Promise.all([
      this.prisma.business.findMany({
        where: { id: { in: [...profileIds] }, ...PUBLIC_OWNER },
        select: { id: true, ownerUserId: true },
      }),
      this.prisma.product.findMany({
        where: { id: { in: [...listingIds] }, ...PUBLIC_LISTING },
        ...withOwner,
      }),
      this.prisma.service.findMany({
        where: { id: { in: [...listingIds] }, ...PUBLIC_LISTING },
        ...withOwner,
      }),
      this.prisma.post.findMany({
        where: { id: { in: [...postIds] }, ...PUBLIC_POST },
        ...withOwner,
      }),
    ]);

    // The owner's own views and clicks are not analytics (product spec, Business Hub).
    const isOthers = (ownerUserId: string) => ownerUserId !== userId;
    const rows: NewEvent[] = [
      ...businesses
        .filter((b) => isOthers(b.ownerUserId))
        .map((b) => ({ type: 'profile_view' as const, businessId: b.id, targetId: b.id })),
      ...[...products, ...services]
        .filter((l) => isOthers(l.business.ownerUserId))
        .map((l) => ({
          type: 'listing_click' as const,
          businessId: l.businessId,
          targetId: l.id,
        })),
      ...posts
        .filter((p) => isOthers(p.business.ownerUserId))
        .map((p) => ({
          type: 'post_impression' as const,
          businessId: p.businessId,
          targetId: p.id,
        })),
    ];
    if (rows.length === 0) return;
    const day = dayValue(istDay(this.now()));
    await this.prisma.analyticsEvent.createMany({
      data: rows.map((row) => ({ ...row, viewerKey, day })),
      skipDuplicates: true,
    });
  }

  /** The owner's daily figures. Ownership is the query: the business is the caller's own, never a parameter. */
  async forOwner(userId: string, days: number): Promise<Analytics> {
    const business = await this.businesses.requireOwned(userId);
    const now = this.now();
    const premium = isPremium(business, now);
    const maxDays = premium ? PLAN_LIMITS.premium.analyticsDays : PLAN_LIMITS.free.analyticsDays;
    if (days > maxDays) throw premiumRequired();

    const today = istDay(now);
    const yesterday = addDays(today, -1);
    const first = addDays(today, 1 - days);

    // The rollup has them only after midnight, so yesterday and today are counted live.
    const stored = await this.prisma.analyticsDaily.findMany({
      where: { businessId: business.id, day: { gte: dayValue(first), lt: dayValue(yesterday) } },
    });
    const byDay = new Map<string, DayCounts>(
      stored.map((row) => [row.day.toISOString().slice(0, 10), row]),
    );
    for (const day of [yesterday, today]) {
      if (day < first) continue;
      const live = await countDay(this.prisma, day, business.id);
      byDay.set(day, live.get(business.id) ?? emptyCounts());
    }

    const series = dayRange(first, today).map((day) => {
      const { profileViews, listingClicks, postImpressions, enquiries, follows } =
        byDay.get(day) ?? emptyCounts();
      return { day, profileViews, listingClicks, postImpressions, enquiries, follows };
    });
    const totals = series.reduce(
      (sum, row) => ({
        profileViews: sum.profileViews + row.profileViews,
        listingClicks: sum.listingClicks + row.listingClicks,
        postImpressions: sum.postImpressions + row.postImpressions,
        enquiries: sum.enquiries + row.enquiries,
        follows: sum.follows + row.follows,
      }),
      emptyCounts(),
    );

    // The platform average uses rolled-up days only, so it is a day or two behind.
    const platform = await this.prisma.analyticsDaily.aggregate({
      where: { day: { gte: dayValue(first), lt: dayValue(yesterday) } },
      _sum: { profileViews: true, enquiries: true },
    });
    const ratio = (enquiries: number, views: number) => (views > 0 ? enquiries / views : null);
    return {
      days,
      maxDays,
      isPremium: premium,
      series,
      totals,
      conversion: ratio(totals.enquiries, totals.profileViews),
      platformConversion: ratio(platform._sum.enquiries ?? 0, platform._sum.profileViews ?? 0),
    };
  }
}
