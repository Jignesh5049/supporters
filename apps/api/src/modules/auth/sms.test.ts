import { generateKeyPairSync } from 'node:crypto';
import { Writable } from 'node:stream';
import pino from 'pino';
import { describe, expect, it, vi } from 'vitest';
import { REDACT_PATHS } from '../../app';
import { loadEnv } from '../../config/env';
import { ErrorCode } from '../../lib/errors';
import { Msg91SmsSender } from './sms';

const PHONE = '+919876543210';
const CODE = '482913';
const AUTH_KEY = 'authkey-0123456789';

const json = (body: unknown, status = 200) =>
  new Response(JSON.stringify(body), { status, headers: { 'content-type': 'application/json' } });

const sender = (fetchImpl: unknown, timeoutMs?: number) =>
  new Msg91SmsSender({
    authKey: AUTH_KEY,
    templateId: 'tmpl_1',
    fetch: fetchImpl as typeof fetch,
    timeoutMs,
  });

const failureOf = (promise: Promise<unknown>) =>
  promise.then(
    () => {
      throw new Error('expected sendOtp to fail');
    },
    (error: unknown) =>
      error as { statusCode: number; code: string; title: string; detail: string },
  );

describe('Msg91SmsSender', () => {
  it('posts the template, mobile without + and code, with the auth key in a header', async () => {
    const fetchMock = vi.fn(async () => json({ type: 'success', message: 'req-1' }));
    await sender(fetchMock).sendOtp(PHONE, CODE);

    expect(fetchMock).toHaveBeenCalledTimes(1);
    const [url, init] = fetchMock.mock.calls[0] as unknown as [string, RequestInit];
    expect(url).toBe('https://control.msg91.com/api/v5/otp');
    expect(init.method).toBe('POST');
    expect((init.headers as Record<string, string>).authkey).toBe(AUTH_KEY);
    expect(JSON.parse(init.body as string)).toEqual({
      template_id: 'tmpl_1',
      mobile: '919876543210',
      otp: CODE,
    });
    expect(url).not.toContain(AUTH_KEY);
  });

  it.each([
    [
      'provider rejects',
      () => json({ type: 'error', message: 'Template mismatch 9876543210' }),
      'rejected',
    ],
    ['HTTP 500 with JSON', () => json({ type: 'error', message: 'boom' }, 500), 'http'],
    ['HTTP 502 with HTML', () => new Response('<html>bad gateway</html>', { status: 502 }), 'http'],
    ['200 with HTML', () => new Response('<html>ok?</html>', { status: 200 }), 'malformed'],
    ['200 without type', () => json({ message: 'hi' }), 'malformed'],
    ['200 with null body', () => json(null), 'malformed'],
  ])('maps %s to a generic 503 and never retries', async (_name, respond, reason) => {
    const fetchMock = vi.fn(async () => respond());
    const failure = await failureOf(sender(fetchMock).sendOtp(PHONE, CODE));

    expect(fetchMock).toHaveBeenCalledTimes(1);
    expect(failure).toMatchObject({
      statusCode: 503,
      code: ErrorCode.ServiceUnavailable,
      title: 'SMS could not be sent',
    });
    expect(failure.detail).toContain(`reason=${reason}`);
    const text = JSON.stringify(failure) + (failure as unknown as Error).message;
    for (const secret of [PHONE, '9876543210', CODE, AUTH_KEY, 'Template mismatch', 'boom']) {
      expect(text).not.toContain(secret);
    }
    expect((failure as { cause?: unknown }).cause).toBeUndefined();
  });

  it('maps a network failure without carrying the underlying message', async () => {
    const fetchMock = vi.fn(async () => {
      throw new TypeError(`connect ECONNREFUSED ${PHONE} ${CODE}`);
    });
    const failure = await failureOf(sender(fetchMock).sendOtp(PHONE, CODE));
    expect(failure).toMatchObject({ statusCode: 503, code: ErrorCode.ServiceUnavailable });
    expect(failure.detail).toContain('reason=network');
    expect(JSON.stringify(failure)).not.toContain(CODE);
    expect((failure as { cause?: unknown }).cause).toBeUndefined();
  });

  it('times out a hanging provider after one attempt', async () => {
    const hang = vi.fn(
      (_url: unknown, init?: RequestInit) =>
        new Promise<Response>((_resolve, reject) => {
          init?.signal?.addEventListener('abort', () => reject(init.signal?.reason as Error));
        }),
    );
    const failure = await failureOf(sender(hang, 30).sendOtp(PHONE, CODE));
    expect(hang).toHaveBeenCalledTimes(1);
    expect(failure.detail).toContain('reason=timeout');
  });

  it('keeps the code, phone and key out of structured logs', async () => {
    const lines: string[] = [];
    const log = pino(
      { redact: { paths: REDACT_PATHS, censor: '[REDACTED]' } },
      new Writable({
        write(chunk: Buffer, _enc, done) {
          lines.push(chunk.toString());
          done();
        },
      }),
    );
    const failure = await failureOf(
      sender(async () => json({ type: 'error' })).sendOtp(PHONE, CODE),
    );
    // What otp.service logs on a failed send, plus the request shape an HTTP-client log would carry.
    log.error({ err: failure, purpose: 'REGISTER' }, 'otp sms failed');
    log.info(
      { req: { headers: { authkey: AUTH_KEY }, body: { mobile: '919876543210', otp: CODE } } },
      'outbound',
    );
    log.info({ mobile: '919876543210', authkey: AUTH_KEY, MSG91_AUTH_KEY: AUTH_KEY }, 'config');

    const out = lines.join('');
    for (const secret of [CODE, '9876543210', AUTH_KEY]) expect(out).not.toContain(secret);
    expect(out).toContain('otp sms failed');
  });
});

