import { randomUUID } from 'node:crypto';
import { ACCOUNT_DATA } from '@supporters/shared';
import type { FastifyBaseLogger } from 'fastify';
import type { PrismaClient } from '../../generated/prisma/client';
import type { ObjectStorage } from '../uploads/storage';

/** A job on the `account` queue. */
export interface AccountExportJob {
  eventId: string;
  exportId: string;
}

/** Rows per collection. A collection that hits this says so in the file's `truncated` list. */
export const EXPORT_ROWS_PER_COLLECTION = 20_000;

const hoursMs = (hours: number) => hours * 60 * 60 * 1000;

/** JSON has no BigInt and no Date: paise and timestamps are written as numbers and ISO strings. */
const replacer = (_key: string, value: unknown) =>
  typeof value === 'bigint' ? Number(value) : value;

/**
 * Builds the data export (DPDP Act: the right to access). It lists what the account holds, with
 * columns chosen by exclusion of everything secret: password and token hashes, push tokens,
 * encrypted payout destinations, provider ids and anti-abuse fingerprints never leave the
 * database. Other people appear only as ids.
 */
export class AccountExporter {
  constructor(
    private readonly prisma: PrismaClient,
    private readonly storage: ObjectStorage,
    private readonly log: FastifyBaseLogger,
    private readonly now: () => Date = () => new Date(),
  ) {}

  /**
   * Builds and stores one export. Repeats are harmless: a job that finds the export already built
   * (or claimed by another worker) does nothing. On the last failed attempt the export is marked
   * failed so the user can ask again.
   */
  async run(exportId: string, options: { isFinalAttempt?: boolean } = {}) {
    const claimed = await this.prisma.dataExport.updateMany({
      where: { id: exportId, status: { in: ['queued', 'processing'] } },
      data: { status: 'processing' },
    });
    if (claimed.count === 0) return 'skipped' as const;
    const row = await this.prisma.dataExport.findUniqueOrThrow({ where: { id: exportId } });
    try {
      const { body, truncated } = await this.build(row.userId);
      const file = Buffer.from(JSON.stringify({ ...body, truncated }, replacer, 2), 'utf8');
      const objectKey = `exports/${row.userId}/${randomUUID()}.json`;
      await this.storage.put(objectKey, file, { contentType: 'application/json' });
      await this.prisma.dataExport.update({
        where: { id: exportId },
        data: {
          status: 'ready',
          objectKey,
          sizeBytes: file.length,
          expiresAt: new Date(this.now().getTime() + hoursMs(ACCOUNT_DATA.exportRetentionHours)),
        },
      });
      return 'ready' as const;
    } catch (error) {
      this.log.error({ err: error, exportId }, 'data export failed');
      if (options.isFinalAttempt) {
        await this.prisma.dataExport.update({
          where: { id: exportId },
          data: { status: 'failed', failureReason: 'build_failed' },
        });
        return 'failed' as const;
      }
      throw error;
    }
  }

  /** Deletes the files of exports past their retention. Part of the hourly job. */
  async purgeExpired(now = this.now()) {
    const expired = await this.prisma.dataExport.findMany({
      where: { objectKey: { not: null }, expiresAt: { lte: now } },
      select: { id: true, objectKey: true },
      take: 500,
    });
    for (const { id, objectKey } of expired) {
      if (objectKey) await this.storage.delete(objectKey);
      await this.prisma.dataExport.update({ where: { id }, data: { objectKey: null } });
    }
    return expired.length;
  }

