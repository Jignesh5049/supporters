import { z } from 'zod';
import { ANALYTICS, PLAN_LIMITS } from '../limits';

/**
 * What a client may report (backend spec, API surface: Events). Only ids: the server works out the
 * business, ignores the owner's own views and counts each viewer once per day. Enquiries and
 * follows are never reported; the server counts them from its own tables.
 */
export const analyticsEventSchema = z.discriminatedUnion('type', [
  z.strictObject({ type: z.literal('profile_view'), businessId: z.uuid() }),
  z.strictObject({ type: z.literal('listing_click'), listingId: z.uuid() }),
  z.strictObject({ type: z.literal('post_impression'), postId: z.uuid() }),
]);
export type AnalyticsEvent = z.infer<typeof analyticsEventSchema>;

export const analyticsBatchSchema = z.strictObject({
  /** A random id the client keeps per install or tab, so guests can be counted once. Ignored when signed in. */
  sessionId: z
    .string()
    .regex(/^[A-Za-z0-9_-]{16,64}$/)
    .optional(),
  events: z.array(analyticsEventSchema).min(1).max(ANALYTICS.maxEventsPerBatch),
});
export type AnalyticsBatch = z.infer<typeof analyticsBatchSchema>;

export const analyticsQuerySchema = z.strictObject({
  days: z.coerce
    .number()
    .int()
    .refine((days) => (ANALYTICS.windowDays as readonly number[]).includes(days), {
      message: `Use one of ${ANALYTICS.windowDays.join(', ')}`,
    })
    .default(PLAN_LIMITS.free.analyticsDays),
});
export type AnalyticsQuery = z.infer<typeof analyticsQuerySchema>;

const countsShape = {
  profileViews: z.int().nonnegative(),
  listingClicks: z.int().nonnegative(),
  postImpressions: z.int().nonnegative(),
  enquiries: z.int().nonnegative(),
  follows: z.int().nonnegative(),
};

export const analyticsDaySchema = z.strictObject({
  /** The day in India time, `YYYY-MM-DD`. */
  day: z.string(),
  ...countsShape,
});

export const analyticsSchema = z.strictObject({
  days: z.int(),
  /** The longest window this plan may read. */
  maxDays: z.int(),
  isPremium: z.boolean(),
  /** One entry per day, oldest first, zero-filled. */
  series: z.array(analyticsDaySchema),
  totals: z.strictObject(countsShape),
  /** Enquiries ÷ profile views over the window (null with no views), and the same across all businesses. */
  conversion: z.number().nullable(),
  platformConversion: z.number().nullable(),
});
export type Analytics = z.infer<typeof analyticsSchema>;
