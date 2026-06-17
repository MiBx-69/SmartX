import { describe, it, expect } from 'vitest';
import {
  signAccessToken,
  verifyAccessToken,
  generateRefreshToken,
  hashToken,
} from './jwt.js';

describe('access tokens', () => {
  it('round-trips claims', () => {
    const token = signAccessToken({ sub: 'user-1', role: 'USER', perms: ['a', 'b'] });
    const claims = verifyAccessToken(token);
    expect(claims.sub).toBe('user-1');
    expect(claims.role).toBe('USER');
    expect(claims.perms).toEqual(['a', 'b']);
  });

  it('rejects a tampered token', () => {
    const token = signAccessToken({ sub: 'u', role: 'USER', perms: [] });
    expect(() => verifyAccessToken(token + 'x')).toThrow();
  });
});

describe('refresh tokens', () => {
  it('hashToken is deterministic and 64 hex chars (sha256)', () => {
    const h1 = hashToken('abc');
    const h2 = hashToken('abc');
    expect(h1).toBe(h2);
    expect(h1).toMatch(/^[0-9a-f]{64}$/);
  });

  it('generates unique tokens whose hash matches hashToken', () => {
    const a = generateRefreshToken();
    const b = generateRefreshToken();
    expect(a.token).not.toBe(b.token);
    expect(a.family).not.toBe(b.family);
    expect(a.hash).toBe(hashToken(a.token));
  });
});
