import { Router } from 'express';
import { z } from 'zod';
import { prisma } from '../../config/prisma.js';
import { requirePermission } from '../../middleware/auth.js';
import { validate } from '../../middleware/validate.js';
import { asyncHandler, ok } from '../../core/http.js';
import { settingsService } from '../../services/settings.service.js';
import { audit } from '../../services/audit.service.js';

const router = Router();
const channel = z.enum(['BKASH', 'NAGAD', 'CRYPTO', 'BINANCE']);

// ---------------- Payment methods ----------------

router.get(
  '/payment-methods',
  requirePermission('paymentmethod.manage'),
  asyncHandler(async (_req, res) => {
    const rows = await prisma.paymentMethod.findMany({ orderBy: [{ channel: 'asc' }, { rotationOrder: 'asc' }] });
    return ok(res, rows);
  }),
);

router.post(
  '/payment-methods',
  requirePermission('paymentmethod.manage'),
  validate({
    body: z.object({
      channel,
      label: z.string().trim().max(60).optional(),
      accountValue: z.string().trim().min(3).max(200),
      instructions: z.string().trim().max(500).optional(),
      rotationOrder: z.coerce.number().int().min(0).optional(),
    }),
  }),
  asyncHandler(async (req, res) => {
    const m = await prisma.paymentMethod.create({ data: { ...req.body, rotationOrder: req.body.rotationOrder ?? 0 } });
    await audit({ actorId: req.user!.id, action: 'paymentmethod.create', resourceId: m.id, req });
    return ok(res, m, 201);
  }),
);

router.patch(
  '/payment-methods/:id',
  requirePermission('paymentmethod.manage'),
  validate({
    params: z.object({ id: z.string().uuid() }),
    body: z.object({
      label: z.string().trim().max(60).optional(),
      accountValue: z.string().trim().min(3).max(200).optional(),
      instructions: z.string().trim().max(500).optional(),
      isActive: z.boolean().optional(),
      rotationOrder: z.coerce.number().int().min(0).optional(),
    }),
  }),
  asyncHandler(async (req, res) => {
    const m = await prisma.paymentMethod.update({ where: { id: req.params.id }, data: req.body });
    await audit({ actorId: req.user!.id, action: 'paymentmethod.update', resourceId: m.id, req });
    return ok(res, m);
  }),
);

router.delete(
  '/payment-methods/:id',
  requirePermission('paymentmethod.manage'),
  validate({ params: z.object({ id: z.string().uuid() }) }),
  asyncHandler(async (req, res) => {
    await prisma.paymentMethod.delete({ where: { id: req.params.id } });
    await audit({ actorId: req.user!.id, action: 'paymentmethod.delete', resourceId: req.params.id, req });
    return ok(res, { deleted: true });
  }),
);

// ---------------- Referral tiers ----------------

router.get(
  '/referral-tiers',
  requirePermission('referral.config'),
  asyncHandler(async (_req, res) => {
    const rows = await prisma.referralConfig.findMany({ where: { level: { lte: 3 } }, orderBy: { level: 'asc' } });
    return ok(res, rows.map((r) => ({
      level: r.level,
      commissionType: r.commissionType,
      commissionPercent: r.commissionPercent.toString(),
      commissionFixed: r.commissionFixed?.toString() ?? null,
      isActive: r.isActive,
    })));
  }),
);

/** Upsert a level's commission (level is natural key; max 3 levels). */
router.put(
  '/referral-tiers',
  requirePermission('referral.config'),
  validate({
    body: z.object({
      level: z.coerce.number().int().min(1).max(3),
      commissionType: z.enum(['PERCENT', 'FIXED']).default('PERCENT'),
      commissionPercent: z.coerce.number().min(0).max(100).default(0),
      commissionFixed: z.coerce.number().min(0).optional(),
      isActive: z.boolean().default(true),
    }),
  }),
  asyncHandler(async (req, res) => {
    const { level, commissionType, commissionPercent, commissionFixed, isActive } = req.body;
    const row = await prisma.referralConfig.upsert({
      where: { level },
      update: { commissionType, commissionPercent, commissionFixed: commissionFixed ?? null, isActive },
      create: { level, commissionType, commissionPercent, commissionFixed: commissionFixed ?? null, isActive },
    });
    await audit({ actorId: req.user!.id, action: 'referral.config', resourceId: String(level), changes: req.body, req });
    return ok(res, {
      level: row.level,
      commissionType: row.commissionType,
      commissionPercent: row.commissionPercent.toString(),
      commissionFixed: row.commissionFixed?.toString() ?? null,
      isActive: row.isActive,
    });
  }),
);

/** Delete a referral tier. */
router.delete(
  '/referral-tiers/:level',
  requirePermission('referral.config'),
  validate({ params: z.object({ level: z.coerce.number().int().min(1).max(3) }) }),
  asyncHandler(async (req, res) => {
    await prisma.referralConfig.deleteMany({ where: { level: Number(req.params.level) } });
    await audit({ actorId: req.user!.id, action: 'referral.tier.delete', resourceId: String(req.params.level), req });
    return ok(res, { deleted: true });
  }),
);

// ---------------- System settings ----------------

router.get(
  '/settings',
  requirePermission('settings.update'),
  asyncHandler(async (_req, res) => ok(res, await settingsService.getAll())),
);

router.put(
  '/settings',
  requirePermission('settings.update'),
  validate({ body: z.object({ settings: z.record(z.string(), z.string()) }) }),
  asyncHandler(async (req, res) => {
    await settingsService.setMany(req.body.settings);
    await audit({ actorId: req.user!.id, action: 'settings.update', changes: req.body.settings, req });
    return ok(res, await settingsService.getAll());
  }),
);

export default router;
