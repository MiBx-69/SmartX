import { bot, ADMIN_CHAT_ID } from './client.js';
import { prisma } from '../config/prisma.js';
import { logger } from '../config/logger.js';

export interface ApprovalPayload {
  txId: string;
  kind: 'DEPOSIT' | 'WITHDRAWAL';
  amount: string;
  channel: string;
  userPhone: string;
  accountNumber?: string | null;
  referenceId?: string | null;
  /** Withdrawal only: handling fee + net payout the admin should actually send. */
  feeAmount?: string | null;
  netAmount?: string | null;
}

/**
 * Sends a transaction to the admin Telegram chat with inline Approve/Reject
 * buttons. callback_data encodes the action + tx id (parsed in handlers.ts).
 * No-op (returns false) when the bot is disabled.
 */
export async function sendApprovalRequest(p: ApprovalPayload): Promise<boolean> {
  if (!bot || !ADMIN_CHAT_ID) return false;

  const emoji = p.kind === 'DEPOSIT' ? '💰' : '🏧';
  const lines = [
    `${emoji} *${p.kind}* request`,
    ``,
    `*Amount:* ৳ ${p.amount}`,
    p.feeAmount ? `*Fee:* ৳ ${p.feeAmount}` : '',
    p.netAmount ? `*Pay (net):* ৳ ${p.netAmount}` : '',
    `*Channel:* ${p.channel}`,
    `*User:* ${p.userPhone}`,
    p.accountNumber ? `*Account:* ${p.accountNumber}` : '',
    p.referenceId ? `*Ref/TxID:* ${p.referenceId}` : '',
    ``,
    `_ID: ${p.txId}_`,
  ].filter(Boolean);

  try {
    const msg = await bot.api.sendMessage(ADMIN_CHAT_ID, lines.join('\n'), {
      parse_mode: 'Markdown',
      reply_markup: {
        inline_keyboard: [
          [
            { text: '✅ Approve', callback_data: `tx:approve:${p.txId}` },
            { text: '❌ Reject', callback_data: `tx:reject:${p.txId}` },
          ],
        ],
      },
    });
    await prisma.transaction.update({
      where: { id: p.txId },
      data: { telegramMessageId: String(msg.message_id), telegramSentAt: new Date() },
    });
    return true;
  } catch (err) {
    logger.error({ err, txId: p.txId }, 'Failed to send Telegram approval request');
    return false;
  }
}
