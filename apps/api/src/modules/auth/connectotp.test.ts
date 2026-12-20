import { generateKeyPairSync } from 'node:crypto';
import { describe, expect, it, vi } from 'vitest';
import { loadEnv } from '../../config/env';
import { ErrorCode } from '../../lib/errors';
import { ConnectOtpSmsSender } from './sms';

const PHONE = '+919876543210';
const CODE = '482913';
// Built from parts so secret scanners do not mistake these fixtures for real provider keys.
const KEY = ['sk', 'live', '0123456789abcdef'].join('_');

const json = (body: unknown, status: number) =>
  new Response(JSON.stringify(body), { status, headers: { 'content-type': 'application/json' } });
const accepted = () => json({ id: 'msg_1', status: 'queued', mode: 'live' }, 202);
const failure = (status: number, code: string) =>
  json({ error: { code, message: `m ${PHONE}`, request_id: 'req_abc' } }, status);

function setup(fetchImpl: unknown) {
  const lines: string[] = [];
  const reports: string[] = [];
  const push = (obj: unknown, msg: string) => lines.push(JSON.stringify({ obj, msg }));
  const sender = new ConnectOtpSmsSender({
    apiKey: KEY,
    log: { error: push, fatal: push },
    fetch: fetchImpl as typeof fetch,
    backoffMs: 0,
    report: (code) => reports.push(code),
  });
  return { sender, lines, reports };
}

const failureOf = (promise: Promise<unknown>) =>
  promise.then(
    () => {
      throw new Error('expected sendOtp to fail');
    },
    (error: unknown) => error as { statusCode: number; code: string; detail: string },
  );

describe('ConnectOtpSmsSender', () => {
  it('posts E.164 phone, our code and the rounded-up TTL with bearer auth and an idempotency key', async () => {
    const fetchMock = vi.fn(async () => accepted());
    await setup(fetchMock).sender.sendOtp(PHONE, CODE, {
      idempotencyKey: 'otp-row-1',
      ttlSec: 301,
    });
    const [url, init] = fetchMock.mock.calls[0] as unknown as [string, RequestInit];
    const headers = init.headers as Record<string, string>;
    expect(url).toBe('https://api.connectotp.com/v1/otp');
    expect(headers.authorization).toBe(`Bearer ${KEY}`);
    expect(headers['idempotency-key']).toBe('otp-row-1');
    expect(JSON.parse(init.body as string)).toEqual({ phone: PHONE, code: CODE, valid_minutes: 6 });
    expect(url).not.toContain(KEY);
  });

  it('caps valid_minutes at 60', async () => {
    const fetchMock = vi.fn(async () => accepted());
    await setup(fetchMock).sender.sendOtp(PHONE, CODE, { ttlSec: 7200 });
    const [, init] = fetchMock.mock.calls[0] as unknown as [string, RequestInit];
    expect(JSON.parse(init.body as string).valid_minutes).toBe(60);
  });

  it('retries 5xx and timeouts with the same idempotency key, then succeeds', async () => {
    const timeout = Object.assign(new Error('t'), { name: 'TimeoutError' });
    const fetchMock = vi
      .fn()
      .mockRejectedValueOnce(timeout)
      .mockResolvedValueOnce(failure(503, 'internal_error'))
      .mockResolvedValueOnce(accepted());
    await setup(fetchMock).sender.sendOtp(PHONE, CODE, { idempotencyKey: 'k1', ttlSec: 300 });
    expect(fetchMock).toHaveBeenCalledTimes(3);
    const keys = fetchMock.mock.calls.map(
      (call) => ((call[1] as RequestInit).headers as Record<string, string>)['idempotency-key'],
    );
    expect(new Set(keys)).toEqual(new Set(['k1']));
  });

  it('fails safely after two retries on persistent 5xx', async () => {
    const fetchMock = vi.fn(async () => failure(500, 'internal_error'));
    const { sender, lines } = setup(fetchMock);
    const error = await failureOf(sender.sendOtp(PHONE, CODE, { idempotencyKey: 'k2' }));
    expect(fetchMock).toHaveBeenCalledTimes(3);
    expect(error.statusCode).toBe(503);
    expect(error.code).toBe(ErrorCode.ServiceUnavailable);
    expect(lines.join('')).toContain('connectotp send failed after retries');
  });

  it.each([
    [400, 'invalid_phone'],
    [429, 'phone_rate_limited'],
    [402, 'insufficient_credits'],
  ])('does not retry a %i %s', async (status, code) => {
    const fetchMock = vi.fn(async () => failure(status, code));
    const { sender } = setup(fetchMock);
    await failureOf(sender.sendOtp(PHONE, CODE));
    expect(fetchMock).toHaveBeenCalledTimes(1);
  });

  it.each(['insufficient_credits', 'invalid_api_key', 'org_paused'])(
    'raises %s as a high-severity report',
    async (code) => {
      const { sender, lines, reports } = setup(
        vi.fn(async () => failure(code === 'org_paused' ? 403 : 401, code)),
      );
      await failureOf(sender.sendOtp(PHONE, CODE));
      expect(reports).toEqual([code]);
      expect(lines.join('')).toContain('account problem');
    },
  );

  it('never puts the key, code or phone in logs or the thrown error', async () => {
    const { sender, lines } = setup(vi.fn(async () => failure(401, 'invalid_api_key')));
    const error = await failureOf(sender.sendOtp(PHONE, CODE));
    const out = lines.join('') + JSON.stringify(error);
    for (const secret of [KEY, CODE, '9876543210']) expect(out).not.toContain(secret);
  });

  it('treats a network error as retryable', async () => {
    const fetchMock = vi.fn(async () => {
      throw new TypeError('fetch failed');
    });
    await failureOf(setup(fetchMock).sender.sendOtp(PHONE, CODE));
    expect(fetchMock).toHaveBeenCalledTimes(3);
  });
});

