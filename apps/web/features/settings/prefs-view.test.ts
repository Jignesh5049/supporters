import { updateNotificationPrefsSchema } from '@supporters/shared';
import { describe, expect, it } from 'vitest';
import { PREF_CATEGORIES, prefCell, prefChange } from './prefs-view';

describe('notification preference helpers', () => {
  const prefs = [
    { category: 'messages', channel: 'push', enabled: true, isLocked: false },
    { category: 'account', channel: 'email', enabled: true, isLocked: true },
  ] as const;

  it('reads a cell, and treats a missing one as off', () => {
    expect(prefCell(prefs, 'messages', 'push')).toEqual({ enabled: true, isLocked: false });
    expect(prefCell(prefs, 'account', 'email')).toEqual({ enabled: true, isLocked: true });
    expect(prefCell(prefs, 'messages', 'email')).toEqual({ enabled: false, isLocked: false });
  });

  it('builds a body the API accepts, and never one for the locked category', () => {
    const body = prefChange('business', 'email', false);
    expect(updateNotificationPrefsSchema.safeParse(body).success).toBe(true);
    expect(prefChange('account', 'push', false)).toBeNull();
  });

  it('lists every category the API knows', () => {
    expect(PREF_CATEGORIES.map((c) => c.category).sort()).toEqual([
      'account',
      'business',
      'enquiries',
      'messages',
      'referrals',
      'subscription',
    ]);
  });
});
