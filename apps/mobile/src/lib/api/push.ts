import { registerPushTokenSchema, type RegisterPushTokenInput } from '@supporters/shared';
import type { ApiClient } from './client';

export interface PushApi {
  /** Registers this device's Expo push token for the signed-in session (POST /v1/me/push-tokens). */
  registerToken(input: RegisterPushTokenInput): Promise<void>;
}

export function createPushApi(client: ApiClient): PushApi {
  return {
    registerToken: (input) =>
      client.request('/me/push-tokens', {
        method: 'POST',
        body: registerPushTokenSchema.parse(input),
      }),
  };
}
