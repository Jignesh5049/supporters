import { CURRENT_POLICY_VERSION, OtpPurpose } from '@supporters/shared';
import { authApi } from '../lib/api';
import { completeSignIn } from '../lib/auth/session';
import { authService, toE164Phone, toLoginIdentifier } from './authService';

jest.mock('../lib/api', () => {
  const actual = jest.requireActual('../lib/api/errors');
  return {
    ...actual,
    authApi: {
      sendOtp: jest.fn(),
      verifyOtp: jest.fn(),
      register: jest.fn(),
      login: jest.fn(),
      resetPassword: jest.fn(),
    },
  };
});

jest.mock('../lib/auth/session', () => ({
  completeSignIn: jest.fn(),
  signOut: jest.fn(),
}));

beforeEach(() => {
  jest.clearAllMocks();
});

describe('toE164Phone', () => {
  it.each([
    ['9876543210', '+919876543210'],
    ['98765 43210', '+919876543210'],
    ['+91 98765-43210', '+919876543210'],
    ['09876543210', '+919876543210'],
  ])('normalises %s', (input, expected) => {
    expect(toE164Phone(input)).toBe(expected);
  });

  it.each(['12345', '5876543210', '+1 415 555 0100', 'not a phone'])('rejects %s', (input) => {
    expect(toE164Phone(input)).toBeNull();
  });
});

describe('toLoginIdentifier', () => {
  it('accepts a mobile number or a lower-cased email', () => {
    expect(toLoginIdentifier('98765 43210')).toBe('+919876543210');
    expect(toLoginIdentifier(' Asha@Example.IN ')).toBe('asha@example.in');
    expect(toLoginIdentifier('asha@')).toBeNull();
  });
});

describe('authService OTP & signup', () => {
  it('returns resendAfter from requestOtp', async () => {
    (authApi.sendOtp as jest.Mock).mockResolvedValueOnce({ expiresIn: 300, resendAfter: 45 });
    await expect(authService.requestOtp(OtpPurpose.Signup, '+919876543210')).resolves.toEqual({
      success: true,
      resendAfter: 45,
    });
  });

  it('calls verifyOtp without consuming the code', async () => {
    (authApi.verifyOtp as jest.Mock).mockResolvedValueOnce({ verified: true });
    await expect(
      authService.verifyOtp(OtpPurpose.Signup, '+919876543210', '123456'),
    ).resolves.toEqual({
      success: true,
    });
    expect(authApi.verifyOtp).toHaveBeenCalledWith({
      purpose: OtpPurpose.Signup,
      phone: '+919876543210',
      otp: '123456',
    });
  });

  it('forwards dateOfBirth and referralCode on signUp', async () => {
    const me = { id: 'u1', name: 'Asha' };
    (authApi.register as jest.Mock).mockResolvedValueOnce({ user: me });
    (completeSignIn as jest.Mock).mockResolvedValueOnce(me);

    const res = await authService.signUp({
      name: ' Asha ',
      phone: '+919876543210',
      password: 'password123',
      otp: '123456',
      dateOfBirth: '1995-06-15',
      referralCode: 'ABCD2345',
    });

    expect(res).toEqual({ success: true, user: me });
    expect(authApi.register).toHaveBeenCalledWith({
      name: 'Asha',
      phone: '+919876543210',
      password: 'password123',
      otp: '123456',
      policyVersion: CURRENT_POLICY_VERSION,
      dateOfBirth: '1995-06-15',
      referralCode: 'ABCD2345',
    });
  });
});
