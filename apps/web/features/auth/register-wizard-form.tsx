'use client';

import React, { useEffect, useState } from 'react';
import Link from 'next/link';
import { useForm, useWatch } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import {
  ACCOUNT_LIMITS,
  CURRENT_POLICY_VERSION,
  OtpPurpose,
  RATE_LIMITS,
} from '@supporters/shared';
import { Button } from '@supporters/ui-web/components/button';
import {
  ArrowLeft,
  ArrowRight,
  Gift,
  Lock,
  Phone,
  RotateCcw,
  ShieldCheck,
  User,
} from 'lucide-react';
import {
  type AuthUser,
  useRegister,
  useSendOtp,
  useVerifyOtp,
} from '@/features/auth/auth-api';
import {
  otpFormSchema,
  registerStep1Schema,
  registerStep2Schema,
  registerStep3Schema,
} from '@/features/auth/auth-forms';
import { FormError, FormField } from '@/features/auth/form-field';
import { formatPhone, toE164 } from '@/features/auth/pending-flow';
import { ApiError, errorMessage } from '@/lib/api/errors';

interface RegisterWizardFormProps {
  onSuccess: (user: AuthUser) => void;
  initialReferralCode?: string;
  onLegalLinkClick?: () => void;
  onSwitchToLogin?: () => void;
}

interface WizardDraft {
  name: string;
  phone: string;
  phoneDisplay: string;
  otp: string;
  password: string;
  confirmPassword: string;
  dateOfBirth: string;
  referralCode: string;
}

const STEP_LABELS: Record<1 | 2 | 3, string> = {
  1: 'Verify Phone',
  2: 'Set Password',
  3: 'Profile Details',
};

export function RegisterWizardForm({
  onSuccess,
  initialReferralCode,
  onLegalLinkClick,
  onSwitchToLogin,
}: RegisterWizardFormProps) {
  const [step, setStep] = useState<1 | 2 | 3>(1);
  const [otpSent, setOtpSent] = useState(false);
  const [focusPhone, setFocusPhone] = useState(false);
  const [verifiedPhone, setVerifiedPhone] = useState<string | null>(null);
  const [resendIn, setResendIn] = useState<number>(RATE_LIMITS.otpSendCooldownSec);
  const [draft, setDraft] = useState<WizardDraft>(() => {
    const urlRef =
      typeof window !== 'undefined'
        ? new URLSearchParams(window.location.search).get('ref')
        : null;
    return {
      name: '',
      phone: '',
      phoneDisplay: '',
      otp: '',
      password: '',
      confirmPassword: '',
      dateOfBirth: '',
      referralCode: (initialReferralCode ?? urlRef ?? '').slice(0, 16),
    };
  });

  useEffect(() => {
    if (!otpSent || resendIn <= 0) return;
    const timer = setTimeout(() => setResendIn((seconds) => seconds - 1), 1000);
    return () => clearTimeout(timer);
  }, [otpSent, resendIn]);

  return (
    <div className="flex flex-1 flex-col gap-3">
      <div className="space-y-1.5">
        <div className="flex items-center justify-between text-xs">
          <span className="font-semibold text-foreground">Step {step} of 3</span>
          <span className="text-muted-foreground">{STEP_LABELS[step]}</span>
        </div>
        <div className="grid grid-cols-3 gap-1.5" aria-hidden="true">
          {([1, 2, 3] as const).map((n) => (
            <span
              key={n}
              className={`h-1.5 rounded-full transition-colors ${
                n <= step ? 'bg-primary' : 'bg-muted'
              }`}
            />
          ))}
        </div>
      </div>

      {step === 1 && !otpSent && (
        <Step1ContactForm
          initialName={draft.name}
          initialPhone={draft.phoneDisplay}
          focusPhone={focusPhone}
          verifiedPhone={verifiedPhone}
          onComplete={({ name, phone, phoneDisplay, resendAfter, alreadyVerified }) => {
            setFocusPhone(false);
            if (alreadyVerified) {
              setDraft((prev) => ({ ...prev, name, phone, phoneDisplay }));
              setStep(2);
              return;
            }
            setVerifiedPhone(null);
            setDraft((prev) => ({ ...prev, name, phone, phoneDisplay, otp: '' }));
            setResendIn(resendAfter);
            setOtpSent(true);
          }}
        />
      )}

      {step === 1 && otpSent && (
        <Step1OtpForm
          phone={draft.phone}
          resendIn={resendIn}
          onResent={(resendAfter) => setResendIn(resendAfter)}
          onChangeNumber={() => {
            setVerifiedPhone(null);
            setOtpSent(false);
            setFocusPhone(true);
          }}
          onVerified={(otp) => {
            setVerifiedPhone(draft.phone);
            setDraft((prev) => ({ ...prev, otp }));
            setStep(2);
          }}
        />
      )}

      {step === 2 && (
        <Step2PasswordForm
          initialPassword={draft.password}
          initialConfirmPassword={draft.confirmPassword}
          onBack={({ password, confirmPassword }) => {
            setDraft((prev) => ({ ...prev, password, confirmPassword }));
            setOtpSent(false);
            setFocusPhone(false);
            setStep(1);
          }}
          onComplete={({ password, confirmPassword }) => {
            setDraft((prev) => ({ ...prev, password, confirmPassword }));
            setStep(3);
          }}
        />
      )}

      {step === 3 && (
        <Step3DetailsForm
          draft={draft}
          onBack={({ dateOfBirth, referralCode }) => {
            setDraft((prev) => ({ ...prev, dateOfBirth, referralCode }));
            setStep(2);
          }}
          onLegalLinkClick={onLegalLinkClick}
          onRestartOtp={() => {
            setVerifiedPhone(null);
            setOtpSent(false);
            setFocusPhone(true);
            setStep(1);
          }}
          onFixPassword={() => setStep(2)}
          onSwitchToLogin={onSwitchToLogin}
          onSuccess={onSuccess}
        />
      )}
    </div>
  );
}

