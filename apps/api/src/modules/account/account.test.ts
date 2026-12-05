import { afterAll, beforeAll, beforeEach, describe, expect, it } from 'vitest';
import { relayOutbox } from '../../jobs/outbox-relay';
import { call, referenceData, signUpOwner } from '../../test/catalog';
import {
  PASSWORD,
  type TestContext,
  createTestApp,
  nextIp,
  prisma,
  problemCode,
  valkey,
  registerBrowser,
  registerMobile,
  resetState,
} from '../../test/helpers';
import { objectExists, testStorage } from '../../test/media';
import { publishedProduct } from '../../test/chat';
import { fund, payoutEnv, putAccount } from '../../test/wallet';
import { AccountErasure } from './account.erasure';
import { AccountExporter } from './account.export';

const DAY = 24 * 3_600_000;

let ctx: TestContext;
let refs: Awaited<ReturnType<typeof referenceData>>;

beforeAll(async () => {
  ctx = await createTestApp(payoutEnv);
  refs = await referenceData();
});
afterAll(async () => {
  await ctx.app.close();
});
beforeEach(async () => {
  await resetState();
});

const mobileLogin = (identifier: string) =>
  ctx.app.inject({
    method: 'POST',
    url: '/v1/auth/login',
    headers: { 'x-client': 'mobile' },
    payload: { identifier, password: PASSWORD },
    remoteAddress: nextIp(),
  });

const erasure = () => new AccountErasure(prisma, testStorage(ctx), ctx.app.log);
const exporter = () => new AccountExporter(prisma, testStorage(ctx), ctx.app.log);

const requestDelete = (as: Awaited<ReturnType<typeof registerMobile>>, body: object) =>
  call(ctx, 'POST', '/v1/me/delete', { as, body });

/** Moves the cooling-off period's end into the past, the way waiting a week would. */
const endGrace = (userId: string) =>
  prisma.accountDeletion.updateMany({
    where: { userId, status: 'pending' },
    data: { scheduledFor: new Date(Date.now() - 1_000) },
  });

