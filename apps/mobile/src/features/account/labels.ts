import {
  DataExportStatus,
  DeletionBlocker,
  type DataExport,
  type DeleteAccountInput,
} from '@supporters/shared';
import { ApiError, ApiErrorCode, messageForError } from '../../lib/api';

/** What the user has to do about each thing that blocks a deletion. */
export const BLOCKER_TEXT: Record<DeletionBlocker, string> = {
  [DeletionBlocker.OpenWithdrawal]: 'A withdrawal is still being processed. Wait for it to finish.',
  [DeletionBlocker.WalletBalance]: 'Withdraw your wallet balance first.',
  [DeletionBlocker.PremiumRenewing]: 'Turn off Premium auto-renew first.',
  [DeletionBlocker.ForfeitUnconfirmed]: 'Confirm that you give up your small wallet balance.',
};

export function formatDay(iso: string): string {
  return new Date(iso).toLocaleDateString('en-IN', {
    day: 'numeric',
    month: 'long',
    year: 'numeric',
  });
}

export function formatBytes(bytes: number | null): string {
  if (bytes === null) return '';
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(1)} MB`;
}

export const EXPORT_STATUS_TEXT: Record<DataExportStatus, string> = {
  [DataExportStatus.Queued]: 'Waiting to start',
  [DataExportStatus.Processing]: 'Preparing your data',
  [DataExportStatus.Ready]: 'Ready to download',
  [DataExportStatus.Failed]: 'Something went wrong. Request a new export.',
  [DataExportStatus.Expired]: 'The file expired. Request a new export.',
};

export const canRequestExport = (latest: DataExport | null | undefined): boolean =>
  !latest ||
  latest.status === DataExportStatus.Ready ||
  latest.status === DataExportStatus.Failed ||
  latest.status === DataExportStatus.Expired;

/** The re-authentication body: a code when one was typed, else the password. */
export function reauthInput(
  mode: 'password' | 'otp',
  secret: string,
  acknowledgeForfeit: boolean,
): DeleteAccountInput {
  return {
    ...(mode === 'otp' ? { otp: secret.trim() } : { password: secret }),
    ...(acknowledgeForfeit ? { acknowledgeForfeit: true } : {}),
  };
}

/** The reason a deletion was refused: a wrong password or code, a blocker, or the generic text. */
export function deletionErrorMessage(error: unknown): string {
  if (error instanceof ApiError) {
    if (error.code === ApiErrorCode.AccountDeletionBlocked) {
      const lines = error.fieldErrors
        .map((item) => BLOCKER_TEXT[item.path as DeletionBlocker])
        .filter((line): line is string => Boolean(line));
      return lines.length > 0 ? lines.join(' ') : 'Resolve the items listed, then try again.';
    }
    const field = error.fieldErrors.find((item) => item.path === 'password' || item.path === 'otp');
    if (field) return field.message;
  }
  return messageForError(error);
}
