import { Router } from 'express';
import authRoutes from '../modules/auth/auth.routes.js';
import userRoutes from '../modules/user/user.routes.js';
import investmentRoutes from '../modules/investment/investment.routes.js';
import dashboardRoutes from '../modules/dashboard/dashboard.routes.js';
import notificationRoutes from '../modules/notification/notification.routes.js';
import referralRoutes from '../modules/referral/referral.routes.js';
import transactionRoutes from '../modules/transaction/transaction.routes.js';
import settingsRoutes from '../modules/settings/settings.routes.js';
import adminRoutes from '../modules/admin/admin.routes.js';
import withdrawalAccountRoutes from '../modules/withdrawalAccount/withdrawalAccount.routes.js';
import spinRoutes from '../modules/spin/spin.routes.js';
import { ok } from '../core/http.js';
import { env } from '../config/env.js';
import { publicLimiter } from '../middleware/rateLimit.js';

/**
 * Versioned API router. New feature modules (investments, transactions,
 * referrals, admin, notifications) mount here as they are implemented.
 */
const api = Router();

api.get('/health', publicLimiter, (_req, res) =>
  ok(res, { status: 'ok', uptime: process.uptime(), now: new Date().toISOString() }),
);

// Readiness probe: verifies DB connectivity (for load balancers / k8s).
api.get('/ready', publicLimiter, async (_req, res) => {
  try {
    const { prisma } = await import('../config/prisma.js');
    await prisma.$queryRaw`SELECT 1`;
    res.json({ success: true, data: { ready: true } });
  } catch {
    res.status(503).json({ success: false, error: { code: 'NOT_READY', message: 'Database unavailable' } });
  }
});

api.get('/platform/meta', publicLimiter, (_req, res) =>
  ok(res, {
    launchDate: env.PLATFORM_LAUNCH_DATE,
    currency: env.CURRENCY,
    telegramEnabled: env.telegramEnabled,
  }),
);

api.use('/auth', authRoutes);
api.use('/users', userRoutes);
api.use('/investments', investmentRoutes);
api.use('/dashboard', dashboardRoutes);
api.use('/notifications', notificationRoutes);
api.use('/referrals', referralRoutes);
api.use('/transactions', transactionRoutes);
api.use('/settings', settingsRoutes);
api.use('/withdrawal-accounts', withdrawalAccountRoutes);
api.use('/spin', spinRoutes);
api.use('/admin', adminRoutes);

export default api;
