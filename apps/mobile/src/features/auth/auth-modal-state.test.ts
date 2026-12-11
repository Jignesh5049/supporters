import {
  CLOSED_AUTH_MODAL,
  closeAuthState,
  openAuthState,
  switchAuthView,
} from './auth-modal-state';

describe('auth modal state', () => {
  it('opens with defaults and optional follow-up/referral code', () => {
    expect(openAuthState()).toEqual({
      isOpen: true,
      view: 'login',
      afterAuth: 'none',
    });

    expect(
      openAuthState({
        view: 'register',
        afterAuth: 'onboard-business',
        referralCode: 'ABCD2345',
      }),
    ).toEqual({
      isOpen: true,
      view: 'register',
      afterAuth: 'onboard-business',
      referralCode: 'ABCD2345',
    });
  });

  it('switches views while preserving afterAuth and referralCode', () => {
    const opened = openAuthState({
      view: 'register',
      afterAuth: 'onboard-business',
      referralCode: 'ABCD2345',
    });
    expect(switchAuthView(opened, 'welcome', { welcomeName: 'Asha' })).toEqual({
      isOpen: true,
      view: 'welcome',
      afterAuth: 'onboard-business',
      referralCode: 'ABCD2345',
      focusPhone: undefined,
      welcomeName: 'Asha',
    });
  });

  it('resets cleanly on close', () => {
    expect(closeAuthState()).toEqual(CLOSED_AUTH_MODAL);
  });
});
