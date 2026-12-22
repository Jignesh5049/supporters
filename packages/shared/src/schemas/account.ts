import { z } from 'zod';
import { ACCOUNT_DATA, ACCOUNT_LIMITS } from '../limits';
import { otpCodeSchema } from './auth';
import { moneyOutSchema } from './wallet';

// Account deletion and data export (backend spec, Security: Data protection; DPDP Act 2023).

/** Why a deletion cannot be requested yet. The client shows what to do for each. */
export const DeletionBlocker = {
  /** A withdrawal is pending or processing: wait for it to settle. */
  OpenWithdrawal: 'open_withdrawal',
  /** The wallet holds at least the minimum withdrawal: withdraw it first. */
  WalletBalance: 'wallet_balance',
  /** Premium is still renewing: cancel it first. */
  PremiumRenewing: 'premium_renewing',
  /** A balance under the minimum is given up: send `acknowledgeForfeit: true` to accept that. */
  ForfeitUnconfirmed: 'forfeit_unconfirmed',
} as const;
export type DeletionBlocker = (typeof DeletionBlocker)[keyof typeof DeletionBlocker];

export const deletionBlockerSchema = z.enum(DeletionBlocker);

export const deletionScheduleSchema = z.object({
  requestedAt: z.iso.datetime(),
  /** When the data is erased unless the user signs in before then. */
  scheduledFor: z.iso.datetime(),
});

/** `GET /me/delete`: what a deletion would do, and what stands in the way. */
export const deletionPreviewSchema = z.object({
  graceDays: z.literal(ACCOUNT_DATA.deletionGraceDays),
  /** Set while a deletion is waiting out its cooling-off period. */
  pending: deletionScheduleSchema.nullable(),
  blockers: z.array(deletionBlockerSchema),
  /** The wallet balance that would be given up (under the minimum withdrawal), or zero. */
  forfeit: moneyOutSchema,
});
export type DeletionPreview = z.infer<typeof deletionPreviewSchema>;

/** Re-authentication: the account password, or the code sent by `POST /me/delete/otp`. */
export const deleteAccountSchema = z
  .strictObject({
    password: z.string().min(1).max(ACCOUNT_LIMITS.password.max).optional(),
    otp: otpCodeSchema.optional(),
    /** Accepts giving up a wallet balance under the minimum withdrawal. */
    acknowledgeForfeit: z.boolean().optional(),
  })
  .refine((body) => (body.password === undefined) !== (body.otp === undefined), {
    message: 'Send either the password or the code',
    path: ['password'],
  });
export type DeleteAccountInput = z.infer<typeof deleteAccountSchema>;

export const deleteAccountResponseSchema = deletionScheduleSchema.extend({
  graceDays: z.literal(ACCOUNT_DATA.deletionGraceDays),
});
export type DeleteAccountResponse = z.infer<typeof deleteAccountResponseSchema>;

export const deletionOtpSentSchema = z.object({ expiresIn: z.number(), resendAfter: z.number() });

export const DataExportStatus = {
  Queued: 'queued',
  Processing: 'processing',
  Ready: 'ready',
  Failed: 'failed',
  /** The file was deleted after its retention period; request a new export. */
  Expired: 'expired',
} as const;
export type DataExportStatus = (typeof DataExportStatus)[keyof typeof DataExportStatus];

export const dataExportSchema = z.object({
  id: z.uuid(),
  status: z.enum(DataExportStatus),
  requestedAt: z.iso.datetime(),
  /** When the file is deleted (ready exports only). */
  expiresAt: z.iso.datetime().nullable(),
  sizeBytes: z.number().int().nullable(),
  /** A signed link, valid for `exportLinkTtlSec`; fetch the export again for a fresh one. */
  downloadUrl: z.string().nullable(),
});
export type DataExport = z.infer<typeof dataExportSchema>;

export const dataExportResponseSchema = z.object({ export: dataExportSchema.nullable() });
export type DataExportResponse = z.infer<typeof dataExportResponseSchema>;
