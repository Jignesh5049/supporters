import type { FastifyBaseLogger } from 'fastify';
import type { Prisma, PrismaClient } from '../../generated/prisma/client';
import { keyFolder, possibleKeys } from '../uploads/media-jobs';
import { recomputeRating } from '../reviews/reviews.service';
import { recordSearchSync } from '../search/search.sync';
import type { ObjectStorage } from '../uploads/storage';
import { appendEntry, balanceOf, lockWallet } from '../wallet/wallet.ledger';

/** A claimed erasure that has not finished after this long is picked up again (the worker died). */
const STALE_CLAIM_MS = 60 * 60 * 1000;
const ERASED_NAME = 'Deleted user';
const UPLOAD_DELETE_BATCH = 20;

/**
 * Finishes account deletions once the cooling-off period is over (backend spec, Security: Data
 * protection; product spec, Privacy).
 *
 * What goes: the profile, the business page with its listings, posts, reviews, followers and
 * verification papers, the user's comments, reviews, likes, saves, follows, enquiries,
 * requirements and blocks, every upload (S3 objects included), notifications, devices and
 * sessions, search documents (through the outbox), and payout destinations.
 *
 * What stays, reduced to the minimum: the `users` row (name "Deleted user", a placeholder phone,
 * no email, no date of birth) and the business row as an empty shell, because the append-only
 * wallet ledger, payments, invoices, withdrawals and audit log point at them and must be kept for
 * 8 years; and chat messages, which remain in the other person's conversation under "Deleted user".
 */
export class AccountErasure {
  constructor(
    private readonly prisma: PrismaClient,
    private readonly storage: ObjectStorage,
    private readonly log: FastifyBaseLogger,
    private readonly now: () => Date = () => new Date(),
  ) {}

  /** Erases every account whose period is over. Returns how many were finished. */
  async runDue(now = this.now()): Promise<number> {
    const due = await this.prisma.accountDeletion.findMany({
      where: {
        OR: [
          { status: 'pending', scheduledFor: { lte: now } },
          { status: 'processing', claimedAt: { lte: new Date(now.getTime() - STALE_CLAIM_MS) } },
        ],
      },
      select: { id: true },
      orderBy: { scheduledFor: 'asc' },
      take: 50,
    });
    let done = 0;
    for (const { id } of due) {
      try {
        if (await this.erase(id, now)) done += 1;
      } catch (error) {
        // Stays `processing`: the next run after the claim goes stale tries again.
        this.log.error({ err: error, deletionId: id }, 'account erasure failed');
      }
    }
    return done;
  }

  /** Erases one account. Returns false when another worker has it or the user cancelled. */
  async erase(deletionId: string, now = this.now()): Promise<boolean> {
    const claimed = await this.prisma.accountDeletion.updateMany({
      where: {
        id: deletionId,
        OR: [
          { status: 'pending', scheduledFor: { lte: now } },
          { status: 'processing', claimedAt: { lte: new Date(now.getTime() - STALE_CLAIM_MS) } },
        ],
      },
      data: { status: 'processing', claimedAt: now },
    });
    if (claimed.count === 0) return false;
    const deletion = await this.prisma.accountDeletion.findUniqueOrThrow({
      where: { id: deletionId },
    });

    await this.deleteFiles(deletion.userId);
    await this.prisma.$transaction(
      async (tx) => {
        // Lets the payout-destination trigger allow the scrub below, for this transaction only.
        await tx.$executeRaw`SELECT set_config('app.account_erasure', 'on', true)`;
        await this.eraseRows(tx, deletion.userId, deletion.id, now);
        await tx.accountDeletion.update({
          where: { id: deletion.id },
          data: { status: 'completed', completedAt: now },
        });
      },
      { timeout: 60_000 },
    );
    return true;
  }

  /** Every object the user owns in storage; deleting a missing key is not an error. */
  private async deleteFiles(userId: string) {
    const uploads = await this.prisma.upload.findMany({ where: { userId }, select: { key: true } });
    const keys = uploads.flatMap(({ key }) => [key, ...possibleKeys(keyFolder(key))]);
    const exports = await this.prisma.dataExport.findMany({
      where: { userId, objectKey: { not: null } },
      select: { objectKey: true },
    });
    for (const { objectKey } of exports) if (objectKey) keys.push(objectKey);
    for (let i = 0; i < keys.length; i += UPLOAD_DELETE_BATCH) {
      await Promise.all(
        keys.slice(i, i + UPLOAD_DELETE_BATCH).map((key) => this.storage.delete(key)),
      );
    }
  }

