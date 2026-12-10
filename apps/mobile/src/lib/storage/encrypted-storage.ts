import { getRandomBytesAsync } from 'expo-crypto';
import * as SecureStore from 'expo-secure-store';
import { Platform, TurboModuleRegistry } from 'react-native';

/** The small key-value surface the app uses, so tests can pass a Map-backed fake. */
export interface KeyValueStore {
  getString(key: string): string | undefined;
  set(key: string, value: string): void;
  remove(key: string): void;
}

interface StorageBackend extends KeyValueStore {
  clearAll(): void;
}

const KEY_NAME = 'storage.mmkv-key';
const OPTIONS: SecureStore.SecureStoreOptions = {
  keychainAccessible: SecureStore.WHEN_UNLOCKED_THIS_DEVICE_ONLY,
};

let instance: Promise<StorageBackend> | null = null;

const toHex = (bytes: Uint8Array) =>
  Array.from(bytes, (byte) => byte.toString(16).padStart(2, '0')).join('');

function createMemoryStore(): StorageBackend {
  const entries = new Map<string, string>();
  return {
    getString: (key) => entries.get(key),
    set: (key, value) => {
      entries.set(key, value);
    },
    remove: (key) => {
      entries.delete(key);
    },
    clearAll: () => {
      entries.clear();
    },
  };
}

function isNitroAvailable(): boolean {
  if (Platform.OS === 'web') return false;
  if ((globalThis as { NitroModulesProxy?: unknown }).NitroModulesProxy != null) return true;
  try {
    return TurboModuleRegistry.get('NitroModules') != null;
  } catch {
    return false;
  }
}

async function open(): Promise<StorageBackend> {
  if (!isNitroAvailable()) return createMemoryStore();
  try {
    let key = await SecureStore.getItemAsync(KEY_NAME, OPTIONS);
    if (!key) {
      // 16 random bytes as 32 hex characters: the 32-byte key AES-256 takes.
      key = toHex(await getRandomBytesAsync(16));
      await SecureStore.setItemAsync(KEY_NAME, key, OPTIONS);
    }
    // Lazy require avoids Node/Jest dynamic import quirks while still deferring module evaluation until NitroModules is confirmed.
    // eslint-disable-next-line @typescript-eslint/no-require-imports
    const { createMMKV } = require('react-native-mmkv') as typeof import('react-native-mmkv');
    return createMMKV({ id: 'supporters.private', encryptionKey: key, encryptionType: 'AES-256' });
  } catch {
    // Expo Go, web, or builds without NitroModules linked: keep cache ephemeral in memory.
    return createMemoryStore();
  }
}

/**
 * The on-device cache for private data (the chat outbox). Encrypted with a random key kept
 * in SecureStore when native MMKV is available, and wiped on sign-out.
 */
function getStore(): Promise<StorageBackend> {
  instance ??= open().catch((error: unknown) => {
    instance = null;
    throw error;
  });
  return instance;
}

export function getEncryptedStorage(): Promise<KeyValueStore> {
  return getStore();
}

/** Sign-out: drop every entry. The key stays; the store is empty for the next account. */
export async function wipeEncryptedStorage(): Promise<void> {
  try {
    (await getStore()).clearAll();
  } catch {
    // No key in SecureStore yet means nothing was ever stored.
  }
}

/** Resets the cached storage handle between unit tests. */
export function resetEncryptedStorageForTests(): void {
  instance = null;
}
