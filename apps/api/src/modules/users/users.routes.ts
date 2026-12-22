import {
  changePasswordSchema,
  interestsResponseSchema,
  meSchema,
  revokeOthersResponseSchema,
  sessionsResponseSchema,
  updateInterestsSchema,
  updateMeSchema,
} from '@supporters/shared';
import type { FastifyPluginAsyncZod } from 'fastify-type-provider-zod';
import { z } from 'zod';
import { notFound, unauthenticated } from '../../lib/errors';
import { clearSessionCookies, isHeaderMode } from '../auth/auth.cookies';
import { signedIn } from '../businesses/businesses.routes';

export const usersRoutes: FastifyPluginAsyncZod = async (app) => {
  const { users, sessions, auth } = app.services;

  app.get(
    '/me',
    { config: { auth: 'user' }, schema: { response: { 200: meSchema } } },
    async (request) => {
      const me = request.auth ? await users.getMe(request.auth.userId) : null;
      if (!me) throw unauthenticated();
      return me;
    },
  );

  app.patch(
    '/me',
    { config: { auth: 'user' }, schema: { body: updateMeSchema, response: { 200: meSchema } } },
    async (request) => {
      const me = await users.updateMe(signedIn(request.auth).userId, request.body);
      if (!me) throw unauthenticated();
      return me;
    },
  );

  app.get(
    '/me/interests',
    { config: { auth: 'user' }, schema: { response: { 200: interestsResponseSchema } } },
    async (request) => users.getInterests(signedIn(request.auth).userId),
  );

  app.put(
    '/me/interests',
    {
      config: { auth: 'user' },
      schema: { body: updateInterestsSchema, response: { 200: interestsResponseSchema } },
    },
    async (request) => users.setInterests(signedIn(request.auth).userId, request.body),
  );

  app.get(
    '/me/sessions',
    { config: { auth: 'user' }, schema: { response: { 200: sessionsResponseSchema } } },
    async (request, reply) => {
      reply.header('cache-control', 'no-store');
      const { userId, sessionId } = signedIn(request.auth);
      return { data: await sessions.listForUser(userId, sessionId) };
    },
  );

  app.post(
    '/me/sessions/revoke-others',
    {
      config: { auth: 'user' },
      schema: { body: z.strictObject({}).nullish(), response: { 200: revokeOthersResponseSchema } },
    },
    async (request) => {
      const { userId, sessionId } = signedIn(request.auth);
      const revoked = await sessions.revokeAllForUser(userId, sessionId);
      return { revoked: revoked.length };
    },
  );

  /** Revoking the current session signs this client out too. */
  app.delete(
    '/me/sessions/:id',
    {
      config: { auth: 'user' },
      schema: { params: z.strictObject({ id: z.uuid() }), response: { 204: z.null() } },
    },
    async (request, reply) => {
      const { userId, sessionId } = signedIn(request.auth);
      if (!(await sessions.revokeOwned(userId, request.params.id))) throw notFound();
      if (request.params.id === sessionId && !isHeaderMode(request)) clearSessionCookies(reply);
      return reply.status(204).send(null);
    },
  );

  app.post(
    '/me/password',
    {
      config: { auth: 'user' },
      schema: { body: changePasswordSchema, response: { 204: z.null() } },
    },
    async (request, reply) => {
      const { userId, sessionId } = signedIn(request.auth);
      await auth.changePassword(userId, sessionId, request.body);
      return reply.status(204).send(null);
    },
  );
};
