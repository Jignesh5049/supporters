import { passwordSchema, personNameSchema, phoneSchema } from '@supporters/shared';
import type { z } from 'zod';
import type { PrismaClient } from '../../generated/prisma/client';
import { hashPassword } from '../auth/passwords';

/** The parsed value, or an error naming the field (never echoing the value). */
function parse<T extends z.ZodType>(schema: T, value: unknown, field: string): z.output<T> {
  const result = schema.safeParse(value);
  if (!result.success) {
    throw new Error(`Invalid ${field}: ${result.error.issues[0]?.message ?? 'check the value'}`);
  }
  return result.data;
}

/**
 * Creates an ordinary account without an OTP, for testers while sign-ups are closed
 * (scripts/create-user.ts). No consent is recorded, because the person has not given one.
 */
export async function createUser(
  prisma: PrismaClient,
  input: { phone: string; name: string; password: string },
): Promise<{ userId: string }> {
  const phone = parse(phoneSchema, input.phone, 'phone');
  const name = parse(personNameSchema, input.name, 'name');
  const password = parse(passwordSchema, input.password, 'password');
  if (await prisma.user.findUnique({ where: { phone }, select: { id: true } })) {
    throw new Error('An account with this phone already exists');
  }
  const user = await prisma.user.create({
    data: { phone, name, passwordHash: await hashPassword(password) },
    select: { id: true },
  });
  return { userId: user.id };
}
