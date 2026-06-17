import { bot, ADMIN_CHAT_ID } from './client.js';
import { logger } from '../config/logger.js';
import { transactionService } from '../modules/transaction/transaction.service.js';

/**
 * Registers the inline-button callback handler then starts long-polling.
 * Only the configured admin chat may approve/reject; any other chat is ignored.
 * Idempotent because the service rejects non-PENDING transactions.
 */
export function registerBotHandlers(): void {
  if (!bot) return;
  const b = bot; // narrowed, stable reference for the deferred callbacks

  // Telegram calls are best-effort: callback queries expire (~15s) and a
  // failed answer/edit must never crash the process as an unhandledRejection.
  const safe = async (p: Promise<unknown>): Promise<void> => {
    try {
      await p;
    } catch (err) {
      logger.warn({ err }, 'telegram api call failed (ignored)');
    }
  };

  b.on('callback_query:data', async (ctx) => {
    const data = ctx.callbackQuery.data ?? '';
    const message = ctx.callbackQuery.message;
    const fromChat = String(message?.chat.id ?? '');

    // Authorisation: must originate from the admin chat.
    if (ADMIN_CHAT_ID && fromChat !== String(ADMIN_CHAT_ID)) {
      await safe(ctx.answerCallbackQuery({ text: 'Not authorised', show_alert: true }));
      return;
    }

    const match = /^tx:(approve|reject):([0-9a-f-]{36})$/.exec(data);
    if (!match) {
      await safe(ctx.answerCallbackQuery({ text: 'Unknown action' }));
      return;
    }
    const [, action, txId] = match;

    try {
      const result =
        action === 'approve'
          ? await transactionService.approve(txId, null)
          : await transactionService.reject(txId, null, 'Rejected via Telegram');

      await safe(ctx.answerCallbackQuery({
        text: `${result.type} ${action === 'approve' ? 'approved ✅' : 'rejected ❌'}`,
      }));
      if (message) {
        const tag = action === 'approve' ? '✅ APPROVED' : '❌ REJECTED';
        const prevText = 'text' in message ? (message.text ?? '') : '';
        await safe(b.api.editMessageText(message.chat.id, message.message_id, `${prevText}\n\n${tag}`));
      }
    } catch (err) {
      const msg = err instanceof Error ? err.message : 'Error';
      logger.error({ err, txId, action }, 'telegram approval failed');
      await safe(ctx.answerCallbackQuery({ text: msg.slice(0, 180), show_alert: true }));
    }
  });

  // Lightweight command for the admin.
  b.command('start', (ctx) => {
    void ctx.reply(`Smart Exchange approval bot.\nYour chat id: ${ctx.chat.id}`);
  });

  // grammY requires an explicit start AFTER handlers are registered.
  // start() resolves only when the bot stops, so we intentionally do not await it.
  void b.start({ onStart: () => logger.info('Telegram long-polling started') });
}
