/** Routes where the global top header is hidden (standalone auth screens). */
export const AUTH_STANDALONE_ROUTES = [
  '/login',
  '/register',
  '/verify',
  '/forgot-password',
  '/reset-password',
  '/admin/login',
] as const;

/** Routes where the persistent sidebar and mobile bottom bar are hidden. */
export const SIDEBAR_HIDDEN_EXACT = [
  ...AUTH_STANDALONE_ROUTES,
  '/onboarding',
  '/onboarding/business',
] as const;

export function isAuthChromeHiddenRoute(pathname: string): boolean {
  return (AUTH_STANDALONE_ROUTES as readonly string[]).includes(pathname);
}

export function isSidebarHiddenRoute(pathname: string): boolean {
  return (
    (SIDEBAR_HIDDEN_EXACT as readonly string[]).includes(pathname) ||
    pathname === '/admin' ||
    pathname.startsWith('/admin/')
  );
}

export function isMobileNavHiddenRoute(pathname: string): boolean {
  return isSidebarHiddenRoute(pathname);
}
