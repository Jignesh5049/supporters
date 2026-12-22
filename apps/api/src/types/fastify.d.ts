import type { Redis } from 'ioredis';
import type { Env } from '../config/env';
import type { PrismaClient } from '../generated/prisma/client';
import type { SlidingWindowLimiter } from '../lib/sliding-window';
import type { AdminCategoriesService } from '../modules/admin/admin-categories.service';
import type { AdminReportsService } from '../modules/admin/admin-reports.service';
import type { AdminWithdrawalsService } from '../modules/admin/admin-withdrawals.service';
import type { RazorpayxWebhookService } from '../modules/payouts/razorpayx-webhook.service';
import type { AdminUsersService } from '../modules/admin/admin-users.service';
import type { AdminVerificationsService } from '../modules/admin/admin-verifications.service';
import type { AuditLogService } from '../modules/admin/audit.service';
import type { AuthService } from '../modules/auth/auth.service';
import type { BlocksService } from '../modules/blocks/blocks.service';
import type { ChatService } from '../modules/chat/chat.service';
import type { EnquiriesService } from '../modules/enquiries/enquiries.service';
import type { BusinessesService } from '../modules/businesses/businesses.service';
import type { CategoriesService } from '../modules/categories/categories.service';
import type { CommentsService } from '../modules/comments/comments.service';
import type { FeedService } from '../modules/feed/feed.service';
import type { AnalyticsService } from '../modules/analytics/analytics.service';
import type { FollowsService } from '../modules/follows/follows.service';
import type { NotificationsService } from '../modules/notifications/notifications.service';
import type { PushDevicesService } from '../modules/notifications/push-devices.service';
import type { InvoicesService } from '../modules/payments/invoices.service';
import type { PaymentsProcessor } from '../modules/payments/payments.processor';
import type { PremiumService } from '../modules/payments/premium.service';
import type { PaymentsProvider } from '../modules/payments/provider';
import type { WebhookService } from '../modules/payments/webhook.service';
import type { PlacesService } from '../modules/places/places.service';
import type { PostsService } from '../modules/posts/posts.service';
import type { ProductsService } from '../modules/products/products.service';
import type { PayoutAccountService } from '../modules/payouts/payout-account.service';
import type { WithdrawalsService } from '../modules/payouts/withdrawals.service';
import type { ReferralsService } from '../modules/referrals/referrals.service';
import type { WalletService } from '../modules/wallet/wallet.service';
import type { ReportsService } from '../modules/reports/reports.service';
import type { RequirementsService } from '../modules/requirements/requirements.service';
import type { ReviewsService } from '../modules/reviews/reviews.service';
import type { SavesService } from '../modules/saves/saves.service';
import type { ServicesService } from '../modules/services/services.service';
import type { UploadsService } from '../modules/uploads/uploads.service';
import type { SessionService } from '../modules/auth/session.service';
import type { DiscoverService } from '../modules/discover/discover.service';
import type { SearchService } from '../modules/search/search.service';
import type { AccountService } from '../modules/account/account.service';
import type { UsersService } from '../modules/users/users.service';
import type { VerificationService } from '../modules/verification/verification.service';
import type { AccessClaims, AuthContext } from '../plugins/auth';

declare module 'fastify' {
  interface FastifyInstance {
    env: Env;
    prisma: PrismaClient;
    valkey: Redis;
    limiter: SlidingWindowLimiter;
    accessTokens: {
      sign(
        claims: Pick<AccessClaims, 'sub' | 'sid' | 'role'>,
        options?: { expiresInSec?: number; mfa?: boolean },
      ): string;
      verify(token: string): AccessClaims | null;
    };
    services: {
      auth: AuthService;
      sessions: SessionService;
      users: UsersService;
      account: AccountService;
      categories: CategoriesService;
      places: PlacesService;
      businesses: BusinessesService;
      products: ProductsService;
      services: ServicesService;
      uploads: UploadsService;
      posts: PostsService;
      comments: CommentsService;
      saves: SavesService;
      follows: FollowsService;
      feed: FeedService;
      analytics: AnalyticsService;
      blocks: BlocksService;
      chat: ChatService;
      enquiries: EnquiriesService;
      notifications: NotificationsService;
      pushDevices: PushDevicesService;
      verification: VerificationService;
      reports: ReportsService;
      admin: {
        users: AdminUsersService;
        auditLogs: AuditLogService;
        verifications: AdminVerificationsService;
        reports: AdminReportsService;
        categories: AdminCategoriesService;
        withdrawals: AdminWithdrawalsService;
      };
      search: SearchService;
      discover: DiscoverService;
      requirements: RequirementsService;
      reviews: ReviewsService;
      premium: PremiumService;
      invoices: InvoicesService;
      webhooks: WebhookService;
      payments: { provider: PaymentsProvider | null; processor: PaymentsProcessor };
      referrals: ReferralsService;
      wallet: WalletService;
      payoutAccounts: PayoutAccountService;
      withdrawals: WithdrawalsService;
      razorpayxWebhooks: RazorpayxWebhookService;
    };
  }

  interface FastifyRequest {
    /** Set by the auth hook when a valid, unrevoked access token is present. */
    auth: AuthContext | null;
    /** Signature- and expiry-checked claims (no revocation check), memoized per request. */
    accessClaims(): AccessClaims | null;
  }

  interface FastifyContextConfig {
    /**
     * `user`: reject guests with 401 before the body is parsed. `admin`: an admin
     * session that passed TOTP, or 404 (set on every `/v1/admin/*` route).
     */
    auth?: 'user' | 'admin';
    /** The admin sign-in route, the one admin route open to guests. */
    isAdminSignIn?: boolean;
  }
}
