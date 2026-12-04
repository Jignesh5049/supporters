import { describe, expect, it } from 'vitest';
import { dateOfBirthSchema } from './auth';

function utcDateYearsAgo(years: number, offsetDays = 0): string {
  const now = new Date();
  const date = new Date(
    Date.UTC(now.getUTCFullYear() - years, now.getUTCMonth(), now.getUTCDate() + offsetDays),
  );
  return date.toISOString().slice(0, 10);
}

describe('dateOfBirthSchema', () => {
  it('accepts users between 18 and 120 years old (inclusive)', () => {
    expect(dateOfBirthSchema.safeParse('1995-06-15').success).toBe(true);
    expect(dateOfBirthSchema.safeParse(utcDateYearsAgo(18)).success).toBe(true);
    expect(dateOfBirthSchema.safeParse(utcDateYearsAgo(120)).success).toBe(true);
  });

  it('rejects users under 18 or over 120 years old', () => {
    const dayBefore18th = utcDateYearsAgo(18, 1);
    const over120 = utcDateYearsAgo(121);

    const under = dateOfBirthSchema.safeParse(dayBefore18th);
    expect(under.success).toBe(false);
    if (!under.success) {
      expect(under.error.issues[0]?.message).toBe('You must be between 18 and 120 years old');
    }

    expect(dateOfBirthSchema.safeParse(utcDateYearsAgo(17)).success).toBe(false);
    expect(dateOfBirthSchema.safeParse(over120).success).toBe(false);
  });

  it('rejects malformed or non-existent calendar dates', () => {
    for (const invalid of ['', '1995/06/15', '15-06-1995', '2000-02-30', '2001-02-29']) {
      expect(dateOfBirthSchema.safeParse(invalid).success).toBe(false);
    }
  });
});
