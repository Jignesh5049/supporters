import {
  createBusinessSchema,
  updateBusinessSchema,
  DayOfWeek,
  type BusinessType,
  type CreateBusinessInput,
  type MyBusiness,
  type OpeningHours,
  type UpdateBusinessInput,
} from '@supporters/shared';
import type { BusinessStepId } from './business-steps';

export type Day = (typeof DayOfWeek)[number];

export interface DayHours {
  opens: string;
  closes: string;
}

/** Every field is text, as typed. The shared schemas decide what is valid. */
export interface BusinessFormValues {
  name: string;
  type: BusinessType | '';
  categoryId: string;
  subcategoryId: string;
  stateCode: string;
  cityId: string;
  about: string;
  establishedYear: string;
  tags: string;
  contactPerson: string;
  /** The 10 digits; `+91` is added when saved. */
  contactPhone: string;
  contactEmail: string;
  website: string;
  instagram: string;
  facebook: string;
  linkedin: string;
  youtube: string;
  x: string;
  address: string;
  pincode: string;
  mapUrl: string;
  gstin: string;
  isContactPublic: boolean;
  /** One opening slot per day; a day with both times empty is closed. */
  hours: Record<Day, DayHours>;
  /** Extra slots (split shifts) the form does not edit, kept so saving doesn't drop them. */
  extraSlots: OpeningHours;
  logoMediaId: string | null;
  coverMediaId: string | null;
}

function emptyHours(): Record<Day, DayHours> {
  return Object.fromEntries(DayOfWeek.map((day) => [day, { opens: '', closes: '' }])) as Record<
    Day,
    DayHours
  >;
}

export function emptyBusinessForm(): BusinessFormValues {
  return {
    name: '',
    type: '',
    categoryId: '',
    subcategoryId: '',
    stateCode: '',
    cityId: '',
    about: '',
    establishedYear: '',
    tags: '',
    contactPerson: '',
    contactPhone: '',
    contactEmail: '',
    website: '',
    instagram: '',
    facebook: '',
    linkedin: '',
    youtube: '',
    x: '',
    address: '',
    pincode: '',
    mapUrl: '',
    gstin: '',
    isContactPublic: false,
    hours: emptyHours(),
    extraSlots: [],
    logoMediaId: null,
    coverMediaId: null,
  };
}

/** Fills the form from the owner's business (edit mode). */
export function businessToForm(business: MyBusiness): BusinessFormValues {
  const hours = emptyHours();
  const extraSlots: OpeningHours = [];
  const seen = new Set<Day>();
  for (const slot of business.openingHours) {
    if (seen.has(slot.day)) {
      extraSlots.push(slot);
    } else {
      seen.add(slot.day);
      hours[slot.day] = { opens: slot.opens, closes: slot.closes };
    }
  }
  return {
    name: business.name,
    type: business.type,
    categoryId: business.category.id,
    subcategoryId: business.subcategory?.id ?? '',
    stateCode: business.city.stateCode,
    cityId: business.city.id,
    about: business.about ?? '',
    establishedYear: business.establishedYear != null ? String(business.establishedYear) : '',
    tags: business.tags.join(', '),
    contactPerson: business.contactPerson ?? '',
    contactPhone: (business.contactPhone ?? '').replace(/^\+91/, ''),
    contactEmail: business.contactEmail ?? '',
    website: business.website ?? '',
    instagram: business.socials.instagram ?? '',
    facebook: business.socials.facebook ?? '',
    linkedin: business.socials.linkedin ?? '',
    youtube: business.socials.youtube ?? '',
    x: business.socials.x ?? '',
    address: business.address ?? '',
    pincode: business.pincode ?? '',
    mapUrl: business.mapUrl ?? '',
    gstin: business.gstin ?? '',
    isContactPublic: business.isContactPublic,
    hours,
    extraSlots,
    logoMediaId: business.logo?.id ?? null,
    coverMediaId: business.cover?.id ?? null,
  };
}

/** 10 digits become `+91…`; spaces, dashes and a leading 91 or 0 are tolerated. */
export function normalisePhone(raw: string): string {
  const digits = raw.replace(/[^\d+]/g, '');
  if (digits === '') return '';
  if (digits.startsWith('+')) return digits;
  const national = digits.replace(/^(91|0)(?=\d{10}$)/, '');
  return `+91${national}`;
}

export const DAY_NAMES: Record<Day, string> = {
  mon: 'Monday',
  tue: 'Tuesday',
  wed: 'Wednesday',
  thu: 'Thursday',
  fri: 'Friday',
  sat: 'Saturday',
  sun: 'Sunday',
};

/** "9", "9:30", "0930" and "09:30" become "09:30"; anything else is returned as typed. */
export function normaliseTime(raw: string): string {
  const text = raw.trim();
  const match = /^(\d{1,2}):?(\d{2})?$/.exec(text);
  if (!match) return text;
  return `${match[1].padStart(2, '0')}:${match[2] ?? '00'}`;
}

