import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import type { ChangePasswordInput, UpdateInterestsInput, UpdateMeInput } from '@supporters/shared';
import { ApiError, ApiErrorCode, meApi, messageForError } from '../../lib/api';
import { useSessionStore } from '../../stores/session-store';
import { searchKeys } from '../search/hooks';
import { useViewerId } from '../social/use-viewer';

export const meKeys = {
  sessions: (viewer: string) => ['me', 'sessions', viewer] as const,
};

export function useSessions() {
  const viewerId = useViewerId();
  return useQuery({
    queryKey: meKeys.sessions(viewerId ?? 'guest'),
    queryFn: () => meApi.sessions(),
    enabled: viewerId !== null,
    staleTime: 0,
  });
}

export function useRevokeSession() {
  const queryClient = useQueryClient();
  const viewerId = useViewerId() ?? 'guest';
  return useMutation({
    mutationFn: (id: string) => meApi.revokeSession(id),
    onSuccess: () => queryClient.invalidateQueries({ queryKey: meKeys.sessions(viewerId) }),
  });
}

export function useRevokeOtherSessions() {
  const queryClient = useQueryClient();
  const viewerId = useViewerId() ?? 'guest';
  return useMutation({
    mutationFn: () => meApi.revokeOtherSessions(),
    onSuccess: () => queryClient.invalidateQueries({ queryKey: meKeys.sessions(viewerId) }),
  });
}

export function useChangePassword() {
  return useMutation({ mutationFn: (input: ChangePasswordInput) => meApi.changePassword(input) });
}

/** The reason a password change was refused, from the field the API names when it names one. */
export function passwordErrorMessage(error: unknown): string {
  if (error instanceof ApiError) {
    if (error.code === ApiErrorCode.PasswordBreached) return messageForError(error);
    const field = error.fieldErrors.find(
      (item) => item.path === 'currentPassword' || item.path === 'newPassword',
    );
    if (field) return field.message;
  }
  return messageForError(error);
}

/** PATCH /v1/me; the session store takes the answer so every screen shows the new name. */
export function useUpdateMe() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (input: UpdateMeInput) => meApi.update(input),
    onSuccess: (me, variables) => {
      useSessionStore.getState().setSignedIn(me);
      if (variables.cityId !== undefined) {
        void queryClient.invalidateQueries({ queryKey: ['feed'] });
        void queryClient.invalidateQueries({ queryKey: searchKeys.all });
      }
    },
  });
}

export function useSaveInterests() {
  return useMutation({ mutationFn: (input: UpdateInterestsInput) => meApi.setInterests(input) });
}