describe('POST /v1/me/delete', () => {
  it('needs the password (or a code), and refuses a wrong one without scheduling anything', async () => {
    const user = await registerMobile(ctx);
    const wrong = await requestDelete(user, { password: 'not the password at all' });
    expect(wrong.statusCode).toBe(400);
    expect(await prisma.accountDeletion.count()).toBe(0);

    const none = await requestDelete(user, {});
    expect(none.statusCode).toBe(400);
    const both = await requestDelete(user, { password: PASSWORD, otp: '123456' });
    expect(both.statusCode).toBe(400);
    const guest = await call(ctx, 'POST', '/v1/me/delete', { body: { password: PASSWORD } });
    expect(guest.statusCode).toBe(401);
  });

  it('counts wrong passwords: five failures in an hour lock the form', async () => {
    const user = await registerMobile(ctx);
    for (let i = 0; i < 5; i += 1) {
      expect((await requestDelete(user, { password: 'wrong password here' })).statusCode).toBe(400);
    }
    const locked = await requestDelete(user, { password: PASSWORD });
    expect(locked.statusCode).toBe(429);
  });

  it('schedules the deletion a week out, signs every session out at once, and audits it', async () => {
    const user = await registerMobile(ctx);
    const second = await mobileLogin(user.phone);
    expect(second.statusCode).toBe(200);
    const device = await prisma.device.create({ data: { userId: user.user.id, platform: 'ios' } });
    await call(ctx, 'POST', '/v1/me/push-tokens', {
      as: user,
      body: { token: 'ExponentPushToken[abc]', platform: 'ios' },
    });

    const response = await requestDelete(user, { password: PASSWORD });
    expect(response.statusCode, response.body).toBe(202);
    const body = response.json<{ scheduledFor: string; graceDays: number }>();
    expect(body.graceDays).toBe(7);
    const waitMs = new Date(body.scheduledFor).getTime() - Date.now();
    expect(waitMs).toBeGreaterThan(6.9 * DAY);
    expect(waitMs).toBeLessThan(7.1 * DAY);

    // Every session of the account is revoked, and the token stops working immediately.
    expect((await call(ctx, 'GET', '/v1/me', { as: user })).statusCode).toBe(401);
    expect(await prisma.session.count({ where: { userId: user.user.id, revokedAt: null } })).toBe(
      0,
    );
    expect(await prisma.pushToken.count({ where: { userId: user.user.id } })).toBe(0);
    expect(await prisma.device.findUnique({ where: { id: device.id } })).toBeNull();

    const audit = await prisma.auditLog.findFirstOrThrow({
      where: { action: 'account.delete_requested' },
    });
    expect(audit.actorUserId).toBe(user.user.id);
    expect(JSON.stringify(audit.metadata)).not.toContain(PASSWORD);
  });

  it('accepts a texted code instead of the password, and a code works once', async () => {
    const user = await registerMobile(ctx);
    await valkey.del(`otp:cooldown:${user.phone}`); // the signup code was sent a moment ago
    const sent = await call(ctx, 'POST', '/v1/me/delete/otp', { as: user });
    expect(sent.statusCode).toBe(202);
    const code = ctx.sms.lastCode(user.phone);

    const wrong = await requestDelete(user, { otp: code === '000000' ? '111111' : '000000' });
    expect(wrong.statusCode).toBe(400);
    expect(problemCode(wrong)).toBe('OTP_INVALID');
    expect((await requestDelete(user, { otp: code })).statusCode).toBe(202);
    expect(await prisma.accountDeletion.count({ where: { status: 'pending' } })).toBe(1);
  });

  it('is idempotent: asking again keeps the first date and adds no second request', async () => {
    const user = await registerMobile(ctx);
    const meta = { ip: '203.0.113.9', userAgent: 'test' };
    const { account } = ctx.app.services;
    const first = await account.requestDeletion(user.user.id, { password: PASSWORD }, meta);
    const second = await account.requestDeletion(user.user.id, { password: PASSWORD }, meta);
    expect(second).toEqual(first);
    expect(await prisma.accountDeletion.count()).toBe(1);
  });

  it('refuses admins', async () => {
    const user = await registerMobile(ctx);
    await prisma.user.update({ where: { id: user.user.id }, data: { role: 'admin' } });
    // Admin tokens are re-checked in the database; the route answers 404 or 403, never 202.
    expect((await requestDelete(user, { password: PASSWORD })).statusCode).not.toBe(202);
  });
});

