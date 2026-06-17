import { Router } from 'express';
import { z } from 'zod';
import { withdrawalAccountService } from './withdrawalAccount.service.js';
import { authenticate } from '../../middleware/auth.js';
import { validate } from '../../middleware/validate.js';
import { asyncHandler, ok } from '../../core/http.js';
import { audit } from '../../services/audit.service.js';

const router = Router();
const channel = z.enum(['BKASH', 'NAGAD', 'CRYPTO', 'BINANCE']);

router.get(
  '/',
  authenticate,
  asyncHandler(async (req, res) => ok(res, await withdrawalAccountService.list(req.user!.id))),
);

router.put(
  '/',
  authenticate,
  validate({
    body: z.object({
      channel,
      accountValue: z.string().trim().min(3).max(120),
      accountName: z.string().trim().max(80).optional(),
      withdrawalPassword: z.string().min(1, 'Enter your withdrawal password'),
    }),
  }),
  asyncHandler(async (req, res) => {
    const result = await withdrawalAccountService.upsert(req.user!.id, req.body);
    await audit({ actorId: req.user!.id, action: 'withdrawal_account.save', req });
    return ok(res, result);
  }),
);

router.delete(
  '/:channel',
  authenticate,
  validate({ params: z.object({ channel }) }),
  asyncHandler(async (req, res) =>
    ok(res, await withdrawalAccountService.remove(req.user!.id, req.params.channel as never)),
  ),
);

export default router;
