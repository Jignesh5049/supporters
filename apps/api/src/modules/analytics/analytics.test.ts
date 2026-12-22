import { randomUUID } from 'node:crypto';
import { ANALYTICS, RATE_LIMITS } from '@supporters/shared';
import { afterAll, beforeAll, beforeEach, describe, expect, it } from 'vitest';
import { type ReferenceData, call, referenceData, signUpOwner } from '../../test/catalog';
import { ownerAndBuyer, postWithKey } from '../../test/chat';
import {
  type MobileSession,
  type TestContext,
  createTestApp,
  nextIp,
  prisma,
  problemCode,
  resetState,
} from '../../test/helpers';
import { addDays, dayValue, istDay } from './analytics.days';
import { cleanUpAnalytics, rollUpAnalytics } from './analytics.rollup';

let ctx: TestContext;
let refs: ReferenceData;

beforeAll(async () => {
  ctx = await createTestApp();
  refs = await referenceData();
});
afterAll(async () => {
  await ctx.app.close();
});
beforeEach(resetState);

let owner: MobileSession;
let buyer: MobileSession;
let businessId: string;
let productId: string;
let postId: string;

beforeEach(async () => {
  ({
    owner,
    buyer,
    productId,
    business: { id: businessId },
  } = await ownerAndBuyer(ctx, refs));
  const post = await prisma.post.create({
    data: {
      businessId,
      type: 'update',
      body: 'Fresh stock',
      status: 'published',
      publishedAt: new Date(),
    },
  });
  postId = post.id;
});

const DAY_MS = 24 * 60 * 60 * 1000;
const guestSession = () => randomUUID().replaceAll('-', '');
const send = (body: object, as?: MobileSession) =>
  call(ctx, 'POST', '/v1/events', { ...(as ? { as } : {}), body });
const view = (id = businessId) => ({ type: 'profile_view', businessId: id });
const stored = () => prisma.analyticsEvent.findMany({ orderBy: { id: 'asc' } });
const analytics = (days = 7, as = owner) =>
  call(ctx, 'GET', `/v1/me/business/analytics?days=${days}`, { as });

