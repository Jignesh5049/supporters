'use client';

import React from 'react';
import Link from 'next/link';
import { useSearchParams } from 'next/navigation';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { Button } from '@supporters/ui-web/components/button';
import { ArrowRight, Lock, Phone } from 'lucide-react';
import { useLogin } from '@/features/auth/auth-api';
import { loginFormSchema } from '@/features/auth/auth-forms';
import { AuthShell } from '@/features/auth/auth-shell';
import { FormError, FormField } from '@/features/auth/form-field';
import { safeNextPath } from '@/lib/auth/session-cookies';
import { errorMessage } from '@/lib/api/errors';

export default function LoginPage() {
  const searchParams = useSearchParams();
  const login = useLogin(safeNextPath(searchParams.get('next')));
  const form = useForm({ mode: 'onTouched', resolver: zodResolver(loginFormSchema) });
  const { errors } = form.formState;

  // A failure is shown from `login.error`.
  const handleSubmit = form.handleSubmit((input) =>
    login.mutateAsync(input).catch(() => undefined),
  );

  return (
    <AuthShell
      heroTitle="Welcome back"
      heroSubtitle="Sign in to continue and manage your Supporters account."
      formTitle="Sign In to Supporters"
      formSubtitle="Access your account to manage earnings, track referrals, and connect with businesses."
      footer={
        <>
          <span>Don&apos;t have an account yet? </span>
          <Link href="/register" className="font-bold text-primary hover:underline">
            Create an account
          </Link>
        </>
      }
    >
      <form onSubmit={handleSubmit} noValidate className="space-y-4">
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
          labelAside={
            <Link
              href="/forgot-password"
              className="text-xs font-semibold text-primary hover:underline"
            >
              Forgot password?
            </Link>
          }
          {...form.register('password')}
        />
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
      </form>
    </AuthShell>
  );
}
