'use client';

import React from 'react';
import { useRouter } from 'next/navigation';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { OtpPurpose } from '@supporters/shared';
import { Button } from '@supporters/ui-web/components/button';
import { ArrowRight, Phone } from 'lucide-react';
import { useSendOtp } from '@/features/auth/auth-api';
import { forgotPasswordFormSchema } from '@/features/auth/auth-forms';
import { FormError, FormField } from '@/features/auth/form-field';
import { pendingFlow } from '@/features/auth/pending-flow';
import { errorMessage } from '@/lib/api/errors';

interface ForgotPasswordFormProps {
  /** Runs once the reset OTP has been sent; defaults to navigating to `/reset-password`. */
  onOtpSent?: () => void;
}

export function ForgotPasswordForm({ onOtpSent }: ForgotPasswordFormProps) {
  const router = useRouter();
  const sendOtp = useSendOtp();
  const form = useForm({ mode: 'onTouched', resolver: zodResolver(forgotPasswordFormSchema) });

  const handleSubmit = form.handleSubmit(async ({ phone }) => {
    // The API answers the same whether or not the number has an account.
    const isSent = await sendOtp.mutateAsync({ purpose: OtpPurpose.Reset, phone }).then(
      () => true,
      () => false,
    );
    if (!isSent) return;
    pendingFlow.setResetPhone(phone);
    if (onOtpSent) {
      onOtpSent();
    } else {
      router.push('/reset-password');
    }
  });

  return (
    <form onSubmit={handleSubmit} noValidate className="space-y-4">
      <FormField
        label="Mobile number"
        type="tel"
        autoComplete="tel"
        inputMode="tel"
        placeholder="+91 98765 43210"
        leadingIcon={<Phone />}
        error={form.formState.errors.phone?.message}
        {...form.register('phone')}
      />
      <FormError message={sendOtp.error ? errorMessage(sendOtp.error) : null} />
      <Button
        type="submit"
        size="lg"
        className="w-full rounded-full shadow-xs"
        disabled={sendOtp.isPending}
      >
        {sendOtp.isPending ? 'Sending code...' : 'Send Code'}
        <ArrowRight />
      </Button>
    </form>
  );
}
