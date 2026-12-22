'use client';

import type { ComponentProps } from 'react';
import { Button } from '@supporters/ui-web/components/button';
import { useApp } from '@/context/AppContext';
import type { AuthFollowUp } from '@/context/modal-state';

interface OpenAuthModalButtonProps extends Omit<ComponentProps<typeof Button>, 'onClick'> {
  view?: 'login' | 'register' | 'forgot-password';
  afterAuth?: AuthFollowUp;
}

export function OpenAuthModalButton({
  view = 'login',
  afterAuth = 'none',
  type = 'button',
  ...props
}: OpenAuthModalButtonProps) {
  const { openAuthModal } = useApp();
  return <Button type={type} onClick={() => openAuthModal({ view, afterAuth })} {...props} />;
}

interface OpenBusinessOnboardingButtonProps extends Omit<ComponentProps<typeof Button>, 'onClick'> {
  isSignedIn?: boolean;
}

export function OpenBusinessOnboardingButton({
  isSignedIn = true,
  type = 'button',
  ...props
}: OpenBusinessOnboardingButtonProps) {
  const { openAuthModal, openBusinessOnboardingModal } = useApp();
  return (
    <Button
      type={type}
      onClick={() =>
        isSignedIn
          ? openBusinessOnboardingModal()
          : openAuthModal({ view: 'login', afterAuth: 'onboard-business' })
      }
      {...props}
    />
  );
}
