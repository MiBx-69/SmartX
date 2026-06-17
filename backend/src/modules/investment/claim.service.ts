import { prisma } from '../../config/prisma.js';
import { D, money } from '../../core/money.js';
import { BadRequestError } from '../../core/errors.js';
import { postLedger } from '../../services/ledger.service.js';

/**
 * Claimable daily-earnings workflow. Accrual creates PENDING earnings; the user
 * must claim them within 24h (claimExpiresAt) or they EXPIRE and are forfeited.
 * Balance/aggregates only move on a successful claim.
 */
export const claimService = {
  /** Marks the user's overdue PENDING earnings as EXPIRED. Returns count. */
  async expireStale(userId: string): Promise<number> {
    const res = await prisma.dailyProfit.updateMany({
      where: {
        userInvestment: { userId },
        status: 'PENDING',
        claimExpiresAt: { lt: new Date() },
      },
      data: { status: 'EXPIRED' },
    });
    return res.count;
  },

  /** Current claimable earnings (after expiring stale ones). */
  async summary(userId: string) {
    await this.expireStale(userId);
    const rows = await prisma.dailyProfit.findMany({
      where: { userInvestment: { userId }, status: 'PENDING' },
      orderBy: { claimExpiresAt: 'asc' },
      include: { userInvestment: { select: { plan: { select: { name: true } } } } },
    });
    const total = rows.reduce((s, r) => s.add(D(r.amount)), D(0));
    return {
      claimableAmount: money(total).toString(),
      count: rows.length,
      // Soonest deadline drives the countdown shown in the UI.
      nextExpiresAt: rows[0]?.claimExpiresAt ?? null,
      items: rows.map((r) => ({
        id: r.id,
        planName: r.userInvestment.plan.name,
        amount: r.amount.toString(),
        forDate: r.forDate,
        expiresAt: r.claimExpiresAt,
      })),
    };
  },

  /**
   * Claims all currently-claimable earnings: credits balance + totalEarned and
   * bumps the investment's totalProfit, atomically per row.
   */
  async claim(userId: string) {
    await this.expireStale(userId);

    return prisma.$transaction(async (db) => {
      const rows = await db.dailyProfit.findMany({
        where: { userInvestment: { userId }, status: 'PENDING' },
        select: { id: true, amount: true, userInvestmentId: true },
      });
      if (rows.length === 0) {
        throw new BadRequestError('Nothing to claim right now', 'NOTHING_TO_CLAIM');
      }

      let claimed = D(0);
      let count = 0;
      const now = new Date();
      for (const r of rows) {
        // Conditional flip → guards against a parallel double-claim.
        const flip = await db.dailyProfit.updateMany({
          where: { id: r.id, status: 'PENDING' },
          data: { status: 'CLAIMED', claimedAt: now },
        });
        if (flip.count !== 1) continue;

        await postLedger(db, {
          userId,
          amount: r.amount,
          type: 'DAILY_PROFIT',
          memo: 'Daily earnings claimed',
          aggregates: { totalEarned: r.amount },
        });
        await db.userInvestment.update({
          where: { id: r.userInvestmentId },
          data: { totalProfit: { increment: r.amount } },
        });
        claimed = claimed.add(D(r.amount));
        count += 1;
      }

      return { claimedAmount: money(claimed).toString(), count };
    });
  },
};
