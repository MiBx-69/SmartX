import { type NotificationType } from '@prisma/client';
import { prisma } from '../../config/prisma.js';
import { logger } from '../../config/logger.js';

interface NotifyOptions {
  priority?: number;
  imageUrl?: string;
  expiresAt?: Date;
  pinned?: boolean;
}

/** Creates a notification addressed to a single user. Best-effort. */
export async function notifyUser(
  userId: string,
  title: string,
  body: string,
  type: NotificationType = 'INFO',
  opts: NotifyOptions = {},
): Promise<void> {
  try {
    const n = await prisma.notification.create({
      data: { title, body, type, ...opts },
    });
    await prisma.notificationRecipient.create({ data: { notificationId: n.id, userId } });
  } catch (err) {
    logger.error({ err, userId }, 'notifyUser failed');
  }
}

/** Broadcasts a notification to many users. */
export async function notifyUsers(
  userIds: string[],
  title: string,
  body: string,
  type: NotificationType = 'INFO',
  opts: NotifyOptions = {},
): Promise<number> {
  if (userIds.length === 0) return 0;
  const n = await prisma.notification.create({ data: { title, body, type, ...opts } });
  await prisma.notificationRecipient.createMany({
    data: userIds.map((userId) => ({ notificationId: n.id, userId })),
    skipDuplicates: true,
  });
  return userIds.length;
}
