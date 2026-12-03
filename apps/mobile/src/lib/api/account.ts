import {
  dataExportResponseSchema,
  dataExportSchema,
  deleteAccountResponseSchema,
  deleteAccountSchema,
  deletionOtpSentSchema,
  deletionPreviewSchema,
  type DataExport,
  type DataExportResponse,
  type DeleteAccountInput,
  type DeleteAccountResponse,
  type DeletionPreview,
} from '@supporters/shared';
import type { z } from 'zod';
import type { ApiClient } from './client';

export type DeletionOtpSent = z.infer<typeof deletionOtpSentSchema>;

export interface AccountApi {
  /** GET /v1/me/delete: what a deletion does, any pending request and what blocks it. */
  deletionPreview(): Promise<DeletionPreview>;
  /** POST /v1/me/delete/otp: texts a code to re-authenticate without a password. */
  sendDeletionOtp(): Promise<DeletionOtpSent>;
  /** POST /v1/me/delete: schedules the deletion and signs out everywhere. */
  requestDeletion(input: DeleteAccountInput): Promise<DeleteAccountResponse>;
  /** POST /v1/me/export: queues a JSON export of the user's data. */
  requestExport(): Promise<DataExport>;
  /** GET /v1/me/export: the latest export, or null. A fresh download link each call. */
  latestExport(): Promise<DataExportResponse['export']>;
}

export function createAccountApi(client: ApiClient): AccountApi {
  return {
    deletionPreview: () => client.request('/me/delete', { schema: deletionPreviewSchema }),
    sendDeletionOtp: () =>
      client.request('/me/delete/otp', { method: 'POST', schema: deletionOtpSentSchema }),
    requestDeletion: (input) =>
      client.request('/me/delete', {
        method: 'POST',
        body: deleteAccountSchema.parse(input),
        schema: deleteAccountResponseSchema,
      }),
    requestExport: () => client.request('/me/export', { method: 'POST', schema: dataExportSchema }),
    latestExport: async () =>
      (await client.request('/me/export', { schema: dataExportResponseSchema })).export,
  };
}
