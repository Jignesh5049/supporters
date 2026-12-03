import {
  persistQueryClientRestore,
  persistQueryClientSave,
} from '@tanstack/react-query-persist-client';
import { QueryClient } from '@tanstack/react-query';
import {
  clearPersistedQueries,
  isPersistableKey,
  persistOptions,
  shouldPersistQuery,
} from './query-persist';

const mockStore = new Map<string, string>();
jest.mock('./storage/encrypted-storage', () => ({
  getEncryptedStorage: async () => ({
    getString: (k: string) => mockStore.get(k),
    set: (k: string, v: string) => void mockStore.set(k, v),
    remove: (k: string) => void mockStore.delete(k),
  }),
}));

const q = (queryKey: unknown[], status = 'success') =>
  ({ queryKey, state: { status } }) as unknown as Parameters<typeof shouldPersistQuery>[0];

describe('query persistence whitelist', () => {
  it.each([
    [['feed', 'user-1', 'all-india']],
    [['categories', 'tree']],
    [['products', 'detail', 'p1']],
    [['services', 'detail', 's1']],
    [['posts', 'detail', 'x']],
    [['business', 'detail', 'acme']],
  ])('persists %j', (key) => {
    expect(isPersistableKey(key)).toBe(true);
  });

  it.each([
    [['wallet', 'balance']],
    [['payouts']],
    [['session']],
    [['messages', 'c1']],
    [['conversations', 'list', 'u']],
    [['products', 'mine', {}]],
    [['posts', 'mine', 'all']],
    [['business', 'mine']],
    [['saves', 'all']],
    [['unknown']],
  ])('keeps %j in memory only', (key) => {
    expect(isPersistableKey(key)).toBe(false);
  });

  it('skips queries that have not succeeded', () => {
    expect(shouldPersistQuery(q(['feed', 'u'], 'error'))).toBe(false);
    expect(shouldPersistQuery(q(['feed', 'u'], 'pending'))).toBe(false);
    expect(shouldPersistQuery(q(['feed', 'u']))).toBe(true);
  });
});

describe('persisted cache round trip', () => {
  it('writes only whitelisted queries and removes them on clear', async () => {
    const client = new QueryClient();
    client.setQueryData(['categories', 'tree'], { data: ['Textiles'] });
    client.setQueryData(['wallet', 'u', 'summary'], { balance: 100 });
    client.setQueryData(['messages', 'c1'], { text: 'secret' });

    await persistQueryClientSave({ queryClient: client, ...persistOptions });
    const raw = mockStore.get('query-cache') ?? '';
    expect(raw).toContain('Textiles');
    expect(raw).not.toContain('balance');
    expect(raw).not.toContain('secret');

    const restored = new QueryClient();
    await persistQueryClientRestore({ queryClient: restored, ...persistOptions });
    expect(restored.getQueryData(['categories', 'tree'])).toEqual({ data: ['Textiles'] });
    expect(restored.getQueryData(['wallet', 'u', 'summary'])).toBeUndefined();

    await clearPersistedQueries();
    expect(mockStore.has('query-cache')).toBe(false);
  });

  it('ignores a cache written by another app version', async () => {
    const client = new QueryClient();
    client.setQueryData(['categories', 'tree'], { data: [] });
    await persistQueryClientSave({ queryClient: client, ...persistOptions, buster: 'old' });

    const restored = new QueryClient();
    await persistQueryClientRestore({ queryClient: restored, ...persistOptions, buster: 'new' });
    expect(restored.getQueryData(['categories', 'tree'])).toBeUndefined();
  });
});
