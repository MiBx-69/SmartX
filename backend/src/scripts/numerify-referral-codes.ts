/**
 * One-off maintenance: convert any existing non-numeric referral codes to
 * unique numeric ones (matches the current numeric-only generator).
 *
 * Run with:  npm run referral:numerify
 *
 * Safe to run repeatedly — users whose code is already all-digits are skipped.
 * NOTE: a user's referral code changes here, so previously-shared links using
 * an old alphanumeric code will stop resolving. This is intended per request.
 */
import { prisma } from '../config/prisma.js';
import { generateReferralCode } from '../modules/auth/referralCode.js';
import { logger } from '../config/logger.js';

async function uniqueNumericCode(): Promise<string> {
  for (let i = 0; i < 10; i++) {
    const code = generateReferralCode();
    const exists = await prisma.user.findUnique({ where: { referralCode: code } });
    if (!exists) return code;
  }
  throw new Error('Could not generate a unique numeric referral code');
}

async function main() {
  const users = await prisma.user.findMany({ select: { id: true, referralCode: true } });
  const nonNumeric = users.filter((u) => !/^\d+$/.test(u.referralCode));

  logger.info(`${users.length} users, ${nonNumeric.length} with non-numeric referral codes`);

  let updated = 0;
  for (const u of nonNumeric) {
    const code = await uniqueNumericCode();
    await prisma.user.update({ where: { id: u.id }, data: { referralCode: code } });
    logger.info(`  ${u.referralCode} -> ${code}`);
    updated += 1;
  }

  logger.info(`Done. Updated ${updated} referral code(s).`);
}

main()
  .catch((e) => {
    logger.error({ e }, 'numerify-referral-codes failed');
    process.exitCode = 1;
  })
  .finally(() => prisma.$disconnect());
