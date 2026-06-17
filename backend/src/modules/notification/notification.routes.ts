import { Router } from 'express';
import { z } from 'zod';
import { prisma } from '../../config/prisma.js';
import { authenticate } from '../../middleware/auth.js';
import { validate } from '../../middleware/validate.js';
import { asyncHandler, ok, paginated } from '../../core/http.js';

const router = Router();

const listQuery = z.object({
  limit: z.coerce.number().int().min(1).max(50).default(20),
  offset: z.coerce.number().int().min(0).default(0),
});

/** GET /notifications — current user's notifications, newest first. */
router.get(
  '/',
  authenticate,
  validate({ query: listQuery }),
  asyncHandler(async (req, res) => {
    const { limit, offset } = req.query as unknown as { limit: number; offset: number };
    const userId = req.user!.id;
    const [rows, total] = await Promise.all([
      prisma.notificationRecipient.findMany({
        where: { userId },
        orderBy: { createdAt: 'desc' },
        skip: offset,
        take: limit,
        include: { notification: true },
      }),
      prisma.notificationRecipient.count({ where: { userId } }),
    ]);
    const items = rows.map((r) => ({
      id: r.id,
      title: r.notification.title,
      body: r.notification.body,
      type: r.notification.type,
      readAt: r.readAt,
      createdAt: r.createdAt,
    }));
    return paginated(res, items, total, limit, offset);
  }),
);

/** POST /notifications/:id/read — mark one as read (must own it). */
router.post(
  '/:id/read',
  authenticate,
  validate({ params: z.object({ id: z.string().uuid() }) }),
  asyncHandler(async (req, res) => {
    await prisma.notificationRecipient.updateMany({
      where: { id: req.params.id, userId: req.user!.id, readAt: null },
      data: { readAt: new Date() },
    });
    return ok(res, { read: true });
  }),
);

/** POST /notifications/read-all — mark all as read. */
router.post(
  '/read-all',
  authenticate,
  asyncHandler(async (req, res) => {
    await prisma.notificationRecipient.updateMany({
      where: { userId: req.user!.id, readAt: null },
      data: { readAt: new Date() },
    });
    return ok(res, { read: true });
  }),
);

/**
 * GET /notifications/popup — highest-priority unread notification for the
 * login popup. Returns null when the user has nothing new to see.
 */
router.get(
  '/popup',
  authenticate,
  asyncHandler(async (req, res) => {
    const userId = req.user!.id;
    const row = await prisma.notificationRecipient.findFirst({
      where: {
        userId,
        readAt: null,
        notification: {
          OR: [{ expiresAt: null }, { expiresAt: { gt: new Date() } }],
        },
      },
      orderBy: [
        { notification: { pinned: 'desc' } },
        { notification: { priority: 'desc' } },
        { createdAt: 'desc' },
      ],
      include: { notification: true },
    });
    if (!row) return ok(res, null);
    return ok(res, {
      recipientId: row.id,
      title: row.notification.title,
      body: row.notification.body,
      type: row.notification.type,
      priority: row.notification.priority,
      imageUrl: row.notification.imageUrl,
      pinned: row.notification.pinned,
      createdAt: row.createdAt,
    });
  }),
);

export default router;
