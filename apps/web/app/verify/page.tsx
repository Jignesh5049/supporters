'use client';

import React, { useEffect, useState } from 'react';
import Link from 'next/link';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { CURRENT_POLICY_VERSION, OtpPurpose, RATE_LIMITS } from '@supporters/shared';
import { Button } from '@supporters/ui-web/components/button';
import { ArrowRight, RotateCcw, Edit2, ShieldCheck } from 'lucide-react';
import { useRegister, useSendOtp } from '@/features/auth/auth-api';
import { otpFormSchema } from '@/features/auth/auth-forms';
import { AuthShell } from '@/features/auth/auth-shell';
import { FormError, FormField } from '@/features/auth/form-field';
import { formatPhone, pendingFlow } from '@/features/auth/pending-flow';
import { errorMessage } from '@/lib/api/errors';

export default function VerifyOtpPage() {
  const [signup] = useState(pendingFlow.getSignup);
  const register = useRegister('/onboarding');
  const resend = useSendOtp();
  const [resendIn, setResendIn] = useState<number>(RATE_LIMITS.otpSendCooldownSec);
  const form = useForm({ mode: 'onTouched', resolver: zodResolver(otpFormSchema) });

  useEffect(() => {
    if (resendIn <= 0) return;
    const timer = setTimeout(() => setResendIn((seconds) => seconds - 1), 1000);
    return () => clearTimeout(timer);
  }, [resendIn]);

  const handleVerify = form.handleSubmit(async ({ otp }) => {
    if (!signup) return;
    const isRegistered = await register
      .mutateAsync({ ...signup, otp, policyVersion: CURRENT_POLICY_VERSION })
      .then(
        () => true,
        () => false,
      );
    // The password only lives here until the account exists.
    if (isRegistered) pendingFlow.setSignup(null);
  });

  const handleResend = () => {
    if (!signup) return;
    resend.mutate(
      { purpose: OtpPurpose.Signup, phone: signup.phone },
      { onSuccess: ({ resendAfter }) => setResendIn(resendAfter) },
    );
  };

  const error = register.error ?? resend.error;

  return (
    <AuthShell
      heroTitle="Verify your number"
      heroSubtitle="One quick confirmation step keeps your Supporters account and referrals secure."
      formTitle="Verify Your Contact"
      formSubtitle={
        signup
          ? `We sent a 6-digit confirmation code to ${formatPhone(signup.phone)}`
          : 'Your sign-up details were cleared. Start again to get a new code.'
      }
      footer={
        <div className="flex items-center justify-between pt-3 border-t border-border">
          <Button
            type="button"
            variant="link"
            size="sm"
            onClick={handleResend}
            disabled={!signup || resendIn > 0 || resend.isPending}
            className="px-0"
          >
            <RotateCcw />
            {resendIn > 0 ? `Resend in ${resendIn}s` : 'Resend Code'}
          </Button>

          <Link
            href={signup ? '/register?edit=phone' : '/register'}
            className="inline-flex items-center gap-1 font-semibold text-muted-foreground hover:text-foreground"
          >
            <Edit2 className="w-3.5 h-3.5" />
            <span>{signup ? 'Change Number' : 'Start again'}</span>
          </Link>
        </div>
      }
    >
      {signup && (
        <form onSubmit={handleVerify} noValidate className="space-y-5">
          <FormField
            label="Confirmation code"
            autoComplete="one-time-code"
            inputMode="numeric"
            placeholder="000000"
            maxLength={6}
            autoFocus
            leadingIcon={<ShieldCheck />}
            className="h-12 text-center text-lg font-bold tracking-widest"
            error={form.formState.errors.otp?.message}
            {...form.register('otp')}
          />
          <FormError message={error ? errorMessage(error) : null} />
          <Button
            type="submit"
            size="lg"
            className="w-full rounded-full shadow-xs"
            disabled={register.isPending}
          >
            {register.isPending ? 'Verifying...' : 'Confirm & Proceed'}
            <ArrowRight />
          </Button>
        </form>
      )}
    </AuthShell>
  );
}
