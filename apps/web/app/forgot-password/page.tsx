'use client';

import React from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { OtpPurpose } from '@supporters/shared';
import { Button } from '@supporters/ui-web/components/button';
import { ArrowRight, ArrowLeft, Phone } from 'lucide-react';
import { useSendOtp } from '@/features/auth/auth-api';
import { forgotPasswordFormSchema } from '@/features/auth/auth-forms';
import { AuthShell } from '@/features/auth/auth-shell';
import { FormError, FormField } from '@/features/auth/form-field';
import { pendingFlow } from '@/features/auth/pending-flow';
import { errorMessage } from '@/lib/api/errors';

export default function ForgotPasswordPage() {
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
    router.push('/reset-password');
  });

  return (
    <AuthShell
      heroTitle="Reset password"
      heroSubtitle="Recover access to your Supporters account quickly with a one-time verification code."
      formTitle="Reset Password"
      formSubtitle="Enter your registered mobile number and we will text you a code."
      footer={
        <Link
          href="/login"
          className="inline-flex items-center justify-center gap-1.5 font-semibold text-muted-foreground hover:text-foreground"
        >
          <ArrowLeft className="w-3.5 h-3.5" />
          <span>Return to Sign In</span>
        </Link>
      }
    >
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
    </AuthShell>
  );
}
