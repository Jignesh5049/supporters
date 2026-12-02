'use client';

import { myBusinessSchema } from '@supporters/shared';
import { Skeleton } from '@supporters/ui-web/components/skeleton';
import { useQuery } from '@tanstack/react-query';
import { api } from '@/lib/api/client';
import { HubHeader } from './hub-header';
import { toHubBusiness } from './hub-mappers';

/**
 * The Business Hub header for client pages that cannot get the business from the server (the
 * Trade Analytics screen). Server pages render `HubHeader` with `toHubBusiness` directly.
 */
export function BusinessNavHeader() {
  const { data } = useQuery({
    queryKey: ['my-business'],
    queryFn: async () => myBusinessSchema.parse(await api.request('/v1/me/business')),
    staleTime: 60_000,
  });
  if (!data) return <Skeleton className="h-24 w-full rounded-2xl" aria-busy="true" />;
  return <HubHeader business={toHubBusiness(data)} />;
}
