'use client';

import {
  type LoginInput,
  type RegisterInput,
  type ResetPasswordInput,
  type SendOtpInput,
  type VerifyOtpInput,
  authResponseSchema,
} from '@supporters/shared';
import { useMutation, useQueryClient } from '@tanstack/react-query';
import { useRouter } from 'next/navigation';
import type { z } from 'zod';
import { api } from '@/lib/api/client';

export type AuthUser = z.infer<typeof authResponseSchema>['user'];

interface OtpSent {
  expiresIn: number;
  resendAfter: number;
}

const signedInUser = async (promise: Promise<unknown>) =>
  authResponseSchema.parse(await promise).user;

export const authApi = {
  sendOtp: (input: SendOtpInput) =>
    api.request<OtpSent>('/v1/auth/otp/send', { method: 'POST', body: input }),
  verifyOtp: (input: VerifyOtpInput) =>
    api.request<{ verified: true }>('/v1/auth/otp/verify', { method: 'POST', body: input }),
  register: (input: RegisterInput) =>
    signedInUser(api.request('/v1/auth/register', { method: 'POST', body: input })),
  login: (input: LoginInput) =>
    signedInUser(api.request('/v1/auth/login', { method: 'POST', body: input })),
  resetPassword: (input: ResetPasswordInput) =>
    api.request('/v1/auth/password/reset', { method: 'POST', body: input }),
  logout: () => api.request('/v1/auth/logout', { method: 'POST' }),
};

export const useSendOtp = () => useMutation({ mutationFn: authApi.sendOtp });
export const useVerifyOtp = () => useMutation({ mutationFn: authApi.verifyOtp });
export const useResetPassword = () => useMutation({ mutationFn: authApi.resetPassword });

/** Sign-in and sign-out change the session, so drop cached data and re-render server parts. */
function useSessionChange() {
  const router = useRouter();
  const queryClient = useQueryClient();
  return (path?: string) => {
    queryClient.clear();
    if (path) {
      router.replace(path);
    }
    router.refresh();
  };
}

export function useRegister(onSuccessPath?: string, onAuthenticated?: (user: AuthUser) => void) {
  const changeSession = useSessionChange();
  return useMutation({
    mutationFn: authApi.register,
    onSuccess: (user) => {
      changeSession(onSuccessPath);
      onAuthenticated?.(user);
    },
  });
}

export function useLogin(onSuccessPath?: string, onAuthenticated?: (user: AuthUser) => void) {
  const changeSession = useSessionChange();
  return useMutation({
    mutationFn: authApi.login,
    onSuccess: (user) => {
      changeSession(onSuccessPath);
      onAuthenticated?.(user);
    },
  });
}

export function useLogout() {
  const changeSession = useSessionChange();
  // Signed out locally even if the API call fails: the cookies may already be gone.
  return useMutation({ mutationFn: authApi.logout, onSettled: () => changeSession('/') });
}
