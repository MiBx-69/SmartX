import { runAccrual } from './accrual.service.js';
import { logger } from '../config/logger.js';

let timer: NodeJS.Timeout | null = null;

/** Milliseconds until the next 00:10 UTC (10-min offset avoids midnight load spikes). */
function msUntilNextRun(): number {
  const now = new Date();
  const next = new Date(
    Date.UTC(now.getUTCFullYear(), now.getUTCMonth(), now.getUTCDate(), 0, 10, 0),
  );
  if (next <= now) next.setUTCDate(next.getUTCDate() + 1);
  return next.getTime() - now.getTime();
}

/**
 * Starts the daily accrual scheduler. Runs a catch-up pass immediately on
 * boot (covers downtime), then self-schedules for each subsequent day.
 * Idempotency in runAccrual makes the boot catch-up safe.
 */
export function startAccrualScheduler(): void {
  void runAccrual().catch((err) => logger.error({ err }, 'startup accrual failed'));

  const schedule = (): void => {
    const delay = msUntilNextRun();
    timer = setTimeout(() => {
      void runAccrual()
        .catch((err) => logger.error({ err }, 'scheduled accrual failed'))
        .finally(schedule);
    }, delay);
    timer.unref();
    logger.info({ nextRunInMs: delay }, 'accrual scheduler armed');
  };
  schedule();
}

export function stopAccrualScheduler(): void {
  if (timer) clearTimeout(timer);
  timer = null;
}
