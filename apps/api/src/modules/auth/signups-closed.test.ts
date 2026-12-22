import { afterAll, beforeAll, beforeEach, describe, expect, it } from 'vitest';
import { loadEnv } from '../../config/env';
import {
  PASSWORD,
  type TestContext,
  createTestApp,
  newSigningKey,
  nextIp,
  nextPhone,
  prisma,
  problemCode,
  registerBody,
  resetState,
} from '../../test/helpers';
import { createUser } from '../users/user-accounts';
import { NoSmsSender } from './sms';

let ctx: TestContext;

beforeAll(async () => {
  ctx = await createTestApp({ SIGNUPS_ENABLED: 'false' });
});
afterAll(async () => {
  await ctx.app.close();
});
beforeEach(resetState);

const post = (url: string, payload: Record<string, unknown>) =>
  ctx.app.inject({
    method: 'POST',
    url,
    headers: { 'x-client': 'mobile' },
    payload,
    remoteAddress: nextIp(),
  });

describe('SIGNUPS_ENABLED=false', () => {
  it('refuses every sign-up step and creates nothing', async () => {
    const phone = nextPhone();
    const responses = [
      await post('/v1/auth/otp/send', { purpose: 'signup', phone }),
      await post('/v1/auth/otp/verify', { purpose: 'signup', phone, otp: '123456' }),
      await post('/v1/auth/register', registerBody(phone, '123456')),
    ];
    for (const response of responses) {
      expect(response.statusCode).toBe(403);
      expect(problemCode(response)).toBe('SIGNUPS_CLOSED');
    }
    expect(ctx.sms.sent).toHaveLength(0);
    expect(await prisma.user.count({ where: { phone } })).toBe(0);
  });

  it('lets an account made by the script sign in and ask for a password reset', async () => {
    const phone = nextPhone();
    await createUser(prisma, { phone, name: 'Test Buyer', password: PASSWORD });

    const login = await post('/v1/auth/login', { identifier: phone, password: PASSWORD });
    expect(login.statusCode).toBe(200);
    const reset = await post('/v1/auth/otp/send', { purpose: 'reset', phone });
    expect(reset.statusCode).toBe(202);
  });
});

describe('createUser', () => {
  it('makes an ordinary account and refuses a taken phone or a weak password', async () => {
    const phone = nextPhone();
    const { userId } = await createUser(prisma, { phone, name: 'Test Buyer', password: PASSWORD });
    expect(await prisma.user.findUniqueOrThrow({ where: { id: userId } })).toMatchObject({
      role: 'user',
      status: 'active',
    });
    await expect(createUser(prisma, { phone, name: 'Again', password: PASSWORD })).rejects.toThrow(
      'already exists',
    );
    await expect(
      createUser(prisma, { phone: nextPhone(), name: 'Weak', password: 'short' }),
    ).rejects.toThrow('Invalid password');
  });
});

describe('SMS_PROVIDER=none', () => {
  it('fails to send without revealing the code', async () => {
    await expect(new NoSmsSender().sendOtp()).rejects.toThrow('SMS is turned off');
  });

  it('is allowed on a deployed environment only while sign-ups are closed', () => {
    const base = {
      NODE_ENV: 'production',
      APP_ORIGIN: 'https://supporters.in',
      DATABASE_URL: 'postgresql://u:p@localhost:5432/db',
      VALKEY_URL: 'redis://localhost:6379',
      JWT_PRIVATE_KEY: newSigningKey(),
      JWT_KEY_ID: 'k',
      OTP_HMAC_KEY: Buffer.alloc(32, 1).toString('base64'),
      TOTP_ENCRYPTION_KEY: Buffer.alloc(32, 2).toString('base64'),
      S3_BUCKET: 'supporters-media',
      MEDIA_PUBLIC_URL: 'https://media.supporters.in',
      MEILI_URL: 'http://meilisearch:7700',
      MEILI_SEARCH_KEY: 'x'.repeat(16),
      EMAIL_PROVIDER: 'ses',
      EMAIL_FROM: 'no-reply@supporters.in',
      SMS_PROVIDER: 'none',
    };
    expect(() => loadEnv(base)).toThrow(/SMS_PROVIDER: none is allowed only/);
    expect(loadEnv({ ...base, SIGNUPS_ENABLED: 'false' }).SIGNUPS_ENABLED).toBe(false);
  });
});
