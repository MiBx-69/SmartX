import { Prisma, type TransactionType } from '@prisma/client';
import { D, money } from '../core/money.js';
import { BadRequestError } from '../core/errors.js';

type Tx = Prisma.TransactionClient;

type AggregateField = 'totalInvested' | 'totalEarned' | 'totalWithdrawn' | 'totalDeposited';

export interface LedgerOp {
  userId: string;
  /** Signed amount: positive = credit, negative = debit. */
  amount: Prisma.Decimal.Value;
  type: TransactionType;
  memo?: string;
  transactionId?: string;
  /** Optional denormalized aggregates to increment (always by absolute value). */
  aggregates?: Partial<Record<AggregateField, Prisma.Decimal.Value>>;
  /** Set false to allow negative resulting balance (e.g. admin debit). Default true. */
  guardNegative?: boolean;
}

/**
 * Posts a single ledger movement INSIDE an existing transaction:
 *  1. locks + reads the user balance,
 *  2. applies the signed amount (guarding against overdraft by default),
 *  3. bumps any denormalized aggregates,
 *  4. writes an immutable LedgerEntry with the post-balance snapshot.
 *
 * Must be called within prisma.$transaction so balance + entry are consistent.
 */
export async function postLedger(db: Tx, op: LedgerOp): Promise<Prisma.Decimal> {
  const amount = money(op.amount);

  // Row-lock the user for the duration of this transaction. Without this,
  // two concurrent balance changes (e.g. rapid double-clicked withdrawals)
  // could both read the same balance, both pass the overdraft guard below,
  // and both commit — a classic TOCTOU double-spend. SELECT ... FOR UPDATE
  // serializes balance mutations per user. Must run inside prisma.$transaction.
  await db.$executeRaw`SELECT id FROM "User" WHERE id = ${op.userId} FOR UPDATE`;

  const user = await db.user.findUniqueOrThrow({
    where: { id: op.userId },
    select: {
      balance: true,
      totalInvested: true,
      totalEarned: true,
      totalWithdrawn: true,
      totalDeposited: true,
    },
  });

  const balanceAfter = money(D(user.balance).add(amount));
  if ((op.guardNegative ?? true) && balanceAfter.lessThan(0)) {
    throw new BadRequestError('Insufficient balance', 'INSUFFICIENT_BALANCE');
  }

  const data: Prisma.UserUpdateInput = { balance: balanceAfter };
  if (op.aggregates) {
    for (const [field, value] of Object.entries(op.aggregates) as [AggregateField, Prisma.Decimal.Value][]) {
      data[field] = money(D(user[field]).add(money(value)));
    }
  }

  await db.user.update({ where: { id: op.userId }, data });
  await db.ledgerEntry.create({
    data: {
      userId: op.userId,
      transactionId: op.transactionId,
      type: op.type,
      amount,
      balanceAfter,
      memo: op.memo,
    },
  });

  return balanceAfter;
}
