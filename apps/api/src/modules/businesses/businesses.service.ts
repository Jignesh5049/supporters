import { randomBytes } from 'node:crypto';
import {
  type Business,
  type BusinessSummary,
  type CreateBusinessInput,
  type MyBusiness,
  type OpeningHours,
  PLAN_LIMITS,
  REVIEW_LIMITS,
  type BusinessRating,
  type Socials,
  type UpdateBusinessInput,
  openingHoursSchema,
  socialsSchema,
} from '@supporters/shared';
import type { Prisma, PrismaClient } from '../../generated/prisma/client';
import { AppError, ErrorCode, isUniqueViolation, notFound } from '../../lib/errors';
import { type AdminActor, writeAudit } from '../admin/audit.service';
import type { CategoriesService } from '../categories/categories.service';
import { toCategoryRef } from '../categories/categories.service';
import { toCity, type PlacesService } from '../places/places.service';
import { recordSearchSync } from '../search/search.sync';
import { type MediaUrl, toMedia, type UploadsService } from '../uploads/uploads.service';

const businessInclude = {
  category: true,
  subcategory: true,
  logo: true,
  cover: true,
  city: { include: { state: true } },
} satisfies Prisma.BusinessInclude;
type BusinessRow = Prisma.BusinessGetPayload<{ include: typeof businessInclude }>;

/** What a seller card (`BusinessSummary`) needs. */
export const summaryInclude = {
  logo: true,
  city: { include: { state: true } },
} satisfies Prisma.BusinessInclude;

/** Only businesses whose owner is active, and that moderation has not hidden, are public. */
export const PUBLIC_OWNER = {
  hiddenAt: null,
  owner: { status: 'active' },
} satisfies Prisma.BusinessWhereInput;

const businessExists = () =>
  new AppError(409, ErrorCode.BusinessExists, 'You already have a business', {
    detail: 'Each account can have one business.',
  });
const slugTaken = () => new AppError(409, ErrorCode.SlugTaken, 'That link is taken');
const slugLocked = () =>
  new AppError(409, ErrorCode.SlugLocked, 'The link of a verified business cannot change');
export const businessRequired = () =>
  new AppError(403, ErrorCode.BusinessRequired, 'Create your business first');

export const isPremium = (business: { premiumUntil: Date | null }, now = new Date()) =>
  business.premiumUntil !== null && business.premiumUntil > now;

/** Published products plus services allowed for this business; null means no limit. */
export const publishedListingsLimit = (business: { premiumUntil: Date | null }) =>
  isPremium(business) ? null : PLAN_LIMITS.free.publishedListings;

/** Posts this business may publish in any 7 days; null means no limit. */
export const postsPer7DaysLimit = (business: { premiumUntil: Date | null }) =>
  isPremium(business) ? null : PLAN_LIMITS.free.postsPer7Days;

/** The stored rating as shown: no average below REVIEW_LIMITS.minForAverage reviews ("New"). */
export const toRating = (row: {
  ratingAvg: { toNumber(): number } | null;
  ratingCount: number;
}): BusinessRating => ({
  average:
    row.ratingAvg !== null && row.ratingCount >= REVIEW_LIMITS.minForAverage
      ? row.ratingAvg.toNumber()
      : null,
  count: row.ratingCount,
});

/** A URL-safe slug from the name; non-Latin names fall back to `business`. */
export function slugify(name: string): string {
  const slug = name
    .normalize('NFKD')
    .replace(/\p{M}/gu, '')
    .toLowerCase()
    .replaceAll('&', ' and ')
    .replace(/[^a-z0-9]+/g, '-')
    .slice(0, 50)
    .replace(/^-+|-+$/g, '');
  return slug.length >= 3 ? slug : 'business';
}

