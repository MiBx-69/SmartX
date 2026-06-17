import { Router } from 'express';
import { z } from 'zod';
import { transactionController } from './transaction.controller.js';
import {
  depositInfoQuery,
  depositSchema,
  withdrawalSchema,
  historyQuery,
  rejectSchema,
} from './transaction.schema.js';
import { authenticate, requirePermission } from '../../middleware/auth.js';
import { validate } from '../../middleware/validate.js';
import { sensitiveLimiter } from '../../middleware/rateLimit.js';
import { asyncHandler } from '../../core/http.js';

const router = Router();

// --- User ---
router.get(
  '/deposit-info',
  authenticate,
  validate({ query: depositInfoQuery }),
  asyncHandler(transactionController.depositInfo),
);
router.post(
  '/deposit',
  authenticate,
  sensitiveLimiter,
  validate({ body: depositSchema }),
  asyncHandler(transactionController.createDeposit),
);
router.post(
  '/withdrawal',
  authenticate,
  sensitiveLimiter,
  validate({ body: withdrawalSchema }),
  asyncHandler(transactionController.createWithdrawal),
);
router.get(
  '/',
  authenticate,
  validate({ query: historyQuery }),
  asyncHandler(transactionController.history),
);

// --- Admin approval (also driven by Telegram bot) ---
const idParam = z.object({ id: z.string().uuid() });
router.post(
  '/:id/approve',
  authenticate,
  requirePermission('tx.approve'),
  validate({ params: idParam }),
  asyncHandler(transactionController.approve),
);
router.post(
  '/:id/reject',
  authenticate,
  requirePermission('tx.reject'),
  validate({ params: idParam, body: rejectSchema }),
  asyncHandler(transactionController.reject),
);

export default router;
