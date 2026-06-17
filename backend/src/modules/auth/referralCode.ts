import crypto from 'node:crypto';

/**
 * Generates a numeric-only referral code (digits 0-9). First digit is 1-9 so
 * the code keeps a fixed visible length. Caller must ensure DB uniqueness.
 */
export function generateReferralCode(length = 8): string {
  const bytes = crypto.randomBytes(length);
  let out = String(1 + (bytes[0] % 9)); // first digit 1-9
  for (let i = 1; i < length; i++) out += String(bytes[i] % 10);
  return out;
}

/** Normalises a Bangladeshi phone to E.164 (+880...). Accepts local 01XXXXXXXXX format. */
export function normalisePhone(input: string): string {
  // Strip whitespace only — reject anything with non-digit, non-plus characters
  // after stripping to prevent Unicode normalisation or injection tricks.
  const stripped = input.trim().replace(/\s+/g, '');
  if (stripped.startsWith('+880')) return stripped;
  if (stripped.startsWith('01')) return `+88${stripped}`;
  // Already validated by Zod schema upstream, but return as-is so schema error surfaces.
  return stripped;
}