/** Optional fields that count towards profile completion. */
const COMPLETION_CHECKS: ((row: BusinessData) => boolean)[] = [
  (row) => row.logoUploadId !== null,
  (row) => row.coverUploadId !== null,
  (row) => Boolean(row.subcategoryId),
  (row) => Boolean(row.about),
  (row) => row.establishedYear !== null,
  (row) => Boolean(row.gstin),
  (row) => Boolean(row.contactPerson),
  (row) => Boolean(row.contactPhone ?? row.contactEmail),
  (row) => Boolean(row.address && row.pincode),
  (row) => Boolean(row.mapUrl),
  (row) => row.openingHours.length > 0,
  (row) => Boolean(row.website) || Object.keys(row.socials).length > 0,
  (row) => row.tags.length > 0,
];
const REQUIRED_FIELD_COUNT = 4; // name, type, category, city

interface BusinessData {
  subcategoryId: string | null;
  logoUploadId: string | null;
  coverUploadId: string | null;
  about: string | null;
  establishedYear: number | null;
  gstin: string | null;
  contactPerson: string | null;
  contactPhone: string | null;
  contactEmail: string | null;
  address: string | null;
  pincode: string | null;
  mapUrl: string | null;
  website: string | null;
  tags: string[];
  socials: Socials;
  openingHours: OpeningHours;
}

export const profileCompletion = (row: BusinessData) => {
  const done = REQUIRED_FIELD_COUNT + COMPLETION_CHECKS.filter((check) => check(row)).length;
  return Math.round((100 * done) / (REQUIRED_FIELD_COUNT + COMPLETION_CHECKS.length));
};

const readJson = (row: BusinessRow) => ({
  socials: socialsSchema.catch({}).parse(row.socials),
  openingHours: openingHoursSchema.catch([]).parse(row.openingHours),
});

export function toBusinessSummary(
  row: {
    id: string;
    slug: string;
    name: string;
    verificationStatus: string;
    premiumUntil: Date | null;
    logo: { id: string; key: string } | null;
    city: { id: string; name: string; state: { code: string } };
  },
  mediaUrl: MediaUrl,
): BusinessSummary {
  return {
    id: row.id,
    slug: row.slug,
    name: row.name,
    logo: toMedia(row.logo, mediaUrl),
    city: toCity(row.city),
    isVerified: row.verificationStatus === 'verified',
    isPremium: isPremium(row),
  };
}

function toPublicBusiness(row: BusinessRow, mediaUrl: MediaUrl): Business {
  const showContact = row.isContactPublic;
  return {
    ...toBusinessSummary(row, mediaUrl),
    cover: toMedia(row.cover, mediaUrl),
    type: row.type,
    category: toCategoryRef(row.category),
    subcategory: row.subcategory ? toCategoryRef(row.subcategory) : null,
    state: { id: row.city.state.id, code: row.city.state.code, name: row.city.state.name },
    gstin: row.gstin,
    about: row.about,
    establishedYear: row.establishedYear,
    tags: row.tags,
    website: row.website,
    contactPerson: row.contactPerson,
    contactPhone: showContact ? row.contactPhone : null,
    contactEmail: showContact ? row.contactEmail : null,
    address: row.address,
    pincode: row.pincode,
    mapUrl: row.mapUrl,
    ...readJson(row),
    followerCount: row.followerCount,
    rating: toRating(row),
    createdAt: row.createdAt.toISOString(),
  };
}

const CLEARABLE_FIELDS = [
  'subcategoryId',
  'gstin',
  'about',
  'establishedYear',
  'website',
  'contactPerson',
  'contactPhone',
  'contactEmail',
  'address',
  'pincode',
  'mapUrl',
] as const;

export class BusinessesService {
  constructor(
    private readonly prisma: PrismaClient,
    private readonly categories: CategoriesService,
    private readonly places: PlacesService,
    private readonly uploads: UploadsService,
  ) {}

  /** The signed-in user's business id and plan, for listing writes. */
  async requireOwned(userId: string) {
    const business = await this.prisma.business.findUnique({
      where: { ownerUserId: userId },
      select: { id: true, premiumUntil: true },
    });
    if (!business) throw businessRequired();
    return business;
  }

  async getPublic(slug: string): Promise<Business> {
    const row = await this.prisma.business.findFirst({
      where: { slug, ...PUBLIC_OWNER },
      include: businessInclude,
    });
    if (!row) throw notFound();
    return toPublicBusiness(row, this.mediaUrl);
  }

