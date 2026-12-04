import { afterAll, beforeAll, beforeEach, describe, expect, it } from 'vitest';
import { type ReferenceData, call, referenceData } from '../../test/catalog';
import {
  BREACHED_PASSWORD,
  MOBILE_UA,
  PASSWORD,
  type MobileSession,
  type TestContext,
  createTestApp,
  problemCode,
  registerBrowser,
  registerMobile,
  resetState,
} from '../../test/helpers';
import { clearOutbox, outboxOf } from '../../test/notifications';
import { describeUserAgent, platformOf } from '../auth/user-agent';

let ctx: TestContext;
let refs: ReferenceData;

beforeAll(async () => {
  ctx = await createTestApp();
  refs = await referenceData();
});
afterAll(async () => {
  await ctx.app.close();
});
beforeEach(resetState);

describe('user agent labels', () => {
  it('names browsers and the app, and tells the platform', () => {
    const chrome =
      'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 Chrome/120.0 Safari/537.36';
    expect(describeUserAgent(chrome)).toBe('Chrome on Windows');
    expect(platformOf(chrome)).toBe('web');
    expect(describeUserAgent(MOBILE_UA)).toBe('Supporters app on Android');
    expect(platformOf(MOBILE_UA)).toBe('android');
    expect(describeUserAgent('Supporters/1 CFNetwork/1494 Darwin/23')).toBe(
      'Supporters app on iOS',
    );
    expect(describeUserAgent(null)).toBe('Unknown device');
    expect(platformOf(null)).toBeNull();
  });
});

describe('PATCH /v1/me', () => {
  it('changes the name and city, and returns the user', async () => {
    const me = await registerMobile(ctx);
    const response = await call(ctx, 'PATCH', '/v1/me', {
      as: me,
      body: { name: '  Ravi Kumar ', cityId: refs.pune.id },
    });
    expect(response.statusCode).toBe(200);
    expect(response.json()).toMatchObject({
      id: me.user.id,
      name: 'Ravi Kumar',
      cityId: refs.pune.id,
    });

    const cleared = await call(ctx, 'PATCH', '/v1/me', { as: me, body: { cityId: null } });
    expect(cleared.json()).toMatchObject({ name: 'Ravi Kumar', cityId: null });
  });

  it('rejects an empty body, unknown fields (email), an unknown city and guests', async () => {
    const me = await registerMobile(ctx);
    const patch = (body: object) => call(ctx, 'PATCH', '/v1/me', { as: me, body });
    expect((await patch({})).statusCode).toBe(400);
    expect((await patch({ email: 'a@b.in' })).statusCode).toBe(400);
    expect((await patch({ name: 'R' })).statusCode).toBe(400);
    expect((await patch({ cityId: crypto.randomUUID() })).statusCode).toBe(400);
    const guest = await call(ctx, 'PATCH', '/v1/me', { body: { name: 'Ravi Kumar' } });
    expect(guest.statusCode).toBe(401);
  });

  it('updates and clears dateOfBirth, and rejects under-18 or invalid birth dates', async () => {
    const me = await registerMobile(ctx);
    const now = new Date();
    const seventeenYearsAgo = new Date(
      Date.UTC(now.getUTCFullYear() - 17, now.getUTCMonth(), now.getUTCDate()),
    )
      .toISOString()
      .slice(0, 10);

    expect(
      (await call(ctx, 'PATCH', '/v1/me', { as: me, body: { dateOfBirth: seventeenYearsAgo } }))
        .statusCode,
    ).toBe(400);
    expect(
      (await call(ctx, 'PATCH', '/v1/me', { as: me, body: { dateOfBirth: '2000-02-30' } }))
        .statusCode,
    ).toBe(400);

    const saved = await call(ctx, 'PATCH', '/v1/me', {
      as: me,
      body: { dateOfBirth: '1995-06-15' },
    });
    expect(saved.statusCode).toBe(200);
    expect(saved.json()).toMatchObject({ dateOfBirth: '1995-06-15' });

    const cleared = await call(ctx, 'PATCH', '/v1/me', { as: me, body: { dateOfBirth: null } });
    expect(cleared.statusCode).toBe(200);
    expect(cleared.json()).toMatchObject({ dateOfBirth: null });
  });
});

