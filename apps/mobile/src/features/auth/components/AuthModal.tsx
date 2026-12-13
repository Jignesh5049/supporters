import React, { useState } from 'react';
import { Modal } from 'react-native';
import { router } from 'expo-router';
import type { Me } from '@supporters/shared';
import { ApiError, businessesApi } from '../../../lib/api';
import { startBusinessOnboarding } from '../../../lib/navigation/business-onboarding';
import { showToast } from '../../../stores/toast-store';
import { useUiStore } from '../../../stores/ui-store';
import { AuthView } from './AuthView';

export function AuthModal() {
  const authModal = useUiStore((state) => state.authModal);
  const setAuthModalView = useUiStore((state) => state.setAuthModalView);
  const closeAuthModal = useUiStore((state) => state.closeAuthModal);
  const [isCheckingBusiness, setCheckingBusiness] = useState(false);

  const { isOpen, view, afterAuth, referralCode, welcomeName } = authModal;

  const handleAuthSuccess = async (user: Me, isNewAccount: boolean) => {
    if (afterAuth === 'onboard-business') {
      if (isNewAccount) {
        closeAuthModal();
        startBusinessOnboarding();
        return;
      }
      setCheckingBusiness(true);
      try {
        await businessesApi.getMine();
        closeAuthModal();
        showToast('Signed in. Your business page is already live.', 'success');
      } catch (error) {
        closeAuthModal();
        if (error instanceof ApiError && error.status === 404) {
          startBusinessOnboarding();
        }
      } finally {
        setCheckingBusiness(false);
      }
      return;
    }

    if (isNewAccount) {
      const firstName = user.name.trim().split(/\s+/)[0] || user.name;
      setAuthModalView('welcome', { welcomeName: firstName });
      return;
    }

    closeAuthModal();
  };

  return (
    <Modal
      visible={isOpen}
      statusBarTranslucent
      navigationBarTranslucent
      animationType="slide"
      onRequestClose={closeAuthModal}
    >
      <AuthView
        view={view}
        onViewChange={(nextView) => setAuthModalView(nextView)}
        onClose={closeAuthModal}
        onLoginSuccess={(user) => void handleAuthSuccess(user, false)}
        onRegisterSuccess={(user) => void handleAuthSuccess(user, true)}
        onLegalLinkClick={closeAuthModal}
        onWelcomeExplore={() => {
          closeAuthModal();
          router.push('/onboarding');
        }}
        onWelcomeSell={() => {
          closeAuthModal();
          startBusinessOnboarding();
        }}
        isCheckingBusiness={isCheckingBusiness}
        referralCode={referralCode}
        welcomeName={welcomeName}
      />
    </Modal>
  );
}