  private async eraseRows(
    tx: Prisma.TransactionClient,
    userId: string,
    deletionId: string,
    now: Date,
  ) {
    const user = await tx.user.findUniqueOrThrow({ where: { id: userId } });

    // Money first: the wallet is locked, so nothing posts while the balance is written off.
    await lockWallet(tx, userId);
    const balance = await balanceOf(tx, userId);
    if (balance > 0n) {
      await appendEntry(tx, {
        userId,
        type: 'forfeiture',
        amountPaise: -balance,
        entryKey: `account-deletion:${deletionId}`,
        description: 'Balance given up when the account was deleted',
      });
    }
    // Checkout that never completed must not turn into a live Premium for a deleted account.
    await tx.subscription.updateMany({
      where: { createdByUserId: userId, status: 'created' },
      data: { status: 'ended', endedReason: 'account_deleted' },
    });
    await tx.payoutAccount.updateMany({
      where: { userId },
      data: {
        holderName: ERASED_NAME,
        registeredName: null,
        destinationEnc: Buffer.alloc(0),
        destinationHash: 'erased',
        maskedDestination: '',
        supersededAt: now,
      },
    });
    // Pending referral rewards for this account would pay a wallet nobody can open.
    await tx.referral.updateMany({
      where: { referrerUserId: userId, status: 'pending' },
      data: { status: 'failed', reason: 'account_suspended', resolvedAt: now },
    });

    await this.eraseBusiness(tx, userId);
    await this.eraseActivity(tx, userId);

    await tx.otpCode.deleteMany({
      where: { target: { in: [user.phone, ...(user.email ? [user.email] : [])] } },
    });
    await tx.notification.deleteMany({ where: { userId } });
    await tx.notification.updateMany({
      where: { actorUserId: userId },
      data: { actorUserId: null },
    });
    await tx.notificationPref.deleteMany({ where: { userId } });
    await tx.pushToken.deleteMany({ where: { userId } });
    await tx.webPushSubscription.deleteMany({ where: { userId } });
    await tx.userInterest.deleteMany({ where: { userId } });
    await tx.referralCode.deleteMany({ where: { userId } });
    await tx.dataExport.deleteMany({ where: { userId } });
    await tx.session.deleteMany({ where: { userId } });
    await tx.device.deleteMany({ where: { userId } });
    // The proof that consent was given stays; where it was given from does not.
    await tx.consent.updateMany({ where: { userId }, data: { ip: null } });
    // Files: rows go with the objects removed before this transaction started.
    await tx.upload.deleteMany({ where: { userId } });

    await tx.user.update({
      where: { id: userId },
      data: {
        status: 'deleted',
        name: ERASED_NAME,
        phone: `deleted:${userId}`,
        email: null,
        emailVerifiedAt: null,
        dateOfBirth: null,
        // Not an argon2 hash, so no password can ever match it.
        passwordHash: 'erased',
        cityId: null,
        totpSecret: null,
      },
    });
    await tx.auditLog.create({
      data: {
        actorUserId: userId,
        action: 'account.deleted',
        targetType: 'user',
        targetId: userId,
        metadata: {
          deletionId,
          forfeitedPaise: Number(balance > 0n ? balance : 0n),
          actorKind: 'system',
        },
      },
    });
    this.log.info({ userId, deletionId }, 'account erased');
  }

  /** The business page goes; the row stays as an unlisted shell for invoices and chats. */
  private async eraseBusiness(tx: Prisma.TransactionClient, userId: string) {
    const business = await tx.business.findUnique({
      where: { ownerUserId: userId },
      select: { id: true },
    });
    if (!business) return;
    const businessId = business.id;
    const [products, services, posts] = await Promise.all([
      tx.product.findMany({ where: { businessId }, select: { id: true } }),
      tx.service.findMany({ where: { businessId }, select: { id: true } }),
      tx.post.findMany({ where: { businessId }, select: { id: true } }),
    ]);
    // The index drops a document whose row is gone (or whose owner is deleted).
    for (const { id } of products) await recordSearchSync(tx, 'product', id);
    for (const { id } of services) await recordSearchSync(tx, 'service', id);
    for (const { id } of posts) await recordSearchSync(tx, 'post', id);
    await recordSearchSync(tx, 'business', businessId);

    await tx.product.deleteMany({ where: { businessId } });
    await tx.service.deleteMany({ where: { businessId } });
    await tx.post.deleteMany({ where: { businessId } });
    await tx.review.deleteMany({ where: { businessId } });
    await tx.follow.deleteMany({ where: { businessId } });
    await tx.enquiry.deleteMany({ where: { businessId } });
    await tx.premiumListingHold.deleteMany({ where: { businessId } });
    await tx.businessVerification.deleteMany({ where: { businessId } });
    const quoted = await tx.requirementQuote.findMany({
      where: { businessId },
      select: { requirementId: true },
    });
    await tx.requirementQuote.deleteMany({ where: { businessId } });
    await tx.requirementMatch.deleteMany({ where: { businessId } });
    await this.recountQuotes(
      tx,
      quoted.map((quote) => quote.requirementId),
    );

    await tx.business.update({
      where: { id: businessId },
      data: {
        slug: `deleted-${businessId}`,
        name: 'Deleted business',
        logoUploadId: null,
        coverUploadId: null,
        subcategoryId: null,
        gstin: null,
        about: null,
        establishedYear: null,
        tags: [],
        website: null,
        contactPerson: null,
        contactPhone: null,
        contactEmail: null,
        isContactPublic: false,
        address: null,
        pincode: null,
        mapUrl: null,
        socials: {},
        openingHours: [],
        premiumUntil: null,
        profileCompletion: 0,
        followerCount: 0,
        ratingAvg: null,
        ratingCount: 0,
        verificationStatus: 'none',
        hiddenAt: this.now(),
      },
    });
  }

