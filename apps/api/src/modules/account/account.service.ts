import {
  ACCOUNT_DATA,
  type DataExport,
  type DeleteAccountInput,
  type DeleteAccountResponse,
  DeletionBlocker,
  type DeletionPreview,
  WALLET,
} from '@supporters/shared';
import type { Prisma, PrismaClient } from '../../generated/prisma/client';
import {
  AppError,
  ErrorCode,
  invalidField,
  isUniqueViolation,
  rateLimited,
} from '../../lib/errors';
import type { SlidingWindowLimiter } from '../../lib/sliding-window';
import { writeAudit } from '../admin/audit.service';
import type { OtpService } from '../auth/otp.service';
import { verifyPassword } from '../auth/passwords';
import type { ClientMeta, SessionService } from '../auth/session.service';
import type { ObjectStorage } from '../uploads/storage';
import { lockWallet } from '../wallet/wallet.ledger';

const DAY_MS = 24 * 60 * 60 * 1000;
/** Wrong passwords on the deletion form, per account. */
const REAUTH_FAILURES = { max: 5, windowSec: 3_600 } as const;
/** Outbox type of "build this export"; the relay sends it to the `account` queue. */
export const ACCOUNT_EXPORT_EVENT = 'account.export';

const DELETE_ACTOR_ACTION = {
  requested: 'account.delete_requested',
  cancelled: 'account.delete_cancelled',
} as const;

const toSchedule = (row: { createdAt: Date; scheduledFor: Date }) => ({
  requestedAt: row.createdAt.toISOString(),
  scheduledFor: row.scheduledFor.toISOString(),
});

/**
 * Account deletion (request, cancel) and data export (request, status), the DPDP Act rights
 * (backend spec, Security: Data protection). The erasure itself is `AccountErasure`, run by the
 * worker once the cooling-off period ends.
 */
export class AccountService {
  constructor(
    private readonly prisma: PrismaClient,
    private readonly otp: OtpService,
    private readonly sessions: SessionService,
    private readonly limiter: SlidingWindowLimiter,
    private readonly storage: ObjectStorage,
    private readonly now: () => Date = () => new Date(),
  ) {}

  /** What a deletion would do right now, and what stands in the way. */
  async preview(userId: string): Promise<DeletionPreview> {
    const pending = await this.prisma.accountDeletion.findFirst({
      where: { userId, status: 'pending' },
    });
    const { blockers, forfeitPaise } = await this.assess(this.prisma, userId);
    return {
      graceDays: ACCOUNT_DATA.deletionGraceDays,
      pending: pending ? toSchedule(pending) : null,
      blockers,
      forfeit: { amountPaise: Number(forfeitPaise), currency: 'INR' },
    };
  }

  /** Texts the re-authentication code for a deletion. */
  async sendDeletionOtp(userId: string, meta: ClientMeta) {
    const user = await this.prisma.user.findUnique({
      where: { id: userId },
      select: { phone: true, status: true },
    });
    if (!user || user.status !== 'active') throw notFound();
    await this.otp.checkSendLimits(user.phone, meta.ip);
    await this.otp.issue('account_delete', user.phone);
  }

