import 'dotenv/config';
import { z } from 'zod';

/**
 * Centralised, validated environment configuration.
 * The process exits immediately if required vars are missing/invalid,
 * so the rest of the app can treat `env` as guaranteed-correct.
 */
const schema = z.object({
  NODE_ENV: z.enum(['development', 'test', 'production']).default('development'),
  PORT: z.coerce.number().int().positive().default(4000),
  API_PREFIX: z.string().default('/api/v1'),
  CORS_ORIGINS: z.string().default('http://localhost:5173'),

  DATABASE_URL: z.string().url(),
  REDIS_URL: z.string().optional().or(z.literal('')),

  JWT_ACCESS_SECRET: z.string().min(32),
  JWT_REFRESH_SECRET: z.string().min(32),
  JWT_ACCESS_TTL: z.string().default('15m'),
  JWT_REFRESH_TTL: z.string().default('7d'),
  REFRESH_COOKIE_NAME: z.string().default('sx_rt'),
  COOKIE_DOMAIN: z.string().default('localhost'),
  BCRYPT_ROUNDS: z.coerce.number().int().min(10).max(15).default(12),

  RATE_LIMIT_WINDOW_MS: z.coerce.number().int().default(600_000),
  RATE_LIMIT_MAX: z.coerce.number().int().default(100),
  AUTH_RATE_LIMIT_MAX: z.coerce.number().int().default(10),

  TELEGRAM_BOT_TOKEN: z.string().optional().or(z.literal('')),
  TELEGRAM_ADMIN_CHAT_ID: z.string().optional().or(z.literal('')),
  PUBLIC_API_URL: z.string().default('http://localhost:4000'),

  PLATFORM_LAUNCH_DATE: z.string().default('2024-01-15T00:00:00Z'),
  CURRENCY: z.string().default('BDT'),

  LOG_LEVEL: z.enum(['fatal', 'error', 'warn', 'info', 'debug', 'trace']).default('info'),
});

const parsed = schema.safeParse(process.env);

if (!parsed.success) {
  // eslint-disable-next-line no-console
  console.error('❌ Invalid environment configuration:');
  // eslint-disable-next-line no-console
  console.error(parsed.error.flatten().fieldErrors);
  process.exit(1);
}

// Production-safety guards that are impossible to express in the Zod schema alone.
if (parsed.data.NODE_ENV === 'production') {
  if (parsed.data.COOKIE_DOMAIN === 'localhost') {
    // eslint-disable-next-line no-console
    console.error('❌ COOKIE_DOMAIN must not be "localhost" in production.');
    process.exit(1);
  }
  if (!parsed.data.TELEGRAM_BOT_TOKEN || !parsed.data.TELEGRAM_ADMIN_CHAT_ID) {
    // eslint-disable-next-line no-console
    console.warn('⚠️  TELEGRAM_BOT_TOKEN / TELEGRAM_ADMIN_CHAT_ID are not set — approval notifications disabled.');
  }
}

const raw = parsed.data;

export const env = {
  ...raw,
  isProd: raw.NODE_ENV === 'production',
  isDev: raw.NODE_ENV === 'development',
  isTest: raw.NODE_ENV === 'test',
  corsOrigins: raw.CORS_ORIGINS.split(',').map((s) => s.trim()).filter(Boolean),
  redisEnabled: Boolean(raw.REDIS_URL && raw.REDIS_URL.length > 0),
  telegramEnabled: Boolean(raw.TELEGRAM_BOT_TOKEN && raw.TELEGRAM_ADMIN_CHAT_ID),
} as const;

export type Env = typeof env;