describe('what blocks a deletion', () => {
  it('a wallet balance of ₹100 or more must be withdrawn first', async () => {
    const user = await registerMobile(ctx);
    await fund(user.user.id, 100_00);
    const preview = (await call(ctx, 'GET', '/v1/me/delete', { as: user })).json<{
      blockers: string[];
    }>();
    expect(preview.blockers).toEqual(['wallet_balance']);
    const response = await requestDelete(user, { password: PASSWORD, acknowledgeForfeit: true });
    expect(response.statusCode).toBe(409);
    expect(problemCode(response)).toBe('ACCOUNT_DELETION_BLOCKED');
    expect(response.json<{ errors: { path: string }[] }>().errors.map((e) => e.path)).toEqual([
      'wallet_balance',
    ]);
    expect(await prisma.accountDeletion.count()).toBe(0);
    // Nothing was signed out by the refusal.
    expect((await call(ctx, 'GET', '/v1/me', { as: user })).statusCode).toBe(200);
  });

  it('a balance under ₹100 is forfeited only when the user says so', async () => {
    const user = await registerMobile(ctx);
    await fund(user.user.id, 50_00);
    const refused = await requestDelete(user, { password: PASSWORD });
    expect(refused.statusCode).toBe(409);
    expect(refused.json<{ errors: { path: string }[] }>().errors[0]?.path).toBe(
      'forfeit_unconfirmed',
    );
    const preview = (await call(ctx, 'GET', '/v1/me/delete', { as: user })).json<{
      forfeit: { amountPaise: number };
    }>();
    expect(preview.forfeit.amountPaise).toBe(50_00);
    expect(
      (await requestDelete(user, { password: PASSWORD, acknowledgeForfeit: true })).statusCode,
    ).toBe(202);
  });

  it('an open withdrawal must settle first', async () => {
    const user = await registerMobile(ctx);
    const account = await putAccount(ctx, user);
    expect(account.statusCode).toBe(200);
    const row = await prisma.payoutAccount.findFirstOrThrow({ where: { userId: user.user.id } });
    await prisma.withdrawal.create({
      data: {
        userId: user.user.id,
        payoutAccountId: row.id,
        amountPaise: 100_00n,
        idempotencyKey: 'k1',
        status: 'pending',
      },
    });
    const response = await requestDelete(user, { password: PASSWORD, acknowledgeForfeit: true });
    expect(response.statusCode).toBe(409);
    expect(response.json<{ errors: { path: string }[] }>().errors.map((e) => e.path)).toContain(
      'open_withdrawal',
    );
  });

  it('Premium that still renews must be cancelled first', async () => {
    const { session, business } = await signUpOwner(ctx, refs);
    await prisma.subscription.create({
      data: {
        businessId: business.id,
        createdByUserId: session.user.id,
        providerSubscriptionId: 'sub_test_1',
        status: 'active',
        amountPaise: 99_00n,
        idempotencyKey: 'k',
        requestHash: 'h',
        currentPeriodEnd: new Date(Date.now() + 10 * DAY),
      },
    });
    const response = await requestDelete(session, { password: PASSWORD });
    expect(response.statusCode).toBe(409);
    expect(response.json<{ errors: { path: string }[] }>().errors[0]?.path).toBe(
      'premium_renewing',
    );
    await prisma.subscription.updateMany({ data: { cancelAtPeriodEnd: true } });
    expect((await requestDelete(session, { password: PASSWORD })).statusCode).toBe(202);
  });
});

describe('the cooling-off period', () => {
  it('signing in cancels the deletion, and nothing is erased afterwards', async () => {
    const { session, business } = await signUpOwner(ctx, refs);
    expect((await requestDelete(session, { password: PASSWORD })).statusCode).toBe(202);

    const login = await mobileLogin(session.phone);
    expect(login.statusCode).toBe(200);
    const row = await prisma.accountDeletion.findFirstOrThrow();
    expect(row.status).toBe('cancelled');
    expect(row.cancelledAt).not.toBeNull();
    expect(await prisma.auditLog.count({ where: { action: 'account.delete_cancelled' } })).toBe(1);

    await endGrace(session.user.id);
    expect(await erasure().runDue()).toBe(0);
    expect((await prisma.business.findUniqueOrThrow({ where: { id: business.id } })).name).toBe(
      'Asha Traders',
    );
    // And a new request can be made later.
    const next = await call(ctx, 'POST', '/v1/me/delete', {
      as: { ...session, accessToken: login.json<{ accessToken: string }>().accessToken },
      body: { password: PASSWORD },
    });
    expect(next.statusCode).toBe(202);
  });

  it('does not erase before the period ends', async () => {
    const user = await registerMobile(ctx);
    await requestDelete(user, { password: PASSWORD });
    expect(await erasure().runDue()).toBe(0);
    expect((await prisma.user.findUniqueOrThrow({ where: { id: user.user.id } })).status).toBe(
      'active',
    );
  });
});

