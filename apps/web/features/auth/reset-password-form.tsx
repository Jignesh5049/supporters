'use client';

import React, { useState } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { ACCOUNT_LIMITS } from '@supporters/shared';
import { Button } from '@supporters/ui-web/components/button';
import { toast } from '@supporters/ui-web/components/sonner';
import { ArrowRight, Lock, ShieldCheck } from 'lucide-react';
import { useResetPassword } from '@/features/auth/auth-api';
import { resetPasswordFormSchema } from '@/features/auth/auth-forms';
import { FormError, FormField } from '@/features/auth/form-field';
import { formatPhone, pendingFlow } from '@/features/auth/pending-flow';
import { errorMessage } from '@/lib/api/errors';

interface ResetPasswordFormProps {
  /** Runs after password reset succeeds; defaults to navigating to `/login`. */
  onSuccess?: () => void;
  /** Runs if reset phone state is missing; defaults to linking to `/forgot-password`. */
  onRequestNewCode?: () => void;
}

export function ResetPasswordForm({ onSuccess, onRequestNewCode }: ResetPasswordFormProps) {
  const router = useRouter();
  const [phone] = useState(pendingFlow.getResetPhone);
  const resetPassword = useResetPassword();
  const form = useForm({ mode: 'onTouched', resolver: zodResolver(resetPasswordFormSchema) });
  const { errors } = form.formState;

  const handleSubmit = form.handleSubmit(async ({ otp, newPassword }) => {
    if (!phone) return;
    const isReset = await resetPassword.mutateAsync({ phone, otp, newPassword }).then(
      () => true,
      () => false,
    );
    if (!isReset) return;
    pendingFlow.setResetPhone(null);
    toast.success('Your password has been updated. Sign in with it now.');
    if (onSuccess) {
      onSuccess();
    } else {
      router.push('/login');
    }
  });

  if (!phone) {
    return onRequestNewCode ? (
      <Button
        type="button"
        size="lg"
        className="w-full rounded-full shadow-xs"
        onClick={onRequestNewCode}
      >
        Request a new code
      </Button>
    ) : (
      <Button asChild size="lg" className="w-full rounded-full shadow-xs">
        <Link href="/forgot-password">Request a new code</Link>
      </Button>
    );
  }

  return (
    <form onSubmit={handleSubmit} noValidate className="space-y-4">
      <FormField
        label="Code"
        autoComplete="one-time-code"
        inputMode="numeric"
        placeholder="000000"
        maxLength={6}
        leadingIcon={<ShieldCheck />}
        error={errors.otp?.message}
        {...form.register('otp')}
      />
      <FormField
        label="New password"
        type="password"
        autoComplete="new-password"
        placeholder="At least 8 characters"
        leadingIcon={<Lock />}
        error={errors.newPassword?.message}
        {...form.register('newPassword')}
      />
      <FormField
        label="Confirm new password"
        type="password"
        autoComplete="new-password"
        placeholder="Repeat new password"
        leadingIcon={<Lock />}
        error={errors.confirmPassword?.message}
        {...form.register('confirmPassword')}
      />
      <FormError message={resetPassword.error ? errorMessage(resetPassword.error) : null} />
      <Button
        type="submit"
        size="lg"
        className="w-full rounded-full shadow-xs"
        disabled={resetPassword.isPending}
      >
        {resetPassword.isPending ? 'Updating...' : 'Update Password'}
        <ArrowRight />
      </Button>
    </form>
  );
}

export function resetPasswordSubtitle(): string {
  const phone = pendingFlow.getResetPhone();
  return phone
    ? `Enter the code sent to ${formatPhone(phone)} and choose a password of at least ${ACCOUNT_LIMITS.password.min} characters.`
    : 'Your reset request was cleared. Request a new code to continue.';
}
