import { useEffect } from 'react';
import { SessionStatus, useSessionStore } from '../../stores/session-store';
import { syncPushTokenIfGranted } from './notifications';

/**
 * Keeps the push token fresh for a signed-in user who already allowed notifications. The
 * permission prompt itself waits for the first message or enquiry (`askForPushPermissionOnce`).
 * Mounted once, in the root layout.
 */
export function usePushRegistration() {
  const status = useSessionStore((state) => state.status);
  useEffect(() => {
    if (status !== SessionStatus.SignedIn) return;
    syncPushTokenIfGranted().catch(() => {});
  }, [status]);
}
