import { useEffect, useRef } from 'react';
import { router, usePathname } from 'expo-router';
import { restoreSession } from '../lib/auth/session';
import { useNavStore } from '../lib/navigation/app-navigation';
import { AUTH_ROUTES, GUEST_ROUTES, routeForPath } from '../lib/navigation/routes';
import { SessionStatus, useSessionStore } from '../stores/session-store';

/**
 * App start-up work that is not a screen, mounted once in the root layout: restore the session,
 * keep the navigation store in step with the router, and move a user who signed out (or whose
 * session expired) off a protected screen.
 */
export function AppBootstrap() {
  const pathname = usePathname();
  const status = useSessionStore((state) => state.status);
  const latestPath = useRef(pathname);

  useEffect(() => {
    latestPath.current = pathname;
    useNavStore.getState().setPathname(pathname);
  }, [pathname]);

  // Cold start: silent refresh with a stored session, otherwise guest mode.
  useEffect(() => {
    void restoreSession();
  }, []);

  useEffect(() => {
    if (status !== SessionStatus.Guest) return;
    const route = routeForPath(latestPath.current);
    if (!route || AUTH_ROUTES.includes(route) || GUEST_ROUTES.includes(route)) return;
    useNavStore.setState({ routeParams: {} });
    router.replace('/');
  }, [status]);

  return null;
}
