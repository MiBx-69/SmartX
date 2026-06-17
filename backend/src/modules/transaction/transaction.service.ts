import { type PaymentChannel, type Transaction } from '@prisma/client';
import { prisma } from '../../config/prisma.js';
import { money, percentOf, D } from '../../core/money.js';
import { BadRequestError, ConflictError, ForbiddenError, NotFoundError } from '../../core/errors.js';
import { postLedger } from '../../services/ledger.service.js';
import { settingsService } from '../../services/settings.service.js';
import { paymentMethodService } from '../payment/paymentMethod.service.js';
import { withdrawalAccountService } from '../withdrawalAccount/withdrawalAccount.service.js';
import { authService } from '../auth/auth.service.js';
import { sendApprovalRequest } from '../../bot/notifier.js';
import { notifyUser } from '../notification/notification.service.js';

function dto(t: Transaction) {
  return {
    id: t.id,
    type: t.type,
    status: t.status,
    channel: t.channel,
    amount: t.amount.toString(),
    feeAmount: t.feeAmount ? t.feeAmount.toString() : null,
    netAmount: t.netAmount ? t.netAmount.toString() : null,
    accountNumber: t.accountNumber,
    referenceId: t.referenceId,
    adminNotes: t.adminNotes,
    createdAt: t.createdAt,
    approvedAt: t.approvedAt,
  };
}

