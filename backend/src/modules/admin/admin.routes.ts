import { Router } from 'express';
import { authenticate, requireRole } from '../../middleware/auth.js';
import usersRoutes from './admin.users.routes.js';
import plansRoutes from './admin.plans.routes.js';
import configRoutes from './admin.config.routes.js';
import opsRoutes from './admin.ops.routes.js';
import spinPrizeRoutes from './admin.spin.routes.js';
import referralRoutes from './admin.referral.routes.js';

const router = Router();

router.use(authenticate, requireRole('ADMIN', 'SUPER_ADMIN', 'MODERATOR'));

router.use('/users', usersRoutes);
router.use('/plans', plansRoutes);
router.use('/config', configRoutes);
router.use('/spin-prizes', spinPrizeRoutes);
router.use('/referrals', referralRoutes);
router.use('/', opsRoutes);

export default router;
