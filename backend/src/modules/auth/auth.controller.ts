import type { Request, Response } from 'express';
import { authService } from './auth.service.js';
import { ok } from '../../core/http.js';
import { env } from '../../config/env.js';
import { audit } from '../../services/audit.service.js';

const REFRESH_TTL_MS = 7 * 24 * 60 * 60 * 1000;

/** Sets the refresh token as an httpOnly, secure, sameSite cookie. */
function setRefreshCookie(res: Response, token: string): void {
  res.cookie(env.REFRESH_COOKIE_NAME, token, {
    httpOnly: true,
    secure: env.isProd,
    sameSite: 'strict',
    domain: env.COOKIE_DOMAIN,
    path: env.API_PREFIX + '/auth',
    maxAge: REFRESH_TTL_MS,
  });
}

function clearRefreshCookie(res: Response): void {
  res.clearCookie(env.REFRESH_COOKIE_NAME, { path: env.API_PREFIX + '/auth' });
}

function meta(req: Request) {
  return { ip: req.ip, userAgent: req.headers['user-agent'] };
}

export const authController = {
  async register(req: Request, res: Response) {
    const result = await authService.register(req.body, meta(req));
    setRefreshCookie(res, result.refreshToken);
    await audit({ actorId: result.user.id, action: 'auth.register', resourceId: result.user.id, req });
    return ok(res, { user: result.user, accessToken: result.accessToken }, 201);
  },

  async login(req: Request, res: Response) {
    const result = await authService.login(req.body, meta(req));
    setRefreshCookie(res, result.refreshToken);
    return ok(res, { user: result.user, accessToken: result.accessToken });
  },

  async refresh(req: Request, res: Response) {
    const raw = req.cookies?.[env.REFRESH_COOKIE_NAME];
    const result = await authService.refresh(raw, meta(req));
    setRefreshCookie(res, result.refreshToken);
    return ok(res, { user: result.user, accessToken: result.accessToken });
  },

  async logout(req: Request, res: Response) {
    await authService.logout(req.cookies?.[env.REFRESH_COOKIE_NAME]);
    clearRefreshCookie(res);
    return ok(res, { loggedOut: true });
  },

  async changePassword(req: Request, res: Response) {
    await authService.changePassword(req.user!.id, req.body);
    await audit({ actorId: req.user!.id, action: 'auth.password.change', req });
    return ok(res, { changed: true });
  },

  async setWithdrawalPassword(req: Request, res: Response) {
    const result = await authService.setWithdrawalPassword(req.user!.id, req.body);
    await audit({ actorId: req.user!.id, action: 'auth.withdrawal_password.set', req });
    return ok(res, result);
  },

  async withdrawalSecurity(req: Request, res: Response) {
    return ok(res, await authService.withdrawalSecurity(req.user!.id));
  },
};
