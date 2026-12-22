import {
  dataExportResponseSchema,
  dataExportSchema,
  deleteAccountResponseSchema,
  deleteAccountSchema,
  deletionOtpSentSchema,
  deletionPreviewSchema,
  OTP,
  RATE_LIMITS,
} from '@supporters/shared';
import type { FastifyRequest } from 'fastify';
import type { FastifyPluginAsyncZod } from 'fastify-type-provider-zod';
import { z } from 'zod';
import { signedIn } from '../businesses/businesses.routes';

const meta = (request: FastifyRequest) => ({
  ip: request.ip,
  userAgent: request.headers['user-agent'],
});

/**
 * `/me/delete` and `/me/export`: the DPDP account rights (backend spec, Security: Data
 * protection). Everything is scoped by the user id in the token, and nothing here is cached.
 * Deleting needs the password or a texted code on top of the session (re-authentication).
 */
export const accountRoutes: FastifyPluginAsyncZod = async (app) => {
  const { account } = app.services;

  app.get(
    '/me/delete',
    { config: { auth: 'user' }, schema: { response: { 200: deletionPreviewSchema } } },
    async (request, reply) => {
      reply.header('cache-control', 'no-store');
      return account.preview(signedIn(request.auth).userId);
    },
  );

  app.post(
    '/me/delete/otp',
    { config: { auth: 'user' }, schema: { response: { 202: deletionOtpSentSchema } } },
    async (request, reply) => {
      reply.header('cache-control', 'no-store');
      await account.sendDeletionOtp(signedIn(request.auth).userId, meta(request));
      return reply
        .status(202)
        .send({ expiresIn: OTP.ttlSec, resendAfter: RATE_LIMITS.otpSendCooldownSec });
    },
  );

  app.post(
    '/me/delete',
    {
      config: { auth: 'user' },
      schema: { body: deleteAccountSchema, response: { 202: deleteAccountResponseSchema } },
    },
    async (request, reply) => {
      reply.header('cache-control', 'no-store');
      const scheduled = await account.requestDeletion(
        signedIn(request.auth).userId,
        request.body,
        meta(request),
      );
      return reply.status(202).send(scheduled);
    },
  );

  app.post(
    '/me/export',
    {
      config: { auth: 'user' },
      schema: { body: z.strictObject({}).nullish(), response: { 202: dataExportSchema } },
    },
    async (request, reply) => {
      reply.header('cache-control', 'no-store');
      const created = await account.requestExport(signedIn(request.auth).userId, meta(request));
      return reply.status(202).send(created);
    },
  );

  app.get(
    '/me/export',
    { config: { auth: 'user' }, schema: { response: { 200: dataExportResponseSchema } } },
    async (request, reply) => {
      reply.header('cache-control', 'no-store');
      return { export: await account.latestExport(signedIn(request.auth).userId) };
    },
  );
};