describe('the erasure job', () => {
  it('removes the profile, business, content and files, and keeps the money records', async () => {
    const storage = testStorage(ctx);
    const { session: owner, business } = await signUpOwner(ctx, refs);
    const buyer = await registerMobile(ctx);
    const productId = await publishedProduct(business.id, refs);
    const post = await prisma.post.create({
      data: {
        businessId: business.id,
        type: 'update',
        body: 'hi',
        status: 'published',
        publishedAt: new Date(),
      },
    });

    // A file in storage that the owner uploaded.
    const upload = await prisma.upload.create({
      data: {
        userId: owner.user.id,
        purpose: 'listing',
        key: `public/listing/${crypto.randomUUID()}/source`,
        contentType: 'image/jpeg',
        sizeBytes: 3,
        status: 'ready',
      },
    });
    await storage.put(upload.key, Buffer.from('abc'), { contentType: 'image/jpeg' });
    expect(await objectExists(upload.key)).toBe(true);

    // The buyer's activity on the owner's page, and the owner's on someone else's.
    await prisma.like.create({ data: { userId: buyer.user.id, postId: post.id } });
    await prisma.post.update({ where: { id: post.id }, data: { likeCount: 1 } });
    const bystander = await signUpOwner(ctx, refs, { name: 'Other Co' });
    const otherPost = await prisma.post.create({
      data: {
        businessId: bystander.business.id,
        type: 'update',
        body: 'x',
        status: 'published',
        publishedAt: new Date(),
      },
    });
    await prisma.like.create({ data: { userId: owner.user.id, postId: otherPost.id } });
    await prisma.comment.create({
      data: { userId: owner.user.id, postId: otherPost.id, body: 'nice' },
    });
    await prisma.post.update({
      where: { id: otherPost.id },
      data: { likeCount: 1, commentCount: 1 },
    });
    await prisma.follow.create({
      data: { userId: owner.user.id, businessId: bystander.business.id },
    });
    await prisma.business.update({
      where: { id: bystander.business.id },
      data: { followerCount: 1 },
    });

    // A conversation with a message from the owner, which must remain.
    const conversation = await prisma.conversation.create({
      data: { userId: buyer.user.id, businessId: business.id },
    });
    await prisma.message.create({
      data: {
        conversationId: conversation.id,
        senderUserId: owner.user.id,
        senderSide: 'business',
        clientId: crypto.randomUUID(),
        requestHash: 'x',
        type: 'text',
        body: 'Your order has shipped',
      },
    });

    // Money: a small balance, a payout account, and a ledger that must stay.
    await prisma.user.update({
      where: { id: owner.user.id },
      data: { dateOfBirth: new Date('1995-06-15T00:00:00.000Z') },
    });
    await fund(owner.user.id, 40_00);
    await putAccount(ctx, owner);
    await call(ctx, 'POST', '/v1/me/business/posts', { as: owner, body: {} }); // noise, ignored
    await prisma.outboxEvent.deleteMany();

    expect(
      (await requestDelete(owner, { password: PASSWORD, acknowledgeForfeit: true })).statusCode,
    ).toBe(202);
    await endGrace(owner.user.id);
    const pending = await prisma.accountDeletion.findFirstOrThrow();
    expect(await erasure().erase(pending.id)).toBe(true);

    // The user row stays, anonymised: no name, number, email, date of birth or password.
    const user = await prisma.user.findUniqueOrThrow({ where: { id: owner.user.id } });
    expect(user).toMatchObject({
      status: 'deleted',
      name: 'Deleted user',
      phone: `deleted:${owner.user.id}`,
      email: null,
      dateOfBirth: null,
      passwordHash: 'erased',
      cityId: null,
    });
    expect(await prisma.session.count({ where: { userId: owner.user.id } })).toBe(0);

    // The business page is an empty, hidden shell; its listings and posts are gone.
    const shell = await prisma.business.findUniqueOrThrow({ where: { id: business.id } });
    expect(shell.name).toBe('Deleted business');
    expect(shell.slug).toBe(`deleted-${business.id}`);
    expect(shell.hiddenAt).not.toBeNull();
    expect(await prisma.product.findUnique({ where: { id: productId } })).toBeNull();
    expect(await prisma.post.findUnique({ where: { id: post.id } })).toBeNull();

    // Files, uploads and what the owner did elsewhere are gone, and counters follow.
    expect(await objectExists(upload.key)).toBe(false);
    expect(await prisma.upload.count({ where: { userId: owner.user.id } })).toBe(0);
    expect(await prisma.comment.count({ where: { userId: owner.user.id } })).toBe(0);
    const recounted = await prisma.post.findUniqueOrThrow({ where: { id: otherPost.id } });
    expect([recounted.likeCount, recounted.commentCount]).toEqual([0, 0]);
    expect(
      (await prisma.business.findUniqueOrThrow({ where: { id: bystander.business.id } }))
        .followerCount,
    ).toBe(0);

    // Chat: the message stays for the buyer.
    const kept = await prisma.message.findFirstOrThrow({
      where: { conversationId: conversation.id },
    });
    expect(kept.body).toBe('Your order has shipped');

    // Money: the ledger is intact and the balance is written off to zero by a new entry.
    const ledger = await prisma.walletLedger.findMany({
      where: { userId: owner.user.id },
      orderBy: { id: 'asc' },
    });
    expect(ledger.map((entry) => [entry.type, Number(entry.amountPaise)])).toEqual([
      ['bonus', 40_00],
      ['forfeiture', -40_00],
    ]);
    // The payout destination is scrubbed, but the row (and its withdrawals' history) remains.
    const payout = await prisma.payoutAccount.findFirstOrThrow({
      where: { userId: owner.user.id },
    });
    expect(payout.maskedDestination).toBe('');
    expect(payout.destinationEnc.length).toBe(0);
    expect(payout.holderName).toBe('Deleted user');

    // Search documents are removed through the outbox.
    const syncs = await prisma.outboxEvent.findMany({ where: { type: 'search.sync' } });
    const payloads = syncs.map((event) => JSON.stringify(event.payload));
    expect(payloads.some((p) => p.includes(business.id))).toBe(true);
    expect(payloads.some((p) => p.includes(productId))).toBe(true);
    expect(payloads.some((p) => p.includes(post.id))).toBe(true);

    const done = await prisma.accountDeletion.findFirstOrThrow({
      where: { userId: owner.user.id },
    });
    expect(done.status).toBe('completed');
    expect(await prisma.auditLog.count({ where: { action: 'account.deleted' } })).toBe(1);

    // Run again: nothing left to do, nothing breaks.
    expect(await erasure().runDue()).toBe(0);
  });

  it('frees the phone number and refuses to sign the account in', async () => {
    const user = await registerMobile(ctx);
    await requestDelete(user, { password: PASSWORD });
    await endGrace(user.user.id);
    await erasure().runDue();

    const login = await mobileLogin(user.phone);
    expect(login.statusCode).toBe(401);
    // The same number can sign up again as a new account.
    await valkey.del(`otp:cooldown:${user.phone}`);
    const again = await registerBrowser(ctx, user.phone);
    expect(again.user.id).not.toBe(user.user.id);
  });

  it('picks up an erasure that a dead worker left half-way', async () => {
    const user = await registerMobile(ctx);
    await requestDelete(user, { password: PASSWORD });
    await prisma.accountDeletion.updateMany({
      data: {
        status: 'processing',
        claimedAt: new Date(Date.now() - 2 * 3_600_000),
        scheduledFor: new Date(Date.now() - 3_600_000),
      },
    });
    expect(await erasure().runDue()).toBe(1);
    expect((await prisma.user.findUniqueOrThrow({ where: { id: user.user.id } })).status).toBe(
      'deleted',
    );
  });

  it('an erasure being worked on blocks sign-in', async () => {
    const user = await registerMobile(ctx);
    await requestDelete(user, { password: PASSWORD });
    await prisma.accountDeletion.updateMany({
      data: { status: 'processing', claimedAt: new Date() },
    });
    const login = await mobileLogin(user.phone);
    expect(login.statusCode).toBe(401);
  });

  it('recounts reply_count across nested comment depths when erasing a user', async () => {
    const bystander = await signUpOwner(ctx, refs, { name: 'Thread Owner' });
    const post = await prisma.post.create({
      data: {
        businessId: bystander.business.id,
        type: 'update',
        body: 'thread root',
        status: 'published',
        publishedAt: new Date(),
      },
    });
    const erasedUser = await registerMobile(ctx);
    const postComment = (
      as: Awaited<ReturnType<typeof registerMobile>>,
      body: string,
      parentId?: string,
    ) => call(ctx, 'POST', `/v1/posts/${post.id}/comments`, { as, body: { body, parentId } });

    const top = (await postComment(bystander.session, 'Top')).json<{ id: string }>().id;
    const mid = (await postComment(bystander.session, 'Mid', top)).json<{ id: string }>().id;
    const leaf = (await postComment(erasedUser, 'Leaf by erased', mid)).json<{ id: string }>().id;
    const midByErased = (await postComment(erasedUser, 'Mid by erased', top)).json<{ id: string }>()
      .id;
    const cascadedLeaf = (await postComment(bystander.session, 'Cascaded leaf', midByErased)).json<{
      id: string;
    }>().id;

    expect((await prisma.comment.findUniqueOrThrow({ where: { id: top } })).replyCount).toBe(2);
    expect((await prisma.comment.findUniqueOrThrow({ where: { id: mid } })).replyCount).toBe(1);
    expect((await prisma.post.findUniqueOrThrow({ where: { id: post.id } })).commentCount).toBe(5);

    expect((await requestDelete(erasedUser, { password: PASSWORD })).statusCode).toBe(202);
    await endGrace(erasedUser.user.id);
    expect(await erasure().runDue()).toBe(1);

    expect(await prisma.comment.findUnique({ where: { id: leaf } })).toBeNull();
    expect(await prisma.comment.findUnique({ where: { id: midByErased } })).toBeNull();
    expect(await prisma.comment.findUnique({ where: { id: cascadedLeaf } })).toBeNull();
    expect((await prisma.comment.findUniqueOrThrow({ where: { id: top } })).replyCount).toBe(1);
    expect((await prisma.comment.findUniqueOrThrow({ where: { id: mid } })).replyCount).toBe(0);
    expect((await prisma.post.findUniqueOrThrow({ where: { id: post.id } })).commentCount).toBe(2);
  });
});

