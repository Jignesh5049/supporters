import type { Me, MyBusiness } from '@supporters/shared';

/** What the profile screen shows: the account (`GET /me`) and the owner's business, if any. */
export interface ProfileView {
  name: string;
  /** The business name under the person's name; null before they create a business. */
  businessName: string | null;
  bio: string;
  avatarUrl: string | null;
  coverUrl: string | null;
  location: string | null;
  joined: string;
  createdAt: string;
  dateOfBirth: string | null;
  cityId: string | null;
  phone: string;
  email: string | null;
  businessId: string | null;
  businessSlug: string | null;
  isVerified: boolean;
}

export function joinedLabel(createdAt: string): string {
  return new Date(createdAt).toLocaleDateString('en-IN', { month: 'short', year: 'numeric' });
}

export function buildProfile(me: Me, business: MyBusiness | null | undefined): ProfileView {
  return {
    name: me.name,
    businessName: business?.name ?? null,
    bio: business?.about ?? '',
    avatarUrl: business?.logo?.url ?? null,
    coverUrl: business?.cover?.url ?? null,
    location: business ? `${business.city.name}, ${business.state.name}` : null,
    joined: joinedLabel(me.createdAt),
    createdAt: me.createdAt,
    dateOfBirth: me.dateOfBirth ?? null,
    cityId: me.cityId,
    phone: me.phone,
    email: me.email,
    businessId: business?.id ?? null,
    businessSlug: business?.slug ?? null,
    isVerified: business?.isVerified ?? false,
  };
}

export const initialsOf = (name: string): string =>
  name
    .split(/\s+/)
    .filter(Boolean)
    .slice(0, 2)
    .map((part) => part[0]?.toUpperCase() ?? '')
    .join('');
