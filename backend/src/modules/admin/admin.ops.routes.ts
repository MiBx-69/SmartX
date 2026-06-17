import { Router } from 'express';
import { z } from 'zod';
import { prisma } from '../../config/prisma.js';
import { requirePermission } from '../../middleware/auth.js';
import { validate } from '../../middleware/validate.js';
import { asyncHandler, ok, paginated } from '../../core/http.js';
import { notifyUsers } from '../notification/notification.service.js';
import { audit } from '../../services/audit.service.js';
import { analyticsService } from './analytics.service.js';
import { runAccrual } from '../../services/accrual.service.js';

const router = Router();

/** GET /admin/analytics — daily time-series for charts. */
router.get(
  '/analytics',
  requirePermission('analytics.view'),
  validate({ query: z.object({ days: z.coerce.number().int().min(7).max(90).default(14) }) }),
  asyncHandler(async (req, res) => {
    const { days } = req.query as unknown as { days: number };
    return ok(res, await analyticsService.timeSeries(days));
  }),
);

/** POST /admin/accrual/run — manually trigger daily profit accrual. */
router.post(
  '/accrual/run',
  requirePermission('settings.update'),
  asyncHandler(async (req, res) => {
    const result = await runAccrual();
    await audit({ actorId: req.user!.id, action: 'accrual.run', changes: result, req });
    return ok(res, result);
  }),
);

/** GET /admin/overview — headline metrics for the admin dashboard. */
router.get(
  '/overview',
  requirePermission('analytics.view'),
  asyncHandler(async (_req, res) => {
    const [users, banned, agg, pendingDeposits, pendingWithdrawals, activeInvestments] = await Promise.all([
      prisma.user.count({ where: { role: { name: 'USER' } } }),
      prisma.user.count({ where: { status: 'BANNED' } }),
      prisma.user.aggregate({
        _sum: { balance: true, totalDeposited: true, totalWithdrawn: true, totalInvested: true, totalEarned: true },
      }),
      prisma.transaction.count({ where: { type: 'DEPOSIT', status: 'PENDING' } }),
      prisma.transaction.count({ where: { type: 'WITHDRAWAL', status: 'PENDING' } }),
      prisma.userInvestment.count({ where: { status: 'ACTIVE' } }),
    ]);
    return ok(res, {
      users,
      banned,
      activeInvestments,
      pendingDeposits,
      pendingWithdrawals,
      totalBalance: (agg._sum.balance ?? 0).toString(),
      totalDeposited: (agg._sum.totalDeposited ?? 0).toString(),
      totalWithdrawn: (agg._sum.totalWithdrawn ?? 0).toString(),
      totalInvested: (agg._sum.totalInvested ?? 0).toString(),
      totalEarned: (agg._sum.totalEarned ?? 0).toString(),
    });
  }),
);

/** GET /admin/transactions — filter by status/type for the approvals queue. */
const txQuery = z.object({
  status: z.enum(['PENDING', 'COMPLETED', 'REJECTED']).optional(),
  type: z.enum(['DEPOSIT', 'WITHDRAWAL']).optional(),
  limit: z.coerce.number().int().min(1).max(100).default(25),
  offset: z.coerce.number().int().min(0).default(0),
});
router.get(
  '/transactions',
  requirePermission('tx.view'),
  validate({ query: txQuery }),
  asyncHandler(async (req, res) => {
    const { status, type, limit, offset } = req.query as unknown as z.infer<typeof txQuery>;
    const where = { ...(status ? { status } : {}), ...(type ? { type } : {}) };
    const [rows, total] = await Promise.all([
      prisma.transaction.findMany({
        where,
        orderBy: { createdAt: 'desc' },
        skip: offset,
        take: limit,
        include: { user: { select: { phone: true } } },
      }),
      prisma.transaction.count({ where }),
    ]);
    const items = rows.map((t) => ({
      id: t.id,
      userPhone: t.user.phone,
      type: t.type,
      status: t.status,
      channel: t.channel,
      amount: t.amount.toString(),
      accountNumber: t.accountNumber,
      referenceId: t.referenceId,
      createdAt: t.createdAt,
    }));
    return paginated(res, items, total, limit, offset);
  }),
);

/** POST /admin/notifications — broadcast to all users or a selected set. */
router.post(
  '/notifications',
  requirePermission('notification.send'),
  validate({
    body: z.object({
      title: z.string().trim().min(1).max(120),
      body: z.string().trim().min(1).max(1000),
      type: z.enum(['INFO', 'SUCCESS', 'WARNING', 'DANGER']).default('INFO'),
      recipient: z.enum(['ALL', 'SELECTED']).default('ALL'),
      userIds: z.array(z.string().uuid()).optional(),
      priority: z.coerce.number().int().min(0).max(100).default(0),
      imageUrl: z.string().url().optional().or(z.literal('')),
      expiresAt: z.string().datetime().optional(),
      pinned: z.boolean().default(false),
    }),
  }),
  asyncHandler(async (req, res) => {
    const { title, body, type, recipient, userIds, priority, imageUrl, expiresAt, pinned } = req.body;
    let ids: string[];
    if (recipient === 'ALL') {
      const users = await prisma.user.findMany({
        where: { role: { name: 'USER' }, status: { not: 'BANNED' } },
        select: { id: true },
      });
      ids = users.map((u) => u.id);
    } else {
      ids = userIds ?? [];
    }
    const opts = {
      priority: priority ?? 0,
      imageUrl: imageUrl || undefined,
      expiresAt: expiresAt ? new Date(expiresAt) : undefined,
      pinned: pinned ?? false,
    };
    const sent = await notifyUsers(ids, title, body, type, opts);
    await audit({ actorId: req.user!.id, action: 'notification.send', changes: { title, recipient, sent }, req });
    return ok(res, { sent });
  }),
);

/** GET /admin/audit — audit log viewer. */
const auditQuery = z.object({
  action: z.string().trim().max(50).regex(/^[a-z0-9._-]+$/).optional(),
  limit: z.coerce.number().int().min(1).max(100).default(30),
  offset: z.coerce.number().int().min(0).default(0),
});
router.get(
  '/audit',
  requirePermission('audit.view'),
  validate({ query: auditQuery }),
  asyncHandler(async (req, res) => {
    const { action, limit, offset } = req.query as unknown as z.infer<typeof auditQuery>;
    const where = action ? { action: { contains: action } } : {};
    const [rows, total] = await Promise.all([
      prisma.auditLog.findMany({
        where,
        orderBy: { createdAt: 'desc' },
        skip: offset,
        take: limit,
        include: { actor: { select: { phone: true } } },
      }),
      prisma.auditLog.count({ where }),
    ]);
    const items = rows.map((a) => ({
      id: a.id,
      actorPhone: a.actor?.phone ?? 'system',
      action: a.action,
      resourceType: a.resourceType,
      resourceId: a.resourceId,
      ip: a.ip,
      createdAt: a.createdAt,
    }));
    return paginated(res, items, total, limit, offset);
  }),
);

export default router;
