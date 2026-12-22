'use client';

import React from 'react';
import Link from 'next/link';
import { AuthShell } from '@/features/auth/auth-shell';
import { RegisterForm } from '@/features/auth/register-form';

export default function RegisterPage() {
  return (
    <AuthShell
      heroTitle="Join Supporters"
      heroSubtitle="Create your account to discover verified suppliers and grow your business network."
      formTitle="Join Supporters"
      formSubtitle="Set up your account in seconds to explore products, services, and B2B opportunities."
      footer={
        <>
          <span>Already have an account? </span>
          <Link href="/login" className="font-bold text-primary hover:underline">
            Sign In
          </Link>
        </>
      }
    >
      <RegisterForm />
    </AuthShell>
  );
}
