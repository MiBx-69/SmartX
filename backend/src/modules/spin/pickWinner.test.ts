import { describe, expect, it } from 'vitest';
import { pickWinner, type SpinOdds } from './spin.service.js';

/** Fake prize with a Decimal-like amount. */
const prize = (id: string, amount: number, weight = 1) => ({
  id,
  label: id,
  amount: { toNumber: () => amount },
  weight,
});

// The admin-configured wheel from the spec: 20 / 30 / 50 / 2,999 / 4,000 / 35,792.
const wheel = [
  prize('p20', 20),
  prize('p30', 30),
  prize('p50', 50),
  prize('p2999', 2999),
  prize('p4000', 4000),
  prize('p35792', 35792),
];

const odds: SpinOdds = { min: 20, max: 50, midMax: 5000, midChancePercent: 3, highChancePercent: 0.05 };

/** rng that returns the given values in order. */
const seq = (...values: number[]) => {
  let i = 0;
  return () => values[i++] ?? 0;
};

const amountAt = (index: number) => wheel[index].amount.toNumber();

describe('pickWinner tiered odds', () => {
  it('awards a LOW prize (20–50) on an ordinary roll', () => {
    // tier roll 0.50*100 = 50 → low; weighted pick lands inside the low pool.
    const idx = pickWinner(wheel, odds, seq(0.5, 0.5));
    expect(amountAt(idx)).toBeLessThanOrEqual(50);
  });

  it('awards a MID prize (2,999/4,000) only inside the 3% window', () => {
    // tier roll 0.01*100 = 1 → within [0.05, 3.05) → mid tier.
    const idx = pickWinner(wheel, odds, seq(0.01, 0.5));
    expect([2999, 4000]).toContain(amountAt(idx));
  });

  it('awards the HIGH prize (35,792) only inside the 0.05% window', () => {
    // tier roll 0.0001*100 = 0.01 → below 0.05 → high tier.
    const idx = pickWinner(wheel, odds, seq(0.0001, 0.5));
    expect(amountAt(idx)).toBe(35792);
  });

  it('falls back to LOW when a rolled tier has no prizes', () => {
    const noJackpots = wheel.slice(0, 4); // 20/30/50/2999 — no high tier
    const idx = pickWinner(noJackpots, odds, seq(0.0001, 0.5));
    expect(noJackpots[idx].amount.toNumber()).toBeLessThanOrEqual(50);
  });

  it('falls back to the lowest positive prize when nothing is in band', () => {
    const bigOnly = [prize('a', 2999), prize('b', 4000)];
    const idx = pickWinner(bigOnly, odds, seq(0.9, 0.5));
    expect(bigOnly[idx].amount.toNumber()).toBe(2999);
  });

  it('keeps the long-run distribution low-biased (statistical sanity)', () => {
    const draws = 20000;
    let low = 0;
    let mid = 0;
    let high = 0;
    for (let i = 0; i < draws; i++) {
      const a = amountAt(pickWinner(wheel, odds));
      if (a <= 50) low++;
      else if (a <= 5000) mid++;
      else high++;
    }
    // Defaults: low ≈ 96.95%, mid ≈ 3%, high ≈ 0.05%. Generous bounds so the
    // test never flakes while still catching a broken bias.
    expect(low / draws).toBeGreaterThan(0.94);
    expect(mid / draws).toBeLessThan(0.06);
    expect(high).toBeLessThan(60); // expected ~10 of 20,000
  });
});
