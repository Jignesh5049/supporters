import { PLAN_LIMITS } from '@supporters/shared';
import { z } from 'zod';

/**
 * Problem-details codes the app reacts to. Server codes mirror `apps/api/src/lib/errors.ts`;
 * the last three are raised by the client itself.
 */
export const ApiErrorCode = {
  ValidationFailed: 'VALIDATION_FAILED',
  Unauthenticated: 'UNAUTHENTICATED',
  Forbidden: 'FORBIDDEN',
  NotFound: 'NOT_FOUND',
  RateLimited: 'RATE_LIMITED',
  InvalidCredentials: 'INVALID_CREDENTIALS',
  AccountSuspended: 'ACCOUNT_SUSPENDED',
  OtpInvalid: 'OTP_INVALID',
  OtpAttemptsExceeded: 'OTP_ATTEMPTS_EXCEEDED',
  PhoneTaken: 'PHONE_TAKEN',
  SignupsClosed: 'SIGNUPS_CLOSED',
  PostLimitReached: 'POST_LIMIT_REACHED',
  ListingLimitReached: 'LISTING_LIMIT_REACHED',
  BusinessExists: 'BUSINESS_EXISTS',
  InvalidState: 'INVALID_STATE',
  AccountDeletionBlocked: 'ACCOUNT_DELETION_BLOCKED',
  PasswordBreached: 'PASSWORD_BREACHED',
  PolicyVersionOutdated: 'POLICY_VERSION_OUTDATED',
  InvalidRefreshToken: 'INVALID_REFRESH_TOKEN',
  ServiceUnavailable: 'SERVICE_UNAVAILABLE',
  NetworkError: 'NETWORK_ERROR',
  InvalidResponse: 'INVALID_RESPONSE',
  UpgradeRequired: 'UPGRADE_REQUIRED',
  /** The media job refused the file; `fieldErrors[0]` holds the reason's text. */
  UploadRejected: 'UPLOAD_REJECTED',
  /** The client stopped waiting for the media job; the upload may still finish. */
  UploadProcessingTimeout: 'UPLOAD_PROCESSING_TIMEOUT',
} as const;

/** RFC 9457 problem details as the API sends them (backend spec, Errors). */
export const problemSchema = z.object({
  status: z.number().int(),
  code: z.string(),
  detail: z.string().optional(),
  requestId: z.string().optional(),
  errors: z.array(z.object({ path: z.string(), message: z.string() })).optional(),
});

export interface FieldError {
  path: string;
  message: string;
}

export class ApiError extends Error {
  readonly status: number;
  readonly code: string;
  readonly detail: string | undefined;
  readonly fieldErrors: FieldError[];
  readonly requestId: string | undefined;
  readonly retryAfterSec: number | undefined;

  constructor(
    status: number,
    code: string,
    options: {
      detail?: string;
      fieldErrors?: FieldError[];
      requestId?: string;
      retryAfterSec?: number;
    } = {},
  ) {
    super(code);
    this.name = 'ApiError';
    this.status = status;
    this.code = code;
    this.detail = options.detail;
    this.fieldErrors = options.fieldErrors ?? [];
    this.requestId = options.requestId;
    this.retryAfterSec = options.retryAfterSec;
  }
}

/** Builds an ApiError from a failed response. Raw server text is never kept. */
export async function toApiError(response: Response): Promise<ApiError> {
  const retryAfter = Number(response.headers.get('retry-after'));
  const retryAfterSec = Number.isFinite(retryAfter) && retryAfter > 0 ? retryAfter : undefined;
  let body: unknown = null;
  try {
    body = await response.json();
  } catch {
    // Not JSON (a proxy error page, say): fall back to the status alone.
  }
  const problem = problemSchema.safeParse(body);
  if (!problem.success) {
    return new ApiError(response.status, fallbackCode(response.status), { retryAfterSec });
  }
  return new ApiError(response.status, problem.data.code, {
    detail: problem.data.detail,
    fieldErrors: problem.data.errors,
    requestId: problem.data.requestId,
    retryAfterSec,
  });
}

