import express, { type Express } from 'express';
import helmet from 'helmet';
import cors from 'cors';
import compression from 'compression';
import cookieParser from 'cookie-parser';
import hpp from 'hpp';
import crypto from 'node:crypto';
import { pinoHttp } from 'pino-http';
import { env } from './config/env.js';
import { logger } from './config/logger.js';
import { apiLimiter } from './middleware/rateLimit.js';
import { errorHandler, notFound } from './middleware/error.js';
import apiRouter from './routes/index.js';

/**
 * Builds the configured Express app. Kept separate from server bootstrap
 * so it can be imported directly in tests (supertest) without listening.
 */
export function createApp(): Express {
  const app = express();

  app.set('trust proxy', 1); // behind Nginx/load balancer — correct client IPs
  app.disable('x-powered-by');

  // --- Security headers ---
  app.use(
    helmet({
      contentSecurityPolicy: {
        directives: {
          defaultSrc: ["'self'"],
          scriptSrc: ["'self'"],
          styleSrc: ["'self'", "'unsafe-inline'"],
          imgSrc: ["'self'", 'data:', 'https:'],
          connectSrc: ["'self'"],
          fontSrc: ["'self'"],
          objectSrc: ["'none'"],
          frameAncestors: ["'none'"],
          upgradeInsecureRequests: env.isProd ? [] : null,
        },
      },
      crossOriginResourcePolicy: { policy: 'same-site' },
      referrerPolicy: { policy: 'no-referrer' },
      // 180-day HSTS with subdomains (only meaningful over HTTPS in prod)
      hsts: env.isProd ? { maxAge: 15_552_000, includeSubDomains: true } : false,
    }),
  );

  // --- CORS (credentialed, origin allow-list) ---
  app.use(
    cors({
      origin: (origin, cb) => {
        if (!origin || env.corsOrigins.includes(origin)) return cb(null, true);
        cb(new Error('Not allowed by CORS'));
      },
      credentials: true,
    }),
  );

  // --- Body parsing & hardening ---
  app.use(express.json({ limit: '100kb' }));
  app.use(express.urlencoded({ extended: false, limit: '100kb' }));
  app.use(cookieParser());
  app.use(hpp()); // strip HTTP parameter pollution
  app.use(compression());

  // --- Request id + structured logging ---
  app.use((req, _res, next) => {
    req.id = (req.headers['x-request-id'] as string) || crypto.randomUUID();
    next();
  });
  app.use(
    pinoHttp({ logger, genReqId: (req) => (req as { id?: string }).id ?? crypto.randomUUID() }),
  );

  // --- Rate limiting (global) ---
  app.use(apiLimiter);

  // --- Routes ---
  app.use(env.API_PREFIX, apiRouter);

  // --- 404 + error handling (must be last) ---
  app.use(notFound);
  app.use(errorHandler);

  return app;
}
