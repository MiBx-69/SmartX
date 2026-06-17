import type { RequestHandler } from 'express';
import { ForbiddenError, UnauthorizedError } from '../core/errors.js';
import { verifyAccessToken } from '../modules/auth/jwt.js';

/**
 * Verifies the Bearer access token and attaches `req.user`.
 * Stateless: no DB hit on the hot path (claims carry role + perms).
 */
export const authenticate: RequestHandler = (req, _res, next) => {
  const header = req.headers.authorization;
  if (!header?.startsWith('Bearer ')) {
    return next(new UnauthorizedError('Missing or malformed Authorization header'));
  }
  try {
    const claims = verifyAccessToken(header.slice(7));
    req.user = { id: claims.sub, role: claims.role, permissions: claims.perms ?? [] };
    next();
  } catch {
    next(new UnauthorizedError('Invalid or expired access token', 'TOKEN_INVALID'));
  }
};

/** Requires the principal to hold ALL of the given permission keys. */
export const requirePermission =
  (...required: string[]): RequestHandler =>
  (req, _res, next) => {
    if (!req.user) return next(new UnauthorizedError());
    // SUPER_ADMIN bypasses fine-grained checks.
    if (req.user.role === 'SUPER_ADMIN') return next();
    const missing = required.filter((p) => !req.user!.permissions.includes(p));
    if (missing.length) {
      return next(new ForbiddenError(`Missing permission(s): ${missing.join(', ')}`));
    }
    next();
  };

/** Requires the principal's role to be one of the listed roles. */
export const requireRole =
  (...roles: string[]): RequestHandler =>
  (req, _res, next) => {
    if (!req.user) return next(new UnauthorizedError());
    if (!roles.includes(req.user.role)) return next(new ForbiddenError());
    next();
  };
