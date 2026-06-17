import rateLimit, { type Store } from 'express-rate-limit';
import { RedisStore } from 'rate-limit-redis';
import { redis } from '../config/redis.js';
import { env } from '../config/env.js';

/**
 * Rate limiters. Uses a shared Redis store when available (correct across
 * multiple instances) and falls back to the in-memory store otherwise.
 */
function store(prefix: string): Store | undefined {
  const client = redis;
  if (!client) return undefined;
  return new RedisStore({
    sendCommand: (...args: string[]) =>
      client.call(...(args as [string, ...string[]])) as Promise<never>,
    prefix,
  });
}

// Rate limiting only matters against real abuse in production. In dev/test the
// limits just get in the way (and lock you out for minutes during testing), so
// skip them entirely outside production.
const skip = () => !env.isProd;

/** Global API limiter. */
export const apiLimiter = rateLimit({
  windowMs: env.RATE_LIMIT_WINDOW_MS,
  max: env.RATE_LIMIT_MAX,
  standardHeaders: true,
  legacyHeaders: false,
  skip,
  store: store('rl:api:'),
  message: { success: false, error: { code: 'RATE_LIMITED', message: 'Too many requests' } },
});

/** Tight limiter for money-moving actions (deposit/withdrawal) to curb abuse. */
export const sensitiveLimiter = rateLimit({
  windowMs: 60 * 1000,
  max: 8,
  standardHeaders: true,
  legacyHeaders: false,
  skip,
  store: store('rl:sensitive:'),
  message: {
    success: false,
    error: { code: 'RATE_LIMITED', message: 'Too many requests, slow down' },
  },
});

/** Stricter limiter for auth endpoints to slow credential stuffing. */
export const authLimiter = rateLimit({
  windowMs: 5 * 60 * 1000, // 5-minute lockout window (shorter so genuine users recover fast)
  max: env.AUTH_RATE_LIMIT_MAX,
  standardHeaders: true,
  legacyHeaders: false,
  skipSuccessfulRequests: true, // only failed attempts count
  skip,
  store: store('rl:auth:'),
  message: {
    success: false,
    error: { code: 'RATE_LIMITED', message: 'Too many attempts, try again later' },
  },
});

/** Limiter for public/meta endpoints to deter automated reconnaissance. */
export const publicLimiter = rateLimit({
  windowMs: 60 * 1000,
  max: 30,
  standardHeaders: true,
  legacyHeaders: false,
  skip,
  store: store('rl:public:'),
  message: { success: false, error: { code: 'RATE_LIMITED', message: 'Too many requests' } },
});