export type BusinessFormFailure = {
  ok: false;
  message: string;
  fieldErrors?: Record<string, string>;
};

export type BusinessFormResult<T> = { ok: true; input: T } | BusinessFormFailure;

const blank = (value: string) => value.trim() === '';

/** Empty optional text: `undefined` when creating, `null` (clear it) when updating. */
function optionalText(value: string, mode: 'create' | 'update') {
  if (blank(value)) return mode === 'update' ? null : undefined;
  return value.trim();
}

function splitTags(raw: string): string[] {
  return raw
    .split(',')
    .map((tag) => tag.trim())
    .filter((tag) => tag.length > 0);
}

function parseEstablishedYear(raw: string, mode: 'create' | 'update') {
  if (blank(raw)) return mode === 'update' ? null : undefined;
  const trimmed = raw.trim();
  if (!/^\d{4}$/.test(trimmed)) return Number.NaN;
  return Number(trimmed);
}

function openingHours(values: BusinessFormValues): BusinessFormResult<OpeningHours> {
  const slots: OpeningHours = [];
  for (const day of DayOfWeek) {
    const { opens, closes } = values.hours[day];
    if (blank(opens) && blank(closes)) continue;
    if (blank(opens) || blank(closes)) {
      return {
        ok: false,
        message: `Enter both opening and closing time for ${DAY_NAMES[day]}.`,
        fieldErrors: {
          openingHours: `Enter both opening and closing time for ${DAY_NAMES[day]}.`,
        },
      };
    }
    slots.push({ day, opens: normaliseTime(opens), closes: normaliseTime(closes) });
  }
  return { ok: true, input: [...slots, ...values.extraSlots] };
}

const FIELD_LABELS: Record<string, string> = {
  name: 'Business name',
  type: 'Business type',
  categoryId: 'Category',
  subcategoryId: 'Subcategory',
  cityId: 'City',
  about: 'About',
  establishedYear: 'Established year',
  tags: 'Tags',
  contactPerson: 'Contact person',
  contactPhone: 'Contact phone',
  contactEmail: 'Email',
  website: 'Website',
  address: 'Address',
  pincode: 'PIN code',
  mapUrl: 'Map link',
  gstin: 'GSTIN',
  socials: 'Social link',
  instagram: 'Instagram',
  facebook: 'Facebook',
  linkedin: 'LinkedIn',
  youtube: 'YouTube',
  x: 'X (Twitter)',
  openingHours: 'Opening hours',
};

function issueFieldKey(path: PropertyKey[]): string {
  if (path[0] === 'socials' && typeof path[1] === 'string') {
    return path[1];
  }
  return typeof path[0] === 'string' ? path[0] : 'form';
}

function firstIssue(issue: { path: PropertyKey[]; message: string } | undefined): string {
  if (!issue) return 'Check the details and try again.';
  const key = issueFieldKey(issue.path);
  const label =
    FIELD_LABELS[key] ??
    (typeof issue.path[0] === 'string' ? FIELD_LABELS[issue.path[0]] : undefined);
  return label ? `${label}: ${issue.message}` : issue.message;
}

function collectFieldErrors(
  issues: { path: PropertyKey[]; message: string }[],
): Record<string, string> {
  const out: Record<string, string> = {};
  for (const issue of issues) {
    const key = issueFieldKey(issue.path);
    if (!out[key]) out[key] = issue.message;
  }
  return out;
}

function sharedFields(values: BusinessFormValues, mode: 'create' | 'update') {
  const socials = Object.fromEntries(
    (['instagram', 'facebook', 'linkedin', 'youtube', 'x'] as const)
      .filter((key) => !blank(values[key]))
      .map((key) => [key, values[key].trim()]),
  );
  const phone = normalisePhone(values.contactPhone);
  const parsedTags = splitTags(values.tags);
  const year = parseEstablishedYear(values.establishedYear, mode);

  return {
    name: values.name.trim(),
    type: values.type === '' ? undefined : values.type,
    categoryId: blank(values.categoryId) ? undefined : values.categoryId,
    subcategoryId: blank(values.subcategoryId)
      ? mode === 'update'
        ? null
        : undefined
      : values.subcategoryId,
    cityId: blank(values.cityId) ? undefined : values.cityId,
    about: optionalText(values.about, mode),
    establishedYear: year,
    ...(mode === 'update'
      ? { tags: parsedTags }
      : parsedTags.length > 0
        ? { tags: parsedTags }
        : {}),
    contactPerson: optionalText(values.contactPerson, mode),
    contactPhone: phone === '' ? (mode === 'update' ? null : undefined) : phone,
    contactEmail: optionalText(values.contactEmail, mode),
    website: optionalText(values.website, mode),
    address: optionalText(values.address, mode),
    pincode: optionalText(values.pincode, mode),
    mapUrl: optionalText(values.mapUrl, mode),
    gstin: optionalText(values.gstin, mode),
    socials,
    isContactPublic: values.isContactPublic,
    logoMediaId: values.logoMediaId ?? (mode === 'update' ? null : undefined),
    coverMediaId: values.coverMediaId ?? (mode === 'update' ? null : undefined),
  };
}

