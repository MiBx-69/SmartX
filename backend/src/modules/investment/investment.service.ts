import { prisma } from '../../config/prisma.js';
import { money } from '../../core/money.js';
import { BadRequestError, NotFoundError } from '../../core/errors.js';
import { postLedger } from '../../services/ledger.service.js';
import { referralService } from '../referral/referral.service.js';
import { schedulePlanBoost } from '../../services/plan-boost.service.js';

function publicPlan(p: {
  id: string;
  name: string;
  price: { toString(): string };
  dailyProfit: { toString(): string };
  expiryUnit: string;
  expiryValue: number;
  durationDays: number;
  description: string | null;
  position: number;
  totalPurchaseLimit: number | null;
  perUserLimit: number | null;
  boostCount: number;
  _count: { investments: number };
}) {
  const dailyProfitNum = Number(p.dailyProfit.toString());
  const totalProfit = money(dailyProfitNum * p.durationDays).toString();
  return {
    id: p.id,
    name: p.name,
    price: p.price.toString(),
    dailyProfit: p.dailyProfit.toString(),
    totalProfit,
    expiryUnit: p.expiryUnit,
    expiryValue: p.expiryValue,
    durationDays: p.durationDays,
    description: p.description,
    position: p.position,
    totalPurchaseLimit: p.totalPurchaseLimit,
    perUserLimit: p.perUserLimit,
    // Real purchases + social-proof boost count shown together
    purchaseCount: p._count.investments + p.boostCount,
  };
}

export const investmentService = {
  /** All active plans, ordered for display, with purchase counts. */
  async listPlans() {
    const plans = await prisma.investmentPlan.findMany({
      where: { isActive: true },
      orderBy: { price: 'asc' },
      include: {
        _count: {
          select: {
            investments: { where: { status: { in: ['ACTIVE', 'COMPLETED'] } } },
          },
        },
      },
    });
    return plans.map(publicPlan);
  },

  /** Current user's investments with enriched stats. */
  async myInvestments(userId: string) {
    const todayStart = new Date();
    todayStart.setHours(0, 0, 0, 0);
    const tomorrowStart = new Date(todayStart.getTime() + 86_400_000);

    const rows = await prisma.userInvestment.findMany({
      where: { userId },
      orderBy: { createdAt: 'desc' },
      include: {
        plan: { select: { name: true, durationDays: true } },
        dailyProfits: {
          where: {
            forDate: { gte: todayStart, lt: tomorrowStart },
            status: { in: ['PENDING', 'CLAIMED'] },
          },
          select: { amount: true },
        },
      },
    });

    return rows.map((r) => {
      const todayEarned = r.dailyProfits
        .reduce((sum, p) => sum + Number(p.amount.toString()), 0)
        .toFixed(2);
      const runningDays = Math.max(
        0,
        Math.floor((Date.now() - r.activatedAt.getTime()) / 86_400_000),
      );
      return {
        id: r.id,
        planName: r.plan.name,
        amountInvested: r.amountInvested.toString(),
        dailyProfit: r.dailyProfit.toString(),
        totalProfit: r.totalProfit.toString(),
        todayEarned,
        status: r.status,
        purchasedAt: r.activatedAt.toISOString(),
        expiresAt: r.expiresAt.toISOString(),
        runningDays,
        durationDays: r.plan.durationDays,
      };
    });
  },

  /**
   * Purchases a plan: validates limits, validates funds, debits balance via
   * the ledger, records the investment — all atomically.
   */
  async purchase(userId: string, planId: string) {
    const result = await prisma.$transaction(async (db) => {
      const plan = await db.investmentPlan.findUnique({ where: { id: planId } });
      if (!plan || !plan.isActive) throw new NotFoundError('Plan not found or inactive');

      // Enforce total-purchase limit
      if (plan.totalPurchaseLimit !== null) {
        const totalCount = await db.userInvestment.count({
          where: { planId, status: { in: ['ACTIVE', 'COMPLETED'] } },
        });
        if (totalCount >= plan.totalPurchaseLimit) {
          throw new BadRequestError('This plan has reached its total purchase limit', 'PLAN_SOLD_OUT');
        }
      }

      // Enforce per-user purchase limit
      if (plan.perUserLimit !== null) {
        const userCount = await db.userInvestment.count({
          where: { userId, planId, status: { in: ['ACTIVE', 'COMPLETED'] } },
        });
        if (userCount >= plan.perUserLimit) {
          throw new BadRequestError(
            'You have reached the maximum purchases allowed for this plan',
            'PLAN_USER_LIMIT',
          );
        }
      }

      const expiresAt = new Date(Date.now() + plan.durationDays * 86_400_000);

      const tx = await db.transaction.create({
        data: {
          userId,
          type: 'INVESTMENT_PURCHASE',
          status: 'COMPLETED',
          channel: 'INTERNAL',
          amount: plan.price,
          approvedAt: new Date(),
        },
      });

      // Debit balance (guards against insufficient funds) + bump totalInvested.
      await postLedger(db, {
        userId,
        amount: plan.price.negated(),
        type: 'INVESTMENT_PURCHASE',
        transactionId: tx.id,
        memo: `Purchase: ${plan.name}`,
        aggregates: { totalInvested: plan.price },
      });

      const investment = await db.userInvestment.create({
        data: {
          userId,
          planId,
          amountInvested: plan.price,
          dailyProfit: plan.dailyProfit,
          expiresAt,
        },
      });

      // Activate the account on first investment.
      const buyer = await db.user.findUniqueOrThrow({
        where: { id: userId },
        select: { activatedAt: true, referredById: true },
      });
      if (!buyer.activatedAt) {
        await db.user.update({ where: { id: userId }, data: { activatedAt: new Date() } });
        if (buyer.referredById) {
          const referrer = await db.user.findUnique({
            where: { id: buyer.referredById },
            select: { activatedAt: true, status: true },
          });
          if (referrer?.activatedAt && referrer.status === 'ACTIVE') {
            await db.user.update({
              where: { id: buyer.referredById },
              data: { spinCredits: { increment: 1 } },
            });
          }
        }
      }

      // Pay multi-level referral commission to the upline chain (atomic).
      await referralService.distributeCommission(db, {
        sourceUserId: userId,
        baseAmount: plan.price,
        source: 'INVESTMENT',
        refInvestmentId: investment.id,
      });

      return {
        id: investment.id,
        planName: plan.name,
        amountInvested: investment.amountInvested.toString(),
        dailyProfit: investment.dailyProfit.toString(),
        expiresAt: investment.expiresAt,
        _planId: plan.id,
      };
    });

    // Fire-and-forget: schedule fake social-proof slot increments after real purchase
    void schedulePlanBoost(result._planId);

    return result;
  },
};
