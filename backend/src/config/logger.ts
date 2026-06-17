import pino from 'pino';
import { env } from './env.js';

/**
 * Structured JSON logger. Pretty-prints in dev, raw JSON in prod
 * (suitable for shipping to ELK/CloudWatch/Datadog).
 * Redacts sensitive fields automatically.
 */
export const logger = pino({
  level: env.LOG_LEVEL,
  redact: {
    paths: [
      'req.headers.authorization',
      'req.headers.cookie',
      'password',
      'passwordHash',
      '*.password',
      '*.passwordHash',
      'token',
      'refreshToken',
      'accessToken',
    ],
    censor: '[REDACTED]',
  },
  transport: env.isDev
    ? { target: 'pino-pretty', options: { colorize: true, translateTime: 'SYS:standard' } }
    : undefined,
});

export type Logger = typeof logger;
