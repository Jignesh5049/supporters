export type AuthModalView =
  | 'login'
  | 'register'
  | 'verify'
  | 'forgot-password'
  | 'reset-password'
  | 'welcome';

export type AuthFollowUp = 'none' | 'onboard-business';

export interface AuthModalState {
  isOpen: boolean;
  view: AuthModalView;
  afterAuth: AuthFollowUp;
  referralCode?: string;
  focusPhone?: boolean;
  welcomeName?: string;
}

export interface OpenAuthModalOptions {
  view?: 'login' | 'register' | 'forgot-password';
  afterAuth?: AuthFollowUp;
  referralCode?: string;
}

export interface SwitchAuthViewExtra {
  focusPhone?: boolean;
  welcomeName?: string;
}

export const INITIAL_AUTH_MODAL_STATE: AuthModalState = {
  isOpen: false,
  view: 'login',
  afterAuth: 'none',
};

export function openAuthState(options: OpenAuthModalOptions = {}): AuthModalState {
  return {
    isOpen: true,
    view: options.view ?? 'login',
    afterAuth: options.afterAuth ?? 'none',
    ...(options.referralCode ? { referralCode: options.referralCode } : {}),
  };
}

export function switchAuthView(
  state: AuthModalState,
  view: AuthModalView,
  extra?: SwitchAuthViewExtra,
): AuthModalState {
  return {
    ...state,
    view,
    focusPhone: extra?.focusPhone,
    welcomeName: extra?.welcomeName,
  };
}

export function closeAuthState(): AuthModalState {
  return INITIAL_AUTH_MODAL_STATE;
}
