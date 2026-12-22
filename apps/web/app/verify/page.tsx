'use client';

import React, { useState } from 'react';
import { AuthShell } from '@/features/auth/auth-shell';
import { VerifyOtpForm, verifyOtpSubtitle } from '@/features/auth/verify-otp-form';

export default function VerifyOtpPage() {
  const [subtitle] = useState(verifyOtpSubtitle);

  return (
    <AuthShell
      heroTitle="Verify your number"
      heroSubtitle="One quick confirmation step keeps your Supporters account and referrals secure."
      formTitle="Verify Your Contact"
      formSubtitle={subtitle}
    >
      <VerifyOtpForm onSuccessPath="/onboarding" />
    </AuthShell>
  );
}
