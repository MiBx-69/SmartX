import crypto from 'node:crypto';
import jwt, { type SignOptions } from 'jsonwebtoken';
import type { RoleName } from '@prisma/client';
import { env } from '../../config/env.js';

export interface AccessTokenClaims {
  sub: string; // user id
  role: RoleName;
  perms: string[];
}

export function signAccessToken(claims: AccessTokenClaims): string {
  return jwt.sign(claims, env.JWT_ACCESS_SECRET, {
    expiresIn: env.JWT_ACCESS_TTL,
  } as SignOptions);
}

export function verifyAccessToken(token: string): AccessTokenClaims {
  return jwt.verify(token, env.JWT_ACCESS_SECRET) as AccessTokenClaims;
}

/**
 * Refresh tokens are opaque random strings. We store only their SHA-256
 * hash, so a DB leak cannot be replayed. `family` enables reuse-detection:
 * if a revoked token from a family is presented, the whole family is killed.
 */
export function generateRefreshToken(): { token: string; hash: string; family: string } {
  const token = crypto.randomBytes(48).toString('hex');
  const family = crypto.randomUUID();
  return { token, hash: hashToken(token), family };
}

export function hashToken(token: string): string {
  return crypto.createHash('sha256').update(token).digest('hex');
}
