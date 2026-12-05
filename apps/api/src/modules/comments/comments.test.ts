import { COMMENT_LIMITS, RATE_LIMITS } from '@supporters/shared';
import { afterAll, beforeAll, beforeEach, describe, expect, it } from 'vitest';
import { type ReferenceData, call, referenceData } from '../../test/catalog';
import {
  type MobileSession,
  type TestContext,
  createTestApp,
  prisma,
  problemCode,
  registerMobile,
  resetState,
} from '../../test/helpers';
import { ownerWithPost, pageIds } from '../../test/social';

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

let owner: MobileSession;
let author: MobileSession;
let stranger: MobileSession;
let postId: string;

beforeEach(async () => {
  ({ session: owner, postId } = await ownerWithPost(ctx, refs));
  author = await registerMobile(ctx);
  stranger = await registerMobile(ctx);
});

const comment = (as: MobileSession, body: object, id = postId) =>
  call(ctx, 'POST', `/v1/posts/${id}/comments`, { as, body });
const commentCount = async () =>
  (await prisma.post.findUniqueOrThrow({ where: { id: postId } })).commentCount;

function deferred<T = void>() {
  let resolve!: (value: T | PromiseLike<T>) => void;
  const promise = new Promise<T>((res) => {
    resolve = res;
  });
  return { promise, resolve };
}

async function backendPid(tx: Pick<typeof prisma, '$queryRaw'>) {
  const [row] = await tx.$queryRaw<{ pid: number }[]>`SELECT pg_backend_pid()::int AS pid`;
  if (!row) throw new Error('Failed to read pg_backend_pid()');
  return row.pid;
}

async function waitForBlockedBy(blockerPid: number, isDone: () => boolean, timeoutMs = 5_000) {
  const deadline = Date.now() + timeoutMs;
  while (!isDone() && Date.now() < deadline) {
    const [row] = await prisma.$queryRaw<{ blocked: boolean }[]>`
      SELECT EXISTS (
        SELECT 1 FROM pg_stat_activity WHERE ${blockerPid}::int = ANY(pg_blocking_pids(pid))
      ) AS blocked
    `;
    if (row?.blocked) return;
    await new Promise((resolve) => setTimeout(resolve, 15));
  }
  if (!isDone()) throw new Error(`Timed out waiting for lock held by backend pid ${blockerPid}`);
}

describe('comments: authorization matrix', () => {
  it('lets guests read but not write', async () => {
    await comment(author, { body: 'Nice' });
    const list = await call(ctx, 'GET', `/v1/posts/${postId}/comments`);
    expect(list.statusCode).toBe(200);
    expect(list.json().data[0]).toMatchObject({ body: 'Nice', author: { id: author.user.id } });
    const write = await call(ctx, 'POST', `/v1/posts/${postId}/comments`, { body: { body: 'x' } });
    expect(write.statusCode).toBe(401);
  });

  it('lets the author or the post owner delete, and nobody else', async () => {
    const first = (await comment(author, { body: 'One' })).json<{ id: string }>().id;
    const second = (await comment(author, { body: 'Two' })).json<{ id: string }>().id;

    expect((await call(ctx, 'DELETE', `/v1/comments/${first}`)).statusCode).toBe(401);
    const denied = await call(ctx, 'DELETE', `/v1/comments/${first}`, { as: stranger });
    expect(denied.statusCode).toBe(403);
    expect(problemCode(denied)).toBe('FORBIDDEN');

    expect((await call(ctx, 'DELETE', `/v1/comments/${first}`, { as: author })).statusCode).toBe(
      204,
    );
    expect((await call(ctx, 'DELETE', `/v1/comments/${second}`, { as: owner })).statusCode).toBe(
      204,
    );
    expect((await call(ctx, 'DELETE', `/v1/comments/${second}`, { as: owner })).statusCode).toBe(
      404,
    );
    expect(await commentCount()).toBe(0);
  });

  it('marks comments written by the post owner', async () => {
    const response = await comment(owner, { body: 'Thanks!' });
    expect(response.json().isByBusiness).toBe(true);
    expect((await comment(author, { body: 'Hi' })).json().isByBusiness).toBe(false);
  });

  it('404s on posts that are not public', async () => {
    await prisma.post.update({ where: { id: postId }, data: { deletedAt: new Date() } });
    expect((await comment(author, { body: 'Hello?' })).statusCode).toBe(404);
    expect((await call(ctx, 'GET', `/v1/posts/${postId}/comments`)).statusCode).toBe(404);
  });
});