describe('POST /v1/events', () => {
  it('takes a guest batch and a signed-in batch, and stores ids only', async () => {
    const sessionId = guestSession();
    const guest = await send({
      sessionId,
      events: [
        view(),
        { type: 'listing_click', listingId: productId },
        { type: 'post_impression', postId },
      ],
    });
    expect(guest.statusCode).toBe(204);
    expect((await send({ events: [view()] }, buyer)).statusCode).toBe(204);

    const rows = await stored();
    expect(rows).toHaveLength(4);
    expect(rows.map((row) => row.viewerKey).sort()).toEqual([
      `g:${sessionId}`,
      `g:${sessionId}`,
      `g:${sessionId}`,
      `u:${buyer.user.id}`,
    ]);
    expect(rows.every((row) => row.businessId === businessId)).toBe(true);
    expect(rows.find((row) => row.type === 'listing_click')?.targetId).toBe(productId);
    expect(rows.find((row) => row.type === 'post_impression')?.targetId).toBe(postId);
  });

  it('counts a viewer once per day, so a retried batch does not double count', async () => {
    const batch = {
      sessionId: guestSession(),
      events: [view(), view(), { type: 'post_impression', postId }],
    };
    expect((await send(batch)).statusCode).toBe(204);
    expect((await send(batch)).statusCode).toBe(204);
    expect(await prisma.analyticsEvent.count()).toBe(2);
    // Another viewer counts separately.
    await send({ sessionId: guestSession(), events: [view()] });
    expect(await prisma.analyticsEvent.count({ where: { type: 'profile_view' } })).toBe(2);
  });

  it('needs a session id from guests, and ignores one from signed-in users', async () => {
    const guest = await send({ events: [view()] });
    expect(guest.statusCode).toBe(400);
    expect(await prisma.analyticsEvent.count()).toBe(0);

    await send({ sessionId: guestSession(), events: [view()] }, buyer);
    expect((await stored())[0]?.viewerKey).toBe(`u:${buyer.user.id}`);
  });

  it('drops the owner’s own views and anything that is not public, without an error', async () => {
    await prisma.post.update({ where: { id: postId }, data: { hiddenAt: new Date() } });
    const response = await send(
      {
        events: [
          view(),
          { type: 'listing_click', listingId: productId },
          { type: 'post_impression', postId },
          view(randomUUID()),
          { type: 'listing_click', listingId: randomUUID() },
        ],
      },
      owner,
    );
    expect(response.statusCode).toBe(204);
    expect(await prisma.analyticsEvent.count()).toBe(0);

    await send({ sessionId: guestSession(), events: [{ type: 'post_impression', postId }] });
    expect(await prisma.analyticsEvent.count()).toBe(0);

    await prisma.business.update({ where: { id: businessId }, data: { hiddenAt: new Date() } });
    await send({
      sessionId: guestSession(),
      events: [view(), { type: 'listing_click', listingId: productId }],
    });
    expect(await prisma.analyticsEvent.count()).toBe(0);
  });

  it('rejects malformed batches: unknown types and keys, empty, too many, a bad session id', async () => {
    const sessionId = guestSession();
    const bad: object[] = [
      { sessionId, events: [] },
      { sessionId, events: [{ type: 'enquiry', businessId }] },
      { sessionId, events: [{ ...view(), extra: 1 }] },
      { sessionId, events: [{ type: 'profile_view', businessId: 'nope' }] },
      { sessionId, events: [view()], userId: buyer.user.id },
      { sessionId: 'short', events: [view()] },
      { sessionId, events: Array.from({ length: ANALYTICS.maxEventsPerBatch + 1 }, () => view()) },
      {},
    ];
    for (const body of bad) {
      expect((await send(body)).statusCode, JSON.stringify(body).slice(0, 80)).toBe(400);
    }
    const full = Array.from({ length: ANALYTICS.maxEventsPerBatch }, () => view());
    expect((await send({ sessionId, events: full })).statusCode).toBe(204);
  });

  it('refuses a body over the size cap', async () => {
    const response = await send({
      sessionId: guestSession(),
      events: [view()],
      pad: 'x'.repeat(20_000),
    });
    expect(response.statusCode).toBe(413);
  });

  it('limits batches per IP', async () => {
    const ip = nextIp();
    const post = () =>
      ctx.app.inject({
        method: 'POST',
        url: '/v1/events',
        remoteAddress: ip,
        payload: { sessionId: guestSession(), events: [view()] },
      });
    for (let i = 0; i < RATE_LIMITS.eventBatches.max; i += 1) {
      expect((await post()).statusCode).toBe(204);
    }
    const limited = await post();
    expect(limited.statusCode).toBe(429);
    expect(problemCode(limited)).toBe('RATE_LIMITED');
  });

  it('limits batches per signed-in user, even from many IPs', async () => {
    for (let i = 0; i < RATE_LIMITS.eventBatchesPerUser.max; i += 1) {
      expect((await send({ events: [view()] }, buyer)).statusCode).toBe(204);
    }
    expect((await send({ events: [view()] }, buyer)).statusCode).toBe(429);
  });
});

