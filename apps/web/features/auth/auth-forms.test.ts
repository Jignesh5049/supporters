import { describe, expect, it } from 'vitest';
import {
  registerFormSchema,
  registerStep1Schema,
  registerStep2Schema,
  registerStep3Schema,
} from './auth-forms';

const base = {
  name: 'Ravi Kumar',
  phone: '9876543210',
  dateOfBirth: '1995-06-15',
  password: 'correct horse battery staple',
  confirmPassword: 'correct horse battery staple',
};

describe('registerFormSchema referral code', () => {
  it('treats an empty code as no code', () => {
    const parsed = registerFormSchema.parse({ ...base, referralCode: '  ' });
    expect(parsed.referralCode).toBeUndefined();
  });

  it('accepts a code in any case and sends it upper-case', () => {
    const parsed = registerFormSchema.parse({ ...base, referralCode: ' k7m2xq9p ' });
    expect(parsed.referralCode).toBe('K7M2XQ9P');
  });

  it('refuses a code that cannot exist, including look-alike characters', () => {
    for (const referralCode of ['abc', 'K7M2XQ9', 'K7M2XQ9PP', 'O0I1LLLL']) {
      expect(registerFormSchema.safeParse({ ...base, referralCode }).success).toBe(false);
    }
  });

  it('requires a realistic date of birth (18 to 120 years old)', () => {
    const now = new Date();
    const today18YearsAgo = new Date(
      Date.UTC(now.getUTCFullYear() - 18, now.getUTCMonth(), now.getUTCDate()),
    )
      .toISOString()
      .slice(0, 10);
    const seventeenYearsAgo = new Date(
      Date.UTC(now.getUTCFullYear() - 17, now.getUTCMonth(), now.getUTCDate()),
    )
      .toISOString()
      .slice(0, 10);
    const over120YearsAgo = new Date(
      Date.UTC(now.getUTCFullYear() - 121, now.getUTCMonth(), now.getUTCDate()),
    )
      .toISOString()
      .slice(0, 10);

    expect(registerFormSchema.safeParse({ ...base, dateOfBirth: '' }).success).toBe(false);
    expect(registerFormSchema.safeParse({ ...base, dateOfBirth: seventeenYearsAgo }).success).toBe(
      false,
    );
    expect(registerFormSchema.safeParse({ ...base, dateOfBirth: over120YearsAgo }).success).toBe(
      false,
    );
    expect(registerFormSchema.safeParse({ ...base, dateOfBirth: '2000-02-30' }).success).toBe(
      false,
    );
    expect(registerFormSchema.safeParse({ ...base, dateOfBirth: today18YearsAgo }).success).toBe(
      true,
    );
    expect(registerFormSchema.safeParse(base).success).toBe(true);
  });
});

describe('3-step registration schemas', () => {
  it('validates step 1 (name and E.164 phone)', () => {
    expect(registerStep1Schema.parse({ name: 'Ravi Kumar', phone: '9876543210' })).toEqual({
      name: 'Ravi Kumar',
      phone: '+919876543210',
    });
    expect(registerStep1Schema.safeParse({ name: 'A', phone: '9876543210' }).success).toBe(false);
    expect(registerStep1Schema.safeParse({ name: 'Ravi Kumar', phone: '12345' }).success).toBe(
      false,
    );
  });

  it('validates step 2 (password and matching confirmPassword)', () => {
    expect(
      registerStep2Schema.safeParse({
        password: 'correct horse battery staple',
        confirmPassword: 'correct horse battery staple',
      }).success,
    ).toBe(true);
    expect(
      registerStep2Schema.safeParse({
        password: 'correct horse battery staple',
        confirmPassword: 'different password',
      }).success,
    ).toBe(false);
    expect(
      registerStep2Schema.safeParse({
        password: 'short',
        confirmPassword: 'short',
      }).success,
    ).toBe(false);
  });

  it('validates step 3 (18+ dateOfBirth and optional uppercase referralCode)', () => {
    expect(
      registerStep3Schema.parse({
        dateOfBirth: '1995-06-15',
        referralCode: ' k7m2xq9p ',
      }),
    ).toEqual({
      dateOfBirth: '1995-06-15',
      referralCode: 'K7M2XQ9P',
    });
    expect(
      registerStep3Schema.parse({
        dateOfBirth: '1995-06-15',
        referralCode: ' ',
      }),
    ).toEqual({
      dateOfBirth: '1995-06-15',
      referralCode: undefined,
    });
    expect(registerStep3Schema.safeParse({ dateOfBirth: '' }).success).toBe(false);
  });
});
