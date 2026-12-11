export type BusinessStepId = 1 | 2 | 3 | 4;

export interface BusinessStepDefinition {
  id: BusinessStepId;
  title: string;
  description: string;
  optional: boolean;
  fields: readonly string[];
}

export const BUSINESS_STEPS: readonly BusinessStepDefinition[] = [
  {
    id: 1,
    title: 'Basics',
    description: 'Name, category, location and overview',
    optional: false,
    fields: [
      'name',
      'type',
      'categoryId',
      'subcategoryId',
      'stateCode',
      'cityId',
      'about',
      'establishedYear',
      'tags',
    ],
  },
  {
    id: 2,
    title: 'Logo & cover',
    description: 'Brand imagery (optional)',
    optional: true,
    fields: ['logoMediaId', 'coverMediaId'],
  },
  {
    id: 3,
    title: 'Contact & address',
    description: 'Phone, email, website and GSTIN (optional)',
    optional: true,
    fields: [
      'contactPerson',
      'contactPhone',
      'contactEmail',
      'website',
      'isContactPublic',
      'address',
      'pincode',
      'mapUrl',
      'gstin',
    ],
  },
  {
    id: 4,
    title: 'Social links',
    description: 'Instagram, Facebook, LinkedIn, YouTube and X (optional)',
    optional: true,
    fields: [
      'instagram',
      'facebook',
      'linkedin',
      'youtube',
      'x',
      'socials.instagram',
      'socials.facebook',
      'socials.linkedin',
      'socials.youtube',
      'socials.x',
    ],
  },
] as const;

/** Maps a form field path (including `socials.*` or server field names) to its wizard step. */
export function stepForBusinessField(field: string): BusinessStepId {
  if (field === 'socials' || field.startsWith('socials.')) return 4;
  for (const step of BUSINESS_STEPS) {
    if (step.fields.includes(field)) return step.id;
  }
  return 1;
}
