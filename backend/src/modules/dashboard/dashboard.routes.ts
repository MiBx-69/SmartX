import { Router } from 'express';
import { dashboardService } from './dashboard.service.js';
import { authenticate } from '../../middleware/auth.js';
import { asyncHandler, ok } from '../../core/http.js';

const router = Router();

// Public home-screen numbers.
router.get('/platform', asyncHandler(async (_req, res) => ok(res, await dashboardService.platformStats())));

// Authenticated per-user summary.
router.get(
  '/summary',
  authenticate,
  asyncHandler(async (req, res) => ok(res, await dashboardService.userSummary(req.user!.id))),
);

export default router;
