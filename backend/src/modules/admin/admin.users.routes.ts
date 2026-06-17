import { Router } from 'express';
import { z } from 'zod';
import bcrypt from 'bcryptjs';
import { prisma } from '../../config/prisma.js';
import { adminService } from './admin.service.js';
import { requirePermission } from '../../middleware/auth.js';
import { validate } from '../../middleware/validate.js';
import { asyncHandler, ok, paginated } from '../../core/http.js';
import { audit } from '../../services/audit.service.js';
import { NotFoundError } from '../../core/errors.js';
import { sensitiveLimiter } from '../../middleware/rateLimit.js';
import { env } from '../../config/env.js';

const router = Router();

const listQuery = z.object({
  search: z.string().trim().optional(),
  status: z.enum(['ACTIVE', 'INACTIVE', 'SUSPENDED', 'BANNED']).optional(),
  limit: z.coerce.number().int().min(1).max(100).default(25),
  offset: z.coerce.number().int().min(0).default(0),
});

/** GET /admin/users — searchable, filterable, paginated. */
router.get(
  '/',
  requirePermission('user.view'),
  validate({ query: listQuery }),
  asyncHandler(async (req, res) => {
    const { search, status, limit, offset } = req.query as unknown as z.infer<typeof listQuery>;
    const where = {
      ...(status ? { status } : {}),
      ...(search
        ? { OR: [{ phone: { contains: search } }, { displayName: { contains: search } }, { referralCode: { contains: search.toUpperCase() } }] }
        : {}),
    };
    const [rows, total] = await Promise.all([
      prisma.user.findMany({
        where,
        orderBy: { createdAt: 'desc' },
        skip: offset,
        take: limit,
        select: {
          id: true,
          phone: true,
          displayName: true,
          referralCode: true,
          status: true,
          balance: true,
          totalInvested: true,
          totalDeposited: true,
          createdAt: true,
        },
      }),
      prisma.user.count({ where }),
    ]);
    const items = rows.map((u) => ({
      ...u,
      balance: u.balance.toString(),
      totalInvested: u.totalInvested.toString(),
      totalDeposited: u.totalDeposited.toString(),
    }));
    return paginated(res, items, total, limit, offset);
  }),
);

/** GET /admin/users/:id — detailed view. */
router.get(
  '/:id',
  requirePermission('user.view'),
  validate({ params: z.object({ id: z.string().uuid() }) }),
  asyncHandler(async (req, res) => {
    const u = await prisma.user.findUnique({
      where: { id: req.params.id },
      include: {
        role: { select: { name: true } },
        _count: { select: { investments: true, referrals: true, transactions: true } },
      },
    });
    if (!u) throw new NotFoundError('User not found');
    return ok(res, {
      id: u.id,
      phone: u.phone,
      displayName: u.displayName,
      referralCode: u.referralCode,
      role: u.role.name,
      status: u.status,
      kycVerified: u.kycVerified,
      balance: u.balance.toString(),
      totalInvested: u.totalInvested.toString(),
      totalEarned: u.totalEarned.toString(),
      totalWithdrawn: u.totalWithdrawn.toString(),
      totalDeposited: u.totalDeposited.toString(),
      counts: u._count,
      createdAt: u.createdAt,
      lastLoginAt: u.lastLoginAt,
    });
  }),
);

/** POST /admin/users/:id/ban  body: { banned: boolean } */
router.post(
  '/:id/ban',
  sensitiveLimiter,
  requirePermission('user.ban'),
  validate({ params: z.object({ id: z.string().uuid() }), body: z.object({ banned: z.boolean() }) }),
  asyncHandler(async (req, res) => {
    await adminService.setBanned(req.params.id, req.body.banned);
    await audit({
      actorId: req.user!.id,
      action: req.body.banned ? 'user.ban' : 'user.unban',
      resourceType: 'User',
      resourceId: req.params.id,
      req,
    });
    return ok(res, { banned: req.body.banned });
  }),
);

/** POST /admin/users/:id/balance  body: { amount, direction, reason? } */
router.post(
  '/:id/balance',
  sensitiveLimiter,
  requirePermission('user.balance.adjust'),
  validate({
    params: z.object({ id: z.string().uuid() }),
    body: z.object({
      amount: z.coerce.number().positive().max(1_000_000_000),
      direction: z.enum(['add', 'subtract']),
      reason: z.string().trim().max(200).optional(),
    }),
  }),
  asyncHandler(async (req, res) => {
    const { amount, direction, reason } = req.body;
    await adminService.adjustBalance(req.user!.id, req.params.id, amount, direction, reason);
    await audit({
      actorId: req.user!.id,
      action: 'user.balance.adjust',
      resourceType: 'User',
      resourceId: req.params.id,
      changes: { amount, direction, reason },
      req,
    });
    return ok(res, { adjusted: true });
  }),
);

/** POST /admin/users/:id/set-password  — admin sets a temporary login password. */
router.post(
  '/:id/set-password',
  sensitiveLimiter,
  requirePermission('user.ban'),
  validate({
    params: z.object({ id: z.string().uuid() }),
    body: z.object({
      password: z.string().min(8).max(72),
    }),
  }),
  asyncHandler(async (req, res) => {
    const user = await prisma.user.findUnique({ where: { id: req.params.id } });
    if (!user) throw new NotFoundError('User not found');
    const passwordHash = await bcrypt.hash(req.body.password, env.BCRYPT_ROUNDS);
    await prisma.user.update({
      where: { id: req.params.id },
      data: { passwordHash, mustChangePassword: true },
    });
    // Revoke active sessions so the user must re-login with the new password.
    await prisma.refreshToken.updateMany({
      where: { userId: req.params.id, revoked: false },
      data: { revoked: true },
    });
    await audit({
      actorId: req.user!.id,
      action: 'user.password.reset',
      resourceType: 'User',
      resourceId: req.params.id,
      req,
    });
    return ok(res, { reset: true });
  }),
);

/** POST /admin/users/:id/set-withdrawal-password  — admin sets withdrawal password. */
router.post(
  '/:id/set-withdrawal-password',
  sensitiveLimiter,
  requirePermission('user.ban'),
  validate({
    params: z.object({ id: z.string().uuid() }),
    body: z.object({
      password: z.string().min(6).max(72),
    }),
  }),
  asyncHandler(async (req, res) => {
    const user = await prisma.user.findUnique({ where: { id: req.params.id } });
    if (!user) throw new NotFoundError('User not found');
    const withdrawalPasswordHash = await bcrypt.hash(req.body.password, env.BCRYPT_ROUNDS);
    await prisma.user.update({
      where: { id: req.params.id },
      data: { withdrawalPasswordHash },
    });
    await audit({
      actorId: req.user!.id,
      action: 'user.withdrawal_password.reset',
      resourceType: 'User',
      resourceId: req.params.id,
      req,
    });
    return ok(res, { reset: true });
  }),
);

export default router;
