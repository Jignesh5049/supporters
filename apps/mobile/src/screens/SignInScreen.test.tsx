import React from 'react';
import { fireEvent, render, screen, waitFor } from '@testing-library/react-native';
import { SignInScreen } from './SignInScreen';

const mockSignIn = jest.fn();
const mockGoBack = jest.fn();
jest.mock('react-native-safe-area-context', () => ({
  useSafeAreaInsets: () => ({ top: 0, bottom: 0, left: 0, right: 0 }),
}));
jest.mock('../lib/auth/app-auth', () => ({ signIn: (...args: unknown[]) => mockSignIn(...args) }));
jest.mock('../lib/navigation/app-navigation', () => ({
  navigate: jest.fn(),
  goBack: () => mockGoBack(),
}));

describe('SignInScreen form', () => {
  beforeEach(() => {
    mockSignIn.mockReset();
    mockGoBack.mockReset();
  });

  it('shows required-field errors and does not call the API when empty', async () => {
    await render(<SignInScreen />);
    await fireEvent.press(screen.getByLabelText('Sign in'));
    await waitFor(() =>
      expect(screen.getByText('Mobile number or email is required')).toBeTruthy(),
    );
    expect(screen.getByText('Password is required')).toBeTruthy();
    expect(mockSignIn).not.toHaveBeenCalled();
  });

  it('rejects an identifier that is neither a phone number nor an email', async () => {
    await render(<SignInScreen />);
    await fireEvent.changeText(screen.getByLabelText('Mobile number or email'), '12345');
    await fireEvent.changeText(screen.getByLabelText('Password'), 'secret');
    await fireEvent.press(screen.getByLabelText('Sign in'));
    await waitFor(() =>
      expect(screen.getByText('Enter a 10-digit mobile number or an email address')).toBeTruthy(),
    );
    expect(mockSignIn).not.toHaveBeenCalled();
  });

  it('signs in with the trimmed identifier', async () => {
    mockSignIn.mockResolvedValue({ success: true });
    await render(<SignInScreen />);
    await fireEvent.changeText(
      screen.getByLabelText('Mobile number or email'),
      '  owner@example.com ',
    );
    await fireEvent.changeText(screen.getByLabelText('Password'), 'secret');
    await fireEvent.press(screen.getByLabelText('Sign in'));
    await waitFor(() =>
      expect(mockSignIn).toHaveBeenCalledWith({
        identifier: 'owner@example.com',
        password: 'secret',
      }),
    );
  });

  it('toggles between Sign In and Create Account views', async () => {
    await render(<SignInScreen />);
    const signInTab = screen.getByRole('tab', { name: 'Sign In' });
    const createTab = screen.getByRole('tab', { name: 'Create Account' });
    expect(signInTab.props.accessibilityState).toEqual({ selected: true });
    expect(createTab.props.accessibilityState).toEqual({ selected: false });

    await fireEvent.press(createTab);
    expect(screen.getByText('Step 1 of 3')).toBeTruthy();
    expect(screen.getByRole('tab', { name: 'Create Account' }).props.accessibilityState).toEqual({
      selected: true,
    });

    await fireEvent.press(screen.getByRole('tab', { name: 'Sign In' }));
    expect(screen.getByText('Sign in to Supporters')).toBeTruthy();
  });

  it('closes back to the previous screen when pressing Close', async () => {
    await render(<SignInScreen />);
    await fireEvent.press(screen.getByLabelText('Close'));
    expect(mockGoBack).toHaveBeenCalledTimes(1);
  });
});