describe('PUT /v1/me/interests', () => {
  it('replaces the set and reads it back', async () => {
    const me = await registerMobile(ctx);
    const put = (categoryIds: string[]) =>
      call(ctx, 'PUT', '/v1/me/interests', { as: me, body: { categoryIds } });

    const both = await put([refs.category.id, refs.otherCategory.id]);
    expect([...both.json().categoryIds].sort()).toEqual(
      [refs.category.id, refs.otherCategory.id].sort(),
    );
    expect((await put([refs.otherCategory.id])).json()).toEqual({
      categoryIds: [refs.otherCategory.id],
    });
    const read = await call(ctx, 'GET', '/v1/me/interests', { as: me });
    expect(read.json()).toEqual({ categoryIds: [refs.otherCategory.id] });
    expect((await put([])).json()).toEqual({ categoryIds: [] });
  });

  it('rejects unknown ids, subcategories and duplicates, and keeps interests per user', async () => {
    const me = await registerMobile(ctx);
    const other = await registerMobile(ctx);
    const put = (categoryIds: string[]) =>
      call(ctx, 'PUT', '/v1/me/interests', { as: me, body: { categoryIds } });
    expect((await put([crypto.randomUUID()])).statusCode).toBe(400);
    expect((await put([refs.subcategory.id])).statusCode).toBe(400);
    expect((await put([refs.category.id, refs.category.id])).statusCode).toBe(400);

    await put([refs.category.id]);
    const theirs = await call(ctx, 'GET', '/v1/me/interests', { as: other });
    expect(theirs.json()).toEqual({ categoryIds: [] });
  });
});

interface SessionRow {
  id: string;
  current: boolean;
  deviceLabel: string;
}
const listSessions = async (options: { as: MobileSession }) =>
  (await call(ctx, 'GET', '/v1/me/sessions', options)).json<{ data: SessionRow[] }>().data;

describe('sessions', () => {
  it('lists the live sessions with a current flag and no secrets', async () => {
    const me = await registerMobile(ctx);
    const response = await call(ctx, 'GET', '/v1/me/sessions', { as: me });
    expect(response.statusCode).toBe(200);
    const { data } = response.json<{ data: SessionRow[] }>();
    expect(data).toHaveLength(2);
    expect(data.filter((session) => session.current)).toHaveLength(1);
    expect(data.find((session) => session.current)).toMatchObject({
      deviceLabel: 'Supporters app on Android',
      platform: 'android',
    });
    expect(response.body).not.toMatch(/refresh|token|hash|"ip"/i);
    expect((await call(ctx, 'GET', '/v1/me/sessions')).statusCode).toBe(401);
  });

  it("revokes one session, never someone else's, and signs out when it is the current one", async () => {
    const me = await registerMobile(ctx);
    const stranger = await registerMobile(ctx);
    const sessions = await listSessions({ as: me });
    const current = sessions.find((session) => session.current);
    const other = sessions.find((session) => !session.current);
    const foreign = (await listSessions({ as: stranger }))[0];

    const del = (id: string | undefined) =>
      call(ctx, 'DELETE', `/v1/me/sessions/${id}`, { as: me });
    expect((await del(foreign?.id)).statusCode).toBe(404);
    expect((await del(crypto.randomUUID())).statusCode).toBe(404);
    expect((await listSessions({ as: stranger })).length).toBe(2);

    expect((await del(other?.id)).statusCode).toBe(204);
    expect(await listSessions({ as: me })).toHaveLength(1);

    expect((await del(current?.id)).statusCode).toBe(204);
    expect((await call(ctx, 'GET', '/v1/me', { as: me })).statusCode).toBe(401);
  });

  it('revokes every other session', async () => {
    const me = await registerMobile(ctx);
    const response = await call(ctx, 'POST', '/v1/me/sessions/revoke-others', { as: me });
    expect(response.statusCode).toBe(200);
    expect(response.json()).toEqual({ revoked: 1 });
    expect((await call(ctx, 'GET', '/v1/me', { as: me })).statusCode).toBe(200);
    const left = await listSessions({ as: me });
    expect(left).toHaveLength(1);
    expect(left[0]?.current).toBe(true);
  });

  it('works for a web session too', async () => {
    const { browser } = await registerBrowser(ctx);
    const list = await browser.request({ method: 'GET', url: '/v1/me/sessions' });
    const [only] = list.json<{ data: SessionRow[] }>().data;
    expect(only?.current).toBe(true);
    const gone = await browser.request({ method: 'DELETE', url: `/v1/me/sessions/${only?.id}` });
    expect(gone.statusCode).toBe(204);
    expect((await browser.request({ method: 'GET', url: '/v1/me' })).statusCode).toBe(401);
  });
});