describe('GET /v1/me/business/analytics', () => {
  it('rejects guests and users without a business', async () => {
    expect((await call(ctx, 'GET', '/v1/me/business/analytics')).statusCode).toBe(401);
    expect((await analytics(7, buyer)).statusCode).toBe(403);
  });

  it('shows today live, zero-filled, with enquiries and follows counted from their own tables', async () => {
    await send({
      sessionId: guestSession(),
      events: [view(), { type: 'post_impression', postId }],
    });
    await send({ events: [view(), { type: 'listing_click', listingId: productId }] }, buyer);
    await call(ctx, 'PUT', `/v1/follows/${businessId}`, { as: buyer });
    const enquiry = await postWithKey(
      ctx,
      buyer,
      '/v1/enquiries',
      {
        productId,
        message: 'We need 500 units delivered to Pune next month.',
      },
      randomUUID(),
    );
    expect(enquiry.statusCode).toBe(201);

    const response = await analytics();
    expect(response.statusCode).toBe(200);
    const body = response.json();
    expect(body).toMatchObject({ days: 7, maxDays: 7, isPremium: false });
    expect(body.series).toHaveLength(7);
    expect(body.series.at(-1)).toEqual({
      day: istDay(new Date()),
      profileViews: 2,
      listingClicks: 1,
      postImpressions: 1,
      enquiries: 1,
      follows: 1,
    });
    expect(
      body.series.slice(0, 6).every((row: { profileViews: number }) => row.profileViews === 0),
    ).toBe(true);
    expect(body.totals).toEqual({
      profileViews: 2,
      listingClicks: 1,
      postImpressions: 1,
      enquiries: 1,
      follows: 1,
    });
    expect(body.conversion).toBe(0.5);
  });

  it('keeps 30 and 90 days for Premium, and reads only the caller’s own business', async () => {
    for (const days of [30, 90]) {
      const free = await analytics(days);
      expect(free.statusCode).toBe(403);
      expect(problemCode(free)).toBe('PREMIUM_REQUIRED');
    }
    for (const days of [1, 14, 'x']) {
      expect((await analytics(days as number)).statusCode).toBe(400);
    }

    await prisma.business.update({
      where: { id: businessId },
      data: { premiumUntil: new Date(Date.now() + 30 * DAY_MS) },
    });
    const premium = (await analytics(90)).json();
    expect(premium).toMatchObject({ days: 90, maxDays: 90, isPremium: true });
    expect(premium.series).toHaveLength(90);

    // Another owner's numbers never show up, whatever the query says: there is no id to pass.
    await send({ sessionId: guestSession(), events: [view()] });
    const { session: other } = await signUpOwner(ctx, refs, {
      name: 'Other Traders',
    });
    expect((await analytics(7, other)).json().totals.profileViews).toBe(0);
    expect(
      (
        await call(ctx, 'GET', `/v1/me/business/analytics?days=7&businessId=${businessId}`, {
          as: other,
        })
      ).statusCode,
    ).toBe(400);
  });

  it('serves a free plan whose Premium ended only the last 7 days', async () => {
    await prisma.business.update({
      where: { id: businessId },
      data: { premiumUntil: new Date(Date.now() - DAY_MS) },
    });
    expect((await analytics(30)).statusCode).toBe(403);
    expect((await analytics(7)).statusCode).toBe(200);
  });
});

describe('nightly rollup and retention', () => {
  it('rolls yesterday up into analytics_daily, and the Hub reads the stored days', async () => {
    await send({
      sessionId: guestSession(),
      events: [view(), { type: 'post_impression', postId }],
    });
    await call(ctx, 'PUT', `/v1/follows/${businessId}`, { as: buyer });

    // "Tomorrow" is when the job runs: the events are then yesterday's.
    const tomorrow = new Date(Date.now() + DAY_MS);
    expect(await rollUpAnalytics(prisma, tomorrow)).toEqual({ rows: 1 });
    const day = dayValue(istDay(new Date()));
    expect(
      await prisma.analyticsDaily.findUniqueOrThrow({
        where: { businessId_day: { businessId, day } },
      }),
    ).toMatchObject({
      profileViews: 1,
      postImpressions: 1,
      listingClicks: 0,
      enquiries: 0,
      follows: 1,
    });

    // Running it again changes nothing.
    await rollUpAnalytics(prisma, tomorrow);
    expect(await prisma.analyticsDaily.count()).toBe(1);

    // A stored row, not the raw events, feeds days before yesterday.
    const today = istDay(new Date());
    await prisma.analyticsDaily.create({
      data: { businessId, day: dayValue(addDays(today, -3)), profileViews: 9, enquiries: 3 },
    });
    const series = (await analytics(7)).json().series as { day: string; profileViews: number }[];
    expect(series.find((row) => row.day === addDays(today, -3))?.profileViews).toBe(9);
  });

  it('deletes raw events past 90 days and keeps the rollup', async () => {
    const old = new Date(Date.now() - (ANALYTICS.rawRetentionDays + 1) * DAY_MS);
    const recent = new Date(Date.now() - (ANALYTICS.rawRetentionDays - 1) * DAY_MS);
    const row = (occurredAt: Date, viewerKey: string) => ({
      type: 'profile_view' as const,
      businessId,
      targetId: businessId,
      viewerKey,
      day: dayValue(istDay(occurredAt)),
      occurredAt,
    });
    await prisma.analyticsEvent.createMany({ data: [row(old, 'g:old'), row(recent, 'g:recent')] });
    await prisma.analyticsDaily.create({
      data: { businessId, day: dayValue(istDay(old)), profileViews: 4 },
    });

    expect(await cleanUpAnalytics(prisma)).toEqual({ events: 1 });
    expect((await stored()).map((event) => event.viewerKey)).toEqual(['g:recent']);
    expect(await prisma.analyticsDaily.count()).toBe(1);
  });
});
