import { createApp } from './app.js';
import { env } from './config/env.js';
import { logger } from './config/logger.js';
import { prisma } from './config/prisma.js';
import { redis } from './config/redis.js';
import { registerBotHandlers } from './bot/handlers.js';
import { bot } from './bot/client.js';
import { startAccrualScheduler } from './services/scheduler.js';

async function main(): Promise<void> {
  await prisma.$connect();
  logger.info('Database connected');

  // Telegram approval bot (no-op if not configured).
  registerBotHandlers();

  // Daily profit accrual (catch-up on boot, then daily).
  startAccrualScheduler();

  const app = createApp();
  const server = app.listen(env.PORT, () => {
    logger.info(`🚀 Smart Exchange API on http://localhost:${env.PORT}${env.API_PREFIX}`);
  });

  // --- Graceful shutdown ---
  const shutdown = async (signal: string): Promise<void> => {
    logger.info({ signal }, 'Shutting down...');
    if (bot) await bot.stop().catch(() => undefined);
    server.close(async () => {
      await prisma.$disconnect();
      if (redis) await redis.quit();
      logger.info('Shutdown complete');
      process.exit(0);
    });
    // Force-exit if connections hang
    setTimeout(() => process.exit(1), 10_000).unref();
  };

  process.on('SIGTERM', () => void shutdown('SIGTERM'));
  process.on('SIGINT', () => void shutdown('SIGINT'));
  process.on('unhandledRejection', (reason) => logger.error({ reason }, 'unhandledRejection'));
  process.on('uncaughtException', (err) => {
    logger.fatal({ err }, 'uncaughtException');
    process.exit(1);
  });
}

main().catch((err) => {
  logger.fatal({ err }, 'Fatal startup error');
  process.exit(1);
});
