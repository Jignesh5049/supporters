import { randomUUID } from 'node:crypto';
import { AppError, ErrorCode } from '../../lib/errors';

/** Sends OTP texts. Msg91SmsSender in production, ConsoleSmsSender in development, a fake in tests. */
export interface SmsSender {
  sendOtp(phone: string, code: string): Promise<void>;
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