describe('MSG91 env validation', () => {
  const staging = () => ({
    NODE_ENV: 'staging',
    APP_ORIGIN: 'https://staging.supporters.in',
    DATABASE_URL: 'postgresql://u:p@localhost:5432/db',
    VALKEY_URL: 'redis://localhost:6379',
    JWT_PRIVATE_KEY: generateKeyPairSync('ed25519')
      .privateKey.export({ format: 'pem', type: 'pkcs8' })
      .toString(),
    JWT_KEY_ID: 'k',
    OTP_HMAC_KEY: Buffer.alloc(32, 1).toString('base64'),
    TOTP_ENCRYPTION_KEY: Buffer.alloc(32, 2).toString('base64'),
    S3_BUCKET: 'supporters-media',
    MEDIA_PUBLIC_URL: 'https://media.supporters.in',
    MEILI_URL: 'http://meilisearch:7700',
    MEILI_SEARCH_KEY: 'x'.repeat(16),
    EMAIL_PROVIDER: 'ses',
    EMAIL_FROM: 'no-reply@supporters.in',
  });

  it('requires all three MSG91 values when the provider is msg91', () => {
    expect(() => loadEnv({ ...staging(), SMS_PROVIDER: 'msg91' })).toThrow(
      /MSG91_AUTH_KEY: is required[\s\S]*MSG91_TEMPLATE_ID: is required[\s\S]*MSG91_SENDER_ID: is required/,
    );
    const ok = loadEnv({
      ...staging(),
      SMS_PROVIDER: 'msg91',
      MSG91_AUTH_KEY: AUTH_KEY,
      MSG91_TEMPLATE_ID: 'tmpl_1',
      MSG91_SENDER_ID: 'SUPRTR',
    });
    expect(ok.SMS_PROVIDER).toBe('msg91');
  });

  it('still refuses console on staging and rejects a malformed sender id', () => {
    expect(() => loadEnv({ ...staging(), SMS_PROVIDER: 'console' })).toThrow(
      /SMS_PROVIDER: console/,
    );
    expect(() =>
      loadEnv({
        ...staging(),
        SMS_PROVIDER: 'msg91',
        MSG91_AUTH_KEY: AUTH_KEY,
        MSG91_TEMPLATE_ID: 't',
        MSG91_SENDER_ID: 'TOOLONGID',
      }),
    ).toThrow(/MSG91_SENDER_ID/);
  });
});
