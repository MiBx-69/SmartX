import { type ExpiryUnit } from '@prisma/client';
import { prisma } from '../../config/prisma.js';
import { money } from '../../core/money.js';
import { postLedger } from '../../services/ledger.service.js';
import { notifyUser } from '../notification/notification.service.js';
import { NotFoundError } from '../../core/errors.js';

function durationToDays(unit: ExpiryUnit, value: number): number {
  if (unit === 'MONTHS') return value * 30;
  if (unit === 'YEARS') return value * 365;
  return value;
}

export const adminService = {
  /** Manually credit/debit a user's balance with an audit-friendly ledger entry. */
  async adjustBalance(
    adminId: string,
    userId: string,
    amount: number,
    direction: 'add' | 'subtract',
    reason?: string,
  ) {
    const value = money(amount);
    const type = direction === 'add' ? 'ADMIN_CREDIT' : 'ADMIN_DEBIT';
    const signed = direction === 'add' ? value : value.negated();

    await prisma.$transaction(async (db) => {
      const tx = await db.transaction.create({
        data: {
          userId,
          type,
          status: 'COMPLETED',
          channel: 'INTERNAL',
          amount: value,
          approvedById: adminId,
          approvedAt: new Date(),
          adminNotes: reason,
        },
      });
      await postLedger(db, {
        userId,
        amount: signed,
        type,
        transactionId: tx.id,
        memo: reason ?? 'Admin balance adjustment',
      });
    });

    await notifyUser(
      userId,
      direction === 'add' ? 'Balance credited' : 'Balance adjusted',
      `Admin ${direction === 'add' ? 'added' : 'deducted'} ৳ ${value.toString()}.${reason ? ` (${reason})` : ''}`,
      direction === 'add' ? 'SUCCESS' : 'WARNING',
    );
  },

  /** Bans or reinstates a user; banning also revokes their refresh tokens. */
  async setBanned(userId: string, banned: boolean) {
    const user = await prisma.user.findUnique({ where: { id: userId } });
    if (!user) throw new NotFoundError('User not found');
    await prisma.$transaction([
      prisma.user.update({
        where: { id: userId },
        data: { status: banned ? 'BANNED' : 'ACTIVE' },
      }),
      ...(banned
        ? [prisma.refreshToken.updateMany({ where: { userId }, data: { revoked: true } })]
        : []),
    ]);
  },

  async createPlan(input: {
    name: string;
    price: number;
    dailyProfit: number;
    expiryUnit: ExpiryUnit;
    expiryValue: number;
    description?: string;
    position?: number;
    totalPurchaseLimit?: number | null;
    perUserLimit?: number | null;
  }) {
    return prisma.investmentPlan.create({
      data: {
        name: input.name,
        price: money(input.price),
        dailyProfit: money(input.dailyProfit),
        expiryUnit: input.expiryUnit,
        expiryValue: input.expiryValue,
        durationDays: durationToDays(input.expiryUnit, input.expiryValue),
        description: input.description,
        position: input.position ?? 0,
        totalPurchaseLimit: input.totalPurchaseLimit ?? null,
        perUserLimit: input.perUserLimit ?? null,
      },
    });
  },

  async updatePlan(
    id: string,
    input: Partial<{
      name: string;
      price: number;
      dailyProfit: number;
      expiryUnit: ExpiryUnit;
      expiryValue: number;
      description: string;
      isActive: boolean;
      position: number;
      totalPurchaseLimit: number | null;
      perUserLimit: number | null;
    }>,
  ) {
    const existing = await prisma.investmentPlan.findUnique({ where: { id } });
    if (!existing) throw new NotFoundError('Plan not found');

    const expiryUnit = input.expiryUnit ?? existing.expiryUnit;
    const expiryValue = input.expiryValue ?? existing.expiryValue;

    return prisma.investmentPlan.update({
      where: { id },
      data: {
        name: input.name,
        price: input.price !== undefined ? money(input.price) : undefined,
        dailyProfit: input.dailyProfit !== undefined ? money(input.dailyProfit) : undefined,
        expiryUnit: input.expiryUnit,
        expiryValue: input.expiryValue,
        durationDays:
          input.expiryUnit !== undefined || input.expiryValue !== undefined
            ? durationToDays(expiryUnit, expiryValue)
            : undefined,
        description: input.description,
        isActive: input.isActive,
        position: input.position,
        totalPurchaseLimit: input.totalPurchaseLimit,
        perUserLimit: input.perUserLimit,
      },
    });
  },
};