function Step1ContactForm({
  initialName,
  initialPhone,
  focusPhone,
  verifiedPhone,
  onComplete,
}: {
  initialName: string;
  initialPhone: string;
  focusPhone: boolean;
  verifiedPhone: string | null;
  onComplete: (result: {
    name: string;
    phone: string;
    phoneDisplay: string;
    resendAfter: number;
    alreadyVerified: boolean;
  }) => void;
}) {
  const sendOtp = useSendOtp();
  const form = useForm({
    mode: 'onTouched',
    resolver: zodResolver(registerStep1Schema),
    defaultValues: { name: initialName, phone: initialPhone },
  });
  const { errors } = form.formState;
  const phoneInput = useWatch({ control: form.control, name: 'phone' });
  const isSameVerifiedPhone = verifiedPhone !== null && toE164(phoneInput ?? '') === verifiedPhone;

  useEffect(() => {
    if (focusPhone) {
      form.setFocus('phone');
    }
  }, [focusPhone, form]);

  const handleSubmit = form.handleSubmit(async ({ name, phone }) => {
    if (verifiedPhone !== null && phone === verifiedPhone) {
      onComplete({
        name,
        phone,
        phoneDisplay: form.getValues('phone'),
        resendAfter: RATE_LIMITS.otpSendCooldownSec,
        alreadyVerified: true,
      });
      return;
    }
    const response = await sendOtp
      .mutateAsync({ purpose: OtpPurpose.Signup, phone })
      .catch(() => null);
    if (!response) return;
    onComplete({
      name,
      phone,
      phoneDisplay: form.getValues('phone'),
      resendAfter: response.resendAfter,
      alreadyVerified: false,
    });
  });

  return (
    <form onSubmit={handleSubmit} noValidate className="flex flex-1 flex-col justify-between gap-4">
      <div className="space-y-4">
        <FormField
          label="Full name"
          autoComplete="name"
          placeholder="e.g. Ramesh Patel"
          leadingIcon={<User />}
          error={errors.name?.message}
          {...form.register('name')}
        />
        <FormField
          label="Mobile number"
          type="tel"
          autoComplete="tel"
          inputMode="tel"
          placeholder="+91 98765 43210"
          leadingIcon={<Phone />}
          error={errors.phone?.message}
          {...form.register('phone')}
        />
      </div>

      <div className="space-y-3">
        <FormError message={sendOtp.error ? errorMessage(sendOtp.error) : null} />
        <Button
          type="submit"
          size="lg"
          className="w-full rounded-full shadow-xs"
          disabled={sendOtp.isPending}
        >
          {sendOtp.isPending
            ? 'Sending code...'
            : isSameVerifiedPhone
              ? 'Continue'
              : 'Send Verification Code'}
          <ArrowRight />
        </Button>
      </div>
    </form>
  );
}

