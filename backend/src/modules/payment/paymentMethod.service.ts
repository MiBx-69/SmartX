import { Prisma, type PaymentChannel } from '@prisma/client';
import { prisma } from '../../config/prisma.js';
import { NotFoundError } from '../../core/errors.js';

interface AssignedMethod {
  id: string;
  channel: PaymentChannel;
  label: string | null;
  accountValue: string;
  instructions: string | null;
}

export const paymentMethodService = {
  /**
   * Assigns the next account for a channel using least-recently-used rotation,
   * so consecutive requests (and different users) get DIFFERENT numbers and the
   * load is spread evenly across all active accounts.
   *
   * Done as a single atomic statement: it selects the LRU active row with
   * `FOR UPDATE SKIP LOCKED` and stamps `lastAssignedAt = now()` in the same
   * query. SKIP LOCKED means two concurrent requests can't grab the same row —
   * they each get a different number. `rotationOrder` is only a tiebreaker.
   */
  async assignForDeposit(channel: PaymentChannel): Promise<AssignedMethod> {
    const rows = await prisma.$queryRaw<AssignedMethod[]>(Prisma.sql`
      UPDATE "PaymentMethod"
      SET "lastAssignedAt" = now()
      WHERE id = (
        SELECT id FROM "PaymentMethod"
        WHERE "channel" = ${channel}::"PaymentChannel" AND "isActive" = true
        ORDER BY "lastAssignedAt" ASC NULLS FIRST, "rotationOrder" ASC, "id" ASC
        LIMIT 1
        FOR UPDATE SKIP LOCKED
      )
      RETURNING "id", "channel", "label", "accountValue", "instructions"
    `);

    if (rows[0]) return rows[0];

    // Fallback: every active row is currently locked by a concurrent request.
    // Return one without stamping (still a valid number to pay) rather than fail.
    const method = await prisma.paymentMethod.findFirst({
      where: { channel, isActive: true },
      orderBy: [{ lastAssignedAt: { sort: 'asc', nulls: 'first' } }, { rotationOrder: 'asc' }],
      select: { id: true, channel: true, label: true, accountValue: true, instructions: true },
    });
    if (!method) {
      throw new NotFoundError('No active payment account for this channel', 'NO_PAYMENT_METHOD');
    }
    return method;
  },

  /** Lists channels that currently have at least one active account. */
  async availableChannels(): Promise<PaymentChannel[]> {
    const rows = await prisma.paymentMethod.groupBy({
      by: ['channel'],
      where: { isActive: true },
    });
    return rows.map((r) => r.channel);
  },
};
