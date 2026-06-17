/**
 * Plan Boost Service
 *
 * After a real user purchases a plan, this service schedules a sequence of
 * incremental fake slot-count bumps so the displayed purchase count rises
 * naturally over several minutes — one increment at a time, never all at once.
 *
 * Config keys (settingsService):
 *   plan_boost_enabled   – 'true' | 'false'
 *   plan_boost_min       – minimum extra purchases per real purchase (int)
 *   plan_boost_max       – maximum extra purchases per real purchase (int)
 *   plan_boost_delay_min – min seconds between each fake increment (int)
 *   plan_boost_delay_max – max seconds between each fake increment (int)
 */

import { prisma } from '../config/prisma.js';
import { settingsService } from './settings.service.js';
import { logger } from '../config/logger.js';

function randInt(min: number, max: number): number {
  return Math.floor(Math.random() * (max - min + 1)) + min;
}

/**
 * Fires after a real purchase. Reads boost config, then schedules N individual
 * increments each separated by a random delay, creating an organic-looking
 * sequence: …+1 … +1 … +1 rather than jumping straight to +N.
 */
export async function schedulePlanBoost(planId: string): Promise<void> {
  try {
    const s = await settingsService.getAll();
    if (s.plan_boost_enabled === 'false') return;

    const minCount  = Math.max(1, Number(s.plan_boost_min  ?? 2));
    const maxCount  = Math.max(minCount, Number(s.plan_boost_max  ?? 5));
    const minDelay  = Math.max(10, Number(s.plan_boost_delay_min ?? 30));
    const maxDelay  = Math.max(minDelay + 1, Number(s.plan_boost_delay_max ?? 180));

    const total = randInt(minCount, maxCount);
    let cumulativeMs = 0;

    for (let i = 0; i < total; i++) {
      // Each increment fires after an additional random gap
      cumulativeMs += randInt(minDelay, maxDelay) * 1000;

      const delayMs = cumulativeMs;
      setTimeout(async () => {
        try {
          await prisma.investmentPlan.update({
            where: { id: planId },
            data: { boostCount: { increment: 1 } },
          });
        } catch {
          // Plan may have been deleted — silently ignore
        }
      }, delayMs);
    }

    logger.info({ planId, total }, 'plan_boost_scheduled');
  } catch (err) {
    // Boost is best-effort — never let it break the real purchase flow
    logger.warn({ err, planId }, 'plan_boost_schedule_failed');
  }
}
