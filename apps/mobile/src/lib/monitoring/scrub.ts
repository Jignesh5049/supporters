/**
 * Scrubbing for crash reports (mobile spec, Security: Logging): tokens, phone numbers and payout
 * fields must never reach Sentry. Pure functions, so they are tested without the SDK.
 */

const REDACTED = '[redacted]';

/** Keys whose value is dropped whatever it holds. */
const SENSITIVE_KEY =
  /authorization|cookie|token|password|secret|account|ifsc|upi|aadhaar|^pan$|^otp$|dateOfBirth|date_of_birth|^dob$/i;

/** JWTs, `Bearer …` values and Expo push tokens. */
const TOKEN_PATTERNS = [
  /\beyJ[\w-]+\.[\w-]+\.[\w-]+/g,
  /\bBearer\s+[\w.~+/=-]+/gi,
  /Expo(?:nent)?PushToken\[[^\]]+\]/g,
];

export function scrubText(text: string): string {
  let out = text;
  for (const pattern of TOKEN_PATTERNS) out = out.replace(pattern, REDACTED);
  return (
    out
      // Indian mobile numbers, with or without +91 and a space or dash.
      .replace(/(?:\+?91[\s-]?)?\b[6-9]\d{4}[\s-]?\d{5}\b/g, REDACTED)
      // Bank account numbers (9 to 18 digits) and IFSC codes.
      .replace(/\b\d{9,18}\b/g, REDACTED)
      .replace(/\b[A-Z]{4}0[A-Z0-9]{6}\b/g, REDACTED)
  );
}

/** Returns a copy of `value` with sensitive keys dropped and every string scrubbed. */
export function scrubValue<T>(value: T, depth = 0): T {
  if (typeof value === 'string') return scrubText(value) as T;
  if (value === null || typeof value !== 'object' || depth > 8) return value;
  if (Array.isArray(value)) return value.map((item) => scrubValue(item, depth + 1)) as T;
  const out: Record<string, unknown> = {};
  for (const [key, item] of Object.entries(value)) {
    out[key] = SENSITIVE_KEY.test(key) ? REDACTED : scrubValue(item, depth + 1);
  }
  return out as T;
}
