import { Router } from 'express';
import { z } from 'zod';
import { investmentController } from './investment.controller.js';
import { purchaseSchema } from './investment.schema.js';
import { claimService } from './claim.service.js';
import { authenticate } from '../../middleware/auth.js';
import { sensitiveLimiter } from '../../middleware/rateLimit.js';
import { validate } from '../../middleware/validate.js';
import { asyncHandler, ok, paginated } from '../../core/http.js';
import { audit } from '../../services/audit.service.js';
import { prisma } from '../../config/prisma.js';

const router = Router();

// Public: anyone can browse plans (homescreen "purchase plan" preview).
router.get('/plans', asyncHandler(investmentController.listPlans));

// Authenticated user actions.
router.get('/mine', authenticate, asyncHandler(investmentController.myInvestments));
router.post(
  '/purchase',
  authenticate,
  validate({ body: purchaseSchema }),
  asyncHandler(investmentController.purchase),
);

/** GET /investments/claimable — current claimable earnings + countdown. */
router.get(
  '/claimable',
  authenticate,
  asyncHandler(async (req, res) => ok(res, await claimService.summary(req.user!.id))),
);

/** POST /investments/claim — claim all currently-claimable earnings. */
router.post(
  '/claim',
  authenticate,
  sensitiveLimiter,
  asyncHandler(async (req, res) => {
    const result = await claimService.claim(req.user!.id);
    await audit({ actorId: req.user!.id, action: 'investment.claim', req });
    return ok(res, result);
  }),
);

/** GET /investments/earnings — the user's daily profit history. */
router.get(
  '/earnings',
  authenticate,
  validate({
    query: z.object({
      limit: z.coerce.number().int().min(1).max(100).default(30),
      offset: z.coerce.number().int().min(0).default(0),
    }),
  }),
  asyncHandler(async (req, res) => {
    const { limit, offset } = req.query as unknown as { limit: number; offset: number };
    const [rows, total] = await Promise.all([
      prisma.dailyProfit.findMany({
        where: { userInvestment: { userId: req.user!.id } },
        orderBy: { forDate: 'desc' },
        skip: offset,
        take: limit,
        include: { userInvestment: { select: { plan: { select: { name: true } } } } },
      }),
      prisma.dailyProfit.count({ where: { userInvestment: { userId: req.user!.id } } }),
    ]);
    const items = rows.map((r) => ({
      id: r.id,
      planName: r.userInvestment.plan.name,
      amount: r.amount.toString(),
      forDate: r.forDate,
      status: r.status,
    }));
    return paginated(res, items, total, limit, offset);
  }),
);

/** GET /investments/ledger — recent ledger entries (full money trail). */
router.get(
  '/ledger',
  authenticate,
  asyncHandler(async (req, res) => {
    const rows = await prisma.ledgerEntry.findMany({
      where: { userId: req.user!.id },
      orderBy: { createdAt: 'desc' },
      take: 50,
    });
    return ok(
      res,
      rows.map((e) => ({
        id: e.id,
        type: e.type,
        amount: e.amount.toString(),
        balanceAfter: e.balanceAfter.toString(),
        memo: e.memo,
        createdAt: e.createdAt,
      })),
    );
  }),
);

export default router;
