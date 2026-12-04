import { router } from 'expo-router';
import { enterApp } from '../navigation/app-navigation';
import {
  authService,
  type AuthResult,
  type OtpPurposeValue,
  type ResetPasswordData,
  type SignInCredentials,
  type SignUpData,
} from '../../services/authService';
import { showToast } from '../../stores/toast-store';
import { useUiStore } from '../../stores/ui-store';

/** Auth calls for the screens, with the navigation that follows them. */
export async function signIn(credentials: SignInCredentials): Promise<AuthResult> {
  const result = await authService.signIn(credentials);
  if (result.success) enterApp();
  return result;
}

export async function signUp(data: SignUpData): Promise<AuthResult> {
  const result = await authService.signUp(data);
  // A new account sets up its city and interests first (both optional).
  if (result.success) router.replace('/onboarding');
  return result;
}

export async function signOutOfApp(): Promise<void> {
  await authService.signOut();
  useUiStore.getState().setDrawerOpen(false);
  enterApp();
  showToast('Signed out of Supporters', 'info');
}

export const requestOtp = (purpose: OtpPurposeValue, phone: string) =>
  authService.requestOtp(purpose, phone);

export const resetPassword = (data: ResetPasswordData) => authService.resetPassword(data);
