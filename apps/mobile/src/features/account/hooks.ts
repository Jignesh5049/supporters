import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { DataExportStatus, type DeleteAccountInput } from '@supporters/shared';
import { accountApi } from '../../lib/api';
import { useViewerId } from '../social/use-viewer';

export const accountKeys = {
  deletion: (viewer: string) => ['account', 'deletion', viewer] as const,
  export: (viewer: string) => ['account', 'export', viewer] as const,
};

/** How often to check on an export that is still being built. */
export const EXPORT_POLL_MS = 4_000;

export function useDeletionPreview() {
  const viewerId = useViewerId();
  return useQuery({
    queryKey: accountKeys.deletion(viewerId ?? 'guest'),
    queryFn: () => accountApi.deletionPreview(),
    enabled: viewerId !== null,
    // Always fresh: it decides whether the button can work.
    staleTime: 0,
    gcTime: 0,
  });
}

export function useSendDeletionOtp() {
  return useMutation({ mutationFn: () => accountApi.sendDeletionOtp() });
}

export function useRequestDeletion() {
  return useMutation({
    mutationFn: (input: DeleteAccountInput) => accountApi.requestDeletion(input),
  });
}

/** The latest export; checks again while it is queued or processing. */
export function useLatestExport() {
  const viewerId = useViewerId();
  return useQuery({
    queryKey: accountKeys.export(viewerId ?? 'guest'),
    queryFn: () => accountApi.latestExport(),
    enabled: viewerId !== null,
    // The download link is short-lived: never reuse an old one.
    staleTime: 0,
    gcTime: 0,
    refetchInterval: (query) => {
      const status = query.state.data?.status;
      return status === DataExportStatus.Queued || status === DataExportStatus.Processing
        ? EXPORT_POLL_MS
        : false;
    },
  });
}

export function useRequestExport() {
  const queryClient = useQueryClient();
  const viewerId = useViewerId() ?? 'guest';
  return useMutation({
    mutationFn: () => accountApi.requestExport(),
    onSuccess: (created) => queryClient.setQueryData(accountKeys.export(viewerId), created),
  });
}
