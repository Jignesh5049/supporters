'use client';

import React from 'react';
import Link from 'next/link';
import { ArrowLeft } from 'lucide-react';
import { AuthShell } from '@/features/auth/auth-shell';
import { ForgotPasswordForm } from '@/features/auth/forgot-password-form';

export default function ForgotPasswordPage() {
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
      <ForgotPasswordForm />
    </AuthShell>
  );
}
