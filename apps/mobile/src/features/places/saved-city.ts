import type { City } from '@supporters/shared';

const LOOKUP_CONCURRENCY = 4;

/** Find a saved city's real state using the existing per-state reference data API. */
export async function resolveSavedCity(
  id: string,
  states: readonly string[],
  getCached: (state: string) => readonly City[] | undefined,
  load: (state: string) => Promise<readonly City[]>,
): Promise<City | null> {
  const pending: string[] = [];
  for (const state of states) {
    const cached = getCached(state);
    if (!cached) pending.push(state);
    else {
      const city = cached.find((candidate) => candidate.id === id);
      if (city) return city;
    }
  }

  let firstFailure: PromiseRejectedResult | undefined;
  for (let i = 0; i < pending.length; i += LOOKUP_CONCURRENCY) {
    const results = await Promise.allSettled(pending.slice(i, i + LOOKUP_CONCURRENCY).map(load));
    for (const result of results) {
      if (result.status === 'rejected') {
        firstFailure ??= result;
        continue;
      }
      const city = result.value.find((candidate) => candidate.id === id);
      if (city) return city;
    }
  }
  if (firstFailure) throw firstFailure.reason;
  return null;
}