  /** What the user did on other people's pages and with other people's posts. */
  private async eraseActivity(tx: Prisma.TransactionClient, userId: string) {
    const ids = async (rows: Promise<{ postId: string }[]>) => (await rows).map((r) => r.postId);
    const likedPosts = await ids(tx.like.findMany({ where: { userId }, select: { postId: true } }));
    const commented = await ids(
      tx.comment.findMany({ where: { userId }, select: { postId: true } }),
    );
    const savedPosts = (
      await tx.save.findMany({ where: { userId, targetType: 'post' }, select: { targetId: true } })
    ).map((save) => save.targetId);
    const followed = (
      await tx.follow.findMany({ where: { userId }, select: { businessId: true } })
    ).map((follow) => follow.businessId);
    const reviewed = (
      await tx.review.findMany({ where: { userId }, select: { businessId: true } })
    ).map((review) => review.businessId);

    await tx.comment.deleteMany({ where: { userId } });
    await tx.like.deleteMany({ where: { userId } });
    await tx.save.deleteMany({ where: { userId } });
    await tx.follow.deleteMany({ where: { userId } });
    await tx.feedSeen.deleteMany({ where: { userId } });
    await tx.review.deleteMany({ where: { userId } });
    await tx.enquiry.deleteMany({ where: { userId } });
    await tx.messageHidden.deleteMany({ where: { userId } });
    await tx.block.deleteMany({ where: { OR: [{ blockerId: userId }, { blockedId: userId }] } });
    await tx.buyerRequirement.deleteMany({ where: { userId } });

    // Counters other people see are recomputed from what is left.
    await this.recountPosts(tx, [...likedPosts, ...commented, ...savedPosts]);
    const commentedPosts = [...new Set(commented)];
    if (commentedPosts.length > 0) {
      await tx.$executeRaw`
        UPDATE comments c SET reply_count = (
          SELECT count(*) FROM comments r WHERE r.parent_id = c.id AND r.deleted_at IS NULL)
        WHERE c.post_id = ANY(${commentedPosts}::uuid[])`;
    }
    if (followed.length > 0) {
      await tx.$executeRaw`
        UPDATE businesses b SET follower_count = (SELECT count(*) FROM follows f WHERE f.business_id = b.id)
        WHERE b.id = ANY(${followed}::uuid[])`;
    }
    for (const businessId of new Set(reviewed)) {
      await tx.$queryRaw`SELECT id FROM businesses WHERE id = ${businessId}::uuid FOR UPDATE`;
      await recomputeRating(tx, businessId);
    }
  }

  private async recountPosts(tx: Prisma.TransactionClient, postIds: string[]) {
    const unique = [...new Set(postIds)];
    if (unique.length === 0) return;
    await tx.$executeRaw`
      UPDATE posts p SET
        like_count = (SELECT count(*) FROM likes l WHERE l.post_id = p.id),
        comment_count = (SELECT count(*) FROM comments c WHERE c.post_id = p.id AND c.deleted_at IS NULL),
        save_count = (SELECT count(*) FROM saves s WHERE s.target_type = 'post' AND s.target_id = p.id)
      WHERE p.id = ANY(${unique}::uuid[])`;
    for (const id of unique) await recordSearchSync(tx, 'post', id);
  }

  private async recountQuotes(tx: Prisma.TransactionClient, requirementIds: string[]) {
    if (requirementIds.length === 0) return;
    await tx.$executeRaw`
      UPDATE buyer_requirements r SET quote_count = (
        SELECT count(*) FROM requirement_quotes q WHERE q.requirement_id = r.id)
      WHERE r.id = ANY(${requirementIds}::uuid[])`;
  }
}
