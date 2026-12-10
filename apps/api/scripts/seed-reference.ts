import { loadEnv } from '../src/config/env';
import { createPrisma } from '../src/plugins/data';
import { CATEGORIES, PLACES, seedReferenceData } from '../prisma/reference-data';

/**
 * Loads the reference data a fresh database needs before sign-up and onboarding work: states,
 * cities and the starter category tree. No users, no demo data (that is prisma/seed.ts, which
 * needs a source checkout). Every write is an idempotent upsert, so re-running is safe.
 *
 *   ops.sh <env> seed-reference                 staging and other non-production
 *   ops.sh production seed-reference --production
 *
 * The category list is a placeholder until the client supplies the real one, so production
 * needs the explicit flag.
 */
const env = loadEnv();
const allowProduction = process.argv.includes('--production');
if (env.NODE_ENV === 'production' && !allowProduction) {
  throw new Error(
    'Refusing to seed reference data into production without --production (the categories are a placeholder list)',
  );
}

const prisma = createPrisma(env.DATABASE_URL);
try {
  await seedReferenceData(prisma);
  const states = Object.keys(PLACES).length;
  const cities = Object.values(PLACES).reduce((sum, place) => sum + place.cities.length, 0);
  process.stdout.write(
    `Reference data loaded: ${states} states, ${cities} cities, ${CATEGORIES.length} categories.\n`,
  );
} finally {
  await prisma.$disconnect();
}
