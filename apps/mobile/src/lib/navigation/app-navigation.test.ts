import { router } from 'expo-router';
import { useSessionStore } from '../../stores/session-store';
import { useToastStore } from '../../stores/toast-store';
import { useUiStore } from '../../stores/ui-store';
import { goBack, navigate, useNavStore } from './app-navigation';

jest.mock('expo-router', () => ({
  router: {
    push: jest.fn(),
    navigate: jest.fn(),
    replace: jest.fn(),
    back: jest.fn(),
    canGoBack: jest.fn(),
  },
}));

const me = {
  id: '0190a3b0-0000-7000-8000-000000000001',
  name: 'Asha',
  phone: '+919876543210',
  email: null,
  emailVerified: false,
  role: 'user' as const,
  cityId: null,
  createdAt: '2026-10-30T10:00:00.000Z',
};

beforeEach(() => {
  jest.clearAllMocks();
  useNavStore.setState({ pathname: '/', routeParams: {} });
  useToastStore.getState().dismiss();
  useUiStore.setState({ drawerOpen: true });
});

describe('navigate', () => {
  it('sends a guest to sign in for a personal screen, with a hint', () => {
    useSessionStore.getState().setGuest();
    navigate('wallet');
    expect(router.push).toHaveBeenCalledWith('/sign-in');
    expect(useToastStore.getState().toast?.message).toBe('Sign in to continue');
  });

  it('lets a guest browse', () => {
    useSessionStore.getState().setGuest();
    navigate('discover');
    expect(router.navigate).toHaveBeenCalledWith('/discover');
  });

  it('keeps a signed-in user off the sign-in screens', () => {
    useSessionStore.getState().setSignedIn(me);
    useNavStore.setState({ pathname: '/wallet' });
    navigate('sign_in');
    expect(router.navigate).toHaveBeenCalledWith('/');
  });

  it('stacks non-tab screens, passes params and closes the drawer', () => {
    useSessionStore.getState().setSignedIn(me);
    navigate('business_detail', { slug: 'asha-traders' });
    expect(router.push).toHaveBeenCalledWith('/business/asha-traders');
    expect(useNavStore.getState().routeParams).toEqual({ slug: 'asha-traders' });
    expect(useUiStore.getState().drawerOpen).toBe(false);
  });

  it('does nothing when already on the screen', () => {
    useSessionStore.getState().setSignedIn(me);
    useNavStore.setState({ pathname: '/wallet' });
    navigate('wallet');
    expect(router.push).not.toHaveBeenCalled();
  });
});

describe('goBack', () => {
  it('goes back, or home when there is no history', () => {
    (router.canGoBack as jest.Mock).mockReturnValueOnce(true);
    expect(goBack()).toBe(true);
    expect(router.back).toHaveBeenCalled();

    (router.canGoBack as jest.Mock).mockReturnValueOnce(false);
    useNavStore.setState({ pathname: '/wallet' });
    expect(goBack()).toBe(true);
    expect(router.replace).toHaveBeenCalledWith('/');

    (router.canGoBack as jest.Mock).mockReturnValueOnce(false);
    useNavStore.setState({ pathname: '/' });
    expect(goBack()).toBe(false);
  });
});
