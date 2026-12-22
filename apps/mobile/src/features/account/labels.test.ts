import { DataExportStatus, DeletionBlocker, type DataExport } from '@supporters/shared';
import { ApiError, ApiErrorCode } from '../../lib/api/errors';
import { LEGAL_LINKS } from './links';
import { canRequestExport, deletionErrorMessage, formatBytes, reauthInput } from './labels';

jest.mock('../../lib/api', () => jest.requireActual('../../lib/api/errors'));

const exportOf = (status: DataExportStatus): DataExport => ({
  id: '0190a3b0-0000-7000-8000-000000000001',
  status,
  requestedAt: '2026-12-03T10:00:00.000Z',
  expiresAt: null,
  sizeBytes: null,
  downloadUrl: null,
});

describe('reauthInput', () => {
  it('sends either the password or the code, never both', () => {
    expect(reauthInput('password', 'secret', false)).toEqual({ password: 'secret' });
    expect(reauthInput('otp', ' 123456 ', true)).toEqual({
      otp: '123456',
      acknowledgeForfeit: true,
    });
  });
});

describe('deletionErrorMessage', () => {
  it('lists what blocks the deletion', () => {
    const error = new ApiError(409, ApiErrorCode.AccountDeletionBlocked, {
      fieldErrors: [
        { path: DeletionBlocker.WalletBalance, message: 'x' },
        { path: DeletionBlocker.PremiumRenewing, message: 'y' },
      ],
    });
    expect(deletionErrorMessage(error)).toBe(
      'Withdraw your wallet balance first. Turn off Premium auto-renew first.',
    );
  });

  it('shows the wrong-password message from the field error', () => {
    const error = new ApiError(422, ApiErrorCode.ValidationFailed, {
      fieldErrors: [{ path: 'password', message: 'Incorrect password' }],
    });
    expect(deletionErrorMessage(error)).toBe('Incorrect password');
  });
});

describe('export helpers', () => {
  it('only allows a new request when nothing is being built', () => {
    expect(canRequestExport(null)).toBe(true);
    expect(canRequestExport(exportOf(DataExportStatus.Ready))).toBe(true);
    expect(canRequestExport(exportOf(DataExportStatus.Expired))).toBe(true);
    expect(canRequestExport(exportOf(DataExportStatus.Queued))).toBe(false);
    expect(canRequestExport(exportOf(DataExportStatus.Processing))).toBe(false);
  });

  it('formats sizes', () => {
    expect(formatBytes(512)).toBe('512 B');
    expect(formatBytes(2048)).toBe('2.0 KB');
    expect(formatBytes(5 * 1024 * 1024)).toBe('5.0 MB');
  });
});

describe('legal links', () => {
  it('are https', () => {
    for (const url of Object.values(LEGAL_LINKS)) expect(url.startsWith('https://')).toBe(true);
  });
});
