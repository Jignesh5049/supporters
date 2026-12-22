import React, { useState } from 'react';
import type { AuthModalView } from '../features/auth/auth-modal-state';
import { AuthView } from '../features/auth/components/AuthView';
import { goBack } from '../lib/navigation/app-navigation';

export function SignInScreen() {
  const [view, setView] = useState<AuthModalView>('login');

  return <AuthView view={view} onViewChange={setView} onClose={goBack} />;
}
