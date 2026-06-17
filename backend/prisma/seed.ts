import crypto from 'node:crypto';
import bcrypt from 'bcryptjs';
import { PrismaClient, RoleName } from '@prisma/client';

const prisma = new PrismaClient();

/**
 * Numeric-only referral code (digits 0-9, first digit 1-9). Inlined here so the
 * seed has no dependency on src/ — the production runtime image only ships dist/.
 * Keep in sync with src/modules/auth/referralCode.ts.
 */
function generateReferralCode(length = 8): string {
  const bytes = crypto.randomBytes(length);
  let out = String(1 + (bytes[0] % 9));
  for (let i = 1; i < length; i++) out += String(bytes[i] % 10);
  return out;
}

// Canonical permission catalogue.
const PERMISSIONS = [
  'user.view', 'user.ban', 'user.balance.adjust',
  'plan.view', 'plan.create', 'plan.update', 'plan.delete',
  'tx.view', 'tx.approve', 'tx.reject',
  'referral.config', 'settings.update', 'paymentmethod.manage',
  'notification.send', 'audit.view', 'analytics.view',
];

const ROLE_PERMISSIONS: Record<RoleName, string[]> = {
  USER: [],
  MODERATOR: ['user.view', 'user.ban', 'tx.view', 'notification.send', 'audit.view'],
  ADMIN: PERMISSIONS, // everything except super-admin-only system ops
  SUPER_ADMIN: PERMISSIONS,
};

async function main(): Promise<void> {
  // Permissions
  for (const key of PERMISSIONS) {
    await prisma.permission.upsert({ where: { key }, update: {}, create: { key } });
  }

  // Roles + role-permission links
  for (const name of Object.keys(ROLE_PERMISSIONS) as RoleName[]) {
    const role = await prisma.role.upsert({
      where: { name },
      update: {},
      create: { name, description: `${name} role` },
    });
    for (const key of ROLE_PERMISSIONS[name]) {
      const perm = await prisma.permission.findUnique({ where: { key } });
      if (perm) {
        await prisma.rolePermission.upsert({
          where: { roleId_permissionId: { roleId: role.id, permissionId: perm.id } },
          update: {},
          create: { roleId: role.id, permissionId: perm.id },
        });
      }
    }
  }

  // Super admin (credentials overridable via env)
  const superRole = await prisma.role.findUniqueOrThrow({ where: { name: 'SUPER_ADMIN' } });
  const adminPhone = process.env.SEED_ADMIN_PHONE ?? '+8801700000000';
  const adminPass = process.env.SEED_ADMIN_PASSWORD ?? 'ChangeMe@12345';
  await prisma.user.upsert({
    where: { phone: adminPhone },
    update: {},
    create: {
      phone: adminPhone,
      passwordHash: await bcrypt.hash(adminPass, 12),
      displayName: 'Super Admin',
      referralCode: generateReferralCode(),
      roleId: superRole.id,
      kycVerified: true,
    },
  });

  // Referral commission tiers (level 1-3)
  const tiers = [
    { level: 1, commissionPercent: 10 },
    { level: 2, commissionPercent: 5 },
    { level: 3, commissionPercent: 2 },
  ];
  for (const t of tiers) {
    await prisma.referralConfig.upsert({
      where: { level: t.level },
      update: { commissionPercent: t.commissionPercent },
      create: t,
    });
  }

  // Default system settings
  const settings: Record<string, string> = {
    min_deposit: '500',
    max_deposit: '100000',
    min_withdrawal: '500',
    max_withdrawal: '50000',
    deposit_instructions: 'Send money to the assigned number, then submit the transaction ID.',
    withdrawal_instructions: 'Withdrawals are processed manually within 24 hours after approval.',
    support_telegram_url: 'https://t.me/your_admin_username',
  };
  for (const [key, value] of Object.entries(settings)) {
    await prisma.systemSetting.upsert({ where: { key }, update: {}, create: { key, value } });
  }

  // Sample investment plans
  const plans = [
    { name: 'Starter', price: 1000, dailyProfitPercent: 1.5, expiryValue: 30 },
    { name: 'Silver', price: 5000, dailyProfitPercent: 2.0, expiryValue: 45 },
    { name: 'Gold', price: 20000, dailyProfitPercent: 2.5, expiryValue: 60 },
  ];
  let pos = 0;
  for (const p of plans) {
    const existing = await prisma.investmentPlan.findFirst({ where: { name: p.name } });
    if (!existing) {
      await prisma.investmentPlan.create({
        data: {
          name: p.name,
          price: p.price,
          dailyProfitPercent: p.dailyProfitPercent,
          expiryUnit: 'DAYS',
          expiryValue: p.expiryValue,
          durationDays: p.expiryValue,
          position: pos++,
        },
      });
    }
  }

  // Sample payment methods (rotating Bkash/Nagad numbers + crypto)
  const methods = [
    { channel: 'BKASH' as const, label: 'Personal 1', accountValue: '01711111111', rotationOrder: 0 },
    { channel: 'BKASH' as const, label: 'Personal 2', accountValue: '01722222222', rotationOrder: 1 },
    { channel: 'NAGAD' as const, label: 'Personal', accountValue: '01733333333', rotationOrder: 0 },
    {
      channel: 'CRYPTO' as const,
      label: 'USDT TRC20',
      accountValue: 'TXxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxx',
      rotationOrder: 0,
    },
  ];
  for (const m of methods) {
    const exists = await prisma.paymentMethod.findFirst({
      where: { channel: m.channel, accountValue: m.accountValue },
    });
    if (!exists) {
      await prisma.paymentMethod.create({
        data: { ...m, instructions: 'Send the exact amount, then submit your TxID below.' },
      });
    }
  }

  // Lucky-spin wheel prizes (weights drive probability; amount 0 = no win)
  const prizes = [
    { label: '৳10', amount: 10, weight: 30, color: '#2F5BEA', position: 0 },
    { label: '৳20', amount: 20, weight: 20, color: '#0FB67A', position: 1 },
    { label: 'Try again', amount: 0, weight: 25, color: '#64708A', position: 2 },
    { label: '৳50', amount: 50, weight: 12, color: '#22A7F0', position: 3 },
    { label: '৳100', amount: 100, weight: 8, color: '#E0A227', position: 4 },
    { label: '৳500', amount: 500, weight: 3, color: '#E23D49', position: 5 },
  ];
  if ((await prisma.spinPrize.count()) === 0) {
    for (const p of prizes) await prisma.spinPrize.create({ data: p });
  }

  // eslint-disable-next-line no-console
  console.log(`✅ Seed complete. Super admin: ${adminPhone} / ${adminPass}`);
}

main()
  .catch((e) => {
    // eslint-disable-next-line no-console
    console.error(e);
    process.exit(1);
  })
  .finally(() => prisma.$disconnect());