  private async build(userId: string) {
    const truncated: string[] = [];
    const take = EXPORT_ROWS_PER_COLLECTION;
    const { prisma } = this;
    /** Newest `take` rows of a collection; names it in `truncated` when there are more. */
    const list = async <T>(name: string, find: (take: number) => Promise<T[]>) => {
      const rows = await find(take + 1);
      if (rows.length > take) {
        truncated.push(name);
        rows.length = take;
      }
      return rows;
    };
    const mine = { userId };
    const newest = { orderBy: { id: 'desc' as const } };

    const user = await prisma.user.findUniqueOrThrow({
      where: { id: userId },
      omit: { passwordHash: true, totpSecret: true },
    });
    const business = await prisma.business.findUnique({ where: { ownerUserId: userId } });
    const businessId = business?.id;
    const ownBusiness = { businessId: businessId ?? '00000000-0000-0000-0000-000000000000' };

    const body = {
      exportedAt: this.now().toISOString(),
      format: 1,
      account: {
        ...user,
        dateOfBirth: user.dateOfBirth ? user.dateOfBirth.toISOString().slice(0, 10) : null,
      },
      consents: await prisma.consent.findMany({ where: mine }),
      interests: await prisma.userInterest.findMany({ where: mine }),
      signIns: await list('signIns', (n) =>
        prisma.session.findMany({
          where: mine,
          omit: { refreshTokenHash: true, previousTokenHash: true },
          take: n,
          ...newest,
        }),
      ),
      devices: await prisma.device.findMany({ where: mine }),
      pushRegistrations: {
        expoDevices: await prisma.pushToken.findMany({
          where: mine,
          select: { platform: true, createdAt: true, lastUsedAt: true },
        }),
        browsers: await prisma.webPushSubscription.findMany({
          where: mine,
          select: { createdAt: true, lastUsedAt: true },
        }),
      },
      business: business && {
        profile: business,
        products: await list('business.products', (n) =>
          prisma.product.findMany({ where: ownBusiness, take: n, ...newest }),
        ),
        services: await list('business.services', (n) =>
          prisma.service.findMany({ where: ownBusiness, take: n, ...newest }),
        ),
        posts: await list('business.posts', (n) =>
          prisma.post.findMany({ where: ownBusiness, take: n, ...newest }),
        ),
        reviewsReceived: await list('business.reviewsReceived', (n) =>
          prisma.review.findMany({ where: ownBusiness, take: n, ...newest }),
        ),
        verifications: await prisma.businessVerification.findMany({
          where: ownBusiness,
          include: {
            // Document names and types only: the files are private and not part of the export.
            documents: { select: { id: true, kind: true, createdAt: true } },
          },
        }),
        followers: await list('business.followers', (n) =>
          prisma.follow.findMany({
            where: ownBusiness,
            select: { userId: true, createdAt: true },
            take: n,
            ...newest,
          }),
        ),
        quotesSent: await list('business.quotesSent', (n) =>
          prisma.requirementQuote.findMany({ where: ownBusiness, take: n, ...newest }),
        ),
        enquiriesReceived: await list('business.enquiriesReceived', (n) =>
          prisma.enquiry.findMany({ where: ownBusiness, take: n, ...newest }),
        ),
      },
      activity: {
        comments: await list('comments', (n) =>
          prisma.comment.findMany({ where: { ...mine, deletedAt: null }, take: n, ...newest }),
        ),
        likes: await list('likes', (n) =>
          prisma.like.findMany({ where: mine, take: n, ...newest }),
        ),
        saves: await list('saves', (n) =>
          prisma.save.findMany({ where: mine, take: n, ...newest }),
        ),
        follows: await list('follows', (n) =>
          prisma.follow.findMany({ where: mine, take: n, ...newest }),
        ),
        reviews: await list('reviews', (n) =>
          prisma.review.findMany({ where: mine, take: n, ...newest }),
        ),
        enquiries: await list('enquiries', (n) =>
          prisma.enquiry.findMany({ where: mine, take: n, ...newest }),
        ),
        buyerRequirements: await list('buyerRequirements', (n) =>
          prisma.buyerRequirement.findMany({ where: mine, take: n, ...newest }),
        ),
        blocks: await prisma.block.findMany({ where: { blockerId: userId } }),
        reportsMade: await list('reportsMade', (n) =>
          prisma.report.findMany({
            where: { reporterUserId: userId },
            omit: { resolvedByUserId: true },
            take: n,
            ...newest,
          }),
        ),
      },
      messages: await list('messages', (n) =>
        prisma.message.findMany({
          where: { senderUserId: userId },
          omit: { requestHash: true },
          include: { attachments: { select: { id: true, position: true } } },
          take: n,
          ...newest,
        }),
      ),
      conversations: await list('conversations', (n) =>
        prisma.conversation.findMany({
          where: { OR: [{ userId }, { business: { ownerUserId: userId } }] },
          take: n,
          ...newest,
        }),
      ),
      uploads: await list('uploads', (n) =>
        // The storage key is an internal path; the file itself is reachable in the app.
        prisma.upload.findMany({ where: mine, omit: { key: true }, take: n, ...newest }),
      ),
      notifications: {
        preferences: await prisma.notificationPref.findMany({ where: mine }),
        inbox: await list('notifications', (n) =>
          prisma.notification.findMany({ where: mine, take: n, ...newest }),
        ),
      },
      wallet: {
        ledger: await list('wallet.ledger', (n) =>
          prisma.walletLedger.findMany({ where: mine, take: n, ...newest }),
        ),
        referralCode: await prisma.referralCode.findUnique({ where: mine }),
        referralsMade: await list('wallet.referralsMade', (n) =>
          prisma.referral.findMany({
            where: { referrerUserId: userId },
            omit: {
              referredUserId: true,
              phoneHash: true,
              signupIpHash: true,
              deviceKeyHash: true,
              attestationPassed: true,
            },
            take: n,
            ...newest,
          }),
        ),
        referredBy: await prisma.referral.findUnique({
          where: { referredUserId: userId },
          select: { referrerUserId: true, status: true, createdAt: true },
        }),
        payoutAccounts: await prisma.payoutAccount.findMany({
          where: mine,
          // Only what the app shows: never the encrypted destination or its hash.
          select: {
            id: true,
            method: true,
            holderName: true,
            maskedDestination: true,
            validationStatus: true,
            supersededAt: true,
            createdAt: true,
          },
        }),
        withdrawals: await list('wallet.withdrawals', (n) =>
          prisma.withdrawal.findMany({
            where: mine,
            omit: {
              idempotencyKey: true,
              payoutIdempotencyKey: true,
              providerPayoutId: true,
              reviewedByUserId: true,
            },
            take: n,
            ...newest,
          }),
        ),
      },
      premium: businessId
        ? {
            subscriptions: await prisma.subscription.findMany({
              where: { businessId },
              omit: { providerSubscriptionId: true, idempotencyKey: true, requestHash: true },
            }),
            payments: await prisma.payment.findMany({
              where: { businessId },
              omit: {
                providerPaymentId: true,
                providerRefundId: true,
                refundedByAdminId: true,
              },
            }),
            invoices: await prisma.invoice.findMany({
              where: { businessId },
              omit: { pdfKey: true },
            }),
          }
        : null,
    };
    return { body, truncated };
  }
}
