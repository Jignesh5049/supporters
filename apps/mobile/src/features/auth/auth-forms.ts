import {
  dateOfBirthSchema,
  otpCodeSchema,
  passwordSchema,
  personNameSchema,
  phoneSchema,
  referralCodeSchema,
} from '@supporters/shared';
import { z } from 'zod';
import { toE164Phone, toLoginIdentifier } from '../../services/authService';

const typedPhone = z
  .string()
  .trim()
  .min(1, 'Mobile number is required')
  .transform((val) => toE164Phone(val) ?? val)
  .pipe(phoneSchema);

const mismatch = { path: ['confirmPassword'], message: 'Passwords do not match' };

const optionalReferralCode = z
  .string()
  .trim()
  .optional()
  .transform((value) => (value ? value : undefined))
  .pipe(referralCodeSchema.optional());

export const loginFormSchema = z.object({
  identifier: z
    .string()
    .trim()
    .min(1, 'Mobile number or email is required')
    .refine(
      (val) => Boolean(toLoginIdentifier(val)),
      'Enter a 10-digit mobile number or an email address',
    ),
  password: z.string().min(1, 'Password is required'),
});
export type LoginFormValues = z.infer<typeof loginFormSchema>;

export const registerStep1Schema = z.object({
  name: personNameSchema,
  phone: typedPhone,
});
export type RegisterStep1Values = z.infer<typeof registerStep1Schema>;

export const registerStep2Schema = z
  .object({
    password: passwordSchema,
    confirmPassword: z.string().min(1, 'Confirm your password'),
  })
  .refine((value) => value.password === value.confirmPassword, mismatch);
export type RegisterStep2Values = z.infer<typeof registerStep2Schema>;

/** Parses `DD/MM/YYYY` (also `-` or space separators) into ISO `YYYY-MM-DD`, or null if invalid. */
export function dobInputToIso(raw: string): string | null {
  const match = raw.trim().match(/^(\d{2})[/\-\s](\d{2})[/\-\s](\d{4})$/);
  if (!match) return null;
  const [, dayStr, monthStr, yearStr] = match;
  const day = Number(dayStr);
  const month = Number(monthStr);
  const year = Number(yearStr);
  const date = new Date(Date.UTC(year, month - 1, day));
  if (
    Number.isNaN(date.getTime()) ||
    date.getUTCFullYear() !== year ||
    date.getUTCMonth() !== month - 1 ||
    date.getUTCDate() !== day
  ) {
    return null;
  }
  return `${yearStr}-${monthStr}-${dayStr}`;
}

/** Converts an ISO `YYYY-MM-DD` string to `DD/MM/YYYY` for input fields. */
export function isoToDobInput(iso: string | null | undefined): string {
  if (!iso || !/^\d{4}-\d{2}-\d{2}$/.test(iso)) return '';
  const [year, month, day] = iso.split('-');
  return `${day}/${month}/${year}`;
}

/** Validates `DD/MM/YYYY` input, converts to ISO `YYYY-MM-DD`, and checks the 18-120 age gate. */
export const dobInputSchema = z
  .string()
  .trim()
  .refine(
    (value) => dobInputToIso(value) !== null,
    'Enter a valid date of birth (DD/MM/YYYY)',
  )
  .transform((value) => dobInputToIso(value) ?? value)
  .pipe(dateOfBirthSchema);

export const registerStep3Schema = z.object({
  dateOfBirth: dobInputSchema,
  referralCode: optionalReferralCode,
});
export type RegisterStep3Values = z.infer<typeof registerStep3Schema>;

export const otpFormSchema = z.object({
  otp: otpCodeSchema,
});
export type OtpFormValues = z.infer<typeof otpFormSchema>;

export const forgotPasswordFormSchema = z.object({
  phone: typedPhone,
});
export type ForgotPasswordFormValues = z.infer<typeof forgotPasswordFormSchema>;

export const resetPasswordFormSchema = z
  .object({
    otp: otpCodeSchema,
    newPassword: passwordSchema,
    confirmPassword: z.string().min(1, 'Confirm your password'),
  })
  .refine((value) => value.newPassword === value.confirmPassword, mismatch);
export type ResetPasswordFormValues = z.infer<typeof resetPasswordFormSchema>;

/** Auto-formats typed digits into `DD/MM/YYYY`. */
export function formatDobInput(raw: string): string {
  const digits = raw.replace(/\D/g, '').slice(0, 8);
  if (digits.length <= 2) return digits;
  if (digits.length <= 4) return `${digits.slice(0, 2)}/${digits.slice(2)}`;
  return `${digits.slice(0, 2)}/${digits.slice(2, 4)}/${digits.slice(4)}`;
}

/** Formats an ISO `YYYY-MM-DD` string for display (e.g. `15 Jun 1995`). */
export function formatDobDisplay(iso: string | null | undefined): string | null {
  if (!iso || !/^\d{4}-\d{2}-\d{2}$/.test(iso)) return null;
  const date = new Date(`${iso}T00:00:00Z`);
  if (Number.isNaN(date.getTime())) return null;
  return date.toLocaleDateString('en-IN', {
    day: 'numeric',
    month: 'short',
    year: 'numeric',
    timeZone: 'UTC',
  });
}

export function formatIndianPhone(e164: string): string {
  if (/^\+91\d{10}$/.test(e164)) {
    return `${e164.slice(0, 3)} ${e164.slice(3, 8)} ${e164.slice(8)}`;
  }
  return e164;
}
