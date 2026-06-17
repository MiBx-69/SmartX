import { prisma } from '../config/prisma.js';
import { cache } from '../core/cache.js';

const CACHE_KEY = 'settings:all';
const TTL = 60; // seconds

export interface AppSettings {
  min_deposit: string;
  max_deposit: string;
  min_withdrawal: string;
  max_withdrawal: string;
  deposit_instructions: string;
  withdrawal_instructions: string;
  // Withdrawal schedule
  withdrawal_schedule_enabled: string;
  withdrawal_blocked_days: string;
  withdrawal_open_hour: string;
  withdrawal_close_hour: string;
  [key: string]: string;
}

const DEFAULTS: AppSettings = {
  min_deposit: '500',
  max_deposit: '100000',
  min_withdrawal: '500',
  max_withdrawal: '50000',
  deposit_instructions: '',
  withdrawal_instructions: '',
  support_telegram_url: '',
  support_telegram_username: '',
  // Feature-level on/off switches (string 'true'/'false').
  deposit_enabled: 'true',
  withdrawal_enabled: 'true',
  referral_enabled: 'true',
  support_enabled: 'true',
  // Withdrawal account change cooldown.
  withdraw_account_wait_days: '3',
  withdraw_account_wait_enabled: 'true',
  // Withdrawal password change freeze.
  withdraw_password_wait_days: '1',
  withdraw_password_wait_enabled: 'true',
  // Withdrawal handling fee (percent of requested amount).
  withdrawal_fee_percent: '10',
  // Withdrawal schedule: blocked days (0=Sun … 6=Sat) and open time window (BD time = UTC+6).
  withdrawal_schedule_enabled: 'true',
  withdrawal_blocked_days: '5,6', // Friday and Saturday off by default
  withdrawal_open_hour: '10',     // 10:00 AM
  withdrawal_close_hour: '17',    // 5:00 PM
  // Social-proof plan boost: after each real purchase, N fake slot increments
  // are added one-by-one over time to make the plan look popular.
  plan_boost_enabled: 'true',
  plan_boost_min: '2',       // min fake purchases to schedule
  plan_boost_max: '5',       // max fake purchases to schedule
  plan_boost_delay_min: '30',  // min seconds between each fake increment
  plan_boost_delay_max: '180', // max seconds between each fake increment
  // Lucky-spin tiered rewards. LOW tier = prizes within [min, max]; prizes
  // above the band up to spin_mid_max are MID tier; anything larger is HIGH.
  // Chances are percentages; the LOW tier gets whatever remains (~96.95%).
  spin_reward_min: '20',
  spin_reward_max: '50',
  spin_mid_max: '5000',
  spin_mid_chance_percent: '3',
  spin_high_chance_percent: '0.05',
};

export const settingsService = {
  /** Returns all settings (cached), merged over defaults. */
  async getAll(): Promise<AppSettings> {
    const cached = await cache.get<AppSettings>(CACHE_KEY);
    if (cached) return cached;
    const rows = await prisma.systemSetting.findMany();
    const map = { ...DEFAULTS };
    for (const r of rows) map[r.key] = r.value;
    await cache.set(CACHE_KEY, map, TTL);
    return map;
  },

  async get(key: string): Promise<string | undefined> {
    return (await this.getAll())[key];
  },

  async getNumber(key: keyof AppSettings): Promise<number> {
    return Number((await this.getAll())[key] ?? 0);
  },

  /** Upserts a batch of settings and busts the cache. */
  async setMany(entries: Record<string, string>): Promise<void> {
    await prisma.$transaction(
      Object.entries(entries).map(([key, value]) =>
        prisma.systemSetting.upsert({ where: { key }, update: { value }, create: { key, value } }),
      ),
    );
    await cache.del(CACHE_KEY);
  },
};
