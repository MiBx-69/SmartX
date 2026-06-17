import Redis from 'ioredis';
import { env } from './env.js';
import { logger } from './logger.js';

/**
 * Optional Redis. When REDIS_URL is unset the app runs with an in-memory
 * fallback (see cache.ts). When set, provides distributed cache, durable
 * rate limiting and a BullMQ-compatible connection.
 */
export const redis: Redis | null = env.redisEnabled
  ? new Redis(env.REDIS_URL as string, {
      maxRetriesPerRequest: null, // required by BullMQ
      lazyConnect: false,
    })
  : null;

if (redis) {
  redis.on('connect', () => logger.info('Redis connected'));
  redis.on('error', (err) => logger.error({ err }, 'Redis error'));
} else {
  logger.warn('REDIS_URL not set — using in-memory fallback (single-instance only)');
}
