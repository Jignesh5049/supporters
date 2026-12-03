import {
  changePasswordSchema,
  interestsResponseSchema,
  meSchema,
  revokeOthersResponseSchema,
  sessionsResponseSchema,
  updateInterestsSchema,
  updateMeSchema,
  type ChangePasswordInput,
  type InterestsResponse,
  type Me,
  type RevokeOthersResponse,
  type Session,
  type UpdateInterestsInput,
  type UpdateMeInput,
} from '@supporters/shared';
import type { ApiClient } from './client';
import { seg } from './query-string';

export interface MeApi {
  /** PATCH /v1/me: name and city. Email changes are not supported by the API. */
  update(input: UpdateMeInput): Promise<Me>;
  /** GET /v1/me/sessions: signed-in devices, most recently used first. */
  sessions(): Promise<Session[]>;
  /** DELETE /v1/me/sessions/:id. Revoking the current one signs this device out. */
  revokeSession(id: string): Promise<void>;
  /** POST /v1/me/sessions/revoke-others. */
  revokeOtherSessions(): Promise<RevokeOthersResponse>;
  /** POST /v1/me/password: other sessions are signed out, this one stays. */
  changePassword(input: ChangePasswordInput): Promise<void>;
  interests(): Promise<InterestsResponse>;
  setInterests(input: UpdateInterestsInput): Promise<InterestsResponse>;
}

export function createMeApi(client: ApiClient): MeApi {
  return {
    update: (input) =>
      client.request('/me', {
        method: 'PATCH',
        body: updateMeSchema.parse(input),
        schema: meSchema,
      }),
    sessions: async () =>
      (await client.request('/me/sessions', { schema: sessionsResponseSchema })).data,
    revokeSession: (id) => client.request(`/me/sessions/${seg(id)}`, { method: 'DELETE' }),
    revokeOtherSessions: () =>
      client.request('/me/sessions/revoke-others', {
        method: 'POST',
        schema: revokeOthersResponseSchema,
      }),
    changePassword: (input) =>
      client.request('/me/password', {
        method: 'POST',
        body: changePasswordSchema.parse(input),
      }),
    interests: () => client.request('/me/interests', { schema: interestsResponseSchema }),
    setInterests: (input) =>
      client.request('/me/interests', {
        method: 'PUT',
        body: updateInterestsSchema.parse(input),
        schema: interestsResponseSchema,
      }),
  };
}
