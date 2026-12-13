import { navigate } from './app-navigation';

/** The existing business form is the onboarding entry until the dedicated wizard is available. */
export function startBusinessOnboarding() {
  navigate('business_edit');
}
