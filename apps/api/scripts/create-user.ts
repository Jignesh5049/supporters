import { parseArgs } from 'node:util';
import { loadEnv } from '../src/config/env';
import { createUser } from '../src/modules/users/user-accounts';
import { createPrisma } from '../src/plugins/data';
import { hiddenPrompter } from './hidden-prompt';

/**
 * Creates an ordinary (non-admin) account without an OTP, for testers while SIGNUPS_ENABLED=false.
 *
 *   pnpm user:create --phone +919800000001 --name "Test Buyer"
 *
 * The password is typed at a hidden prompt, never passed as an argument (it would land in shell
 * history).
 */

const USAGE = 'Usage: user:create --phone <+91...> --name <name>';

async function main() {
  const { values } = parseArgs({
    options: { phone: { type: 'string' }, name: { type: 'string' } },
  });
  if (!values.phone || !values.name) throw new Error(USAGE);

  const env = loadEnv();
  const prompt = hiddenPrompter();
  const password = await prompt.ask('Password (min 10 characters): ');
  const repeated = await prompt.ask('Repeat password: ');
  prompt.close();
  if (repeated !== password) throw new Error('The passwords do not match');

  const prisma = createPrisma(env.DATABASE_URL);
  try {
    const { userId } = await createUser(prisma, {
      phone: values.phone,
      name: values.name,
      password,
    });
    process.stdout.write(`User ${userId} created. They can sign in now.\n`);
  } finally {
    await prisma.$disconnect();
  }
}

main().catch((error: unknown) => {
  process.stderr.write(`${error instanceof Error ? error.message : String(error)}\n`);
  process.exitCode = 1;
});
