import type {
  InterestsResponse,
  Me,
  UpdateInterestsInput,
  UpdateMeInput,
} from '@supporters/shared';
import type { PrismaClient, User } from '../../generated/prisma/client';
import { invalidField } from '../../lib/errors';

export const toMe = (user: User): Me => ({
  id: user.id,
  name: user.name,
  phone: user.phone,
  email: user.email,
  emailVerified: user.emailVerifiedAt !== null,
  dateOfBirth: user.dateOfBirth ? user.dateOfBirth.toISOString().slice(0, 10) : null,
  role: user.role,
  cityId: user.cityId,
  createdAt: user.createdAt.toISOString(),
});

export class UsersService {
  constructor(private readonly prisma: PrismaClient) {}

  /** The signed-in user, or null if the account is gone or no longer active. */
  async getMe(userId: string): Promise<Me | null> {
    const user = await this.prisma.user.findUnique({ where: { id: userId } });
    return user && user.status === 'active' ? toMe(user) : null;
  }

  /**
   * Changes the name and/or city. Email and phone are not editable here: a new email needs a
   * verification flow that doesn't exist yet. Null if the account is gone.
   */
  async updateMe(userId: string, input: UpdateMeInput): Promise<Me | null> {
    if (input.cityId) {
      const city = await this.prisma.city.findUnique({
        where: { id: input.cityId },
        select: { id: true },
      });
      if (!city) throw invalidField('cityId', 'Unknown city');
    }
    const { count } = await this.prisma.user.updateMany({
      where: { id: userId, status: 'active' },
      data: {
        ...(input.name !== undefined ? { name: input.name } : {}),
        ...(input.cityId !== undefined ? { cityId: input.cityId } : {}),
        ...(input.dateOfBirth !== undefined
          ? {
              dateOfBirth: input.dateOfBirth
                ? new Date(`${input.dateOfBirth}T00:00:00.000Z`)
                : null,
            }
          : {}),
      },
    });
    return count === 1 ? this.getMe(userId) : null;
  }

  async getInterests(userId: string): Promise<InterestsResponse> {
    const rows = await this.prisma.userInterest.findMany({
      where: { userId },
      orderBy: { createdAt: 'asc' },
      select: { categoryId: true },
    });
    return { categoryIds: rows.map((row) => row.categoryId) };
  }

  /** Replaces the user's onboarding interests. Only active top-level categories count. */
  async setInterests(userId: string, input: UpdateInterestsInput): Promise<InterestsResponse> {
    const known = await this.prisma.category.findMany({
      where: { id: { in: input.categoryIds }, parentId: null, isActive: true },
      select: { id: true },
    });
    if (known.length !== input.categoryIds.length) {
      throw invalidField('categoryIds', 'Unknown category');
    }
    await this.prisma.$transaction([
      this.prisma.userInterest.deleteMany({
        where: { userId, categoryId: { notIn: input.categoryIds } },
      }),
      ...input.categoryIds.map((categoryId) =>
        this.prisma.userInterest.upsert({
          where: { userId_categoryId: { userId, categoryId } },
          create: { userId, categoryId },
          update: {},
        }),
      ),
    ]);
    return this.getInterests(userId);
  }
}