function Step1OtpForm({
  phone,
  resendIn,
  onResent,
  onChangeNumber,
  onVerified,
}: {
  phone: string;
  resendIn: number;
  onResent: (resendAfter: number) => void;
  onChangeNumber: () => void;
  onVerified: (otp: string) => void;
}) {
  const verifyOtp = useVerifyOtp();
  const resend = useSendOtp();
  const form = useForm({
    mode: 'onTouched',
    resolver: zodResolver(otpFormSchema),
    defaultValues: { otp: '' },
  });

  const handleSubmit = form.handleSubmit(async ({ otp }) => {
    const result = await verifyOtp
      .mutateAsync({ purpose: OtpPurpose.Signup, phone, otp })
      .catch(() => null);
    if (!result) return;
    onVerified(otp);
  });

  const handleResend = () => {
    resend.mutate(
      { purpose: OtpPurpose.Signup, phone },
      { onSuccess: ({ resendAfter }) => onResent(resendAfter) },
    );
  };

  const error = verifyOtp.error ?? resend.error;

  return (
    <form onSubmit={handleSubmit} noValidate className="flex flex-1 flex-col justify-between gap-4">
      <div className="space-y-3.5">
        <div className="flex items-center justify-between gap-2 rounded-xl border border-border bg-muted/45 px-3.5 py-2 text-xs">
          <span className="text-muted-foreground">
            Code sent to <strong className="text-foreground">{formatPhone(phone)}</strong>
          </span>
          <button
            type="button"
            onClick={onChangeNumber}
            className="font-semibold text-primary hover:underline"
          >
            Change
          </button>
        </div>

        <FormField
          label="Confirmation code"
          autoComplete="one-time-code"
          inputMode="numeric"
          placeholder="000000"
          maxLength={6}
          autoFocus
          leadingIcon={<ShieldCheck />}
          className="h-11 text-center text-base font-bold tracking-widest"
          error={form.formState.errors.otp?.message}
          labelAside={
            <button
              type="button"
              onClick={handleResend}
              disabled={resendIn > 0 || resend.isPending}
              className="inline-flex items-center gap-1 text-xs font-semibold text-primary hover:underline disabled:text-muted-foreground disabled:no-underline"
            >
              <RotateCcw className="size-3" />
              {resendIn > 0 ? `Resend in ${resendIn}s` : 'Resend Code'}
            </button>
          }
          {...form.register('otp')}
        />
      </div>

      <div className="space-y-3">
        <FormError message={error ? errorMessage(error) : null} />
        <Button
          type="submit"
          size="lg"
          className="w-full rounded-full shadow-xs"
          disabled={verifyOtp.isPending}
        >
          {verifyOtp.isPending ? 'Verifying...' : 'Verify & Continue'}
          <ArrowRight />
        </Button>
      </div>
    </form>
  );
}

function Step2PasswordForm({
  initialPassword,
  initialConfirmPassword,
  onBack,
  onComplete,
}: {
  initialPassword: string;
  initialConfirmPassword: string;
  onBack: (values: { password: string; confirmPassword: string }) => void;
  onComplete: (values: { password: string; confirmPassword: string }) => void;
}) {
  const form = useForm({
    mode: 'onTouched',
    resolver: zodResolver(registerStep2Schema),
    defaultValues: { password: initialPassword, confirmPassword: initialConfirmPassword },
  });
  const { errors } = form.formState;

  const handleSubmit = form.handleSubmit(({ password, confirmPassword }) => {
    onComplete({ password, confirmPassword });
  });

  return (
    <form onSubmit={handleSubmit} noValidate className="flex flex-1 flex-col justify-between gap-4">
      <div className="space-y-4">
        <FormField
          label="Password"
          type="password"
          autoComplete="new-password"
          placeholder={`At least ${ACCOUNT_LIMITS.password.min} characters`}
          leadingIcon={<Lock />}
          error={errors.password?.message}
          {...form.register('password')}
        />
        <FormField
          label="Confirm password"
          type="password"
          autoComplete="new-password"
          placeholder="Repeat password"
          leadingIcon={<Lock />}
          error={errors.confirmPassword?.message}
          {...form.register('confirmPassword')}
        />
      </div>

      <div className="flex items-center gap-2.5">
        <Button
          type="button"
          variant="outline"
          size="lg"
          className="rounded-full px-5"
          onClick={() =>
            onBack({
              password: form.getValues('password'),
              confirmPassword: form.getValues('confirmPassword'),
            })
          }
        >
          <ArrowLeft />
          Back
        </Button>
        <Button type="submit" size="lg" className="flex-1 rounded-full shadow-xs">
          Continue
          <ArrowRight />
        </Button>
      </div>
    </form>
  );
}

