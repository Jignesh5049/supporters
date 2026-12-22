import 'server-only';
import { cache } from 'react';
import type { ChromeViewer } from '@/components/layout/viewer-types';
import { getMyBusiness } from './my-business';
import { getSession } from './session';

export type { ChromeViewer };

/**
 * Reads session and business ownership once per request on the server so
 * normal users without a business never trigger client-side 404 noise.
 */
export const getChromeViewer = cache(async (): Promise<ChromeViewer | null> => {
  const session = await getSession();
  if (!session) return null;

  const business = session.role === 'admin' ? null : await getMyBusiness();
  return {
    name: session.name,
    hasBusiness: business !== null,
    businessName: business?.name ?? null,
    businessSlug: business?.slug ?? null,
    isPremium: business?.isPremium ?? false,
  };
});