export const transactionService = {
  /** Deposit screen data: a (rotated) account to pay + limits + instructions. */
  async getDepositInfo(channel: PaymentChannel) {
    const [method, settings] = await Promise.all([
      paymentMethodService.assignForDeposit(channel),
      settingsService.getAll(),
    ]);
    return {
      method,
      instructions: method.instructions || settings.deposit_instructions,
      minDeposit: settings.min_deposit,
      maxDeposit: settings.max_deposit,
    };
  },

  /** Creates a PENDING deposit and forwards it to Telegram for approval. */
  async createDeposit(
    userId: string,
    input: { channel: PaymentChannel; paymentMethodId: string; amount: number; accountNumber?: string; referenceId: string },
  ) {
    const depositEnabled = await settingsService.get('deposit_enabled');
    if (depositEnabled === 'false') {
      throw new BadRequestError('Deposits are currently disabled by the administrator.', 'DEPOSIT_DISABLED');
    }
    const min = await settingsService.getNumber('min_deposit');
    const max = await settingsService.getNumber('max_deposit');
    if (input.amount < min || input.amount > max) {
      throw new BadRequestError(`Deposit must be between ${min} and ${max}`, 'AMOUNT_OUT_OF_RANGE');
    }

    // Normalise the provider transaction ID so comparisons are case/space-stable.
    const referenceId = input.referenceId.trim().toUpperCase();

    // Anti-fraud: each TID may only be submitted once per channel.
    // 2nd attempt → blocked. 3rd+ attempt → account suspended (contact support).
    const tidUses = await prisma.transaction.count({
      where: { type: 'DEPOSIT', channel: input.channel, referenceId },
    });
    if (tidUses >= 2) {
      // Repeat fraud: suspend the account immediately.
      await prisma.user.update({
        where: { id: userId },
        data: { status: 'SUSPENDED' },
      });
      throw new ForbiddenError(
        'Your account has been suspended due to repeated invalid transaction submissions. Please contact support.',
        'TID_SUSPENDED',
      );
    }
    if (tidUses === 1) {
      throw new ConflictError(
        'This transaction ID has already been used for this payment method.',
        'TID_BLOCKED',
      );
    }

    const tx = await prisma.transaction.create({
      data: {
        userId,
        type: 'DEPOSIT',
        status: 'PENDING',
        channel: input.channel,
        amount: money(input.amount),
        paymentMethodId: input.paymentMethodId,
        accountNumber: input.accountNumber,
        referenceId,
      },
      include: { user: { select: { phone: true } } },
    });

    await sendApprovalRequest({
      txId: tx.id,
      kind: 'DEPOSIT',
      amount: tx.amount.toString(),
      channel: tx.channel,
      userPhone: tx.user.phone,
      accountNumber: tx.accountNumber,
      referenceId: tx.referenceId,
    });
    return dto(tx);
  },

  /**
   * Creates a withdrawal. Funds are HELD immediately (balance debited) to
   * prevent double-spend while pending; refunded on rejection.
   */
  async createWithdrawal(
    userId: string,
    input: { channel: PaymentChannel; amount: number; withdrawalPassword: string },
  ) {
    const withdrawalEnabled = await settingsService.get('withdrawal_enabled');
    if (withdrawalEnabled === 'false') {
      throw new BadRequestError('Withdrawals are currently disabled by the administrator.', 'WITHDRAWAL_DISABLED');
    }
    // Verify the withdrawal password and that the freeze window (after a
    // password set/change) has elapsed — before touching balances.
    await authService.assertWithdrawalAllowed(userId, input.withdrawalPassword);

    const min = await settingsService.getNumber('min_withdrawal');
    const max = await settingsService.getNumber('max_withdrawal');
    if (input.amount < min || input.amount > max) {
      throw new BadRequestError(`Withdrawal must be between ${min} and ${max}`, 'AMOUNT_OUT_OF_RANGE');
    }
    // Payout destination must be a saved account for this channel (anti-fraud).
    const account = await withdrawalAccountService.requireForChannel(userId, input.channel);
    const amount = money(input.amount);

    // Handling fee (admin-set %). Capped at 50% to prevent misconfiguration from
    // zeroing out user balances. The full amount is held; user receives net externally.
    const rawFeePercent = await settingsService.getNumber('withdrawal_fee_percent');
    const feePercent = Math.min(50, Math.max(0, rawFeePercent));
    const feeAmount = money(percentOf(amount, feePercent));
    const netAmount = money(D(amount).sub(feeAmount));

    const tx = await prisma.$transaction(async (db) => {
      const created = await db.transaction.create({
        data: {
          userId,
          type: 'WITHDRAWAL',
          status: 'PENDING',
          channel: input.channel,
          amount,
          feeAmount,
          netAmount,
          accountNumber: account.accountValue,
        },
      });
      // Hold: debit balance now (guards insufficient funds). totalWithdrawn
      // is only bumped on approval.
      await postLedger(db, {
        userId,
        amount: amount.negated(),
        type: 'WITHDRAWAL',
        transactionId: created.id,
        memo: 'Withdrawal request (held)',
      });
      return created;
    });

    const user = await prisma.user.findUniqueOrThrow({ where: { id: userId }, select: { phone: true } });
    await sendApprovalRequest({
      txId: tx.id,
      kind: 'WITHDRAWAL',
      amount: tx.amount.toString(),
      feeAmount: tx.feeAmount?.toString() ?? null,
      netAmount: tx.netAmount?.toString() ?? null,
      channel: tx.channel,
      userPhone: user.phone,
      accountNumber: tx.accountNumber,
    });
    return dto(tx);
  },

  /** Approves a pending deposit/withdrawal. adminId null = approved via bot. */
  async approve(txId: string, adminId: string | null) {
    // NOTE: notifyUser must stay OUTSIDE this transaction. It uses the global
    // prisma client (second connection) and inserts a row with an FK to User —
    // which needs a key-share lock on the same User row this transaction holds
    // FOR UPDATE via postLedger. Calling it inside deadlocks until timeout.
    const updated = await prisma.$transaction(async (db) => {
      const tx = await db.transaction.findUnique({ where: { id: txId } });
      if (!tx) throw new NotFoundError('Transaction not found');
      if (tx.status !== 'PENDING') throw new ConflictError(`Already ${tx.status.toLowerCase()}`);

      if (tx.type === 'DEPOSIT') {
        await postLedger(db, {
          userId: tx.userId,
          amount: tx.amount,
          type: 'DEPOSIT',
          transactionId: tx.id,
          memo: `Deposit via ${tx.channel}`,
          aggregates: { totalDeposited: tx.amount },
        });
      } else if (tx.type === 'WITHDRAWAL') {
        // Balance already held at request; just finalise the aggregate.
        await db.user.update({
          where: { id: tx.userId },
          data: { totalWithdrawn: { increment: tx.amount } },
        });
      }

      return db.transaction.update({
        where: { id: tx.id },
        data: {
          status: 'COMPLETED',
          approvedById: adminId ?? undefined,
          approvedAt: new Date(),
        },
      });
    });

    await notifyUser(
      updated.userId,
      `${updated.type === 'DEPOSIT' ? 'Deposit' : 'Withdrawal'} approved`,
      `Your ${updated.type.toLowerCase()} of ৳ ${updated.amount.toString()} has been approved.`,
      'SUCCESS',
    );
    return dto(updated);
  },

  /** Rejects a pending transaction; refunds held funds for withdrawals. */
  async reject(txId: string, adminId: string | null, notes?: string) {
    // notifyUser must stay outside the transaction — see approve() above.
    const updated = await prisma.$transaction(async (db) => {
      const tx = await db.transaction.findUnique({ where: { id: txId } });
      if (!tx) throw new NotFoundError('Transaction not found');
      if (tx.status !== 'PENDING') throw new ConflictError(`Already ${tx.status.toLowerCase()}`);

      if (tx.type === 'WITHDRAWAL') {
        // Refund the held amount.
        await postLedger(db, {
          userId: tx.userId,
          amount: tx.amount,
          type: 'WITHDRAWAL',
          transactionId: tx.id,
          memo: 'Withdrawal rejected — refund',
        });
      }

      return db.transaction.update({
        where: { id: tx.id },
        data: {
          status: 'REJECTED',
          approvedById: adminId ?? undefined,
          approvedAt: new Date(),
          adminNotes: notes,
        },
      });
    });

    await notifyUser(
      updated.userId,
      `${updated.type === 'DEPOSIT' ? 'Deposit' : 'Withdrawal'} rejected`,
      `Your ${updated.type.toLowerCase()} of ৳ ${updated.amount.toString()} was rejected.${notes ? ` Reason: ${notes}` : ''}`,
      'WARNING',
    );
    return dto(updated);
  },

  /** Current user's transaction history. */
  async listMine(userId: string, opts: { type?: 'DEPOSIT' | 'WITHDRAWAL'; limit: number; offset: number }) {
    const where = { userId, ...(opts.type ? { type: opts.type } : {}) };
    const [rows, total] = await Promise.all([
      prisma.transaction.findMany({
        where,
        orderBy: { createdAt: 'desc' },
        skip: opts.offset,
        take: opts.limit,
      }),
      prisma.transaction.count({ where }),
    ]);
    return { items: rows.map(dto), total };
  },
};