  /** The id of a public business, for its listing tabs. */
  async requirePublicId(id: string): Promise<string> {
    const row = await this.prisma.business.findFirst({
      where: { id, ...PUBLIC_OWNER },
      select: { id: true },
    });
    if (!row) throw notFound();
    return row.id;
  }

  async getMine(userId: string): Promise<MyBusiness> {
    const row = await this.prisma.business.findUnique({
      where: { ownerUserId: userId },
      include: businessInclude,
    });
    if (!row) throw notFound();
    return this.toMyBusiness(row);
  }

  async create(userId: string, input: CreateBusinessInput): Promise<MyBusiness> {
    if (await this.prisma.business.findUnique({ where: { ownerUserId: userId } })) {
      throw businessExists();
    }
    await this.categories.assertBusinessCategories(input.categoryId, input.subcategoryId ?? null);
    const city = await this.places.requireCity(input.cityId, 'body.cityId');

    const fields = {
      tags: input.tags ?? [],
      socials: input.socials ?? {},
      openingHours: input.openingHours ?? [],
      subcategoryId: input.subcategoryId ?? null,
      logoUploadId: await this.imageId(userId, input.logoMediaId, 'avatar', 'body.logoMediaId'),
      coverUploadId: await this.imageId(userId, input.coverMediaId, 'cover', 'body.coverMediaId'),
      gstin: input.gstin ?? null,
      about: input.about || null,
      establishedYear: input.establishedYear ?? null,
      website: input.website ?? null,
      contactPerson: input.contactPerson ?? null,
      contactPhone: input.contactPhone ?? null,
      contactEmail: input.contactEmail ?? null,
      address: input.address || null,
      pincode: input.pincode ?? null,
      mapUrl: input.mapUrl ?? null,
    };

    // Owner-chosen slugs must be free; generated ones get a random suffix on collision.
    const candidates = input.slug
      ? [input.slug]
      : [slugify(input.name), ...Array.from({ length: 4 }, () => this.suffixed(input.name))];
    for (const slug of candidates) {
      try {
        const row = await this.prisma.$transaction(async (tx) => {
          const created = await tx.business.create({
            data: {
              ...fields,
              ownerUserId: userId,
              slug,
              name: input.name,
              type: input.type,
              categoryId: input.categoryId,
              cityId: city.id,
              stateId: city.stateId,
              isContactPublic: input.isContactPublic ?? false,
              profileCompletion: profileCompletion(fields),
            },
            include: businessInclude,
          });
          await recordSearchSync(tx, 'business', created.id);
          return created;
        });
        return await this.toMyBusiness(row);
      } catch (error) {
        if (!isUniqueViolation(error)) throw error;
        if (await this.prisma.business.findUnique({ where: { ownerUserId: userId } })) {
          throw businessExists();
        }
      }
    }
    throw slugTaken();
  }

