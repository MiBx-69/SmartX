import { Router } from 'express';
import { requirePermission } from '../../middleware/auth.js';
import { asyncHandler, ok } from '../../core/http.js';
import { referralService } from '../referral/referral.service.js';

const router = Router();

/** Platform-wide referral aggregate stats. */
router.get(
  '/stats',
  requirePermission('referral.config'),
  asyncHandler(async (_req, res) => ok(res, await referralService.getAdminStats())),
);

/** Top referrers leaderboard. */
router.get(
  '/leaderboard',
  requirePermission('referral.config'),
  asyncHandler(async (_req, res) => ok(res, await referralService.getLeaderboard(10))),
);

/** Full commission transaction log. */
router.get(
  '/log',
  requirePermission('referral.config'),
  asyncHandler(async (_req, res) => ok(res, await referralService.getAdminCommissionLog(100))),
);

export default router;
