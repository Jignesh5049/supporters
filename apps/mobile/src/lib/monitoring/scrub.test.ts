import { scrubText, scrubValue } from './scrub';

describe('crash report scrubbing', () => {
  it('removes tokens from text', () => {
    const jwt = 'eyJhbGciOiJIUzI1NiJ9.eyJzdWIiOiIxIn0.c2lnbmF0dXJl';
    expect(scrubText(`failed with ${jwt}`)).not.toContain('eyJ');
    expect(scrubText('Authorization: Bearer abc.def-123')).not.toContain('abc.def');
    expect(scrubText('ExponentPushToken[abcdefghij1234]')).toBe('[redacted]');
  });

  it('removes phone numbers and bank details from text', () => {
    expect(scrubText('call +91 98765 43210 now')).not.toMatch(/98765/);
    expect(scrubText('user 9876543210 failed')).not.toMatch(/9876543210/);
    expect(scrubText('account 123456789012 ifsc HDFC0001234')).toBe(
      'account [redacted] ifsc [redacted]',
    );
  });

  it('keeps ordinary text', () => {
    expect(scrubText('Network request failed (status 503)')).toBe(
      'Network request failed (status 503)',
    );
  });

  it('drops sensitive keys and scrubs nested strings', () => {
    const event = {
      message: 'phone 9876543210',
      request: { headers: { Authorization: 'Bearer xyz', Accept: 'json' } },
      extra: {
        payoutAccount: { accountNumber: '123456789012', note: 'ok' },
        dateOfBirth: '1995-06-15',
        dob: '1995-06-15',
        list: ['9876543210'],
      },
    };
    const clean = scrubValue(event);
    expect(clean.message).toBe('phone [redacted]');
    expect(clean.request.headers.Authorization).toBe('[redacted]');
    expect(clean.request.headers.Accept).toBe('json');
    expect(clean.extra.payoutAccount).toBe('[redacted]');
    expect(clean.extra.dateOfBirth).toBe('[redacted]');
    expect(clean.extra.dob).toBe('[redacted]');
    expect(clean.extra.list).toEqual(['[redacted]']);
    // The input is not mutated.
    expect(event.message).toBe('phone 9876543210');
  });
});
