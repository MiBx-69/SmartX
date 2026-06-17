import { Prisma, type ReferralEarningSource } from '@prisma/client';
import { prisma } from '../../config/prisma.js';
import { percentOf, money, D } from '../../core/money.js';
import { postLedger } from '../../services/ledger.service.js';
import { settingsService } from '../../services/settings.service.js';

type Tx = Prisma.TransactionClient;

export const MAX_REFERRAL_LEVELS = 3;

/** Masks a phone for display: +8801712345678 → +88017****5678 */
function maskPhone(phone: string): string {
  if (phone.length < 8) return phone;
  return `${phone.slice(0, 7)}****${phone.slice(-4)}`;
}

interface DistributeArgs {
  sourceUserId: string;
  baseAmount: Prisma.Decimal.Value;
  source: ReferralEarningSource;
  refInvestmentId?: string;
}

export const referralService = {
  /**
   * Walks up the referral chain crediting each upline a level-based commission.
   * MUST run inside the caller's transaction so payouts are atomic with the
   * triggering action. Supports both PERCENT and FIXED commission types.
   * Hard cap at MAX_REFERRAL_LEVELS (3).
   */
  async distributeCommission(db: Tx, args: DistributeArgs): Promise<void> {
    const referralEnabled = await settingsService.get('referral_enabled');
    if (referralEnabled === 'false') return;

    const configs = await db.referralConfig.findMany({
      where: { isActive: true, level: { lte: MAX_REFERRAL_LEVELS } },
      orderBy: { level: 'asc' },
    });
    if (configs.length === 0) return;

    const maxLevel = Math.min(Math.max(...configs.map((c) => c.level)), MAX_REFERRAL_LEVELS);
    const byLevel = new Map(configs.map((c) => [c.level, c]));

    let currentUserId: string | null = args.sourceUserId;

    for (let level = 1; level <= maxLevel; level++) {
      const current: { referredById: string | null } | null = await db.user.findUnique({
        where: { id: currentUserId! },
        select: { referredById: true },
      });
      const uplineId: string | null = current?.referredById ?? null;
      if (!uplineId) break;

      const cfg = byLevel.get(level);
      if (cfg) {
        const upline = await db.user.findUnique({
          where: { id: uplineId },
          select: { status: true, activatedAt: true },
        });

        const amount =
          cfg.commissionType === 'FIXED' && cfg.commissionFixed
            ? money(cfg.commissionFixed)
            : percentOf(args.baseAmount, cfg.commissionPercent);

        if (upline?.status === 'ACTIVE' && upline.activatedAt && amount.greaterThan(0)) {
          const tx = await db.transaction.create({
            data: {
              userId: uplineId,
              type: 'REFERRAL_COMMISSION',
              status: 'COMPLETED',
              channel: 'INTERNAL',
              amount,
              approvedAt: new Date(),
            },
          });
          await postLedger(db, {
            userId: uplineId,
            amount,
            type: 'REFERRAL_COMMISSION',
            transactionId: tx.id,
            memo: `L${level} referral commission`,
            aggregates: { totalEarned: amount },
          });
          await db.referralEarning.create({
            data: {
              earnerId: uplineId,
              sourceUserId: args.sourceUserId,
              level,
              percent: cfg.commissionPercent,
              amount,
              source: args.source,
              refInvestmentId: args.refInvestmentId,
            },
          });
        }
      }
      currentUserId = uplineId;
    }
  },

  /** Active commission tiers (max 3 levels). */
  async getStructure() {
    const configs = await prisma.referralConfig.findMany({
      where: { isActive: true, level: { lte: MAX_REFERRAL_LEVELS } },
      orderBy: { level: 'asc' },
    });
    return configs.map((c) => ({
      level: c.level,
      commissionType: c.commissionType,
      commissionPercent: c.commissionPercent.toString(),
      commissionFixed: c.commissionFixed?.toString() ?? null,
    }));
  },

  /** Headline referral stats for the current user. */
  async getInfo(userId: string) {
    const now = new Date();
    const monthStart = new Date(now.getFullYear(), now.getMonth(), 1);

    const [user, agg, monthAgg, levelCounts] = await Promise.all([
      prisma.user.findUniqueOrThrow({ where: { id: userId }, select: { referralCode: true } }),
      prisma.referralEarning.aggregate({ where: { earnerId: userId }, _sum: { amount: true } }),
      prisma.referralEarning.aggregate({
        where: { earnerId: userId, createdAt: { gte: monthStart } },
        _sum: { amount: true },
      }),
      this.countDownlineByLevel(userId),
    ]);

    // Count active referrals across all levels
    const activeCount = await this.countActiveDownline(userId);

    const totalReferrals = levelCounts.reduce((s, l) => s + l.count, 0);
    return {
      referralCode: user.referralCode,
      totalCommission: (agg._sum.amount ?? D(0)).toString(),
      thisMonthCommission: (monthAgg._sum.amount ?? D(0)).toString(),
      totalReferrals,
      activeReferrals: activeCount,
      levels: levelCounts,
    };
  },

  /** Recent commission earnings (with masked source phone). */
  async getEarnings(userId: string, limit = 50) {
    const rows = await prisma.referralEarning.findMany({
      where: { earnerId: userId },
      orderBy: { createdAt: 'desc' },
      take: limit,
      include: { sourceUser: { select: { phone: true } } },
    });
    return rows.map((r) => ({
      id: r.id,
      sourcePhone: maskPhone(r.sourceUser.phone),
      level: r.level,
      percent: r.percent.toString(),
      amount: r.amount.toString(),
      source: r.source,
      createdAt: r.createdAt,
    }));
  },

  /** Full 3-level team: returns member list per level (capped at 20 each for perf). */
  async getFullTeam(userId: string) {
    const configs = await prisma.referralConfig.findMany({
      where: { isActive: true, level: { lte: MAX_REFERRAL_LEVELS } },
      orderBy: { level: 'asc' },
    });

    const result: {
      level: number;
      count: number;
      commissionPercent: string;
      commissionType: string;
      commissionFixed: string | null;
      members: { phone: string; joinedAt: Date; totalInvested: string; status: string; isActive: boolean }[];
    }[] = [];

    let frontier = [userId];
    for (let level = 1; level <= MAX_REFERRAL_LEVELS; level++) {
      const cfg = configs.find((c) => c.level === level);
      if (frontier.length === 0) {
        result.push({
          level,
          count: 0,
          commissionPercent: cfg?.commissionPercent.toString() ?? '0',
          commissionType: cfg?.commissionType ?? 'PERCENT',
          commissionFixed: cfg?.commissionFixed?.toString() ?? null,
          members: [],
        });
        continue;
      }
      const members = await prisma.user.findMany({
        where: { referredById: { in: frontier } },
        orderBy: { createdAt: 'desc' },
        select: { id: true, phone: true, createdAt: true, totalInvested: true, status: true, activatedAt: true },
      });
      result.push({
        level,
        count: members.length,
        commissionPercent: cfg?.commissionPercent.toString() ?? '0',
        commissionType: cfg?.commissionType ?? 'PERCENT',
        commissionFixed: cfg?.commissionFixed?.toString() ?? null,
        members: members.slice(0, 20).map((m) => ({
          phone: maskPhone(m.phone),
          joinedAt: m.createdAt,
          totalInvested: m.totalInvested.toString(),
          status: m.status,
          isActive: m.activatedAt !== null,
        })),
      });
      frontier = members.map((m) => m.id);
    }
    return result;
  },

  /** Direct (level-1) team members with masked phone + join date. */
  async getDirectTeam(userId: string, limit = 50) {
    const rows = await prisma.user.findMany({
      where: { referredById: userId },
      orderBy: { createdAt: 'desc' },
      take: limit,
      select: { phone: true, createdAt: true, totalInvested: true, status: true, activatedAt: true },
    });
    return rows.map((r) => ({
      phone: maskPhone(r.phone),
      joinedAt: r.createdAt,
      totalInvested: r.totalInvested.toString(),
      status: r.status,
      isActive: r.activatedAt !== null,
    }));
  },

  /** Counts downline members at each configured level (BFS). */
  async countDownlineByLevel(userId: string) {
    const configs = await prisma.referralConfig.findMany({
      where: { isActive: true, level: { lte: MAX_REFERRAL_LEVELS } },
      orderBy: { level: 'asc' },
    });
    const maxLevel = configs.length
      ? Math.min(Math.max(...configs.map((c) => c.level)), MAX_REFERRAL_LEVELS)
      : MAX_REFERRAL_LEVELS;

    const result: { level: number; count: number; commissionPercent: string; commissionType: string; commissionFixed: string | null }[] = [];
    let frontier = [userId];
    for (let level = 1; level <= maxLevel; level++) {
      const cfg = configs.find((c) => c.level === level);
      if (frontier.length === 0) {
        result.push({
          level,
          count: 0,
          commissionPercent: cfg?.commissionPercent.toString() ?? '0',
          commissionType: cfg?.commissionType ?? 'PERCENT',
          commissionFixed: cfg?.commissionFixed?.toString() ?? null,
        });
        continue;
      }
      const members = await prisma.user.findMany({
        where: { referredById: { in: frontier } },
        select: { id: true },
      });
      result.push({
        level,
        count: members.length,
        commissionPercent: cfg?.commissionPercent.toString() ?? '0',
        commissionType: cfg?.commissionType ?? 'PERCENT',
        commissionFixed: cfg?.commissionFixed?.toString() ?? null,
      });
      frontier = members.map((m) => m.id);
    }
    return result;
  },

  /** Counts active (invested) members across all downline levels. */
  async countActiveDownline(userId: string): Promise<number> {
    let total = 0;
    let frontier = [userId];
    for (let level = 1; level <= MAX_REFERRAL_LEVELS; level++) {
      if (frontier.length === 0) break;
      const members = await prisma.user.findMany({
        where: { referredById: { in: frontier } },
        select: { id: true, activatedAt: true },
      });
      total += members.filter((m) => m.activatedAt !== null).length;
      frontier = members.map((m) => m.id);
    }
    return total;
  },

  /** Admin analytics: aggregate referral stats across the whole platform. */
  async getAdminStats() {
    const now = new Date();
    const monthStart = new Date(now.getFullYear(), now.getMonth(), 1);
    const lastMonthStart = new Date(now.getFullYear(), now.getMonth() - 1, 1);

    const [
      totalCommissionAgg,
      monthCommissionAgg,
      lastMonthAgg,
      totalReferredCount,
      activeReferredCount,
      monthSignupCount,
    ] = await Promise.all([
      prisma.referralEarning.aggregate({ _sum: { amount: true } }),
      prisma.referralEarning.aggregate({
        where: { createdAt: { gte: monthStart } },
        _sum: { amount: true },
      }),
      prisma.referralEarning.aggregate({
        where: { createdAt: { gte: lastMonthStart, lt: monthStart } },
        _sum: { amount: true },
      }),
      prisma.user.count({ where: { referredById: { not: null } } }),
      prisma.user.count({ where: { referredById: { not: null }, activatedAt: { not: null } } }),
      prisma.user.count({
        where: { referredById: { not: null }, createdAt: { gte: monthStart } },
      }),
    ]);

    return {
      totalReferrals: totalReferredCount,
      activeReferrals: activeReferredCount,
      totalCommissionPaid: (totalCommissionAgg._sum.amount ?? D(0)).toString(),
      thisMonthCommission: (monthCommissionAgg._sum.amount ?? D(0)).toString(),
      lastMonthCommission: (lastMonthAgg._sum.amount ?? D(0)).toString(),
      thisMonthNewReferrals: monthSignupCount,
    };
  },

  /** Top referrers by total commission earned (leaderboard). */
  async getLeaderboard(limit = 10) {
    const rows = await prisma.referralEarning.groupBy({
      by: ['earnerId'],
      _sum: { amount: true },
      _count: { _all: true },
      orderBy: { _sum: { amount: 'desc' } },
      take: limit,
    });

    const earnerId_list = rows.map((r) => r.earnerId);
    const users = await prisma.user.findMany({
      where: { id: { in: earnerId_list } },
      select: { id: true, phone: true, displayName: true, referralCode: true },
    });
    const userMap = new Map(users.map((u) => [u.id, u]));

    return rows.map((r) => {
      const u = userMap.get(r.earnerId);
      return {
        phone: maskPhone(u?.phone ?? ''),
        displayName: u?.displayName ?? null,
        referralCode: u?.referralCode ?? '',
        totalCommission: (r._sum.amount ?? D(0)).toString(),
        earningCount: r._count._all,
      };
    });
  },

  /** All commission logs for admin (recent 100). */
  async getAdminCommissionLog(limit = 100) {
    const rows = await prisma.referralEarning.findMany({
      orderBy: { createdAt: 'desc' },
      take: limit,
      include: {
        earner: { select: { phone: true, displayName: true } },
        sourceUser: { select: { phone: true } },
      },
    });
    return rows.map((r) => ({
      id: r.id,
      earnerPhone: maskPhone(r.earner.phone),
      earnerName: r.earner.displayName,
      sourcePhone: maskPhone(r.sourceUser.phone),
      level: r.level,
      percent: r.percent.toString(),
      amount: r.amount.toString(),
      source: r.source,
      createdAt: r.createdAt,
    }));
  },
};
