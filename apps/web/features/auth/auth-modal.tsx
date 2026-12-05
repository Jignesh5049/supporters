'use client';

import React, { useState } from 'react';
import { Button } from '@supporters/ui-web/components/button';
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from '@supporters/ui-web/components/dialog';
import { ArrowLeft, Building2, Compass } from 'lucide-react';
import { BrandLogo } from '@/components/common/BrandLogo';
import { useApp } from '@/context/AppContext';
import type { AuthModalView } from '@/context/modal-state';
import type { AuthUser } from '@/features/auth/auth-api';
import { ForgotPasswordForm } from '@/features/auth/forgot-password-form';
import { LoginForm } from '@/features/auth/login-form';
import { RegisterWizardForm } from '@/features/auth/register-wizard-form';
import { ResetPasswordForm, resetPasswordSubtitle } from '@/features/auth/reset-password-form';
import { VerifyOtpForm, verifyOtpSubtitle } from '@/features/auth/verify-otp-form';
import { api } from '@/lib/api/client';
import { ApiError } from '@/lib/api/errors';
import { notify } from '@/lib/notify';

function headerCopy(
  view: AuthModalView,
  welcomeName?: string,
): { title: string; subtitle: string } {
  switch (view) {
    case 'login':
      return {
        title: 'Sign In to Supporters',
        subtitle:
          'Access your account to manage earnings, track referrals, and connect with businesses.',
      };
    case 'register':
      return {
        title: 'Join Supporters',
        subtitle:
          'Set up your account in seconds to explore products, services, and B2B opportunities.',
      };
    case 'verify':
      return {
        title: 'Verify Your Contact',
        subtitle: verifyOtpSubtitle(),
      };
    case 'forgot-password':
      return {
        title: 'Reset Password',
        subtitle: 'Enter your registered mobile number and we will text you a code.',
      };
    case 'reset-password':
      return {
        title: 'Set New Password',
        subtitle: resetPasswordSubtitle(),
      };
    case 'welcome':
      return {
        title: `Welcome, ${welcomeName ?? 'there'}`,
        subtitle: 'Your account is ready. How would you like to start?',
      };
  }
}

export function AuthModal() {
  const { authModalState, closeAuthModal } = useApp();

  return (
    <Dialog open={authModalState.isOpen} onOpenChange={(open) => !open && closeAuthModal()}>
      <DialogContent className="max-h-[92svh] overflow-y-auto rounded-3xl border-border/80 bg-card p-0 shadow-xl sm:max-w-lg">
        {authModalState.isOpen && <AuthModalBody />}
      </DialogContent>
    </Dialog>
  );
}

