import { type PaymentChannel } from '@prisma/client';
import { prisma } from '../../config/prisma.js';
import { BadRequestError, NotFoundError } from '../../core/errors.js';
import { authService } from '../auth/auth.service.js';
import { settingsService } from '../../services/settings.service.js';

/** Returns [cooldownMs, cooldownDays]. 0ms = feature disabled. */
async function getCooldown(): Promise<{ ms: number; days: number }> {
  const enabled = await settingsService.get('withdraw_account_wait_enabled');
  if (enabled === 'false') return { ms: 0, days: 0 };
  const days = await settingsService.getNumber('withdraw_account_wait_days');
  const d = Math.max(1, days);
  return { ms: d * 86_400_000, days: d };
}

export const withdrawalAccountService = {
  /** All saved payout accounts for a user + when they can next be edited. */
  async list(userId: string) {
    const [accounts, user, cooldown] = await Promise.all([
      prisma.withdrawalAccount.findMany({ where: { userId }, orderBy: { channel: 'asc' } }),
      prisma.user.findUniqueOrThrow({
        where: { id: userId },
        select: { withdrawalInfoUpdatedAt: true },
      }),
      getCooldown(),
    ]);
    const last = user.withdrawalInfoUpdatedAt?.getTime() ?? 0;
    const nextEditableAt = cooldown.ms > 0 && last ? new Date(last + cooldown.ms) : null;
    return {
      accounts: accounts.map((a) => ({
        id: a.id,
        channel: a.channel,
        accountValue: a.accountValue,
        accountName: a.accountName,
        updatedAt: a.updatedAt,
      })),
      cooldownDays: cooldown.days,
      canEdit: !nextEditableAt || nextEditableAt.getTime() <= Date.now(),
      nextEditableAt,
    };
  },

  /** Returns the saved account for a channel, or throws if none. */
  async requireForChannel(userId: string, channel: PaymentChannel) {
    const acct = await prisma.withdrawalAccount.findUnique({
      where: { userId_channel: { userId, channel } },
    });
    if (!acct) {
      throw new BadRequestError(
        'Save a withdrawal account for this method in your profile first',
        'NO_WITHDRAWAL_ACCOUNT',
      );
    }
    return acct;
  },

  /**
   * Upserts a saved account. Enforces the 3-day edit cooldown across all of a
   * user's withdrawal accounts (anchored by User.withdrawalInfoUpdatedAt).
   */
  async upsert(
    userId: string,
    input: { channel: PaymentChannel; accountValue: string; accountName?: string; withdrawalPassword: string },
  ) {
    // Saving a payout account requires the withdrawal password (anti-fraud).
    await authService.verifyWithdrawalPassword(userId, input.withdrawalPassword);

    const [user, cooldown, superAdmin] = await Promise.all([
      prisma.user.findUniqueOrThrow({
        where: { id: userId },
        select: { withdrawalInfoUpdatedAt: true },
      }),
      getCooldown(),
      authService.isSuperAdmin(userId),
    ]);
    const last = user.withdrawalInfoUpdatedAt?.getTime() ?? 0;
    // SUPER_ADMIN testing bypass OR cooldown disabled: skip wait check.
    if (!superAdmin && cooldown.ms > 0 && last && Date.now() - last < cooldown.ms) {
      const next = new Date(last + cooldown.ms);
      throw new BadRequestError(
        `Withdrawal info can be changed once every ${cooldown.days} days. Try again after ${next.toISOString()}`,
        'WITHDRAWAL_INFO_COOLDOWN',
        { nextEditableAt: next },
      );
    }

    await prisma.$transaction([
      prisma.withdrawalAccount.upsert({
        where: { userId_channel: { userId, channel: input.channel } },
        update: { accountValue: input.accountValue, accountName: input.accountName },
        create: {
          userId,
          channel: input.channel,
          accountValue: input.accountValue,
          accountName: input.accountName,
        },
      }),
      prisma.user.update({ where: { id: userId }, data: { withdrawalInfoUpdatedAt: new Date() } }),
    ]);
    return this.list(userId);
  },

  async remove(userId: string, channel: PaymentChannel) {
    const acct = await prisma.withdrawalAccount.findUnique({
      where: { userId_channel: { userId, channel } },
    });
    if (!acct) throw new NotFoundError('Account not found');
    await prisma.withdrawalAccount.delete({ where: { id: acct.id } });
    return this.list(userId);
  },
};
