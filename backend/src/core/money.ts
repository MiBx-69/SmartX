import { Prisma } from '@prisma/client';

/**
 * Money helpers built on Prisma.Decimal to avoid floating-point drift.
 * All monetary math in the app must go through Decimal, never JS numbers.
 */
export type Decimal = Prisma.Decimal;
export const D = (v: Prisma.Decimal.Value): Decimal => new Prisma.Decimal(v);

export const ZERO = D(0);

/** Rounds to 2 dp (BDT minor unit) using banker's-safe half-up. */
export function money(v: Prisma.Decimal.Value): Decimal {
  return D(v).toDecimalPlaces(2, Prisma.Decimal.ROUND_HALF_UP);
}

/** percent of base, e.g. percentOf(1000, 2.5) => 25.00 */
export function percentOf(base: Prisma.Decimal.Value, percent: Prisma.Decimal.Value): Decimal {
  return money(D(base).mul(D(percent)).div(100));
}

export function gte(a: Prisma.Decimal.Value, b: Prisma.Decimal.Value): boolean {
  return D(a).gte(D(b));
}
export function lt(a: Prisma.Decimal.Value, b: Prisma.Decimal.Value): boolean {
  return D(a).lt(D(b));
}
