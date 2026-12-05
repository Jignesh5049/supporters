import { getRandomBytesAsync } from 'expo-crypto';
import * as SecureStore from 'expo-secure-store';
import { Platform, TurboModuleRegistry } from 'react-native';
import {
  getEncryptedStorage,
  resetEncryptedStorageForTests,
  wipeEncryptedStorage,
} from './encrypted-storage';

const mockCreateMMKV = jest.fn();

jest.mock('react-native-mmkv', () => ({
  createMMKV: (...args: unknown[]) => mockCreateMMKV(...args),
}));

jest.mock('expo-crypto', () => ({
  getRandomBytesAsync: jest.fn(async (length: number) =>
    Uint8Array.from({ length }, (_, index) => index + 1),
  ),
}));

describe('encrypted-storage', () => {
  const originalOS = Platform.OS;

  beforeEach(() => {
    jest.clearAllMocks();
    resetEncryptedStorageForTests();
    delete (globalThis as { NitroModulesProxy?: unknown }).NitroModulesProxy;
    (SecureStore as unknown as { __items?: Map<string, string> }).__items?.clear();
    Object.defineProperty(Platform, 'OS', { value: originalOS, configurable: true });
    jest.spyOn(TurboModuleRegistry, 'get').mockReturnValue(null);
  });

  afterEach(() => {
    jest.restoreAllMocks();
    Object.defineProperty(Platform, 'OS', { value: originalOS, configurable: true });
    delete (globalThis as { NitroModulesProxy?: unknown }).NitroModulesProxy;
  });

  it('falls back to in-memory storage when NitroModules is unavailable', async () => {
    const store = await getEncryptedStorage();
    store.set('query-cache', 'cached-value');
    expect(store.getString('query-cache')).toBe('cached-value');

    store.remove('query-cache');
    expect(store.getString('query-cache')).toBeUndefined();

    store.set('outbox', 'pending');
    await wipeEncryptedStorage();
    expect(store.getString('outbox')).toBeUndefined();

    expect(SecureStore.getItemAsync).not.toHaveBeenCalled();
    expect(mockCreateMMKV).not.toHaveBeenCalled();
  });

  it('uses in-memory storage on web without touching native storage or MMKV', async () => {
    Object.defineProperty(Platform, 'OS', { value: 'web', configurable: true });
    jest
      .spyOn(TurboModuleRegistry, 'get')
      .mockReturnValue({ install: () => undefined } as never);

    const store = await getEncryptedStorage();
    store.set('k', 'v');
    expect(store.getString('k')).toBe('v');

    expect(SecureStore.getItemAsync).not.toHaveBeenCalled();
    expect(mockCreateMMKV).not.toHaveBeenCalled();
  });

  it('opens AES-256 encrypted MMKV with a SecureStore key when NitroModules is present', async () => {
    Object.defineProperty(Platform, 'OS', { value: 'android', configurable: true });
    jest
      .spyOn(TurboModuleRegistry, 'get')
      .mockReturnValue({ install: () => undefined } as never);

    const data = new Map<string, string>();
    const clearAll = jest.fn(() => data.clear());
    mockCreateMMKV.mockReturnValue({
      getString: (k: string) => data.get(k),
      set: (k: string, v: string) => data.set(k, v),
      remove: (k: string) => {
        data.delete(k);
      },
      clearAll,
    });

    const store = await getEncryptedStorage();
    store.set('draft', 'hello');
    expect(store.getString('draft')).toBe('hello');

    expect(getRandomBytesAsync).toHaveBeenCalledWith(16);
    expect(SecureStore.setItemAsync).toHaveBeenCalledWith(
      'storage.mmkv-key',
      '0102030405060708090a0b0c0d0e0f10',
      { keychainAccessible: SecureStore.WHEN_UNLOCKED_THIS_DEVICE_ONLY },
    );
    expect(mockCreateMMKV).toHaveBeenCalledWith({
      id: 'supporters.private',
      encryptionKey: '0102030405060708090a0b0c0d0e0f10',
      encryptionType: 'AES-256',
    });

    await wipeEncryptedStorage();
    expect(clearAll).toHaveBeenCalledTimes(1);
    expect(store.getString('draft')).toBeUndefined();
  });

  it('degrades gracefully to in-memory storage if opening MMKV throws', async () => {
    Object.defineProperty(Platform, 'OS', { value: 'android', configurable: true });
    jest
      .spyOn(TurboModuleRegistry, 'get')
      .mockReturnValue({ install: () => undefined } as never);
    mockCreateMMKV.mockImplementation(() => {
      throw new Error('NitroModules failed');
    });

    const store = await getEncryptedStorage();
    store.set('fallback', 'ok');
    expect(store.getString('fallback')).toBe('ok');
  });
});
