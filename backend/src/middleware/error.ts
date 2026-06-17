import type { ErrorRequestHandler, RequestHandler } from 'express';
import { Prisma } from '@prisma/client';
import { ZodError } from 'zod';
import { AppError } from '../core/errors.js';
import { logger } from '../config/logger.js';
import { env } from '../config/env.js';

/** 404 handler for unmatched routes. */
export const notFound: RequestHandler = (req, res) => {
  res.status(404).json({
    success: false,
    error: { code: 'NOT_FOUND', message: `Route ${req.method} ${req.path} not found` },
  });
};

/** Global error handler — the single place that formats error responses. */
export const errorHandler: ErrorRequestHandler = (err, req, res, _next) => {
  // Malformed JSON body (from express.json)
  if (err instanceof SyntaxError && 'body' in (err as object)) {
    res.status(400).json({
      success: false,
      error: { code: 'INVALID_JSON', message: 'Request body is not valid JSON' },
    });
    return;
  }

  // Zod validation errors — surface the first field's message so the client
  // can show something actionable (e.g. the password rule), not a generic line.
  if (err instanceof ZodError) {
    const first = err.issues[0];
    res.status(400).json({
      success: false,
      error: {
        code: 'VALIDATION_ERROR',
        message: first?.message ?? 'Request validation failed',
        details: err.flatten(),
      },
    });
    return;
  }

  // Known application errors
  if (err instanceof AppError) {
    if (err.statusCode >= 500) logger.error({ err, reqId: req.id }, err.message);
    res.status(err.statusCode).json({
      success: false,
      error: { code: err.code, message: err.message, details: err.details },
    });
    return;
  }

  // Prisma known errors (unique constraint, not found, etc.)
  if (err instanceof Prisma.PrismaClientKnownRequestError) {
    const map: Record<string, [number, string, string]> = {
      P2002: [409, 'CONFLICT', 'A record with this value already exists'],
      P2025: [404, 'NOT_FOUND', 'Record not found'],
      P2003: [400, 'FK_CONSTRAINT', 'Related record does not exist'],
    };
    const [status, code, message] = map[err.code] ?? [400, 'DB_ERROR', 'Database error'];
    res.status(status).json({ success: false, error: { code, message } });
    return;
  }

  // Unknown errors — never leak internals in production
  logger.error({ err, reqId: req.id }, 'Unhandled error');
  res.status(500).json({
    success: false,
    error: {
      code: 'INTERNAL_ERROR',
      message: 'An unexpected error occurred',
      ...(env.isProd ? {} : { details: String(err?.message ?? err) }),
    },
  });
};
