import { randomUUID } from 'node:crypto';
import * as Sentry from '@sentry/node';
import { AppError, ErrorCode } from '../../lib/errors';

/** Sends OTP texts. Msg91SmsSender in production, ConsoleSmsSender in development, a fake in tests. */
export interface SmsSender {
  sendOtp(phone: string, code: string, meta?: OtpSendMeta): Promise<void>;
}

/** What the issuing service knows about the code beyond the code itself. */
export interface OtpSendMeta {
  /** The OtpCode row id: unique per issued code, so a provider can dedupe retries. */
  idempotencyKey?: string;
  /** The real lifetime of the code, in seconds. */
  ttlSec?: number;
}

const maskPhone = (phone: string) => `${phone.slice(0, 3)}******${phone.slice(-4)}`;

/**
 * Development only (env validation refuses it on staging and production).
 * Writes to stdout, never to the structured log, so codes stay out of log shipping.
 */
export class ConsoleSmsSender implements SmsSender {
  async sendOtp(phone: string, code: string) {
    process.stdout.write(`[dev sms] OTP for ${maskPhone(phone)}: ${code}\n`);
  }
}

/** SMS_PROVIDER=none: a closed test with sign-ups off and no provider account. Never logs the code. */
export class NoSmsSender implements SmsSender {
  async sendOtp() {
    throw new AppError(503, ErrorCode.ServiceUnavailable, 'SMS is turned off', {
      detail: 'SMS_PROVIDER is none',
    });
  }
}

const MSG91_OTP_URL = 'https://control.msg91.com/api/v5/otp';
const MSG91_TIMEOUT_MS = 5_000;

export interface Msg91Options {
  authKey: string;
  /** The DLT-approved OTP template id. */
  templateId: string;
  /** Tests inject a fake; defaults to the global fetch. */
  fetch?: typeof fetch;
  /** Tests point this at a fake server. */
  url?: string;
  timeoutMs?: number | undefined;
}

type FailureReason = 'timeout' | 'network' | 'http' | 'rejected' | 'malformed';

/**
 * Every failure looks the same to callers and logs: a 503 with a coarse reason. Provider messages,
 * the request (phone, code) and the response body are never copied into the error.
 */
const smsFailed = (reason: FailureReason, requestId: string) =>
  new AppError(503, ErrorCode.ServiceUnavailable, 'SMS could not be sent', {
    detail: `reason=${reason} requestId=${requestId}`,
  });

/**
 * MSG91 OTP API (India, TRAI DLT). One attempt per call: an OTP is never retried, because a retry
 * after a lost response could text the user twice; the user asks for a new code instead. The
 * request id is local, for correlating a failure with its log line. The sender id (DLT header) is
 * bound to the template on MSG91's side, so it is configuration only and not sent.
 */
export class Msg91SmsSender implements SmsSender {
  private readonly doFetch: typeof fetch;

  constructor(private readonly options: Msg91Options) {
    this.doFetch = options.fetch ?? fetch;
  }

  async sendOtp(phone: string, code: string) {
    const requestId = randomUUID();
    let response: Response;
    try {
      response = await this.doFetch(this.options.url ?? MSG91_OTP_URL, {
        method: 'POST',
        headers: {
          'content-type': 'application/json',
          accept: 'application/json',
          authkey: this.options.authKey,
        },
        body: JSON.stringify({
          template_id: this.options.templateId,
          // MSG91 wants the country code without the +.
          mobile: phone.replace(/^\+/, ''),
          otp: code,
        }),
        redirect: 'error',
        signal: AbortSignal.timeout(this.options.timeoutMs ?? MSG91_TIMEOUT_MS),
      });
    } catch (error) {
      const timedOut = error instanceof Error && error.name === 'TimeoutError';
      throw smsFailed(timedOut ? 'timeout' : 'network', requestId);
    }

    let body: unknown;
    try {
      body = await response.json();
    } catch {
      throw smsFailed(response.ok ? 'malformed' : 'http', requestId);
    }
    if (!response.ok) throw smsFailed('http', requestId);
    if (typeof body !== 'object' || body === null || !('type' in body)) {
      throw smsFailed('malformed', requestId);
    }
    if (body.type !== 'success') throw smsFailed('rejected', requestId);
  }
}

const CONNECTOTP_DEFAULT_URL = 'https://api.connectotp.com';
const CONNECTOTP_TIMEOUT_MS = 4_000;
const CONNECTOTP_MAX_RETRIES = 2;
const CONNECTOTP_BACKOFF_MS = 300;
/** Account-level problems: nothing a retry or the user can fix, so ops must hear about them. */
const CONNECTOTP_OPS_CODES: ReadonlySet<string> = new Set([
  'insufficient_credits',
  'invalid_api_key',
  'api_key_expired',
  'org_paused',
  'insufficient_scope',
]);

