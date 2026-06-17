import { Router } from 'express';
import { referralService } from './referral.service.js';
import { authenticate } from '../../middleware/auth.js';
import { asyncHandler, ok } from '../../core/http.js';

const router = Router();

/** Active commission tiers — public (shown on referral page / marketing). */
router.get('/structure', asyncHandler(async (_req, res) => ok(res, await referralService.getStructure())));

/** Current user's referral overview (code, totals, per-level counts). */
router.get(
  '/info',
  authenticate,
  asyncHandler(async (req, res) => ok(res, await referralService.getInfo(req.user!.id))),
);

/** Recent commission earnings. */
router.get(
  '/earnings',
  authenticate,
  asyncHandler(async (req, res) => ok(res, await referralService.getEarnings(req.user!.id))),
);

/** Direct (level-1) team members. */
router.get(
  '/team',
  authenticate,
  asyncHandler(async (req, res) => ok(res, await referralService.getDirectTeam(req.user!.id))),
);

/** Full 3-level team hierarchy with counts and member previews. */
router.get(
  '/full-team',
  authenticate,
  asyncHandler(async (req, res) => ok(res, await referralService.getFullTeam(req.user!.id))),
);

export default router;