describe('data export', () => {
  const asReady = async () => {
    const { session, business } = await signUpOwner(ctx, refs);
    await publishedProduct(business.id, refs, 'Secret-free bolts');
    await fund(session.user.id, 25_00);
    await putAccount(ctx, session);
    return session;
  };

  const runExportJob = async () => {
    await relayOutbox(prisma, {
      notifications: { addBulk: async () => undefined },
      searchIndex: { addBulk: async () => undefined },
      payments: { addBulk: async () => undefined },
      media: { addBulk: async () => undefined },
      account: {
        addBulk: async (jobs) => {
          for (const job of jobs) await exporter().run(job.data.exportId);
        },
      },
    });
  };

  it("builds a JSON file with the user's data and no secrets, and signs a short-lived link", async () => {
    const user = await asReady();
    await prisma.user.update({
      where: { id: user.user.id },
      data: { dateOfBirth: new Date('1995-06-15T00:00:00.000Z') },
    });
    const queued = await call(ctx, 'POST', '/v1/me/export', { as: user });
    expect(queued.statusCode).toBe(202);
    expect(queued.json<{ status: string; downloadUrl: string | null }>()).toMatchObject({
      status: 'queued',
      downloadUrl: null,
    });
    await runExportJob();

    const status = (await call(ctx, 'GET', '/v1/me/export', { as: user })).json<{
      export: { status: string; downloadUrl: string; sizeBytes: number; expiresAt: string };
    }>();
    expect(status.export.status).toBe('ready');
    const hoursLeft = (new Date(status.export.expiresAt).getTime() - Date.now()) / 3_600_000;
    expect(hoursLeft).toBeGreaterThan(23);
    expect(new URL(status.export.downloadUrl).searchParams.get('X-Amz-Expires')).toBe('600');

    const file = await (await fetch(status.export.downloadUrl)).text();
    const data = JSON.parse(file) as {
      account: object;
      business: { profile: { name: string }; products: unknown[] };
      wallet: { ledger: unknown[]; payoutAccounts: { maskedDestination: string }[] };
    };
    expect(data.account).toMatchObject({
      id: user.user.id,
      phone: user.phone,
      dateOfBirth: '1995-06-15',
    });
    expect(data.business.profile.name).toBe('Asha Traders');
    expect(data.business.products).toHaveLength(1);
    expect(data.wallet.ledger).toHaveLength(1);
    expect(data.wallet.payoutAccounts[0]?.maskedDestination).toBeTruthy();

    // No secrets or hashes anywhere in the file.
    const hash = (await prisma.user.findUniqueOrThrow({ where: { id: user.user.id } }))
      .passwordHash;
    expect(file).not.toContain(hash);
    const payout = await prisma.payoutAccount.findFirstOrThrow({ where: { userId: user.user.id } });
    expect(file).not.toContain(payout.destinationHash);
    for (const forbidden of [
      'passwordHash',
      'totpSecret',
      'refreshTokenHash',
      'previousTokenHash',
      'destinationEnc',
      'destinationHash',
      'phoneHash',
      'signupIpHash',
      'pdfKey',
    ]) {
      expect(file, forbidden).not.toContain(`"${forbidden}"`);
    }
  });

  it('is owner-only: another user sees only their own export', async () => {
    const user = await asReady();
    const stranger = await registerMobile(ctx);
    await call(ctx, 'POST', '/v1/me/export', { as: user });
    await runExportJob();
    const theirs = await call(ctx, 'GET', '/v1/me/export', { as: stranger });
    expect(theirs.json<{ export: unknown }>().export).toBeNull();
    expect((await call(ctx, 'GET', '/v1/me/export')).statusCode).toBe(401);
    expect((await call(ctx, 'POST', '/v1/me/export', { body: {} })).statusCode).toBe(401);
    const key = (await prisma.dataExport.findFirstOrThrow()).objectKey ?? '';
    expect(key.startsWith(`exports/${user.user.id}/`)).toBe(true);
  });

  it('allows one in flight and three a day', async () => {
    const user = await registerMobile(ctx);
    const first = (await call(ctx, 'POST', '/v1/me/export', { as: user })).json<{ id: string }>();
    const again = (await call(ctx, 'POST', '/v1/me/export', { as: user })).json<{ id: string }>();
    expect(again.id).toBe(first.id);
    expect(await prisma.dataExport.count()).toBe(1);

    await runExportJob();
    for (let i = 0; i < 2; i += 1) {
      expect((await call(ctx, 'POST', '/v1/me/export', { as: user })).statusCode).toBe(202);
      await runExportJob();
    }
    const fourth = await call(ctx, 'POST', '/v1/me/export', { as: user });
    expect(fourth.statusCode).toBe(429);
  });

  it('deletes the file after 24 hours and then reports it expired', async () => {
    const user = await registerMobile(ctx);
    await call(ctx, 'POST', '/v1/me/export', { as: user });
    await runExportJob();
    const row = await prisma.dataExport.findFirstOrThrow();
    expect(await objectExists(row.objectKey ?? '')).toBe(true);

    const later = new Date(Date.now() + 25 * 3_600_000);
    expect(await exporter().purgeExpired(later)).toBe(1);
    expect(await objectExists(row.objectKey ?? '')).toBe(false);
    await prisma.dataExport.update({
      where: { id: row.id },
      data: { expiresAt: new Date(Date.now() - 1_000) },
    });
    const status = (await call(ctx, 'GET', '/v1/me/export', { as: user })).json<{
      export: { status: string; downloadUrl: string | null };
    }>();
    expect(status.export).toMatchObject({ status: 'expired', downloadUrl: null });
  });

  it('marks the export failed on the last attempt so the user can ask again', async () => {
    const user = await registerMobile(ctx);
    await call(ctx, 'POST', '/v1/me/export', { as: user });
    const storage = testStorage(ctx);
    storage.put = async () => {
      throw new Error('s3 down');
    };
    const broken = new AccountExporter(prisma, storage, ctx.app.log);
    const row = await prisma.dataExport.findFirstOrThrow();
    await expect(broken.run(row.id)).rejects.toThrow('s3 down');
    expect(await broken.run(row.id, { isFinalAttempt: true })).toBe('failed');
    expect(
      (await call(ctx, 'GET', '/v1/me/export', { as: user })).json<{ export: { status: string } }>()
        .export.status,
    ).toBe('failed');
    expect((await call(ctx, 'POST', '/v1/me/export', { as: user })).statusCode).toBe(202);
  });
});
