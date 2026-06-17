import { z } from 'zod';

export const channelEnum = z.enum(['BKASH', 'NAGAD', 'CRYPTO', 'BINANCE']);

const amount = z.coerce.number().positive('Amount must be positive').max(1_000_000_000);

export const depositInfoQuery = z.object({ channel: channelEnum });

export const depositSchema = z.object({
  channel: channelEnum,
  paymentMethodId: z.string().uuid(),
  amount,
  accountNumber: z.string().trim().min(3).max(120).optional(), // sender's number/wallet
  referenceId: z.string().trim().min(3).max(120), // provider TxID / proof
});

export const withdrawalSchema = z.object({
  channel: channelEnum,
  amount,
  // Required: the user's separate withdrawal password (verified server-side).
  withdrawalPassword: z.string().min(1, 'Enter your withdrawal password'),
  // Payout goes to the saved withdrawal account for this channel (resolved server-side).
});

export const historyQuery = z.object({
  type: z.enum(['DEPOSIT', 'WITHDRAWAL']).optional(),
  limit: z.coerce.number().int().min(1).max(50).default(20),
  offset: z.coerce.number().int().min(0).default(0),
});

export const rejectSchema = z.object({ notes: z.string().trim().max(300).optional() });

export type DepositInput = z.infer<typeof depositSchema>;
export type WithdrawalInput = z.infer<typeof withdrawalSchema>;