describe('comments: nested threads', () => {
  it(`allows nested replies up to ${COMMENT_LIMITS.maxDepth} levels and rejects deeper replies`, async () => {
    const chainIds: string[] = [];
    let parentId: string | undefined;
    for (let depth = 0; depth <= COMMENT_LIMITS.maxDepth; depth += 1) {
      const responder = depth % 2 === 0 ? author : owner;
      const res = await comment(responder, { body: `Level ${depth}`, parentId });
      expect(res.statusCode).toBe(201);
      const created = res.json<{ id: string; parentId: string | null }>();
      expect(created.parentId).toBe(parentId ?? null);
      chainIds.push(created.id);
      parentId = created.id;
    }

    const tooDeep = await comment(author, { body: 'Too deep', parentId });
    expect(tooDeep.statusCode).toBe(400);
    expect(tooDeep.json().errors[0]).toMatchObject({
      path: 'body.parentId',
      message: 'Maximum reply depth reached',
    });

    const topLevel = await call(ctx, 'GET', `/v1/posts/${postId}/comments`);
    expect(pageIds(topLevel)).toEqual([chainIds[0]]);
    expect(topLevel.json().data[0].replyCount).toBe(1);

    for (let depth = 0; depth < COMMENT_LIMITS.maxDepth; depth += 1) {
      const replies = await call(
        ctx,
        'GET',
        `/v1/posts/${postId}/comments?parentId=${chainIds[depth]}`,
      );
      expect(pageIds(replies)).toEqual([chainIds[depth + 1]]);
      expect(replies.json().data[0].replyCount).toBe(depth + 1 < COMMENT_LIMITS.maxDepth ? 1 : 0);
    }

    expect(await commentCount()).toBe(COMMENT_LIMITS.maxDepth + 1);
  });

  it('rejects replies under a hidden ancestor and hides its direct replies', async () => {
    const top = (await comment(author, { body: 'Top' })).json<{ id: string }>().id;
    const child = (await comment(owner, { body: 'Child', parentId: top })).json<{ id: string }>()
      .id;
    await prisma.comment.update({ where: { id: top }, data: { hiddenAt: new Date() } });

    const replyToChild = await comment(stranger, { body: 'Grandchild', parentId: child });
    expect(replyToChild.statusCode).toBe(400);
    expect(replyToChild.json().errors[0]).toMatchObject({
      path: 'body.parentId',
      message: 'Unknown comment',
    });

    const hiddenReplies = await call(ctx, 'GET', `/v1/posts/${postId}/comments?parentId=${top}`);
    expect(hiddenReplies.statusCode).toBe(200);
    expect(hiddenReplies.json().data).toEqual([]);
  });

  it('refuses a parent from another post', async () => {
    const other = await ownerWithPost(ctx, refs);
    const elsewhere = (await comment(author, { body: 'Hi' }, other.postId)).json<{ id: string }>();
    const response = await comment(author, { body: 'Hi', parentId: elsewhere.id });
    expect(response.statusCode).toBe(400);
  });

  it('recursively deletes nested subtrees and keeps direct parent and post counters right', async () => {
    const top = (await comment(author, { body: 'Q' })).json<{ id: string }>().id;
    const mid = (await comment(owner, { body: 'Mid', parentId: top })).json<{ id: string }>().id;
    await comment(stranger, { body: 'Sibling', parentId: top });
    const leaf = (await comment(author, { body: 'Leaf', parentId: mid })).json<{ id: string }>().id;
    await comment(owner, { body: 'Deep leaf', parentId: leaf });
    expect(await commentCount()).toBe(5);

    // Deleting `mid` removes `mid`, `leaf`, and `Deep leaf` (3 rows), leaving `top` and `Sibling`.
    expect((await call(ctx, 'DELETE', `/v1/comments/${mid}`, { as: owner })).statusCode).toBe(204);
    expect(await commentCount()).toBe(2);
    const parent = await prisma.comment.findUniqueOrThrow({ where: { id: top } });
    expect(parent.replyCount).toBe(1);

    // Deleting `top` removes `top` and `Sibling`.
    expect((await call(ctx, 'DELETE', `/v1/comments/${top}`, { as: author })).statusCode).toBe(204);
    expect(await commentCount()).toBe(0);
    expect(await prisma.comment.count({ where: { postId, deletedAt: null } })).toBe(0);
  });

  it('rejects a reply when an ancestor is hidden concurrently', async () => {
    const top = (await comment(author, { body: 'Top' })).json<{ id: string }>().id;
    const child = (await comment(owner, { body: 'Child', parentId: top })).json<{ id: string }>()
      .id;

    const locked = deferred<number>();
    const release = deferred();
    const holderTx = prisma.$transaction(
      async (tx) => {
        const pid = await backendPid(tx);
        await tx.$executeRaw`UPDATE comments SET hidden_at = now() WHERE id = ${top}::uuid`;
        locked.resolve(pid);
        await release.promise;
      },
      { timeout: 10_000 },
    );

    const blockerPid = await locked.promise;
    let replyDone = false;
    const replyPromise = comment(stranger, { body: 'Racy reply', parentId: child }).finally(() => {
      replyDone = true;
    });
    try {
      await Promise.race([waitForBlockedBy(blockerPid, () => replyDone), replyPromise]);
    } finally {
      release.resolve();
    }

    const [, replyRes] = await Promise.all([holderTx, replyPromise]);
    expect(replyRes.statusCode).toBe(400);
    expect(replyRes.json().errors[0]).toMatchObject({
      path: 'body.parentId',
      message: 'Unknown comment',
    });
    expect(await prisma.comment.count({ where: { parentId: child } })).toBe(0);
    expect((await prisma.comment.findUniqueOrThrow({ where: { id: child } })).replyCount).toBe(0);
    expect(await commentCount()).toBe(2);
  });

  it('rejects a reply when an ancestor is soft-deleted concurrently', async () => {
    const top = (await comment(author, { body: 'Top' })).json<{ id: string }>().id;
    const child = (await comment(owner, { body: 'Child', parentId: top })).json<{ id: string }>()
      .id;

    const locked = deferred<number>();
    const release = deferred();
    const holderTx = prisma.$transaction(
      async (tx) => {
        const pid = await backendPid(tx);
        // Lock and soft-delete only `top` first so `replyPromise` can only block on the ancestor.
        await tx.$executeRaw`UPDATE comments SET deleted_at = now() WHERE id = ${top}::uuid`;
        locked.resolve(pid);
        await release.promise;
        await tx.$executeRaw`UPDATE comments SET deleted_at = now() WHERE id = ${child}::uuid`;
      },
      { timeout: 10_000 },
    );

    const blockerPid = await locked.promise;
    let replyDone = false;
    const replyPromise = comment(stranger, { body: 'Racy reply', parentId: child }).finally(() => {
      replyDone = true;
    });
    try {
      await Promise.race([waitForBlockedBy(blockerPid, () => replyDone), replyPromise]);
    } finally {
      release.resolve();
    }

    const [, replyRes] = await Promise.all([holderTx, replyPromise]);
    expect(replyRes.statusCode).toBe(400);
    expect(replyRes.json().errors[0]).toMatchObject({
      path: 'body.parentId',
      message: 'Unknown comment',
    });
    expect(await prisma.comment.count({ where: { parentId: child } })).toBe(0);
    expect((await prisma.comment.findUniqueOrThrow({ where: { id: child } })).replyCount).toBe(0);
    expect(await prisma.comment.count({ where: { postId, deletedAt: null } })).toBe(0);
  });

  it('never leaves a live reply under a deleted ancestor when delete and reply race', async () => {
    const top = (await comment(author, { body: 'Top' })).json<{ id: string }>().id;
    const mid = (await comment(owner, { body: 'Mid', parentId: top })).json<{ id: string }>().id;
    const leaf = (await comment(author, { body: 'Leaf', parentId: mid })).json<{ id: string }>().id;

    const [delRes, replyRes] = await Promise.all([
      call(ctx, 'DELETE', `/v1/comments/${top}`, { as: author }),
      comment(stranger, { body: 'Concurrent reply', parentId: leaf }),
    ]);

    expect(delRes.statusCode).toBe(204);
    expect([400, 201]).toContain(replyRes.statusCode);
    expect(await prisma.comment.count({ where: { postId, deletedAt: null } })).toBe(0);
    expect(await commentCount()).toBe(0);
  });
});

describe('comments: validation and limits', () => {
  it('caps the text at 1,000 characters and rejects empty comments', async () => {
    expect((await comment(author, { body: 'a'.repeat(1_000) })).statusCode).toBe(201);
    expect((await comment(author, { body: 'a'.repeat(1_001) })).statusCode).toBe(400);
    expect((await comment(author, { body: '   ' })).statusCode).toBe(400);
  });

  it(`allows ${RATE_LIMITS.commentsPerHour} comments per hour per user`, async () => {
    for (let i = 0; i < RATE_LIMITS.commentsPerHour; i += 1) {
      expect((await comment(author, { body: `#${i}` })).statusCode).toBe(201);
    }
    const limited = await comment(author, { body: 'One more' });
    expect(limited.statusCode).toBe(429);
    expect(problemCode(limited)).toBe('RATE_LIMITED');
  });
});
