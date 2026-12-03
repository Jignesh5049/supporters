import { createAsyncStoragePersister } from '@tanstack/query-async-storage-persister';
import type { PersistQueryClientOptions } from '@tanstack/react-query-persist-client';
import type { Query, QueryKey } from '@tanstack/react-query';
import Constants from 'expo-constants';
import { getEncryptedStorage } from './storage/encrypted-storage';

const CACHE_KEY = 'query-cache';

/** Cached data older than this is dropped on launch (and the same value is the gc time). */
export const PERSIST_MAX_AGE_MS = 24 * 60 * 60 * 1000;

/**
 * Query roots that are safe to keep on disk: public catalogue content and the signed-in
 * viewer's feed. Everything else (wallet, payouts, sessions, chat, enquiries, requirements,
 * `mine` lists) is private and stays in memory only. A new query is private until listed here.
 */
export function isPersistableKey(key: QueryKey): boolean {
  const [root, scope] = key;
  switch (root) {
    case 'feed':
    case 'categories':
      return true;
    case 'products':
    case 'services':
    case 'posts':
    case 'business':
      return scope === 'detail';
    default:
      return false;
  }
}

export function shouldPersistQuery(query: Pick<Query, 'queryKey' | 'state'>): boolean {
  return query.state.status === 'success' && isPersistableKey(query.queryKey);
}

/** The async-storage shape the persister wants, over the encrypted MMKV store. */
export const encryptedAsyncStorage = {
  getItem: async (key: string) => (await getEncryptedStorage()).getString(key) ?? null,
  setItem: async (key: string, value: string) => (await getEncryptedStorage()).set(key, value),
  removeItem: async (key: string) => (await getEncryptedStorage()).remove(key),
};

export const queryPersister = createAsyncStoragePersister({
  storage: encryptedAsyncStorage,
  key: CACHE_KEY,
  throttleTime: 2000,
});

/** A new app version never reads the previous version's cache shapes. */
export const persistOptions: Omit<PersistQueryClientOptions, 'queryClient'> = {
  persister: queryPersister,
  maxAge: PERSIST_MAX_AGE_MS,
  buster: Constants.expoConfig?.version ?? 'dev',
  dehydrateOptions: { shouldDehydrateQuery: shouldPersistQuery },
};

/** Sign-out and account deletion: remove the persisted copy of the query cache. */
export async function clearPersistedQueries(): Promise<void> {
  try {
    await queryPersister.removeClient();
  } catch {
    // Storage was never opened, so there is nothing on disk.
  }
}
