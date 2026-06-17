import { describe, it, expect } from 'vitest';
import { generateReferralCode, normalisePhone } from './referralCode.js';

describe('normalisePhone', () => {
  it('converts local 01XXXXXXXXX to E.164', () => {
    expect(normalisePhone('01712345678')).toBe('+8801712345678');
  });
  it('keeps an already-E.164 number', () => {
    expect(normalisePhone('+8801712345678')).toBe('+8801712345678');
  });
  it('strips whitespace', () => {
    expect(normalisePhone(' 01712345678 ')).toBe('+8801712345678');
  });
});

describe('generateReferralCode', () => {
  it('produces the requested length', () => {
    expect(generateReferralCode().length).toBe(8);
    expect(generateReferralCode(10).length).toBe(10);
  });
  it('uses digits only, first digit non-zero', () => {
    const code = generateReferralCode(200);
    expect(code).toMatch(/^[1-9][0-9]+$/);
  });
  it('is highly unlikely to collide', () => {
    const codes = new Set(Array.from({ length: 500 }, () => generateReferralCode()));
    expect(codes.size).toBeGreaterThan(495);
  });
});
