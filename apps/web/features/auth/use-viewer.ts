'use client';

import { type Me, meSchema } from '@supporters/shared';
import { useQuery } from '@tanstack/react-query';
import { useConnectionStatus } from '@/features/messaging/use-chat';
import { api } from '@/lib/api/client';

/**
 * The signed-in account for client chrome such as the sidebar card; null while signed out. The
 * chat socket runs only while signed in, so its status doubles as the session signal (the same
 * gate the nav badges use), and a signed-out visitor never triggers a 401 redirect.
 */
export function useViewer(): Me | null {
  const isSignedIn = useConnectionStatus() !== 'idle';
  const { data } = useQuery({
    queryKey: ['me'],
    queryFn: async () => meSchema.parse(await api.request('/v1/me')),
    enabled: isSignedIn,
    staleTime: 5 * 60_000,
  });
  return isSignedIn ? (data ?? null) : null;
}
