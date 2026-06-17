import type { Request } from 'express';
import { prisma } from '../config/prisma.js';
import { logger } from '../config/logger.js';

interface AuditInput {
  actorId?: string | null;
  action: string;
  resourceType?: string;
  resourceId?: string;
  changes?: unknown;
  req?: Request;
}

/**
 * Writes an immutable audit record. Failures are logged but never block
 * the originating operation (audit is best-effort, not transactional).
 */
export async function audit(input: AuditInput): Promise<void> {
  try {
    await prisma.auditLog.create({
      data: {
        actorId: input.actorId ?? input.req?.user?.id ?? null,
        action: input.action,
        resourceType: input.resourceType,
        resourceId: input.resourceId,
        changes: (input.changes as object) ?? undefined,
        ip: input.req?.ip,
        userAgent: input.req?.headers['user-agent']?.slice(0, 512),
      },
    });
  } catch (err) {
    logger.error({ err, action: input.action }, 'Failed to write audit log');
  }
}
