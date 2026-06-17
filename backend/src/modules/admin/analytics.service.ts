import { prisma } from '../../config/prisma.js';

interface DayBucket {
  date: string; // YYYY-MM-DD
  deposits: string;
  withdrawals: string;
  signups: number;
}

/**
 * Daily time-series for the last N days. Uses a generated date series so days
 * with no activity still appear (zero-filled) — important for clean charts.
 */
export const analyticsService = {
  async timeSeries(days = 14): Promise<DayBucket[]> {
    const rows = await prisma.$queryRaw<
      { date: Date; deposits: string; withdrawals: string; signups: bigint }[]
    >`
      WITH series AS (
        SELECT generate_series(
          date_trunc('day', now()) - (${days - 1} || ' days')::interval,
          date_trunc('day', now()),
          '1 day'
        )::date AS d
      )
      SELECT
        s.d AS date,
        COALESCE(SUM(t.amount) FILTER (WHERE t.type = 'DEPOSIT' AND t.status = 'COMPLETED'), 0) AS deposits,
        COALESCE(SUM(t.amount) FILTER (WHERE t.type = 'WITHDRAWAL' AND t.status = 'COMPLETED'), 0) AS withdrawals,
        COUNT(DISTINCT u.id) AS signups
      FROM series s
      LEFT JOIN "Transaction" t ON date_trunc('day', t."createdAt")::date = s.d
      LEFT JOIN "User" u ON date_trunc('day', u."createdAt")::date = s.d
      GROUP BY s.d
      ORDER BY s.d ASC
    `;

    return rows.map((r) => ({
      date: r.date.toISOString().slice(0, 10),
      deposits: String(r.deposits),
      withdrawals: String(r.withdrawals),
      signups: Number(r.signups),
    }));
  },
};
