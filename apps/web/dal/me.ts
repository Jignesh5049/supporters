import 'server-only';
import { type Me, meSchema } from '@supporters/shared';
import { redirect } from 'next/navigation';
import { cache } from 'react';
import { loginUrlFor } from '@/lib/auth/session-cookies';
import { apiGet } from './api-fetch';

/**
 * The signed-in account in full (`GET /v1/me`), for the profile and settings pages that show
 * contact details. `getSession` keeps those out of everything else on purpose.
 */
export const getMe = cache((): Promise<Me | null> =>
  apiGet('/v1/me', meSchema, { withSession: true }),
);

/** For signed-in pages: the account, or a redirect to sign in that returns to `path`. */
export async function requireMe(path: string): Promise<Me> {
  const me = await getMe();
  if (!me) redirect(loginUrlFor(path));
  return me;
}
