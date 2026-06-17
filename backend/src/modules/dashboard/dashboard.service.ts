import { prisma } from '../../config/prisma.js';
import { cache } from '../../core/cache.js';
import { env } from '../../config/env.js';

export const dashboardService = {
  /**
   * Public platform aggregates for the home screen (huge numbers + uptime).
   * Cached 30s — these are read on every home-screen load.
   */
  async platformStats() {
    const cached = await cache.get<Record<string, unknown>>('dash:platform');
    if (cached) return cached;

    const [userCount, agg, activeInvestments] = await Promise.all([
      prisma.user.count({ where: { role: { name: 'USER' } } }),
      prisma.user.aggregate({ _sum: { totalEarned: true, totalDeposited: true } }),
      prisma.userInvestment.count({ where: { status: 'ACTIVE' } }),
    ]);

    const stats = {
      totalUsers: userCount,
      totalEarning: (agg._sum.totalEarned ?? 0).toString(),
      totalDeposit: (agg._sum.totalDeposited ?? 0).toString(),
      activeInvestments,
      launchDate: env.PLATFORM_LAUNCH_DATE,
      currency: env.CURRENCY,
    };
    await cache.set('dash:platform', stats, 30);
    return stats;
  },

  /** Per-user financial summary for the profile/dashboard header. */
  async userSummary(userId: string) {
    const [user, activeCount, unread] = await Promise.all([
      prisma.user.findUniqueOrThrow({
        where: { id: userId },
        select: {
          balance: true,
          totalInvested: true,
          totalEarned: true,
          totalWithdrawn: true,
          totalDeposited: true,
          referralCode: true,
          displayName: true,
          spinCredits: true,
          activatedAt: true,
        },
      }),
      prisma.userInvestment.count({ where: { userId, status: 'ACTIVE' } }),
      prisma.notificationRecipient.count({ where: { userId, readAt: null } }),
    ]);

    return {
      displayName: user.displayName,
      referralCode: user.referralCode,
      balance: user.balance.toString(),
      totalInvested: user.totalInvested.toString(),
      totalEarned: user.totalEarned.toString(),
      totalWithdrawn: user.totalWithdrawn.toString(),
      totalDeposited: user.totalDeposited.toString(),
      activeInvestments: activeCount,
      unreadNotifications: unread,
      spinCredits: user.spinCredits,
      isActivated: user.activatedAt !== null,
    };
  },
};
