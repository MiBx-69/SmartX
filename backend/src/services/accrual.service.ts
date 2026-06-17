import { Prisma } from '@prisma/client';
import { prisma } from '../config/prisma.js';
import { logger } from '../config/logger.js';

/** Hours a user has to claim a day's earnings before they expire. */
const CLAIM_WINDOW_MS = 24 * 60 * 60 * 1000;

/** Returns a new Date at 00:00:00.000 UTC of the given date. */
function startOfUtcDay(d: Date): Date {
  return new Date(Date.UTC(d.getUTCFullYear(), d.getUTCMonth(), d.getUTCDate()));
}
function addDays(d: Date, n: number): Date {
  const x = new Date(d);
  x.setUTCDate(x.getUTCDate() + n);
  return x;
}

export interface AccrualResult {
  investmentsProcessed: number;
  daysCredited: number;
  investmentsCompleted: number;
}

/**
 * Generates a CLAIMABLE daily profit for every ACTIVE investment for each
 * elapsed day not already accrued, then marks expired investments COMPLETED.
 * Earnings are NOT credited here — the user must claim them within 24h
 * (see claim.service); unclaimed earnings expire.
 *
 * Idempotent: the DailyProfit unique [investmentId, forDate] constraint means
 * re-running (or overlapping runs) can never create duplicates.
 */
export async function runAccrual(now: Date = new Date()): Promise<AccrualResult> {
  const today = startOfUtcDay(now);
  const result: AccrualResult = { investmentsProcessed: 0, daysCredited: 0, investmentsCompleted: 0 };

  const investments = await prisma.userInvestment.findMany({ where: { status: 'ACTIVE' } });

  for (const inv of investments) {
    result.investmentsProcessed++;

    // Profit accrues from the day AFTER activation, up to today or expiry.
    const firstDay = inv.lastAccruedOn
      ? addDays(startOfUtcDay(inv.lastAccruedOn), 1)
      : addDays(startOfUtcDay(inv.activatedAt), 1);
    const lastDay = startOfUtcDay(inv.expiresAt) < today ? startOfUtcDay(inv.expiresAt) : today;

    for (let day = firstDay; day <= lastDay; day = addDays(day, 1)) {
      try {
        await prisma.$transaction(async (db) => {
          // Create the claimable earning (PENDING). Unique guard = idempotency.
          // No balance/aggregate movement here — that happens on claim.
          await db.dailyProfit.create({
            data: {
              userInvestmentId: inv.id,
              amount: inv.dailyProfit,
              forDate: day,
              status: 'PENDING',
              claimExpiresAt: new Date(now.getTime() + CLAIM_WINDOW_MS),
            },
          });
          await db.userInvestment.update({
            where: { id: inv.id },
            data: { lastAccruedOn: day },
          });
        });
        result.daysCredited++;
      } catch (err) {
        // Already accrued for this day — skip silently; log anything else.
        if (!(err instanceof Prisma.PrismaClientKnownRequestError && err.code === 'P2002')) {
          logger.error({ err, investmentId: inv.id, day }, 'accrual day failed');
        }
      }
    }

    // Complete the investment once its term has fully elapsed.
    if (now >= inv.expiresAt) {
      await prisma.userInvestment.update({
        where: { id: inv.id },
        data: { status: 'COMPLETED', completedAt: now },
      });
      result.investmentsCompleted++;
    }
  }

  logger.info(result, 'accrual run complete');
  return result;
}
