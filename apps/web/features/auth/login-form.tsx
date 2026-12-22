'use client';

import React from 'react';
import Link from 'next/link';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { Button } from '@supporters/ui-web/components/button';
import { ArrowRight, Lock, Phone } from 'lucide-react';
import { type AuthUser, useLogin } from '@/features/auth/auth-api';
import { loginFormSchema } from '@/features/auth/auth-forms';
import { FormError, FormField } from '@/features/auth/form-field';
import { errorMessage } from '@/lib/api/errors';

interface LoginFormProps {
  /** When set, navigates via `router.replace(nextPath)` after signing in. */
  nextPath?: string;
  /** Runs after login succeeds (used by AuthModal to close or advance to onboarding). */
  onSuccess?: (user: AuthUser) => void;
  /** When set, renders an in-modal button instead of navigating to `/forgot-password`. */
  onForgotPassword?: () => void;
}

export function LoginForm({ nextPath, onSuccess, onForgotPassword }: LoginFormProps) {
  const login = useLogin(nextPath, onSuccess);
  const form = useForm({ mode: 'onTouched', resolver: zodResolver(loginFormSchema) });
  const { errors } = form.formState;

  // A failure is shown from `login.error`.
  const handleSubmit = form.handleSubmit((input) =>
    login.mutateAsync(input).catch(() => undefined),
  );

  const forgotPasswordControl = onForgotPassword ? (
    <button
      type="button"
      onClick={onForgotPassword}
      className="text-xs font-semibold text-primary hover:underline"
    >
      Forgot password?
    </button>
  ) : (
    <Link href="/forgot-password" className="text-xs font-semibold text-primary hover:underline">
      Forgot password?
    </Link>
  );

  return (
    <form onSubmit={handleSubmit} noValidate className="flex flex-1 flex-col justify-between gap-4">
      <div className="space-y-4">
        <FormField
          label="Mobile number or email"
          autoComplete="username"
          placeholder="+91 98765 43210"
          leadingIcon={<Phone />}
          error={errors.identifier?.message}
          {...form.register('identifier')}
        />
        <FormField
          label="Password"
          type="password"
          autoComplete="current-password"
          placeholder="Enter your password"
          leadingIcon={<Lock />}
          error={errors.password?.message}
          labelAside={forgotPasswordControl}
          {...form.register('password')}
        />
      </div>
      <div className="space-y-3">
        <FormError message={login.error ? errorMessage(login.error) : null} />
        <Button
          type="submit"
          size="lg"
          className="w-full rounded-full shadow-xs"
          disabled={login.isPending}
        >
          {login.isPending ? 'Signing in...' : 'Sign In to Supporters'}
          <ArrowRight />
        </Button>
      </div>
    </form>
  );
}
