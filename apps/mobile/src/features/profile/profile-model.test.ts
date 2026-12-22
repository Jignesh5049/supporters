import type { Me, MyBusiness } from '@supporters/shared';
import { buildProfile, initialsOf } from './profile-model';

const ME: Me = {
  id: '0190a3b0-0000-7000-8000-000000000001',
  name: 'Asha Rao',
  phone: '+919876543210',
  email: null,
  emailVerified: false,
  dateOfBirth: '1995-06-15',
  role: 'user',
  cityId: '0190a3b0-0000-7000-8000-000000000004',
  createdAt: '2026-10-30T10:00:00.000Z',
};

const BUSINESS = {
  id: '0190a3b0-0000-7000-8000-000000000002',
  slug: 'asha-textiles',
  name: 'Asha Textiles',
  about: 'Hand-loom fabrics',
  logo: { id: '0190a3b0-0000-7000-8000-000000000003', url: 'https://cdn.example.com/logo.jpg' },
  cover: null,
  city: { id: '0190a3b0-0000-7000-8000-000000000004', name: 'Surat', stateCode: 'GJ' },
  state: { id: '0190a3b0-0000-7000-8000-000000000005', code: 'GJ', name: 'Gujarat' },
  isVerified: true,
} as unknown as MyBusiness;

describe('buildProfile', () => {
  it('combines the account and the owner business', () => {
    expect(buildProfile(ME, BUSINESS)).toMatchObject({
      name: 'Asha Rao',
      businessName: 'Asha Textiles',
      bio: 'Hand-loom fabrics',
      avatarUrl: 'https://cdn.example.com/logo.jpg',
      coverUrl: null,
      location: 'Surat, Gujarat',
      businessSlug: 'asha-textiles',
      isVerified: true,
      dateOfBirth: '1995-06-15',
      cityId: '0190a3b0-0000-7000-8000-000000000004',
      phone: '+919876543210',
      email: null,
    });
  });

  it('works before the user has a business', () => {
    expect(buildProfile({ ...ME, dateOfBirth: null, cityId: null }, null)).toMatchObject({
      businessName: null,
      bio: '',
      avatarUrl: null,
      location: null,
      businessId: null,
      isVerified: false,
      dateOfBirth: null,
      cityId: null,
    });
  });
});

describe('initialsOf', () => {
  it('takes up to two initials', () => {
    expect(initialsOf('Asha Rao')).toBe('AR');
    expect(initialsOf('asha')).toBe('A');
    expect(initialsOf('')).toBe('');
  });
});