function checkRequiredBasics(values: BusinessFormValues): BusinessFormFailure | null {
  if (blank(values.name)) {
    return {
      ok: false,
      message: 'Enter your business name.',
      fieldErrors: { name: 'Enter your business name.' },
    };
  }
  if (values.type === '') {
    return {
      ok: false,
      message: 'Choose a business type.',
      fieldErrors: { type: 'Choose a business type.' },
    };
  }
  if (blank(values.categoryId)) {
    return {
      ok: false,
      message: 'Choose a category.',
      fieldErrors: { categoryId: 'Choose a category.' },
    };
  }
  if (blank(values.cityId)) {
    return {
      ok: false,
      message: 'Choose your state and city.',
      fieldErrors: { cityId: 'Choose your state and city.' },
    };
  }
  return null;
}

/**
 * Validates a single onboarding step (for step-by-step Next / step-jump guards).
 * Returns `{ ok: true }` or the first error message + fieldErrors for that step.
 */
export function validateBusinessStep(
  step: BusinessStepId,
  values: BusinessFormValues,
): { ok: true } | BusinessFormFailure {
  if (step === 1) {
    const missing = checkRequiredBasics(values);
    if (missing) return missing;
    const fields = sharedFields(values, 'create');
    const step1 = createBusinessSchema
      .pick({
        name: true,
        type: true,
        categoryId: true,
        subcategoryId: true,
        cityId: true,
        about: true,
        establishedYear: true,
        tags: true,
      })
      .safeParse({
        name: fields.name,
        type: fields.type,
        categoryId: fields.categoryId,
        subcategoryId: fields.subcategoryId,
        cityId: fields.cityId,
        about: fields.about,
        establishedYear: fields.establishedYear,
        tags: fields.tags,
      });
    if (!step1.success) {
      return {
        ok: false,
        message: firstIssue(step1.error.issues[0]),
        fieldErrors: collectFieldErrors(step1.error.issues),
      };
    }
    return { ok: true };
  }

  if (step === 3) {
    const fields = sharedFields(values, 'create');
    const step3 = createBusinessSchema
      .pick({
        contactPerson: true,
        contactPhone: true,
        contactEmail: true,
        website: true,
        isContactPublic: true,
        address: true,
        pincode: true,
        mapUrl: true,
        gstin: true,
      })
      .safeParse({
        contactPerson: fields.contactPerson,
        contactPhone: fields.contactPhone,
        contactEmail: fields.contactEmail,
        website: fields.website,
        isContactPublic: fields.isContactPublic,
        address: fields.address,
        pincode: fields.pincode,
        mapUrl: fields.mapUrl,
        gstin: fields.gstin,
      });
    if (!step3.success) {
      return {
        ok: false,
        message: firstIssue(step3.error.issues[0]),
        fieldErrors: collectFieldErrors(step3.error.issues),
      };
    }
    return { ok: true };
  }

  if (step === 4) {
    const fields = sharedFields(values, 'create');
    const step4 = createBusinessSchema
      .pick({ socials: true })
      .safeParse({ socials: fields.socials });
    if (!step4.success) {
      return {
        ok: false,
        message: firstIssue(step4.error.issues[0]),
        fieldErrors: collectFieldErrors(step4.error.issues),
      };
    }
    return { ok: true };
  }

  return { ok: true };
}

/**
 * Builds the body for POST /me/business. Missing required fields are named in
 * plain words; the rest of the rules come from the shared schema.
 */
export function buildCreateBusinessInput(
  values: BusinessFormValues,
): BusinessFormResult<CreateBusinessInput> {
  const missing = checkRequiredBasics(values);
  if (missing) return missing;
  const hours = openingHours(values);
  if (!hours.ok) return hours;
  const result = createBusinessSchema.safeParse({
    ...sharedFields(values, 'create'),
    ...(hours.input.length > 0 ? { openingHours: hours.input } : {}),
  });
  return result.success
    ? { ok: true, input: result.data }
    : {
        ok: false,
        message: firstIssue(result.error.issues[0]),
        fieldErrors: collectFieldErrors(result.error.issues),
      };
}

/** Builds the body for PATCH /me/business; emptied optional fields are cleared with `null`. */
export function buildUpdateBusinessInput(
  values: BusinessFormValues,
): BusinessFormResult<UpdateBusinessInput> {
  const missing = checkRequiredBasics(values);
  if (missing) return missing;
  const hours = openingHours(values);
  if (!hours.ok) return hours;
  const result = updateBusinessSchema.safeParse({
    ...sharedFields(values, 'update'),
    openingHours: hours.input,
  });
  return result.success
    ? { ok: true, input: result.data }
    : {
        ok: false,
        message: firstIssue(result.error.issues[0]),
        fieldErrors: collectFieldErrors(result.error.issues),
      };
}