describe('POST /v1/me/password', () => {
  const NEW_PASSWORD = 'a brand new passphrase 42';

  it('changes the password, keeps this session, signs out the others and notifies', async () => {
    const me = await registerMobile(ctx);
    await clearOutbox();
    const response = await call(ctx, 'POST', '/v1/me/password', {
      as: me,
      body: { currentPassword: PASSWORD, newPassword: NEW_PASSWORD },
    });
    expect(response.statusCode).toBe(204);

    expect((await call(ctx, 'GET', '/v1/me', { as: me })).statusCode).toBe(200);
    expect(await listSessions({ as: me })).toHaveLength(1);
    expect((await outboxOf('security.password_changed')).map((e) => e.payload)).toEqual([
      { userId: me.user.id },
    ]);

    const login = (password: string) =>
      ctx.app.inject({
        method: 'POST',
        url: '/v1/auth/login',
        headers: { 'x-client': 'mobile' },
        payload: { identifier: me.phone, password },
      });
    expect((await login(PASSWORD)).statusCode).toBe(401);
    expect((await login(NEW_PASSWORD)).statusCode).toBe(200);
  });

  it('refuses a wrong current password, a breached, unchanged or short new one, and guests', async () => {
    const me = await registerMobile(ctx);
    await clearOutbox();
    const change = (body: object) => call(ctx, 'POST', '/v1/me/password', { as: me, body });

    const wrong = await change({ currentPassword: 'nope nope nope', newPassword: NEW_PASSWORD });
    expect(wrong.statusCode).toBe(400);
    expect(
      problemCode(await change({ currentPassword: PASSWORD, newPassword: BREACHED_PASSWORD })),
    ).toBe('PASSWORD_BREACHED');
    expect((await change({ currentPassword: PASSWORD, newPassword: PASSWORD })).statusCode).toBe(
      400,
    );
    expect((await change({ currentPassword: PASSWORD, newPassword: 'short' })).statusCode).toBe(
      400,
    );
    expect(await outboxOf('security.password_changed')).toHaveLength(0);
    const guest = await call(ctx, 'POST', '/v1/me/password', {
      body: { currentPassword: PASSWORD, newPassword: NEW_PASSWORD },
    });
    expect(guest.statusCode).toBe(401);
  });

  it('rate limits wrong current passwords', async () => {
    const me = await registerMobile(ctx);
    const attempt = (currentPassword: string) =>
      call(ctx, 'POST', '/v1/me/password', {
        as: me,
        body: { currentPassword, newPassword: NEW_PASSWORD },
      });
    for (let tries = 0; tries < 5; tries += 1) {
      expect((await attempt('wrong wrong wrong')).statusCode).toBe(400);
    }
    expect((await attempt('wrong wrong wrong')).statusCode).toBe(429);
    expect((await attempt(PASSWORD)).statusCode).toBe(429);
  });
});
