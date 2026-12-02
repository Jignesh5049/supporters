import { ANALYTICS } from '@supporters/shared';
import type { PrismaClient } from '../../generated/prisma/client';
import { addDays, dayStart, dayValue, istDay } from './analytics.days';

export interface DayCounts {
  profileViews: number;
  listingClicks: number;
  postImpressions: number;
  enquiries: number;
  follows: number;
}

export const emptyCounts = (): DayCounts => ({
  profileViews: 0,
  listingClicks: 0,
  postImpressions: 0,
  enquiries: 0,
  follows: 0,
});

const DAY_MS = 24 * 60 * 60 * 1000;
const BATCH = 5_000;
const UPSERTS_PER_TRANSACTION = 200;

/**
 * One India-time day's totals per business: client-reported events from `analytics_events`, and
 * enquiries and follows counted from their own tables (the server never trusts a client for those).
 * A follow counts on the day it was made; one later undone is gone from the table and from the count.
 */
export async function countDay(
  prisma: PrismaClient,
  day: string,
  businessId?: string,
): Promise<Map<string, DayCounts>> {
  const byBusiness = new Map<string, DayCounts>();
  const entry = (id: string) => {
    let counts = byBusiness.get(id);
    if (!counts) byBusiness.set(id, (counts = emptyCounts()));
    return counts;
  };
  const scope = businessId ? { businessId } : {};
  const created = { gte: dayStart(day), lt: dayStart(addDays(day, 1)) };

  const [events, enquiries, follows] = await Promise.all([
    prisma.analyticsEvent.groupBy({
      by: ['businessId', 'type'],
      where: { day: dayValue(day), ...scope },
      _count: { _all: true },
    }),
    prisma.enquiry.groupBy({
      by: ['businessId'],
      where: { createdAt: created, ...scope },
      _count: { _all: true },
    }),
    prisma.follow.groupBy({
      by: ['businessId'],
      where: { createdAt: created, ...scope },
      _count: { _all: true },
    }),
  ]);
  for (const row of events) {
    const counts = entry(row.businessId);
    if (row.type === 'profile_view') counts.profileViews = row._count._all;
    else if (row.type === 'listing_click') counts.listingClicks = row._count._all;
    else counts.postImpressions = row._count._all;
  }
  for (const row of enquiries) entry(row.businessId).enquiries = row._count._all;
  for (const row of follows) entry(row.businessId).follows = row._count._all;
  return byBusiness;
}

/**
 * The nightly rollup (backend spec, Queues: cron): writes `analytics_daily` for yesterday and the
 * day before, in India time. Doing the day before again heals a run that was missed or that raced
 * a late event; an upsert makes repeats harmless. Today is read live by the Hub, never rolled up here.
 */
export async function rollUpAnalytics(prisma: PrismaClient, now = new Date()) {
  const today = istDay(now);
  let rows = 0;
  for (const day of [addDays(today, -2), addDays(today, -1)]) {
    const counts = [...(await countDay(prisma, day))];
    for (let i = 0; i < counts.length; i += UPSERTS_PER_TRANSACTION) {
      await prisma.$transaction(
        counts.slice(i, i + UPSERTS_PER_TRANSACTION).map(([businessId, values]) =>
          prisma.analyticsDaily.upsert({
            where: { businessId_day: { businessId, day: dayValue(day) } },
            create: { businessId, day: dayValue(day), ...values },
            update: values,
          }),
        ),
      );
    }
    rows += counts.length;
  }
  return { rows };
}

/** Deletes raw events past their 90-day retention (backend spec, Security), in batches. */
export async function cleanUpAnalytics(prisma: PrismaClient, now = new Date()) {
  const before = new Date(now.getTime() - ANALYTICS.rawRetentionDays * DAY_MS);
  let events = 0;
  for (;;) {
    const deleted = await prisma.$executeRaw`
      DELETE FROM analytics_events WHERE id IN (
        SELECT id FROM analytics_events WHERE occurred_at < ${before} LIMIT ${BATCH})`;
    events += deleted;
    if (deleted < BATCH) break;
  }
  return { events };
}
