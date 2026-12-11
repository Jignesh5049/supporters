import React, { useState } from 'react';
import { useLocalSearchParams } from 'expo-router';
import type { AuthModalView } from '../features/auth/auth-modal-state';
import { AuthView } from '../features/auth/components/AuthView';
import { goBack } from '../lib/navigation/app-navigation';

export function SignUpScreen() {
  const { ref } = useLocalSearchParams<{ ref?: string }>();
  const initialReferralCode = typeof ref === 'string' ? ref : undefined;
  const [view, setView] = useState<AuthModalView>('register');

  return (
    <AuthView
      view={view}
      referralCode={initialReferralCode}
      onViewChange={setView}
      onClose={goBack}
    />
  );
}
