import { prisma } from '../../config/prisma.js';
import { BadRequestError } from '../../core/errors.js';
import { postLedger } from '../../services/ledger.service.js';
import { settingsService } from '../../services/settings.service.js';
import { authService } from '../auth/auth.service.js';

/** Synthetic credit count shown to super admins (effectively unlimited). */
const SUPER_ADMIN_SPINS = 9999;

type Prize = { id: string; label: string; amount: { toNumber(): number }; weight: number };

export interface SpinOdds {
  /** LOW tier band: prizes with amount within [min, max]. */
  min: number;
  max: number;
  /** Prizes above the band up to this amount are MID tier; above = HIGH tier. */
  midMax: number;
  /** Percent chance (0–100) of awarding a MID-tier prize. */
  midChancePercent: number;
  /** Percent chance (0–100) of awarding a HIGH-tier prize. */
  highChancePercent: number;
}

/** Weighted random pick within one pool (respects per-prize admin weights). */
function weightedPick(pool: Prize[], rng: () => number): Prize {
  const totalWeight = pool.reduce((s, p) => s + Math.max(1, p.weight), 0);
  let roll = rng() * totalWeight;
  for (const p of pool) {
    roll -= Math.max(1, p.weight);
    if (roll <= 0) return p;
  }
  return pool[pool.length - 1];
}

/**
 * Picks the winning prize index with a tiered, sustainability-first bias:
 *   LOW  — amounts within [min, max] (default ৳20–৳50): the overwhelming
 *          majority of wins (everything left over, ~96.95% by default).
 *   MID  — amounts above the band up to midMax: rare (default 3%).
 *   HIGH — amounts above midMax (jackpots): exceptional (default 0.05%).
 * A single roll decides the tier, then a weighted draw picks within it, so the
 * wheel still feels random while payouts stay predictable. If the rolled tier
 * has no prizes the win falls back to the LOW tier, then to the single lowest
 * positive prize, then to any segment (e.g. only "try again" zeros exist).
 * `rng` is injectable for deterministic tests.
 */
export function pickWinner(prizes: Prize[], odds: SpinOdds, rng: () => number = Math.random): number {
  const low: Prize[] = [];
  const mid: Prize[] = [];
  const high: Prize[] = [];
  for (const p of prizes) {
    const a = p.amount.toNumber();
    if (a <= 0) continue;
    if (a <= odds.max) low.push(p); // amounts below the band still count as low
    else if (a <= odds.midMax) mid.push(p);
    else high.push(p);
  }

  // One roll in [0, 100): [0, high) → HIGH, [high, high+mid) → MID, rest → LOW.
  // An empty rolled tier degrades to LOW (never up-tiers the payout).
  const roll = rng() * 100;
  let pool: Prize[];
  if (roll < odds.highChancePercent) pool = high.length > 0 ? high : low;
  else if (roll < odds.highChancePercent + odds.midChancePercent) pool = mid.length > 0 ? mid : low;
  else pool = low;

  if (pool.length === 0) {
    // No low prizes configured → award the lowest positive prize available.
    const positives = prizes.filter((p) => p.amount.toNumber() > 0);
    if (positives.length > 0) {
      const lowest = Math.min(...positives.map((p) => p.amount.toNumber()));
      pool = positives.filter((p) => p.amount.toNumber() === lowest);
    } else {
      pool = prizes; // only zero-value ("try again") segments exist
    }
  }

  const chosen = weightedPick(pool, rng);
  return prizes.findIndex((p) => p.id === chosen.id);
}

function serializePrize(p: {
  id: string;
  label: string;
  amount: { toString(): string };
  color: string;
  position: number;
}) {
  return { id: p.id, label: p.label, amount: p.amount.toString(), color: p.color, position: p.position };
}

export const spinService = {
  /** Active wheel segments (ordered) — drives the wheel rendering. */
  async activePrizes() {
    const prizes = await prisma.spinPrize.findMany({
      where: { isActive: true },
      orderBy: [{ position: 'asc' }, { createdAt: 'asc' }],
    });
    return prizes.map(serializePrize);
  },

  /** User's spin state: credits left, the wheel, and recent wins. */
  async status(userId: string) {
    const [user, prizes, results, superAdmin] = await Promise.all([
      prisma.user.findUniqueOrThrow({ where: { id: userId }, select: { spinCredits: true } }),
      this.activePrizes(),
      prisma.spinResult.findMany({
        where: { userId },
        orderBy: { createdAt: 'desc' },
        take: 10,
      }),
      authService.isSuperAdmin(userId),
    ]);
    return {
      // Super admins get effectively-unlimited spins for testing.
      credits: superAdmin ? SUPER_ADMIN_SPINS : user.spinCredits,
      prizes,
      history: results.map((r) => ({
        id: r.id,
        label: r.label,
        amount: r.amount.toString(),
        createdAt: r.createdAt,
      })),
    };
  },

  /**
   * Consumes one credit and performs a weighted random draw. Awards the prize
   * to the balance atomically. Returns the winning segment + its index so the
   * client wheel can animate to it. Concurrency-safe: the credit decrement is
   * conditional, so two parallel spins can't both consume the last credit.
   */
  async spin(userId: string) {
    const prizes = await prisma.spinPrize.findMany({
      where: { isActive: true },
      orderBy: [{ position: 'asc' }, { createdAt: 'asc' }],
    });
    if (prizes.length === 0) throw new BadRequestError('No prizes configured', 'NO_PRIZES');

    const odds: SpinOdds = {
      min: await settingsService.getNumber('spin_reward_min'),
      max: await settingsService.getNumber('spin_reward_max'),
      midMax: await settingsService.getNumber('spin_mid_max'),
      midChancePercent: await settingsService.getNumber('spin_mid_chance_percent'),
      highChancePercent: await settingsService.getNumber('spin_high_chance_percent'),
    };
    const superAdmin = await authService.isSuperAdmin(userId);

    return prisma.$transaction(async (db) => {
      // Atomic credit consumption — only succeeds if credits > 0.
      // SUPER_ADMIN testing bypass: spin freely without consuming credits.
      if (!superAdmin) {
        const dec = await db.user.updateMany({
          where: { id: userId, spinCredits: { gt: 0 } },
          data: { spinCredits: { decrement: 1 } },
        });
        if (dec.count === 0) throw new BadRequestError('No spins available', 'NO_SPIN_CREDITS');
      }

      // Tiered low-payout-biased pick (low ≈97%, mid ≈3%, high ≈0.05%).
      const winnerIndex = pickWinner(prizes, odds);
      const prize = prizes[winnerIndex];

      await db.spinResult.create({
        data: { userId, prizeId: prize.id, label: prize.label, amount: prize.amount },
      });

      if (prize.amount.greaterThan(0)) {
        await postLedger(db, {
          userId,
          amount: prize.amount,
          type: 'LUCKY_SPIN',
          memo: `Lucky spin: ${prize.label}`,
          aggregates: { totalEarned: prize.amount },
        });
      }

      const remaining = await db.user.findUniqueOrThrow({
        where: { id: userId },
        select: { spinCredits: true },
      });

      return {
        winnerIndex,
        prize: serializePrize(prize),
        creditsLeft: superAdmin ? SUPER_ADMIN_SPINS : remaining.spinCredits,
      };
    });
  },

  // --- Admin ---
  async listAll() {
    const prizes = await prisma.spinPrize.findMany({ orderBy: [{ position: 'asc' }, { createdAt: 'asc' }] });
    return prizes.map((p) => ({ ...serializePrize(p), weight: p.weight, isActive: p.isActive }));
  },
};
