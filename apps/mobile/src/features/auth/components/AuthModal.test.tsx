import React, { type ComponentProps } from 'react';
import type { Me } from '@supporters/shared';
import { act, render } from '@testing-library/react-native';
import type { AuthView } from './AuthView';
import { AuthModal } from './AuthModal';
import { useUiStore } from '../../../stores/ui-store';

const mockStartBusinessOnboarding = jest.fn();
const mockGetMine = jest.fn();
let mockView: ComponentProps<typeof AuthView>;
jest.mock('expo-router', () => ({ router: { push: jest.fn() } }));
jest.mock('../../../lib/navigation/business-onboarding', () => ({
  startBusinessOnboarding: () => mockStartBusinessOnboarding(),
}));
jest.mock('../../../stores/toast-store', () => ({ showToast: jest.fn() }));
jest.mock('../../../lib/api', () => ({
  ApiError: class extends Error {
    status = 404;
  },
  businessesApi: { getMine: () => mockGetMine() },
}));
jest.mock('./AuthView', () => ({
  AuthView: (props: ComponentProps<typeof AuthView>) => {
    mockView = props;
    return null;
  },
}));

const newAccount = { name: 'Asha Patel' } as Me;

describe('business onboarding from the auth modal', () => {
  beforeEach(() => {
    mockStartBusinessOnboarding.mockClear();
    mockGetMine.mockReset();
    useUiStore.getState().closeAuthModal();
  });

  it('opens business onboarding after first-time signup from Sell', async () => {
    useUiStore.getState().openAuthModal({ view: 'register', afterAuth: 'onboard-business' });
    await render(<AuthModal />);
    await act(async () => mockView.onRegisterSuccess?.(newAccount));

    expect(mockStartBusinessOnboarding).toHaveBeenCalledTimes(1);
    expect(useUiStore.getState().authModal.isOpen).toBe(false);
  });

  it('opens business onboarding when the new member chooses Sell on Welcome', async () => {
    useUiStore.getState().openAuthModal({ view: 'register' });
    await render(<AuthModal />);
    await act(async () => mockView.onRegisterSuccess?.(newAccount));
    expect(mockView.view).toBe('welcome');
    expect(mockStartBusinessOnboarding).not.toHaveBeenCalled();

    await act(async () => mockView.onWelcomeSell?.());

    expect(mockStartBusinessOnboarding).toHaveBeenCalledTimes(1);
    expect(useUiStore.getState().authModal.isOpen).toBe(false);
  });
});
