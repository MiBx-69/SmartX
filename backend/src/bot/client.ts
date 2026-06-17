import { Bot } from 'grammy';
import { env } from '../config/env.js';
import { logger } from '../config/logger.js';

/**
 * Shared Telegram bot instance. Null when TELEGRAM_BOT_TOKEN is unset —
 * the platform still works; transactions simply wait for admin-panel approval.
 * Uses long-polling (no public webhook needed for dev/small deployments).
 *
 * grammY uses native fetch with a clean dependency tree (no `request`).
 */
export const bot: Bot | null = env.telegramEnabled
  ? new Bot(env.TELEGRAM_BOT_TOKEN as string)
  : null;

export const ADMIN_CHAT_ID = env.TELEGRAM_ADMIN_CHAT_ID;

if (bot) {
  bot.catch((err) => logger.error({ err: err.message }, 'telegram bot error'));
  logger.info('Telegram approval bot enabled (polling)');
}