  /**
   * Schedules the deletion for the end of the cooling-off period and signs the user out
   * everywhere at once. Asking again while one is waiting changes nothing and signs out again.
   */
  async requestDeletion(
    userId: string,
    input: DeleteAccountInput,
    meta: ClientMeta,
  ): Promise<DeleteAccountResponse> {
    const user = await this.prisma.user.findUnique({ where: { id: userId } });
    if (!user || user.status !== 'active') throw notFound();
    if (user.role === 'admin') {
      throw new AppError(403, ErrorCode.Forbidden, 'Admin accounts cannot be deleted here');
    }

    await this.reauthenticate(user, input);

    const requested = await this.prisma.$transaction(async (tx) => {
      const open = await tx.accountDeletion.findFirst({
        where: { userId, status: { in: ['pending', 'processing'] } },
      });
      if (open) return open;

      // The wallet is locked, so a withdrawal cannot slip in between the check and the request.
      await lockWallet(tx, userId);
      const { blockers, forfeitPaise } = await this.assess(tx, userId);
      const unresolved = blockers.filter(
        (blocker) =>
          blocker !== DeletionBlocker.ForfeitUnconfirmed || input.acknowledgeForfeit !== true,
      );
      if (unresolved.length > 0) throw blocked(unresolved);

      const created = await tx.accountDeletion.create({
        data: {
          userId,
          scheduledFor: new Date(this.now().getTime() + ACCOUNT_DATA.deletionGraceDays * DAY_MS),
          forfeitPaise,
        },
      });
      // Nothing is pushed to a deleted account's devices from now on.
      await tx.pushToken.deleteMany({ where: { userId } });
      await tx.webPushSubscription.deleteMany({ where: { userId } });
      await tx.device.deleteMany({ where: { userId } });
      await writeAudit(tx, actorOf(userId, meta), {
        action: DELETE_ACTOR_ACTION.requested,
        targetType: 'user',
        targetId: userId,
        metadata: {
          deletionId: created.id,
          scheduledFor: created.scheduledFor.toISOString(),
          forfeitPaise: Number(forfeitPaise),
          reauth: input.otp === undefined ? 'password' : 'otp',
        },
      });
      return created;
    });

    // Also on a repeat call: a session issued in between is signed out too.
    await this.sessions.revokeAllForUser(userId);
    return { ...toSchedule(requested), graceDays: ACCOUNT_DATA.deletionGraceDays };
  }

  /**
   * Called by sign-in, in its transaction: coming back during the cooling-off period cancels the
   * deletion (backend spec, Security: Data protection). Returns whether one was cancelled.
   */
  async cancelOnSignIn(tx: Prisma.TransactionClient, userId: string, meta: ClientMeta) {
    const { count } = await tx.accountDeletion.updateMany({
      where: { userId, status: 'pending' },
      data: { status: 'cancelled', cancelledAt: this.now() },
    });
    if (count === 0) return false;
    await writeAudit(tx, actorOf(userId, meta), {
      action: DELETE_ACTOR_ACTION.cancelled,
      targetType: 'user',
      targetId: userId,
    });
    return true;
  }

  /** True while the worker is erasing the account: sign-in must fail from this point on. */
  async isBeingErased(userId: string) {
    const row = await this.prisma.accountDeletion.findFirst({
      where: { userId, status: { in: ['processing', 'completed'] } },
      select: { id: true },
    });
    return row !== null;
  }

  /** Queues a JSON export of the user's data; one at a time, three a day. */
  async requestExport(userId: string, meta: ClientMeta): Promise<DataExport> {
    const open = await this.prisma.dataExport.findFirst({
      where: { userId, status: { in: ['queued', 'processing'] } },
    });
    if (open) return this.toExport(open);

    const perDay = await this.limiter.hit(
      `export:user:${userId}`,
      ACCOUNT_DATA.exportsPerDay,
      DAY_MS / 1000,
    );
    if (!perDay.allowed) throw rateLimited(Math.ceil(perDay.resetMs / 1000));

    try {
      const created = await this.prisma.$transaction(async (tx) => {
        const row = await tx.dataExport.create({ data: { userId } });
        await tx.outboxEvent.create({
          data: { type: ACCOUNT_EXPORT_EVENT, payload: { exportId: row.id } },
        });
        await writeAudit(tx, actorOf(userId, meta), {
          action: 'account.export_requested',
          targetType: 'data_export',
          targetId: row.id,
        });
        return row;
      });
      return await this.toExport(created);
    } catch (error) {
      // A concurrent request won the "one in flight" index: return its export.
      if (!isUniqueViolation(error)) throw error;
      const winner = await this.prisma.dataExport.findFirstOrThrow({
        where: { userId, status: { in: ['queued', 'processing'] } },
      });
      return this.toExport(winner);
    }
  }

  /** The newest export, with a fresh signed link when it is ready. */
  async latestExport(userId: string): Promise<DataExport | null> {
    const row = await this.prisma.dataExport.findFirst({
      where: { userId },
      orderBy: { id: 'desc' },
    });
    return row ? this.toExport(row) : null;
  }