function fallbackCode(status: number): string {
  if (status === 401) return ApiErrorCode.Unauthenticated;
  if (status === 403) return ApiErrorCode.Forbidden;
  if (status === 404) return ApiErrorCode.NotFound;
  if (status === 429) return ApiErrorCode.RateLimited;
  if (status === 503) return ApiErrorCode.ServiceUnavailable;
  return ApiErrorCode.InvalidResponse;
}

const MESSAGES: Record<string, string> = {
  [ApiErrorCode.ValidationFailed]: 'Some details look wrong. Check them and try again.',
  [ApiErrorCode.Unauthenticated]: 'Your session has ended. Sign in again.',
  [ApiErrorCode.InvalidRefreshToken]: 'Your session has ended. Sign in again.',
  [ApiErrorCode.Forbidden]: "You don't have access to this.",
  [ApiErrorCode.NotFound]: "We couldn't find that.",
  [ApiErrorCode.RateLimited]: 'Too many attempts. Wait a moment and try again.',
  [ApiErrorCode.InvalidCredentials]: "That mobile number or email and password don't match.",
  [ApiErrorCode.AccountSuspended]: 'This account is suspended. Contact support for help.',
  [ApiErrorCode.OtpInvalid]: 'That code is wrong or has expired.',
  [ApiErrorCode.OtpAttemptsExceeded]: 'Too many wrong codes. Request a new one.',
  [ApiErrorCode.SignupsClosed]:
    'We are not taking new accounts yet. If you already have one, sign in.',
  [ApiErrorCode.PhoneTaken]: 'An account with this mobile number already exists. Sign in instead.',
  [ApiErrorCode.PostLimitReached]: `The free plan allows ${PLAN_LIMITS.free.postsPer7Days} published posts in any 7 days. Try again when an older post is more than 7 days old, or save this one as a draft.`,
  [ApiErrorCode.ListingLimitReached]: listingLimitMessage(),
  [ApiErrorCode.BusinessExists]: 'You already have a business. Open the Business Hub to manage it.',
  [ApiErrorCode.InvalidState]: 'This action cannot be completed right now.',
  [ApiErrorCode.AccountDeletionBlocked]:
    'Your account cannot be deleted yet. Resolve the items listed, then try again.',
  [ApiErrorCode.PasswordBreached]:
    'This password has appeared in a data breach. Choose a different one.',
  [ApiErrorCode.PolicyVersionOutdated]: 'Our terms have changed. Update the app to continue.',
  [ApiErrorCode.ServiceUnavailable]: 'Supporters is busy right now. Try again shortly.',
  [ApiErrorCode.NetworkError]: 'No connection. Check your internet and try again.',
  [ApiErrorCode.UpgradeRequired]: 'Update the app to keep using Supporters.',
  [ApiErrorCode.UploadRejected]: 'That file could not be used. Try a different photo.',
  [ApiErrorCode.UploadProcessingTimeout]:
    'The photo is taking too long to process. Check your connection and try again.',
};

/** The free plan allows 25 published listings (products and services together). */
export function listingLimitMessage(limit: number = PLAN_LIMITS.free.publishedListings): string {
  return `The free plan allows ${limit} published listings. Archive one or save this as a draft, or upgrade to publish more.`;
}

const GENERIC_MESSAGE = 'Something went wrong. Try again.';

/** A user-facing message for any thrown value, keyed by the problem `code`. */
export function messageForError(error: unknown): string {
  if (!(error instanceof ApiError)) return GENERIC_MESSAGE;
  // The reason text comes from the shared constants, not from the response body.
  if (error.code === ApiErrorCode.UploadRejected && error.fieldErrors[0]) {
    return error.fieldErrors[0].message;
  }
  if (error.code === ApiErrorCode.InvalidState && error.detail) {
    return error.detail;
  }
  return MESSAGES[error.code] ?? GENERIC_MESSAGE;
}
