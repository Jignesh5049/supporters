import { router } from 'expo-router';
import { create } from 'zustand';
import { SessionStatus, useSessionStore } from '../../stores/session-store';
import { showToast } from '../../stores/toast-store';
import { useUiStore } from '../../stores/ui-store';
import {
  AUTH_ROUTES,
  GUEST_ROUTES,
  TAB_ROUTES,
  hrefForRoute,
  routeForPath,
  type ScreenRoute,
} from './routes';

interface NavState {
  /** The current Expo Router path, kept up to date by `AppBootstrap`. */
  pathname: string;
  /** Params handed to the next screen by `navigate` (the OTP and password-reset steps). */
  routeParams: Record<string, unknown>;
  setPathname: (pathname: string) => void;
}

export const useNavStore = create<NavState>()((set) => ({
  pathname: '/',
  routeParams: {},
  setPathname: (pathname) => set({ pathname }),
}));

/** The screen name for the current path, so the header and tab bar can highlight it. */
export function useCurrentRoute(): ScreenRoute {
  return useNavStore((state) => routeForPath(state.pathname) ?? 'home');
}

export function useRouteParams<T extends object = Record<string, unknown>>(): Partial<T> {
  return useNavStore((state) => state.routeParams) as Partial<T>;
}

/**
 * Guarded navigation by screen name. Guests browse freely; anything personal asks them to sign in
 * first, and a signed-in user never lands on a sign-in screen. Tabs switch in place; every other
 * screen stacks so back returns to the screen it came from.
 */
export function navigate(target: ScreenRoute, params: Record<string, unknown> = {}) {
  const isAuthenticated = useSessionStore.getState().status === SessionStatus.SignedIn;
  let route = target;
  let routeParams = params;
  if (!isAuthenticated && !AUTH_ROUTES.includes(route) && !GUEST_ROUTES.includes(route)) {
    showToast('Sign in to continue', 'info');
    route = 'sign_in';
    routeParams = {};
  } else if (isAuthenticated && AUTH_ROUTES.includes(route)) {
    route = 'home';
    routeParams = {};
  }

  useNavStore.setState({ routeParams });
  useUiStore.getState().setDrawerOpen(false);

  const href = hrefForRoute(route, routeParams);
  if (!href || href === useNavStore.getState().pathname) return;
  if (TAB_ROUTES.includes(route)) router.navigate(href);
  else router.push(href);
}

/** In-app back. The hardware back button is handled by the router itself. */
export function goBack(): boolean {
  if (router.canGoBack()) {
    router.back();
    return true;
  }
  if (useNavStore.getState().pathname !== '/') {
    router.replace('/');
    return true;
  }
  return false;
}

/** Back to the start after sign-in, sign-up and sign-out. */
export function enterApp() {
  useNavStore.setState({ routeParams: {} });
  router.replace('/');
}
