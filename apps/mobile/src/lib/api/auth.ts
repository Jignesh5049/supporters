import {
  authResponseSchema,
  meSchema,
  type LoginInput,
  type RegisterInput,
  type ResetPasswordInput,
  type SendOtpInput,
  type VerifyOtpInput,
} from '@supporters/shared';
import { z } from 'zod';
import type { ApiClient } from './client';

const sendOtpResponseSchema = z.object({
  expiresIn: z.number(),
  resendAfter: z.number(),
});

const verifyOtpResponseSchema = z.object({
  verified: z.literal(true),
});

/** Auth endpoints from the backend spec. Paths are relative to the `/v1` base URL. */
export function createAuthApi(client: ApiClient) {
  return {
    /** 202 with `{ expiresIn, resendAfter }`. */
    sendOtp: (input: SendOtpInput) =>
      client.request('/auth/otp/send', {
        method: 'POST',
        body: input,
        auth: false,
        schema: sendOtpResponseSchema,
      }),
    /** Non-consuming OTP check used by step 1 of the registration wizard. */
    verifyOtp: (input: VerifyOtpInput) =>
      client.request('/auth/otp/verify', {
        method: 'POST',
        body: input,
        auth: false,
        schema: verifyOtpResponseSchema,
      }),
    register: (input: RegisterInput) =>
      client.request('/auth/register', {
        method: 'POST',
        body: input,
        auth: false,
        schema: authResponseSchema,
      }),
    login: (input: LoginInput) =>
      client.request('/auth/login', {
        method: 'POST',
        body: input,
        auth: false,
        schema: authResponseSchema,
      }),
    /** Revokes the session that owns this refresh token; works with an expired access token. */
    logout: (refreshToken: string) =>
      client.request('/auth/logout', { method: 'POST', body: { refreshToken }, auth: false }),
    resetPassword: (input: ResetPasswordInput) =>
      client.request('/auth/password/reset', { method: 'POST', body: input, auth: false }),
    me: () => client.request('/me', { schema: meSchema }),
  };
}

export type AuthApi = ReturnType<typeof createAuthApi>;
