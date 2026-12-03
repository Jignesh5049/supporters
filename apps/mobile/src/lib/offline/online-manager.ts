import NetInfo, { type NetInfoState } from '@react-native-community/netinfo';
import { onlineManager } from '@tanstack/react-query';
import { useSyncExternalStore } from 'react';

/**
 * `isInternetReachable` is null until the first probe, so only an explicit `false` counts as
 * offline. Otherwise a cold start would flash the offline banner.
 */
export function isOnline(state: Pick<NetInfoState, 'isConnected' | 'isInternetReachable'>) {
  return state.isConnected !== false && state.isInternetReachable !== false;
}

/**
 * Feeds device connectivity to TanStack Query, which then pauses fetches while offline and
 * refetches stale queries on reconnect. Returns the unsubscribe function.
 */
export function setupOnlineManager(): () => void {
  onlineManager.setEventListener((setOnline) =>
    NetInfo.addEventListener((state) => setOnline(isOnline(state))),
  );
  return () => onlineManager.setEventListener(() => () => undefined);
}

export function useIsOffline(): boolean {
  return !useSyncExternalStore(
    (listener) => onlineManager.subscribe(listener),
    () => onlineManager.isOnline(),
    () => true,
  );
}