function AuthModalBody() {
  const { authModalState, setAuthModalView, closeAuthModal, openBusinessOnboardingModal } =
    useApp();
  const [isCheckingBusiness, setCheckingBusiness] = useState(false);

  const { view, afterAuth, referralCode, welcomeName } = authModalState;
  const copy = headerCopy(view, welcomeName);
  const showAuthTabs = view === 'login' || view === 'register';

  async function handleAuthSuccess(user: AuthUser, isNewAccount: boolean) {
    if (afterAuth === 'onboard-business') {
      if (isNewAccount) {
        closeAuthModal();
        openBusinessOnboardingModal();
        return;
      }
      setCheckingBusiness(true);
      try {
        await api.request('/v1/me/business');
        closeAuthModal();
        notify('Signed in. Your business page is already live.', 'success');
      } catch (error) {
        closeAuthModal();
        if (error instanceof ApiError && error.status === 404) {
          openBusinessOnboardingModal();
        }
      } finally {
        setCheckingBusiness(false);
      }
      return;
    }

    if (isNewAccount) {
      const firstName = user.name.split(' ')[0] ?? user.name;
      setAuthModalView('welcome', { welcomeName: firstName });
      return;
    }

    closeAuthModal();
  }

  return (
    <div>
      <div className="border-b border-primary/10 bg-gradient-to-br from-[#EEF4FF] via-[#E6EFFF] to-[#DCEAFF] px-6 pt-5 pb-4">
        <DialogHeader className="items-center text-center sm:items-center sm:text-center">
          <BrandLogo size="md" showWordmark={false} />
          <DialogTitle className="text-xl font-semibold tracking-tight text-foreground">
            {copy.title}
          </DialogTitle>
          <DialogDescription className="min-h-[2.25rem] max-w-sm text-xs leading-relaxed text-muted-foreground">
            {copy.subtitle}
          </DialogDescription>
        </DialogHeader>

        {showAuthTabs && (
          <div
            role="tablist"
            aria-label="Account access"
            className="mx-auto mt-4 grid max-w-xs grid-cols-2 rounded-full border border-primary/15 bg-card/85 p-1 shadow-2xs"
          >
            <button
              type="button"
              role="tab"
              aria-selected={view === 'login'}
              onClick={() => setAuthModalView('login')}
              className={`rounded-full px-3 py-1.5 text-xs font-semibold transition-colors ${
                view === 'login'
                  ? 'bg-primary text-primary-foreground shadow-2xs'
                  : 'text-muted-foreground hover:text-foreground'
              }`}
            >
              Sign In
            </button>
            <button
              type="button"
              role="tab"
              aria-selected={view === 'register'}
              onClick={() => setAuthModalView('register')}
              className={`rounded-full px-3 py-1.5 text-xs font-semibold transition-colors ${
                view === 'register'
                  ? 'bg-primary text-primary-foreground shadow-2xs'
                  : 'text-muted-foreground hover:text-foreground'
              }`}
            >
              Create Account
            </button>
          </div>
        )}
      </div>

      <div
        className={`flex flex-col justify-between gap-4 px-6 py-5 ${
          showAuthTabs ? 'min-h-[360px]' : ''
        }`}
      >
        {isCheckingBusiness ? (
          <p className="py-6 text-center text-sm text-muted-foreground">
            Preparing your business setup...
          </p>
        ) : (
          <>
            {view === 'login' && (
              <div className="flex flex-1 flex-col justify-between gap-4">
                <LoginForm
                  onSuccess={(user) => void handleAuthSuccess(user, false)}
                  onForgotPassword={() => setAuthModalView('forgot-password')}
                />
                <p className="pt-1 text-center text-xs text-muted-foreground">
                  Don&apos;t have an account yet?{' '}
                  <button
                    type="button"
                    onClick={() => setAuthModalView('register')}
                    className="font-bold text-primary hover:underline"
                  >
                    Create an account
                  </button>
                </p>
              </div>
            )}

            {view === 'register' && (
              <div className="flex flex-1 flex-col justify-between gap-4">
                <RegisterWizardForm
                  initialReferralCode={referralCode}
                  onSuccess={(user) => void handleAuthSuccess(user, true)}
                  onLegalLinkClick={closeAuthModal}
                  onSwitchToLogin={() => setAuthModalView('login')}
                />
                <p className="pt-1 text-center text-xs text-muted-foreground">
                  Already have an account?{' '}
                  <button
                    type="button"
                    onClick={() => setAuthModalView('login')}
                    className="font-bold text-primary hover:underline"
                  >
                    Sign In
                  </button>
                </p>
              </div>
            )}

            {view === 'verify' && (
              <VerifyOtpForm
                onSuccess={(user) => void handleAuthSuccess(user, true)}
                onChangeNumber={() => setAuthModalView('register', { focusPhone: true })}
              />
            )}

            {view === 'forgot-password' && (
              <>
                <ForgotPasswordForm onOtpSent={() => setAuthModalView('reset-password')} />
                <div className="pt-1 text-center text-xs">
                  <button
                    type="button"
                    onClick={() => setAuthModalView('login')}
                    className="inline-flex items-center justify-center gap-1.5 font-semibold text-muted-foreground hover:text-foreground"
                  >
                    <ArrowLeft className="h-3.5 w-3.5" />
                    <span>Return to Sign In</span>
                  </button>
                </div>
              </>
            )}

            {view === 'reset-password' && (
              <>
                <ResetPasswordForm
                  onSuccess={() => setAuthModalView('login')}
                  onRequestNewCode={() => setAuthModalView('forgot-password')}
                />
                <div className="pt-1 text-center text-xs">
                  <button
                    type="button"
                    onClick={() => setAuthModalView('login')}
                    className="inline-flex items-center justify-center gap-1.5 font-semibold text-muted-foreground hover:text-foreground"
                  >
                    <ArrowLeft className="h-3.5 w-3.5" />
                    <span>Return to Sign In</span>
                  </button>
                </div>
              </>
            )}

            {view === 'welcome' && (
              <ul className="grid gap-3 sm:grid-cols-2">
                <li className="flex flex-col gap-3 rounded-2xl border border-border p-4">
                  <span className="flex size-10 items-center justify-center rounded-xl bg-primary-soft text-primary">
                    <Compass className="size-5" aria-hidden />
                  </span>
                  <div className="space-y-1">
                    <h3 className="text-body font-bold text-foreground">Find suppliers</h3>
                    <p className="text-body-sm text-muted-foreground">
                      Browse the feed, search products and services, and send enquiries.
                    </p>
                  </div>
                  <Button
                    type="button"
                    variant="outline"
                    className="mt-auto"
                    onClick={closeAuthModal}
                  >
                    Explore Supporters
                  </Button>
                </li>
                <li className="flex flex-col gap-3 rounded-2xl border border-border p-4">
                  <span className="flex size-10 items-center justify-center rounded-xl bg-primary-soft text-primary">
                    <Building2 className="size-5" aria-hidden />
                  </span>
                  <div className="space-y-1">
                    <h3 className="text-body font-bold text-foreground">Sell to businesses</h3>
                    <p className="text-body-sm text-muted-foreground">
                      Create your business page to list products and services and get found.
                    </p>
                  </div>
                  <Button
                    type="button"
                    className="mt-auto"
                    onClick={() => {
                      closeAuthModal();
                      openBusinessOnboardingModal();
                    }}
                  >
                    Create business page
                  </Button>
                </li>
              </ul>
            )}
          </>
        )}
      </div>
    </div>
  );
}
