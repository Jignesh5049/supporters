'use client';

import React, { useEffect } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { OtpPurpose } from '@supporters/shared';
import { Button } from '@supporters/ui-web/components/button';
import { ArrowRight, Gift, Lock, Phone, User } from 'lucide-react';
import { useSendOtp } from '@/features/auth/auth-api';
import { registerFormSchema } from '@/features/auth/auth-forms';
import { FormError, FormField } from '@/features/auth/form-field';
import { formatPhone, pendingFlow } from '@/features/auth/pending-flow';
import { errorMessage } from '@/lib/api/errors';

interface RegisterFormProps {
  /** Runs once the signup OTP has been sent; defaults to navigating to `/verify`. */
  onOtpSent?: () => void;
  /** Optional prefilled referral code (falls back to `?ref=` in the URL). */
  initialReferralCode?: string;
  /** Focuses the phone field (e.g. when returning from OTP verification). */
  focusPhone?: boolean;
  /** Called when clicking Terms or Privacy links (e.g. to close an enclosing modal). */
  onLegalLinkClick?: () => void;
}

export function RegisterForm({
  onOtpSent,
  initialReferralCode,
  focusPhone = false,
  onLegalLinkClick,
}: RegisterFormProps) {
  const router = useRouter();
  const sendOtp = useSendOtp();
  const form = useForm({
    mode: 'onTouched',
    resolver: zodResolver(registerFormSchema),
    defaultValues: {
      name: '',
      phone: '',
      dateOfBirth: '',
      password: '',
      confirmPassword: '',
      referralCode: '',
    },
  });
  const { errors } = form.formState;

  // Hydrate saved signup values when returning from verification ("Change Number") and apply any ?ref= invite code.
  useEffect(() => {
    const saved = pendingFlow.getSignup();
    if (saved) {
      form.reset({
        name: saved.name,
        phone: formatPhone(saved.phone),
        dateOfBirth: saved.dateOfBirth,
        password: saved.password,
        confirmPassword: saved.password,
        referralCode: saved.referralCode ?? '',
      });
    }
    const params = new URLSearchParams(window.location.search);
    const ref = initialReferralCode || params.get('ref');
    if (ref) form.setValue('referralCode', ref.slice(0, 16));
    if (focusPhone || params.get('edit') === 'phone') {
      form.setFocus('phone');
    }
  }, [focusPhone, form, initialReferralCode]);

  const handleSubmit = form.handleSubmit(
    async ({ name, phone, dateOfBirth, password, referralCode }) => {
      // A failure is shown from `sendOtp.error`.
      const isSent = await sendOtp.mutateAsync({ purpose: OtpPurpose.Signup, phone }).then(
        () => true,
        () => false,
      );
      if (!isSent) return;
      pendingFlow.setSignup({
        name,
        phone,
        dateOfBirth,
        password,
        ...(referralCode ? { referralCode } : {}),
      });
      if (onOtpSent) {
        onOtpSent();
      } else {
        router.push('/verify');
      }
    },
  );

  return (
    <form onSubmit={handleSubmit} noValidate className="space-y-4">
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
      <FormField
        label="Date of birth"
        type="date"
        autoComplete="bday"
        placeholder="YYYY-MM-DD"
        max={new Date().toISOString().slice(0, 10)}
        error={errors.dateOfBirth?.message}
        {...form.register('dateOfBirth')}
      />
      <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
        <FormField
          label="Password"
          type="password"
          autoComplete="new-password"
          placeholder="Create password"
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

      <p className="text-xs text-muted-foreground">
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

      <FormError message={sendOtp.error ? errorMessage(sendOtp.error) : null} />
      <Button
        type="submit"
        size="lg"
        className="w-full rounded-full shadow-xs"
        disabled={form.formState.isSubmitting}
      >
        {form.formState.isSubmitting ? 'Sending code...' : 'Create Supporters Account'}
        <ArrowRight />
      </Button>
    </form>
  );
}
