import { Router } from 'express';
import { z } from 'zod';
import { prisma } from '../../config/prisma.js';
import { spinService } from '../spin/spin.service.js';
import { requirePermission } from '../../middleware/auth.js';
import { validate } from '../../middleware/validate.js';
import { asyncHandler, ok } from '../../core/http.js';
import { audit } from '../../services/audit.service.js';

const router = Router();

// Reuses the plan.* permission set for prize management (admin-only area).
const manage = requirePermission('settings.update');

const prizeBody = z.object({
  label: z.string().trim().min(1).max(40),
  amount: z.coerce.number().min(0),
  weight: z.coerce.number().int().min(0).max(10000).default(1),
  color: z.string().trim().regex(/^#[0-9a-fA-F]{6}$/).default('#2F5BEA'),
  isActive: z.boolean().default(true),
  position: z.coerce.number().int().min(0).default(0),
});

router.get('/', manage, asyncHandler(async (_req, res) => ok(res, await spinService.listAll())));

router.post(
  '/',
  manage,
  validate({ body: prizeBody }),
  asyncHandler(async (req, res) => {
    const p = await prisma.spinPrize.create({ data: req.body });
    await audit({ actorId: req.user!.id, action: 'spin.prize.create', resourceId: p.id, req });
    return ok(res, p, 201);
  }),
);

router.patch(
  '/:id',
  manage,
  validate({ params: z.object({ id: z.string().uuid() }), body: prizeBody.partial() }),
  asyncHandler(async (req, res) => {
    const p = await prisma.spinPrize.update({ where: { id: req.params.id }, data: req.body });
    await audit({ actorId: req.user!.id, action: 'spin.prize.update', resourceId: p.id, req });
    return ok(res, p);
  }),
);

router.delete(
  '/:id',
  manage,
  validate({ params: z.object({ id: z.string().uuid() }) }),
  asyncHandler(async (req, res) => {
    await prisma.spinPrize.delete({ where: { id: req.params.id } });
    await audit({ actorId: req.user!.id, action: 'spin.prize.delete', resourceId: req.params.id, req });
    return ok(res, { deleted: true });
  }),
);

export default router;
