import { Router } from 'express';
import { prisma } from '../../config/prisma.js';
import { authenticate } from '../../middleware/auth.js';
import { asyncHandler, ok } from '../../core/http.js';
import { NotFoundError } from '../../core/errors.js';

const router = Router();

/** GET /users/me — current user's profile + financial summary. */
router.get(
  '/me',
  authenticate,
  asyncHandler(async (req, res) => {
    const user = await prisma.user.findUnique({
      where: { id: req.user!.id },
      include: { role: true },
    });
    if (!user) throw new NotFoundError('User not found');
    return ok(res, {
      id: user.id,
      phone: user.phone,
      displayName: user.displayName,
      referralCode: user.referralCode,
      role: user.role.name,
      status: user.status,
      kycVerified: user.kycVerified,
      balance: user.balance.toString(),
      totalInvested: user.totalInvested.toString(),
      totalEarned: user.totalEarned.toString(),
      totalWithdrawn: user.totalWithdrawn.toString(),
      totalDeposited: user.totalDeposited.toString(),
      createdAt: user.createdAt,
    });
  }),
);

export default router;