  async update(userId: string, input: UpdateBusinessInput): Promise<MyBusiness> {
    const current = await this.prisma.business.findUnique({
      where: { ownerUserId: userId },
      include: businessInclude,
    });
    if (!current) throw notFound();

    const data: Prisma.BusinessUncheckedUpdateInput = {};
    for (const field of CLEARABLE_FIELDS) {
      const value = input[field];
      if (value !== undefined) data[field] = value === '' ? null : value;
    }
    if (input.logoMediaId !== undefined) {
      data.logoUploadId = await this.imageId(
        userId,
        input.logoMediaId,
        'avatar',
        'body.logoMediaId',
      );
    }
    if (input.coverMediaId !== undefined) {
      data.coverUploadId = await this.imageId(
        userId,
        input.coverMediaId,
        'cover',
        'body.coverMediaId',
      );
    }
    if (input.name !== undefined) data.name = input.name;
    if (input.type !== undefined) data.type = input.type;
    if (input.tags !== undefined) data.tags = input.tags;
    if (input.socials !== undefined) data.socials = input.socials;
    if (input.openingHours !== undefined) data.openingHours = input.openingHours;
    if (input.isContactPublic !== undefined) data.isContactPublic = input.isContactPublic;

    if (input.categoryId !== undefined || input.subcategoryId !== undefined) {
      const categoryId = input.categoryId ?? current.categoryId;
      const subcategoryId =
        input.subcategoryId !== undefined ? input.subcategoryId : current.subcategoryId;
      await this.categories.assertBusinessCategories(categoryId, subcategoryId);
      data.categoryId = categoryId;
    }
    if (input.cityId !== undefined) {
      const city = await this.places.requireCity(input.cityId, 'body.cityId');
      data.cityId = city.id;
      data.stateId = city.stateId;
    }
    if (input.slug !== undefined && input.slug !== current.slug) {
      if (current.verifiedAt) throw slugLocked();
      data.slug = input.slug;
    }

    // Product spec, Verification: a new name or GSTIN drops the badge until re-verified.
    const renamed = input.name !== undefined && input.name !== current.name;
    const newGstin = input.gstin !== undefined && input.gstin !== current.gstin;
    if (current.verificationStatus === 'verified' && (renamed || newGstin)) {
      data.verificationStatus = 'none';
    }

    const merged = { ...current, ...readJson(current), ...data } as BusinessData;
    data.profileCompletion = profileCompletion(merged);

    try {
      const row = await this.prisma.$transaction(async (tx) => {
        const updated = await tx.business.update({
          where: { id: current.id },
          data,
          include: businessInclude,
        });
        await recordSearchSync(tx, 'business', updated.id);
        return updated;
      });
      return await this.toMyBusiness(row);
    } catch (error) {
      if (isUniqueViolation(error)) throw slugTaken();
      throw error;
    }
  }

  /**
   * Permanently deletes the owner's business page and its catalog, posts, enquiries,
   * followers and reviews, unless it has an active subscription or retained billing records.
   */
  async remove(userId: string, actor: AdminActor): Promise<void> {
    const business = await this.prisma.business.findUnique({
      where: { ownerUserId: userId },
      select: { id: true, name: true, slug: true },
    });
    if (!business) throw notFound();

    await this.prisma.$transaction(async (tx) => {
      await tx.$queryRaw`SELECT id FROM businesses WHERE id = ${business.id}::uuid FOR UPDATE`;

      const renewing = await tx.subscription.findFirst({
        where: {
          businessId: business.id,
          status: { in: ['active', 'past_due'] },
          cancelAtPeriodEnd: false,
        },
        select: { id: true },
      });
      if (renewing) {
        throw new AppError(
          409,
          ErrorCode.InvalidState,
          'Cancel Premium before deleting your business page',
          { detail: 'Cancel your Premium subscription first so it stops renewing.' },
        );
      }

      const [hasSubHistory, hasPayment, hasInvoice] = await Promise.all([
        tx.subscription.findFirst({
          where: { businessId: business.id, status: { not: 'created' } },
          select: { id: true },
        }),
        tx.payment.findFirst({ where: { businessId: business.id }, select: { id: true } }),
        tx.invoice.findFirst({ where: { businessId: business.id }, select: { id: true } }),
      ]);
      if (hasSubHistory || hasPayment || hasInvoice) {
        throw new AppError(
          409,
          ErrorCode.InvalidState,
          'Business pages with billing history cannot be deleted directly',
          {
            detail:
              'This business has Premium billing or GST invoice records that must be retained. Contact support or delete your account under Settings.',
          },
        );
      }

      await tx.subscription.deleteMany({
        where: { businessId: business.id, status: 'created' },
      });

      const [products, services, posts, quoted] = await Promise.all([
        tx.product.findMany({ where: { businessId: business.id }, select: { id: true } }),
        tx.service.findMany({ where: { businessId: business.id }, select: { id: true } }),
        tx.post.findMany({ where: { businessId: business.id }, select: { id: true } }),
        tx.requirementQuote.findMany({
          where: { businessId: business.id },
          select: { requirementId: true },
        }),
      ]);

      const productIds = products.map((p) => p.id);
      const serviceIds = services.map((s) => s.id);
      const postIds = posts.map((p) => p.id);
      for (const id of productIds) await recordSearchSync(tx, 'product', id);
      for (const id of serviceIds) await recordSearchSync(tx, 'service', id);
      for (const id of postIds) await recordSearchSync(tx, 'post', id);
      await recordSearchSync(tx, 'business', business.id);

      await tx.save.deleteMany({
        where: {
          OR: [
            { targetType: 'business', targetId: business.id },
            ...(productIds.length > 0
              ? [{ targetType: 'product' as const, targetId: { in: productIds } }]
              : []),
            ...(serviceIds.length > 0
              ? [{ targetType: 'service' as const, targetId: { in: serviceIds } }]
              : []),
            ...(postIds.length > 0
              ? [{ targetType: 'post' as const, targetId: { in: postIds } }]
              : []),
          ],
        },
      });

      if (quoted.length > 0) {
        const requirementIds = [...new Set(quoted.map((q) => q.requirementId))];
        await tx.requirementQuote.deleteMany({ where: { businessId: business.id } });
        await tx.$executeRaw`
          UPDATE buyer_requirements r SET quote_count = (
            SELECT count(*) FROM requirement_quotes q WHERE q.requirement_id = r.id)
          WHERE r.id = ANY(${requirementIds}::uuid[])`;
      }

      await tx.business.delete({ where: { id: business.id } });
      await writeAudit(tx, actor, {
        action: 'business.deleted',
        targetType: 'business',
        targetId: business.id,
        metadata: { name: business.name, slug: business.slug },
      });
    });
  }

