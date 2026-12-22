import {
  RATE_LIMITS,
  analyticsBatchSchema,
  analyticsQuerySchema,
  analyticsSchema,
} from '@supporters/shared';
import type { FastifyPluginAsyncZod } from 'fastify-type-provider-zod';
import { rateLimited } from '../../lib/errors';
import { signedIn } from '../businesses/businesses.routes';

/** A full batch of 50 events is about 5 KB; anything near this is not from our clients. */
const EVENTS_BODY_LIMIT = 16 * 1024;

export const analyticsRoutes: FastifyPluginAsyncZod = async (app) => {
  const { analytics } = app.services;

  // Public: guests browse too. Per-IP budget always, per-user budget as well when signed in.
  app.post(
    '/events',
    {
      bodyLimit: EVENTS_BODY_LIMIT,
      schema: { body: analyticsBatchSchema },
      onRequest: async (request) => {
        const userId = request.accessClaims()?.sub;
        const budgets = [
          { key: `events:ip:${request.ip}`, ...RATE_LIMITS.eventBatches },
          ...(userId ? [{ key: `events:user:${userId}`, ...RATE_LIMITS.eventBatchesPerUser }] : []),
        ];
        for (const { key, max, windowSec } of budgets) {
          const result = await app.limiter.hit(key, max, windowSec);
          if (!result.allowed) throw rateLimited(Math.max(1, Math.ceil(result.resetMs / 1000)));
        }
      },
    },
    async (request, reply) => {
      await analytics.ingest(request.auth?.userId ?? null, request.body);
      return reply.status(204).send();
    },
  );

  app.get(
    '/me/business/analytics',
    {
      config: { auth: 'user' },
      schema: { querystring: analyticsQuerySchema, response: { 200: analyticsSchema } },
    },
    async (request) => analytics.forOwner(signedIn(request.auth).userId, request.query.days),
  );
};
