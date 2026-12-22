'use client';

import React from 'react';
import Link from 'next/link';
import { useSearchParams } from 'next/navigation';
import { AuthShell } from '@/features/auth/auth-shell';
import { LoginForm } from '@/features/auth/login-form';
import { safeNextPath } from '@/lib/auth/session-cookies';

export default function LoginPage() {
  const searchParams = useSearchParams();
  const nextPath = safeNextPath(searchParams.get('next'));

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
      <LoginForm nextPath={nextPath} />
    </AuthShell>
  );
}
