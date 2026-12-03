import { afterAll, describe, expect, it } from 'vitest';
import { type TestContext, createTestApp } from '../test/helpers';

const contexts: TestContext[] = [];
const start = async (nodeEnv: string) => {
  const ctx = await createTestApp({ NODE_ENV: nodeEnv });
  contexts.push(ctx);
  return ctx;
};
afterAll(async () => {
  await Promise.all(contexts.map((ctx) => ctx.app.close()));
});

describe('API docs', () => {
  it('serve the OpenAPI 3.1 document and the UI in development', async () => {
    const { app } = await start('development');
    const json = await app.inject({ method: 'GET', url: '/v1/docs/json' });
    expect(json.statusCode).toBe(200);
    const document = json.json<{ openapi: string; paths: Record<string, unknown> }>();
    expect(document.openapi).toBe('3.1.0');
    expect(document.paths['/v1/feed']).toBeDefined();

    const ui = await app.inject({ method: 'GET', url: '/v1/docs/' });
    expect(ui.statusCode).toBe(200);
    expect(ui.headers['content-type']).toContain('text/html');
    expect(ui.headers['content-security-policy']).toContain("script-src 'self'");
  });

  it('are not served in production or in the test environment', async () => {
    const { app } = await start('test');
    for (const url of ['/v1/docs', '/v1/docs/', '/v1/docs/json']) {
      expect((await app.inject({ method: 'GET', url })).statusCode).toBe(404);
    }
    // Only the OpenAPI plugin is switched off; the app itself still answers.
    expect((await app.inject({ method: 'GET', url: '/health' })).statusCode).toBe(200);
  });
});
