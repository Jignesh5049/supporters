import { z } from 'zod';
import { dateOfBirthSchema, passwordSchema, personNameSchema } from './auth';

// The signed-in user's own account: profile edits, sessions, password, interests.

/** Most categories a user can mark as interests during onboarding. */
export const MAX_INTERESTS = 20;

/** Only the fields given change. `cityId: null` clears the city. Email changes are not supported. */
export const updateMeSchema = z
  .strictObject({
    name: personNameSchema.optional(),
    cityId: z.uuid().nullable().optional(),
    dateOfBirth: dateOfBirthSchema.nullable().optional(),
  })
  .refine(
    (value) =>
      value.name !== undefined || value.cityId !== undefined || value.dateOfBirth !== undefined,
    {
      message: 'Send at least one field to change',
    },
  );
export type UpdateMeInput = z.infer<typeof updateMeSchema>;

export const SessionPlatform = { Android: 'android', Ios: 'ios', Web: 'web' } as const;
export type SessionPlatform = (typeof SessionPlatform)[keyof typeof SessionPlatform];

/** One signed-in device or browser. Tokens and IP addresses are never exposed. */
export const sessionSchema = z.object({
  id: z.uuid(),
  /** A readable name derived from the user agent, e.g. "Chrome on Windows". */
  deviceLabel: z.string(),
  /** Null when it can't be told. */
  platform: z.enum(SessionPlatform).nullable(),
  createdAt: z.iso.datetime(),
  lastUsedAt: z.iso.datetime(),
  /** The session making this request. */
  current: z.boolean(),
});
export type Session = z.infer<typeof sessionSchema>;

/** Most recently used first. */
export const sessionsResponseSchema = z.object({ data: z.array(sessionSchema) });
export type SessionsResponse = z.infer<typeof sessionsResponseSchema>;

export const revokeOthersResponseSchema = z.object({ revoked: z.number().int().min(0) });
export type RevokeOthersResponse = z.infer<typeof revokeOthersResponseSchema>;

export const changePasswordSchema = z.strictObject({
  /** Not length-checked beyond the cap, so older passwords keep working. */
  currentPassword: z.string().min(1).max(128),
  newPassword: passwordSchema,
});
export type ChangePasswordInput = z.infer<typeof changePasswordSchema>;

/** Replaces the whole set. An empty list clears it. */
export const updateInterestsSchema = z.strictObject({
  categoryIds: z
    .array(z.uuid())
    .max(MAX_INTERESTS)
    .refine((ids) => new Set(ids).size === ids.length, { message: 'Duplicate categories' }),
});
export type UpdateInterestsInput = z.infer<typeof updateInterestsSchema>;

export const interestsResponseSchema = z.object({ categoryIds: z.array(z.uuid()) });
export type InterestsResponse = z.infer<typeof interestsResponseSchema>;
