import { PrismaClient } from '@prisma/client';
import { PrismaPg } from '@prisma/adapter-pg';
import { env } from './env.js';
import { logger } from './logger.js';

function makeClient() {
  const adapter = new PrismaPg({ connectionString: env.DATABASE_URL });
  return new PrismaClient({
    adapter,
    log: env.isDev
      ? [{ level: 'warn', emit: 'event' }, { level: 'error', emit: 'event' }]
      : [{ level: 'error', emit: 'event' }],
  });
}

/**
 * Singleton Prisma client. Reused across hot-reloads in dev to avoid
 * exhausting the connection pool.
 */
const globalForPrisma = globalThis as unknown as { prisma?: PrismaClient };

export const prisma = globalForPrisma.prisma ?? makeClient();

prisma.$on('error' as never, (e: unknown) => logger.error({ e }, 'prisma error'));

if (!env.isProd) globalForPrisma.prisma = prisma;
