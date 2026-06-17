import { Router } from 'express';
import { z } from 'zod';
import { prisma } from '../../config/prisma.js';
import { adminService } from './admin.service.js';
import { requirePermission } from '../../middleware/auth.js';
import { validate } from '../../middleware/validate.js';
import { asyncHandler, ok } from '../../core/http.js';
import { audit } from '../../services/audit.service.js';

const router = Router();

const expiryUnit = z.enum(['DAYS', 'MONTHS', 'YEARS']);
const createBody = z.object({
  name: z.string().trim().min(1).max(80),
  price: z.coerce.number().positive(),
  dailyProfit: z.coerce.number().positive(),
  expiryUnit,
  expiryValue: z.coerce.number().int().positive().max(3650),
  description: z.string().trim().max(300).optional(),
  position: z.coerce.number().int().min(0).optional(),
  totalPurchaseLimit: z.coerce.number().int().positive().nullable().optional(),
  perUserLimit: z.coerce.number().int().positive().nullable().optional(),
});
const updateBody = createBody.partial().extend({ isActive: z.boolean().optional() });

function serialize(p: {
  id: string;
  name: string;
  price: { toString(): string };
  dailyProfit: { toString(): string };
  expiryUnit: string;
  expiryValue: number;
  durationDays: number;
  description: string | null;
  isActive: boolean;
  position: number;
  totalPurchaseLimit: number | null;
  perUserLimit: number | null;
}) {
  const dailyProfitNum = Number(p.dailyProfit.toString());
  return {
    id: p.id,
    name: p.name,
    price: p.price.toString(),
    dailyProfit: p.dailyProfit.toString(),
    totalProfit: (dailyProfitNum * p.durationDays).toFixed(2),
    expiryUnit: p.expiryUnit,
    expiryValue: p.expiryValue,
    durationDays: p.durationDays,
    description: p.description,
    isActive: p.isActive,
    position: p.position,
    totalPurchaseLimit: p.totalPurchaseLimit,
    perUserLimit: p.perUserLimit,
  };
}

/** GET /admin/plans — all plans including inactive. */
router.get(
  '/',
  requirePermission('plan.view'),
  asyncHandler(async (_req, res) => {
    const plans = await prisma.investmentPlan.findMany({ orderBy: [{ position: 'asc' }, { createdAt: 'asc' }] });
    return ok(res, plans.map(serialize));
  }),
);

router.post(
  '/',
  requirePermission('plan.create'),
  validate({ body: createBody }),
  asyncHandler(async (req, res) => {
    const plan = await adminService.createPlan(req.body);
    await audit({ actorId: req.user!.id, action: 'plan.create', resourceId: plan.id, req });
    return ok(res, serialize(plan), 201);
  }),
);

router.patch(
  '/:id',
  requirePermission('plan.update'),
  validate({ params: z.object({ id: z.string().uuid() }), body: updateBody }),
  asyncHandler(async (req, res) => {
    const plan = await adminService.updatePlan(req.params.id, req.body);
    await audit({ actorId: req.user!.id, action: 'plan.update', resourceId: plan.id, changes: req.body, req });
    return ok(res, serialize(plan));
  }),
);

router.delete(
  '/:id',
  requirePermission('plan.delete'),
  validate({ params: z.object({ id: z.string().uuid() }) }),
  asyncHandler(async (req, res) => {
    // Soft-disable rather than hard-delete to preserve historical investments.
    await prisma.investmentPlan.update({ where: { id: req.params.id }, data: { isActive: false } });
    await audit({ actorId: req.user!.id, action: 'plan.delete', resourceId: req.params.id, req });
    return ok(res, { disabled: true });
  }),
);

export default router;