  private async toExport(row: {
    id: string;
    status: 'queued' | 'processing' | 'ready' | 'failed';
    objectKey: string | null;
    sizeBytes: number | null;
    expiresAt: Date | null;
    createdAt: Date;
  }): Promise<DataExport> {
    const isLive =
      row.status === 'ready' &&
      row.objectKey !== null &&
      row.expiresAt !== null &&
      row.expiresAt > this.now();
    const isExpired = row.status === 'ready' && !isLive;
    return {
      id: row.id,
      status: isExpired ? 'expired' : row.status,
      requestedAt: row.createdAt.toISOString(),
      expiresAt: isLive ? (row.expiresAt?.toISOString() ?? null) : null,
      sizeBytes: isLive ? row.sizeBytes : null,
      downloadUrl:
        isLive && row.objectKey
          ? await this.storage.presignGet(row.objectKey, ACCOUNT_DATA.exportLinkTtlSec, {
              contentType: 'application/json',
            })
          : null,
    };
  }

  /** Password or code, the same kind of proof as signing in. Wrong passwords are counted. */
  private async reauthenticate(
    user: { id: string; phone: string; passwordHash: string },
    input: DeleteAccountInput,
  ) {
    if (input.otp !== undefined) {
      // Attempts are counted per code (5), and codes are rate limited per number.
      await this.otp.verify('account_delete', user.phone, input.otp);
      return;
    }
    const key = `account-delete:fail:${user.id}`;
    const failures = await this.limiter.peek(key, REAUTH_FAILURES.max, REAUTH_FAILURES.windowSec);
    if (!failures.allowed) throw rateLimited(Math.ceil(failures.resetMs / 1000));
    if (!(await verifyPassword(user.passwordHash, input.password ?? ''))) {
      await this.limiter.hit(key, REAUTH_FAILURES.max, REAUTH_FAILURES.windowSec);
      throw invalidField('password', 'Incorrect password');
    }
  }

  /** What stands between this user and a deletion, and the balance it would give up. */
  private async assess(db: Prisma.TransactionClient | PrismaClient, userId: string) {
    const blockers: DeletionBlocker[] = [];
    const openWithdrawal = await db.withdrawal.findFirst({
      where: { userId, status: { in: ['pending', 'processing'] } },
      select: { id: true },
    });
    if (openWithdrawal) blockers.push(DeletionBlocker.OpenWithdrawal);

    const balance = (
      await db.walletLedger.aggregate({ where: { userId }, _sum: { amountPaise: true } })
    )._sum.amountPaise;
    const paise = balance ?? 0n;
    let forfeitPaise = 0n;
    if (paise >= BigInt(WALLET.minWithdrawalPaise)) blockers.push(DeletionBlocker.WalletBalance);
    else if (paise > 0n) {
      forfeitPaise = paise;
      blockers.push(DeletionBlocker.ForfeitUnconfirmed);
    }

    // Premium that would charge again: the user ends it first (auto-renew off keeps the paid
    // period, which is then given up with the account).
    const renewing = await db.subscription.findFirst({
      where: {
        createdByUserId: userId,
        status: { in: ['active', 'past_due'] },
        cancelAtPeriodEnd: false,
      },
      select: { id: true },
    });
    if (renewing) blockers.push(DeletionBlocker.PremiumRenewing);
    return { blockers, forfeitPaise };
  }
}

const notFound = () => new AppError(404, ErrorCode.NotFound, 'Not found');

const actorOf = (userId: string, meta: ClientMeta) => ({
  userId,
  ip: meta.ip,
  userAgent: meta.userAgent?.slice(0, 512) ?? null,
});

function blocked(blockers: DeletionBlocker[]) {
  return new AppError(409, ErrorCode.AccountDeletionBlocked, 'Account cannot be deleted yet', {
    detail: 'Resolve the items listed, then try again.',
    errors: blockers.map((blocker) => ({ path: blocker, message: BLOCKER_MESSAGES[blocker] })),
  });
}

const BLOCKER_MESSAGES: Record<DeletionBlocker, string> = {
  [DeletionBlocker.OpenWithdrawal]: 'A withdrawal is still being processed.',
  [DeletionBlocker.WalletBalance]: 'Withdraw your wallet balance first.',
  [DeletionBlocker.PremiumRenewing]: 'Cancel Premium first so it stops renewing.',
  [DeletionBlocker.ForfeitUnconfirmed]:
    'Your wallet balance will be forfeited. Confirm to continue.',
};
