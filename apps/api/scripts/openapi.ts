// Generates the OpenAPI document from the route schemas and compares it with the committed
// snapshot (docs/api/openapi.json). No database, cache or network is needed: the clients are
// created lazily and never used.
//   pnpm openapi:check   fails when the contract differs from the snapshot (CI)
//   pnpm openapi:update  rewrites the snapshot; commit it with the change that caused it
import { randomBytes, generateKeyPairSync } from 'node:crypto';
import { readFile, writeFile } from 'node:fs/promises';
import { Redis } from 'ioredis';
import { buildApp } from '../src/app';
import { loadEnv } from '../src/config/env';
import { createPrisma } from '../src/plugins/data';

const SNAPSHOT = new URL('../../../docs/api/openapi.json', import.meta.url);

const env = loadEnv({
  NODE_ENV: 'test',
  APP_ORIGIN: 'https://supporters.invalid',
  DATABASE_URL: 'postgresql://openapi:openapi@127.0.0.1:1/openapi',
  VALKEY_URL: 'redis://127.0.0.1:1',
  JWT_PRIVATE_KEY: generateKeyPairSync('ed25519')
    .privateKey.export({ format: 'pem', type: 'pkcs8' })
    .toString(),
  JWT_KEY_ID: 'openapi',
  OTP_HMAC_KEY: randomBytes(32).toString('base64'),
  S3_BUCKET: 'openapi-snapshot',
  MEDIA_PUBLIC_URL: 'https://media.supporters.invalid',
  MEILI_URL: 'http://127.0.0.1:1',
  MEILI_SEARCH_KEY: 'openapi-snapshot-key',
  // The payments provider only decides whether the dev-only fake checkout page is mounted.
  PAYMENTS_PROVIDER: 'none',
});

const app = await buildApp({
  env,
  openapi: true,
  logger: false,
  prisma: createPrisma(env.DATABASE_URL),
  valkey: new Redis(env.VALKEY_URL, { lazyConnect: true, retryStrategy: () => null }),
});
await app.ready();
const document = `${JSON.stringify(app.swagger(), null, 2)}\n`;
await app.close();

if (process.argv.includes('--update')) {
  await writeFile(SNAPSHOT, document);
  process.stdout.write('Wrote docs/api/openapi.json\n');
} else {
  const committed = await readFile(SNAPSHOT, 'utf8').catch(() => '');
  if (committed.replaceAll('\r\n', '\n') !== document) {
    process.stderr.write(
      'The generated OpenAPI document differs from docs/api/openapi.json.\n' +
        'If the API contract change is intended, run `pnpm --filter @supporters/api openapi:update` and commit the result.\n',
    );
    process.exitCode = 1;
  } else {
    process.stdout.write('OpenAPI contract matches docs/api/openapi.json\n');
  }
}
process.exit(process.exitCode ?? 0);
