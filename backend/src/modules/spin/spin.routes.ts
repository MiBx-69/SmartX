import { Router } from 'express';
import { spinService } from './spin.service.js';
import { authenticate } from '../../middleware/auth.js';
import { sensitiveLimiter } from '../../middleware/rateLimit.js';
import { asyncHandler, ok } from '../../core/http.js';
import { audit } from '../../services/audit.service.js';

const router = Router();

/** GET /spin — credits, wheel segments, recent wins. */
router.get('/', authenticate, asyncHandler(async (req, res) => ok(res, await spinService.status(req.user!.id))));

/** POST /spin — spend a credit and draw a prize. */
router.post(
  '/',
  authenticate,
  sensitiveLimiter,
  asyncHandler(async (req, res) => {
    const result = await spinService.spin(req.user!.id);
    await audit({ actorId: req.user!.id, action: 'spin.play', changes: { prize: result.prize.label }, req });
    return ok(res, result);
  }),
);

export default router;
