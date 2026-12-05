import { describe, expect, it } from 'vitest';
import { isAuthChromeHiddenRoute, isMobileNavHiddenRoute, isSidebarHiddenRoute } from './routes';

describe('layout route gating', () => {
  it('hides global header on standalone auth routes', () => {
    for (const path of [
      '/login',
      '/register',
      '/verify',
      '/forgot-password',
      '/reset-password',
      '/admin/login',
    ]) {
      expect(isAuthChromeHiddenRoute(path), path).toBe(true);
    }
  });

  it('keeps global header on onboarding and app routes', () => {
    for (const path of ['/', '/onboarding', '/onboarding/business', '/discover', '/wallet']) {
      expect(isAuthChromeHiddenRoute(path), path).toBe(false);
    }
  });

  it('hides sidebar and mobile nav on auth, onboarding, and admin routes', () => {
    for (const path of [
      '/login',
      '/register',
      '/verify',
      '/forgot-password',
      '/reset-password',
      '/onboarding',
      '/onboarding/business',
      '/admin',
      '/admin/login',
      '/admin/users',
    ]) {
      expect(isSidebarHiddenRoute(path), path).toBe(true);
      expect(isMobileNavHiddenRoute(path), path).toBe(true);
    }
  });

  it('shows sidebar and mobile nav on main app routes', () => {
    for (const path of ['/', '/discover', '/wallet', '/referral', '/business/manage', '/profile']) {
      expect(isSidebarHiddenRoute(path), path).toBe(false);
      expect(isMobileNavHiddenRoute(path), path).toBe(false);
    }
  });
});
