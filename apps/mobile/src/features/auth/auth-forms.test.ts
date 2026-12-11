import {
  dobInputToIso,
  formatDobDisplay,
  formatDobInput,
  forgotPasswordFormSchema,
  isoToDobInput,
  otpFormSchema,
  registerStep1Schema,
  registerStep2Schema,
  registerStep3Schema,
  resetPasswordFormSchema,
} from './auth-forms';

function dobYearsAgo(years: number, dayOffset = 0): { iso: string; dmy: string } {
  const now = new Date();
  const d = new Date(
    Date.UTC(now.getUTCFullYear() - years, now.getUTCMonth(), now.getUTCDate() + dayOffset),
  );
  const iso = d.toISOString().slice(0, 10);
  return { iso, dmy: isoToDobInput(iso) };
}

describe('auth form schemas', () => {
  it('validates step 1 name and normalizes 10-digit mobile numbers', () => {
    const ok = registerStep1Schema.safeParse({ name: ' Asha Patel ', phone: '98765 43210' });
    expect(ok.success).toBe(true);
    if (ok.success) {
      expect(ok.data).toEqual({ name: 'Asha Patel', phone: '+919876543210' });
    }
    expect(registerStep1Schema.safeParse({ name: 'A', phone: '12345' }).success).toBe(false);
  });

  it('validates step 2 password confirmation', () => {
    expect(
      registerStep2Schema.safeParse({ password: 'password12', confirmPassword: 'password12' })
        .success,
    ).toBe(true);
    const mismatch = registerStep2Schema.safeParse({
      password: 'password12',
      confirmPassword: 'password13',
    });
    expect(mismatch.success).toBe(false);
  });

  it('enforces 18-120 age gate and converts DD/MM/YYYY to ISO in step 3', () => {
    const validDob = dobYearsAgo(25);
    const parsed = registerStep3Schema.safeParse({ dateOfBirth: validDob.dmy, referralCode: '  ' });
    expect(parsed.success).toBe(true);
    if (parsed.success) {
      expect(parsed.data).toEqual({ dateOfBirth: validDob.iso, referralCode: undefined });
    }

    const withHyphens = registerStep3Schema.safeParse({
      dateOfBirth: validDob.dmy.replaceAll('/', '-'),
      referralCode: '',
    });
    expect(withHyphens.success && withHyphens.data.dateOfBirth).toBe(validDob.iso);

    const withSpaces = registerStep3Schema.safeParse({
      dateOfBirth: validDob.dmy.replaceAll('/', ' '),
      referralCode: '',
    });
    expect(withSpaces.success && withSpaces.data.dateOfBirth).toBe(validDob.iso);

    const adultBoundary = dobYearsAgo(18);
    const withRef = registerStep3Schema.safeParse({
      dateOfBirth: adultBoundary.dmy,
      referralCode: 'abcd2345',
    });
    expect(withRef.success).toBe(true);
    if (withRef.success) {
      expect(withRef.data).toEqual({ dateOfBirth: adultBoundary.iso, referralCode: 'ABCD2345' });
    }

    expect(
      registerStep3Schema.safeParse({ dateOfBirth: dobYearsAgo(17, 1).dmy, referralCode: '' })
        .success,
    ).toBe(false);
    expect(
      registerStep3Schema.safeParse({ dateOfBirth: dobYearsAgo(121).dmy, referralCode: '' })
        .success,
    ).toBe(false);
    expect(
      registerStep3Schema.safeParse({ dateOfBirth: validDob.iso, referralCode: '' }).success,
    ).toBe(false);
    expect(
      registerStep3Schema.safeParse({ dateOfBirth: '29/02/2001', referralCode: '' }).success,
    ).toBe(false);
    expect(
      registerStep3Schema.safeParse({ dateOfBirth: validDob.dmy, referralCode: 'BAD' }).success,
    ).toBe(false);
  });

  it('validates OTP, forgot password, and reset password with confirmation', () => {
    expect(otpFormSchema.safeParse({ otp: '123456' }).success).toBe(true);
    expect(otpFormSchema.safeParse({ otp: '123' }).success).toBe(false);

    const fp = forgotPasswordFormSchema.safeParse({ phone: '9876543210' });
    expect(fp.success && fp.data.phone).toBe('+919876543210');

    expect(
      resetPasswordFormSchema.safeParse({
        otp: '123456',
        newPassword: 'password12',
        confirmPassword: 'password12',
      }).success,
    ).toBe(true);
    expect(
      resetPasswordFormSchema.safeParse({
        otp: '123456',
        newPassword: 'password12',
        confirmPassword: 'other',
      }).success,
    ).toBe(false);
  });
});

describe('DOB formatting helpers', () => {
  it('formats digits into DD/MM/YYYY', () => {
    expect(formatDobInput('15')).toBe('15');
    expect(formatDobInput('1506')).toBe('15/06');
    expect(formatDobInput('15061995')).toBe('15/06/1995');
    expect(formatDobInput('15-06-1995')).toBe('15/06/1995');
  });

  it('converts between DD/MM/YYYY input and ISO YYYY-MM-DD', () => {
    expect(dobInputToIso('15/06/1995')).toBe('1995-06-15');
    expect(dobInputToIso('15-06-1995')).toBe('1995-06-15');
    expect(dobInputToIso('15 06 1995')).toBe('1995-06-15');
    expect(dobInputToIso('1995-06-15')).toBeNull();
    expect(dobInputToIso('29/02/2001')).toBeNull();
    expect(isoToDobInput('1995-06-15')).toBe('15/06/1995');
    expect(isoToDobInput(null)).toBe('');
    expect(isoToDobInput('invalid')).toBe('');
  });

  it('formats display date cleanly', () => {
    expect(formatDobDisplay('1995-06-15')).toBe('15 Jun 1995');
    expect(formatDobDisplay(null)).toBeNull();
    expect(formatDobDisplay('invalid')).toBeNull();
  });
});