export interface SmsLogger {
  error(obj: Record<string, unknown>, msg: string): void;
  fatal(obj: Record<string, unknown>, msg: string): void;
}

export interface ConnectOtpOptions {
  /** sk_live_... or sk_test_... Never logged. */
  apiKey: string;
  baseUrl?: string | undefined;
  log: SmsLogger;
  /** Tests inject a fake; defaults to the global fetch. */
  fetch?: typeof fetch;
  timeoutMs?: number | undefined;
  /** Tests pass 0 to skip real waiting. */
  backoffMs?: number | undefined;
  /** Tests observe high-severity reports instead of Sentry. */
  report?: ((code: string, requestId: string) => void) | undefined;
}

const sleep = (ms: number) => new Promise((resolve) => setTimeout(resolve, ms));

/**
 * ConnectOTP (https://docs.connectotp.com): the code is generated by us and sent as given. Retries
 * happen only on timeouts, network errors and 5xx, always with the same Idempotency-Key, so the
 * provider dedupes and the user never gets two texts. 4xx are never retried. Failures are logged
 * with the provider's request_id and error code only: no phone, code or key. The caller does not
 * await this on the response path, so the retries never delay a response.
 */
export class ConnectOtpSmsSender implements SmsSender {
  private readonly doFetch: typeof fetch;
  private readonly url: string;

  constructor(private readonly options: ConnectOtpOptions) {
    this.doFetch = options.fetch ?? fetch;
    this.url = `${(options.baseUrl ?? CONNECTOTP_DEFAULT_URL).replace(/\/+$/, '')}/v1/otp`;
  }

  async sendOtp(phone: string, code: string, meta: OtpSendMeta = {}) {
    const localId = randomUUID();
    const idempotencyKey = meta.idempotencyKey ?? localId;
    const validMinutes = Math.min(60, Math.max(1, Math.ceil((meta.ttlSec ?? 300) / 60)));
    const body = JSON.stringify({ phone, code, valid_minutes: validMinutes });
    const backoff = this.options.backoffMs ?? CONNECTOTP_BACKOFF_MS;

    let reason: FailureReason = 'network';
    for (let attempt = 0; attempt <= CONNECTOTP_MAX_RETRIES; attempt++) {
      if (attempt > 0) await sleep(backoff * 2 ** (attempt - 1));
      let response: Response;
      try {
        response = await this.doFetch(this.url, {
          method: 'POST',
          headers: {
            'content-type': 'application/json',
            accept: 'application/json',
            authorization: `Bearer ${this.options.apiKey}`,
            'idempotency-key': idempotencyKey,
          },
          body,
          redirect: 'error',
          signal: AbortSignal.timeout(this.options.timeoutMs ?? CONNECTOTP_TIMEOUT_MS),
        });
      } catch (error) {
        reason = error instanceof Error && error.name === 'TimeoutError' ? 'timeout' : 'network';
        continue;
      }
      if (response.status === 202) return;

      let providerCode = 'unknown';
      let providerRequestId: string = localId;
      try {
        const parsed = (await response.json()) as {
          error?: { code?: unknown; request_id?: unknown };
        };
        if (typeof parsed.error?.code === 'string') providerCode = parsed.error.code.slice(0, 64);
        if (typeof parsed.error?.request_id === 'string') {
          providerRequestId = parsed.error.request_id.slice(0, 64);
        }
      } catch {
        // Not JSON (a gateway page): the status alone decides.
      }
      if (response.status >= 500) {
        reason = 'http';
        continue;
      }
      this.reportClientError(response.status, providerCode, providerRequestId);
      throw smsFailed(
        CONNECTOTP_OPS_CODES.has(providerCode) ? 'rejected' : 'http',
        providerRequestId,
      );
    }
    this.options.log.error({ reason, requestId: localId }, 'connectotp send failed after retries');
    throw smsFailed(reason, localId);
  }

  private reportClientError(status: number, providerCode: string, requestId: string) {
    const fields = { provider: 'connectotp', status, providerCode, requestId };
    if (CONNECTOTP_OPS_CODES.has(providerCode)) {
      this.options.log.fatal(fields, 'connectotp account problem: OTP SMS is not being delivered');
      if (this.options.report) this.options.report(providerCode, requestId);
      else {
        Sentry.captureMessage(`connectotp ${providerCode}`, {
          level: 'fatal',
          tags: { provider: 'connectotp', providerCode },
        });
      }
    } else {
      this.options.log.error(fields, 'connectotp rejected the request');
    }
  }
}