function Step3DetailsForm({
  draft,
  onBack,
  onLegalLinkClick,
  onRestartOtp,
  onFixPassword,
  onSwitchToLogin,
  onSuccess,
}: {
  draft: WizardDraft;
  onBack: (values: { dateOfBirth: string; referralCode: string }) => void;
  onLegalLinkClick?: () => void;
  onRestartOtp: () => void;
  onFixPassword: () => void;
  onSwitchToLogin?: () => void;
  onSuccess: (user: AuthUser) => void;
}) {
  const register = useRegister(undefined, onSuccess);
  const form = useForm({
    mode: 'onTouched',
    resolver: zodResolver(registerStep3Schema),
    defaultValues: { dateOfBirth: draft.dateOfBirth, referralCode: draft.referralCode },
  });
  const { errors } = form.formState;

  const handleSubmit = form.handleSubmit(async ({ dateOfBirth, referralCode }) => {
    await register
      .mutateAsync({
        name: draft.name,
        phone: draft.phone,
        otp: draft.otp,
        password: draft.password,
        dateOfBirth,
        policyVersion: CURRENT_POLICY_VERSION,
        ...(referralCode ? { referralCode } : {}),
      })
      .catch(() => undefined);
  });

  const apiError = register.error instanceof ApiError ? register.error : null;

  return (
    <form onSubmit={handleSubmit} noValidate className="flex flex-1 flex-col justify-between gap-3">
      <div className="space-y-3.5">
        <FormField
          label="Date of birth"
          type="date"
          autoComplete="bday"
          placeholder="YYYY-MM-DD"
          max={new Date().toISOString().slice(0, 10)}
          error={errors.dateOfBirth?.message}
          {...form.register('dateOfBirth')}
        />
        <FormField
          label="Referral code (optional)"
          autoComplete="off"
          autoCapitalize="characters"
          spellCheck={false}
          placeholder="From a friend's invite"
          leadingIcon={<Gift />}
          error={
            errors.referralCode?.message
              ? 'Enter the 8-character code, or leave it empty'
              : undefined
          }
          {...form.register('referralCode')}
        />
        <p className="text-[11px] leading-snug text-muted-foreground">
          By continuing you agree to our{' '}
          <Link
            href="/terms"
            onClick={onLegalLinkClick}
            className="text-primary underline-offset-4 hover:underline"
          >
            Terms
          </Link>{' '}
          and{' '}
          <Link
            href="/privacy"
            onClick={onLegalLinkClick}
            className="text-primary underline-offset-4 hover:underline"
          >
            Privacy Policy
          </Link>
          .
        </p>
      </div>

      <div className="space-y-2.5">
        {register.error && (
          <div className="flex flex-wrap items-center justify-between gap-2">
            <FormError message={errorMessage(register.error)} />
            {(apiError?.code === 'OTP_INVALID' || apiError?.code === 'OTP_ATTEMPTS_EXCEEDED') && (
              <button
                type="button"
                onClick={onRestartOtp}
                className="text-xs font-semibold text-primary hover:underline"
              >
                Verify number again
              </button>
            )}
            {apiError?.code === 'PASSWORD_BREACHED' && (
              <button
                type="button"
                onClick={onFixPassword}
                className="text-xs font-semibold text-primary hover:underline"
              >
                Choose another password
              </button>
            )}
            {apiError?.code === 'PHONE_TAKEN' && onSwitchToLogin && (
              <button
                type="button"
                onClick={onSwitchToLogin}
                className="text-xs font-semibold text-primary hover:underline"
              >
                Sign in instead
              </button>
            )}
          </div>
        )}
        <div className="flex items-center gap-2.5">
          <Button
            type="button"
            variant="outline"
            size="lg"
            className="rounded-full px-5"
            disabled={register.isPending}
            onClick={() =>
              onBack({
                dateOfBirth: form.getValues('dateOfBirth'),
                referralCode: form.getValues('referralCode') ?? '',
              })
            }
          >
            <ArrowLeft />
            Back
          </Button>
          <Button
            type="submit"
            size="lg"
            className="flex-1 rounded-full shadow-xs"
            disabled={register.isPending}
          >
            {register.isPending ? 'Creating account...' : 'Create Account'}
            <ArrowRight />
          </Button>
        </div>
      </div>
    </form>
  );
}