describe('connectotp env validation', () => {
  const base = (nodeEnv: string) => ({
    NODE_ENV: nodeEnv,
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
    SMS_PROVIDER: 'connectotp',
  });

  it('requires a key', () => {
    expect(() => loadEnv(base('staging'))).toThrow(/CONNECTOTP_API_KEY: is required/);
  });

  it.each(['pk_live_0123456789', 'sk_live_', 'sk_other_0123456789', 'plain-key-0123'])(
    'rejects the malformed key %s',
    (key) => {
      expect(() => loadEnv({ ...base('staging'), CONNECTOTP_API_KEY: key })).toThrow(
        /CONNECTOTP_API_KEY/,
      );
    },
  );

  it('refuses a sk_test_ key on production but allows it on staging', () => {
    const key = ['sk', 'test', '0123456789abcdef'].join('_');
    expect(() => loadEnv({ ...base('production'), CONNECTOTP_API_KEY: key })).toThrow(
      /sk_test_ key sends no SMS/,
    );
    expect(loadEnv({ ...base('staging'), CONNECTOTP_API_KEY: key }).SMS_PROVIDER).toBe(
      'connectotp',
    );
    expect(loadEnv({ ...base('production'), CONNECTOTP_API_KEY: KEY }).CONNECTOTP_BASE_URL).toBe(
      'https://api.connectotp.com',
    );
  });

  it('ignores the SSM placeholder when another provider is selected', () => {
    const env = loadEnv({
      ...base('staging'),
      SMS_PROVIDER: 'msg91',
      MSG91_AUTH_KEY: 'authkey-0123456789',
      MSG91_TEMPLATE_ID: 't',
      MSG91_SENDER_ID: 'SUPRTR',
      CONNECTOTP_API_KEY: 'PLACEHOLDER-set-out-of-band',
    });
    expect(env.SMS_PROVIDER).toBe('msg91');
  });

  it('keeps console refused on deployed envs and msg91 unchanged', () => {
    expect(() => loadEnv({ ...base('staging'), SMS_PROVIDER: 'console' })).toThrow(
      /SMS_PROVIDER: console/,
    );
    expect(() => loadEnv({ ...base('staging'), SMS_PROVIDER: 'msg91' })).toThrow(/MSG91_AUTH_KEY/);
    expect(loadEnv({ ...base('development'), SMS_PROVIDER: 'console' }).SMS_PROVIDER).toBe(
      'console',
    );
  });
});