  /** Seller cards of public businesses, in the order given; missing ones are left out. */
  async getSummaries(ids: string[]): Promise<BusinessSummary[]> {
    if (ids.length === 0) return [];
    const rows = await this.prisma.business.findMany({
      where: { id: { in: ids }, ...PUBLIC_OWNER },
      include: summaryInclude,
    });
    const byId = new Map(rows.map((row) => [row.id, row]));
    return ids.flatMap((id) => {
      const row = byId.get(id);
      return row ? [toBusinessSummary(row, this.mediaUrl)] : [];
    });
  }

  /** Adds `delta` to the follower count, inside the follow's transaction; returns the new count. */
  async adjustFollowerCount(tx: Prisma.TransactionClient, businessId: string, delta: number) {
    const row = await tx.business.update({
      where: { id: businessId },
      data: { followerCount: { increment: delta } },
      select: { followerCount: true },
    });
    return row.followerCount;
  }

  /** Published products and services, the count the free plan limits. */
  async countPublishedListings(
    businessId: string,
    db: Pick<PrismaClient, 'product' | 'service'> = this.prisma,
  ) {
    // Sequential: inside a transaction both counts share one connection.
    const where = { businessId, status: 'published', deletedAt: null } as const;
    const products = await db.product.count({ where });
    return products + (await db.service.count({ where }));
  }

  /** Bound so mappers can turn object keys into media URLs. */
  readonly mediaUrl: MediaUrl = (key) => this.uploads.publicUrl(key);

  /** A ready logo or cover upload of this user, or null to clear it. */
  private async imageId(
    userId: string,
    id: string | null | undefined,
    purpose: 'avatar' | 'cover',
    path: string,
  ): Promise<string | null> {
    if (!id) return null;
    const [upload] = await this.uploads.requireReady(userId, [id], purpose, path);
    return upload?.id ?? null;
  }

  private suffixed(name: string) {
    return `${slugify(name).slice(0, 44)}-${randomBytes(4).readUInt32BE().toString(36).slice(0, 5)}`;
  }

  private async toMyBusiness(row: BusinessRow): Promise<MyBusiness> {
    return {
      ...toPublicBusiness(row, this.mediaUrl),
      contactPhone: row.contactPhone,
      contactEmail: row.contactEmail,
      isContactPublic: row.isContactPublic,
      verificationStatus: row.verificationStatus,
      premiumUntil: row.premiumUntil?.toISOString() ?? null,
      profileCompletion: row.profileCompletion,
      publishedListings: await this.countPublishedListings(row.id),
      publishedListingsLimit: publishedListingsLimit(row),
      updatedAt: row.updatedAt.toISOString(),
    };
  }
}
