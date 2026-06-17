import { describe, it, expect } from 'vitest';
import { money, percentOf, gte, lt, D } from './money.js';

describe('money', () => {
  it('rounds to 2 decimal places (half-up)', () => {
    expect(money(10.005).toString()).toBe('10.01');
    expect(money(10.004).toString()).toBe('10');
    expect(money('1000').toString()).toBe('1000');
  });

  it('handles large values without float drift', () => {
    expect(money('999999999.99').toString()).toBe('999999999.99');
  });
});

describe('percentOf', () => {
  it('computes a percentage of a base', () => {
    expect(percentOf(1000, 2.5).toString()).toBe('25');
    expect(percentOf(5000, 2).toString()).toBe('100');
  });

  it('rounds the result to 2dp', () => {
    expect(percentOf(333, 1.5).toString()).toBe('5'); // 4.995 -> 5.00
  });

  it('returns zero for a zero percent', () => {
    expect(percentOf(1000, 0).toString()).toBe('0');
  });
});

describe('comparisons', () => {
  it('gte / lt behave correctly', () => {
    expect(gte(100, 100)).toBe(true);
    expect(gte(100, 100.01)).toBe(false);
    expect(lt(99.99, 100)).toBe(true);
    expect(lt(100, 100)).toBe(false);
  });

  it('D constructs a Decimal', () => {
    expect(D(5).plus(D(5)).toString()).toBe('10');
  });
});
