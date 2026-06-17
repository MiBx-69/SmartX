import { Router } from 'express';
import { authController } from './auth.controller.js';
import {
  changePasswordSchema,
  loginSchema,
  registerSchema,
  setWithdrawalPasswordSchema,
} from './auth.schema.js';
import { validate } from '../../middleware/validate.js';
import { authenticate } from '../../middleware/auth.js';
import { authLimiter } from '../../middleware/rateLimit.js';
import { asyncHandler } from '../../core/http.js';

const router = Router();

router.post('/register', authLimiter, validate({ body: registerSchema }), asyncHandler(authController.register));
router.post('/login', authLimiter, validate({ body: loginSchema }), asyncHandler(authController.login));
router.post('/refresh', asyncHandler(authController.refresh));
router.post('/logout', asyncHandler(authController.logout));

// Authenticated account security.
router.put('/password', authenticate, validate({ body: changePasswordSchema }), asyncHandler(authController.changePassword));
router.put(
  '/withdrawal-password',
  authenticate,
  validate({ body: setWithdrawalPasswordSchema }),
  asyncHandler(authController.setWithdrawalPassword),
);
router.get('/withdrawal-security', authenticate, asyncHandler(authController.withdrawalSecurity));

export default router;
