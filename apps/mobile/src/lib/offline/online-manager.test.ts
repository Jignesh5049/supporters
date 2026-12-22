import { onlineManager } from '@tanstack/react-query';
import { isOnline, setupOnlineManager } from './online-manager';

let netInfoListener: (s: {
  isConnected: boolean | null;
  isInternetReachable: boolean | null;
}) => void;
jest.mock('@react-native-community/netinfo', () => ({
  __esModule: true,
  default: {
    addEventListener: (cb: typeof netInfoListener) => {
      netInfoListener = cb;
      return () => undefined;
    },
  },
}));

describe('isOnline', () => {
  it('treats unknown reachability as online', () => {
    expect(isOnline({ isConnected: true, isInternetReachable: null })).toBe(true);
    expect(isOnline({ isConnected: null, isInternetReachable: null })).toBe(true);
  });
  it('is offline when disconnected or the internet is unreachable', () => {
    expect(isOnline({ isConnected: false, isInternetReachable: false })).toBe(false);
    expect(isOnline({ isConnected: true, isInternetReachable: false })).toBe(false);
  });
});

describe('setupOnlineManager', () => {
  it('drives the TanStack online manager from NetInfo', () => {
    const stop = setupOnlineManager();
    netInfoListener({ isConnected: false, isInternetReachable: false });
    expect(onlineManager.isOnline()).toBe(false);
    netInfoListener({ isConnected: true, isInternetReachable: true });
    expect(onlineManager.isOnline()).toBe(true);
    stop();
  });
});
