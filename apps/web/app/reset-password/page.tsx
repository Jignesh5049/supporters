'use client';

import React, { useState } from 'react';
import { AuthShell } from '@/features/auth/auth-shell';
import { ResetPasswordForm, resetPasswordSubtitle } from '@/features/auth/reset-password-form';

export default function ResetPasswordPage() {
  const [subtitle] = useState(resetPasswordSubtitle);

  return (
    <AuthShell
      heroTitle="Set a new password"
      heroSubtitle="Choose a strong new password to protect your account and business connections."
      formTitle="Set New Password"
      formSubtitle={subtitle}
    >
      <ResetPasswordForm />
    </AuthShell>
  );
}
