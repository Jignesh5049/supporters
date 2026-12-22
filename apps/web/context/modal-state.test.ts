import { describe, expect, it } from 'vitest';
import {
  INITIAL_AUTH_MODAL_STATE,
  closeAuthState,
  openAuthState,
  switchAuthView,
} from './modal-state';

describe('modal-state helpers', () => {
  it('opens in login view by default with no follow-up', () => {
    expect(openAuthState()).toEqual({
      isOpen: true,
      view: 'login',
      afterAuth: 'none',
    });
  });

  it('opens in register view with referral code and business onboarding follow-up', () => {
    expect(
      openAuthState({
        view: 'register',
        afterAuth: 'onboard-business',
        referralCode: 'K7M2XQ9P',
      }),
    ).toEqual({
      isOpen: true,
      view: 'register',
      afterAuth: 'onboard-business',
      referralCode: 'K7M2XQ9P',
    });
  });

  it('preserves afterAuth and referralCode when switching views', () => {
    const opened = openAuthState({
      view: 'register',
      afterAuth: 'onboard-business',
      referralCode: 'K7M2XQ9P',
    });
    const verifying = switchAuthView(opened, 'verify');
    expect(verifying).toEqual({
      isOpen: true,
      view: 'verify',
      afterAuth: 'onboard-business',
      referralCode: 'K7M2XQ9P',
      focusPhone: undefined,
      welcomeName: undefined,
    });

    const editingPhone = switchAuthView(verifying, 'register', { focusPhone: true });
    expect(editingPhone.focusPhone).toBe(true);
    expect(editingPhone.afterAuth).toBe('onboard-business');

    const welcomed = switchAuthView(opened, 'welcome', { welcomeName: 'Ramesh' });
    expect(welcomed.view).toBe('welcome');
    expect(welcomed.welcomeName).toBe('Ramesh');
    expect(welcomed.focusPhone).toBeUndefined();
  });

  it('resets back to initial closed state', () => {
    expect(closeAuthState()).toEqual(INITIAL_AUTH_MODAL_STATE);
  });
});
