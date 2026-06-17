import bcrypt from 'bcryptjs';
import { prisma } from '../../config/prisma.js';
import { env } from '../../config/env.js';
import {
  BadRequestError,
  ConflictError,
  ForbiddenError,
  UnauthorizedError,
} from '../../core/errors.js';
import {
  generateRefreshToken,
  hashToken,
  signAccessToken,
} from './jwt.js';
import { generateReferralCode, normalisePhone } from './referralCode.js';
import { settingsService } from '../../services/settings.service.js';
import type {
  ChangePasswordInput,
  LoginInput,
  RegisterInput,
  SetWithdrawalPasswordInput,
} from './auth.schema.js';
import type { RoleName } from '@prisma/client';

/** Returns the freeze window in ms after a withdrawal password set/change. 0 = disabled. */
async function withdrawalFreezeMs(): Promise<number> {
  const enabled = await settingsService.get('withdraw_password_wait_enabled');
  if (enabled === 'false') return 0;
  const days = await settingsService.getNumber('withdraw_password_wait_days');
  return Math.max(1, days) * 86_400_000;
}

interface ClientMeta {
  ip?: string;
  userAgent?: string;
}
interface AuthResult {
  user: PublicUser;
  accessToken: string;
  refreshToken: string;
}
export interface PublicUser {
  id: string;
  phone: string;
  displayName: string | null;
  referralCode: string;
  role: RoleName;
  balance: string;
  mustChangePassword: boolean;
}

/** Parses a TTL string like "7d"/"15m" into milliseconds. */
function ttlToMs(ttl: string): number {
  const m = /^(\d+)([smhd])$/.exec(ttl);
  if (!m) return 7 * 24 * 60 * 60 * 1000;
  const n = Number(m[1]);
  const unit = { s: 1e3, m: 6e4, h: 36e5, d: 864e5 }[m[2]]!;
  return n * unit;
}

function toPublicUser(u: {
  id: string;
  phone: string;
  displayName: string | null;
  referralCode: string;
  role: { name: RoleName };
  balance: { toString(): string };
  mustChangePassword: boolean;
}): PublicUser {
  return {
    id: u.id,
    phone: u.phone,
    displayName: u.displayName,
    referralCode: u.referralCode,
    role: u.role.name,
    balance: u.balance.toString(),
    mustChangePassword: u.mustChangePassword,
  };
}

async function uniqueReferralCode(): Promise<string> {
  for (let i = 0; i < 5; i++) {
    const code = generateReferralCode();
    const exists = await prisma.user.findUnique({ where: { referralCode: code } });
    if (!exists) return code;
  }
  throw new Error('Could not generate a unique referral code');
}

async function issueTokens(
  user: { id: string; role: { name: RoleName }; permissions: string[] },
  meta: ClientMeta,
): Promise<{ accessToken: string; refreshToken: string }> {
  const accessToken = signAccessToken({
    sub: user.id,
    role: user.role.name,
    perms: user.permissions,
  });
  const { token, hash, family } = generateRefreshToken();
  await prisma.refreshToken.create({
    data: {
      userId: user.id,
      tokenHash: hash,
      family,
      expiresAt: new Date(Date.now() + ttlToMs(env.JWT_REFRESH_TTL)),
      ip: meta.ip,
      userAgent: meta.userAgent?.slice(0, 512),
    },
  });
  return { accessToken, refreshToken: token };
}

async function loadPermissions(roleId: string): Promise<string[]> {
  const rps = await prisma.rolePermission.findMany({
    where: { roleId },
    include: { permission: true },
  });
  return rps.map((rp) => rp.permission.key);
}

export const authService = {
  /**
   * SUPER_ADMIN bypass flag for testing: lets super admins skip time-based
   * gates (withdrawal-password freeze, account-change cooldown, spin credits)
   * so the whole system can be exercised end-to-end without waiting.
   */
  async isSuperAdmin(userId: string): Promise<boolean> {
    const u = await prisma.user.findUnique({
      where: { id: userId },
      select: { role: { select: { name: true } } },
    });
    return u?.role.name === 'SUPER_ADMIN';
  },

  async register(input: RegisterInput, meta: ClientMeta): Promise<AuthResult> {
    const phone = normalisePhone(input.phone);

    const existing = await prisma.user.findUnique({ where: { phone } });
    if (existing) throw new ConflictError('An account with this phone already exists', 'PHONE_TAKEN');

    // Resolve referrer — reject unknown codes or codes belonging to banned/inactive accounts.
    let referredById: string | null = null;
    if (input.referralCode) {
      const referrer = await prisma.user.findUnique({
        where: { referralCode: input.referralCode.toUpperCase() },
        select: { id: true, status: true },
      });
      if (!referrer || referrer.status !== 'ACTIVE') {
        throw new BadRequestError('Invalid referral code', 'INVALID_REFERRAL');
      }
      referredById = referrer.id;
    }

    const userRole = await prisma.role.findUnique({ where: { name: 'USER' } });
    if (!userRole) throw new Error('USER role missing — run db:seed');

    const passwordHash = await bcrypt.hash(input.password, env.BCRYPT_ROUNDS);
    const referralCode = await uniqueReferralCode();

    const user = await prisma.user.create({
      data: {
        phone,
        passwordHash,
        displayName: input.displayName,
        referralCode,
        referredById,
        roleId: userRole.id,
        acceptedTermsAt: new Date(),
      },
      include: { role: true },
    });

    const permissions = await loadPermissions(user.roleId);
    const tokens = await issueTokens({ id: user.id, role: user.role, permissions }, meta);
    return { user: toPublicUser(user), ...tokens };
  },

  async login(input: LoginInput, meta: ClientMeta): Promise<AuthResult> {
    const phone = normalisePhone(input.phone);
    const user = await prisma.user.findUnique({ where: { phone }, include: { role: true } });

    // Constant-ish time: always run a bcrypt compare to avoid user enumeration.
    const hash = user?.passwordHash ?? '$2a$12$invalidinvalidinvalidinvalidinvalidinvalidinv';
    const valid = await bcrypt.compare(input.password, hash);
    if (!user || !valid) throw new UnauthorizedError('Invalid phone or password', 'BAD_CREDENTIALS');

    if (user.status === 'BANNED' || user.status === 'SUSPENDED') {
      throw new ForbiddenError('Account is not active. Contact support.', 'ACCOUNT_BLOCKED');
    }

    await prisma.user.update({ where: { id: user.id }, data: { lastLoginAt: new Date() } });
    const permissions = await loadPermissions(user.roleId);
    const tokens = await issueTokens({ id: user.id, role: user.role, permissions }, meta);
    return { user: toPublicUser(user), ...tokens };
  },

  /**
   * Rotates a refresh token. Detects reuse of an already-revoked token and,
   * if found, revokes the entire token family (assume compromise).
   */
  async refresh(rawToken: string, meta: ClientMeta): Promise<AuthResult> {
    if (!rawToken) throw new UnauthorizedError('Missing refresh token');
    const tokenHash = hashToken(rawToken);
    const record = await prisma.refreshToken.findUnique({ where: { tokenHash } });

    if (!record) throw new UnauthorizedError('Invalid refresh token', 'REFRESH_INVALID');

    if (record.revoked || record.expiresAt < new Date()) {
      // Reuse / expired — nuke the family defensively.
      await prisma.refreshToken.updateMany({
        where: { family: record.family },
        data: { revoked: true },
      });
      throw new UnauthorizedError('Refresh token expired or reused', 'REFRESH_REUSED');
    }

    const user = await prisma.user.findUnique({
      where: { id: record.userId },
      include: { role: true },
    });
    if (!user || user.status === 'BANNED') throw new ForbiddenError('Account unavailable');

    // Revoke the old token, issue a new one in the same family.
    await prisma.refreshToken.update({ where: { id: record.id }, data: { revoked: true } });

    const permissions = await loadPermissions(user.roleId);
    const accessToken = signAccessToken({ sub: user.id, role: user.role.name, perms: permissions });
    const { token, hash } = generateRefreshToken();
    await prisma.refreshToken.create({
      data: {
        userId: user.id,
        tokenHash: hash,
        family: record.family, // keep lineage
        expiresAt: new Date(Date.now() + ttlToMs(env.JWT_REFRESH_TTL)),
        ip: meta.ip,
        userAgent: meta.userAgent?.slice(0, 512),
      },
    });
    return { user: toPublicUser(user), accessToken, refreshToken: token };
  },

  async logout(rawToken: string | undefined): Promise<void> {
    if (!rawToken) return;
    await prisma.refreshToken.updateMany({
      where: { tokenHash: hashToken(rawToken) },
      data: { revoked: true },
    });
  },

  /** Changes the login password after verifying the current one. */
  async changePassword(userId: string, input: ChangePasswordInput): Promise<void> {
    const user = await prisma.user.findUniqueOrThrow({
      where: { id: userId },
      select: { passwordHash: true },
    });
    const valid = await bcrypt.compare(input.currentPassword, user.passwordHash);
    if (!valid) throw new BadRequestError('Current password is incorrect', 'BAD_PASSWORD');
    if (input.newPassword === input.currentPassword) {
      throw new BadRequestError('New password must be different', 'SAME_PASSWORD');
    }
    const passwordHash = await bcrypt.hash(input.newPassword, env.BCRYPT_ROUNDS);
    await prisma.user.update({ where: { id: userId }, data: { passwordHash, mustChangePassword: false } });
    // Revoke all refresh sessions so other devices must re-authenticate.
    await prisma.refreshToken.updateMany({ where: { userId, revoked: false }, data: { revoked: true } });
  },

  /**
   * Sets or changes the withdrawal password. Changing one requires the current
   * withdrawal password. Either action freezes withdrawals for 24h (security).
   */
  async setWithdrawalPassword(
    userId: string,
    input: SetWithdrawalPasswordInput,
  ): Promise<{ frozenUntil: Date | null }> {
    const user = await prisma.user.findUniqueOrThrow({
      where: { id: userId },
      select: { withdrawalPasswordHash: true },
    });
    if (user.withdrawalPasswordHash) {
      if (!input.currentPassword) {
        throw new BadRequestError('Enter your current withdrawal password', 'WITHDRAWAL_PW_REQUIRED');
      }
      const valid = await bcrypt.compare(input.currentPassword, user.withdrawalPasswordHash);
      if (!valid) throw new BadRequestError('Current withdrawal password is incorrect', 'BAD_WITHDRAWAL_PW');
    }
    const withdrawalPasswordHash = await bcrypt.hash(input.withdrawalPassword, env.BCRYPT_ROUNDS);
    const now = new Date();
    const freezeMs = await withdrawalFreezeMs();
    await prisma.user.update({
      where: { id: userId },
      data: { withdrawalPasswordHash, withdrawalPasswordSetAt: now },
    });
    return { frozenUntil: freezeMs > 0 ? new Date(now.getTime() + freezeMs) : null };
  },

  /** Whether a withdrawal password exists and any active freeze window. */
  async withdrawalSecurity(userId: string): Promise<{ hasWithdrawalPassword: boolean; frozenUntil: Date | null }> {
    const [user, freezeMs, superAdmin] = await Promise.all([
      prisma.user.findUniqueOrThrow({
        where: { id: userId },
        select: { withdrawalPasswordHash: true, withdrawalPasswordSetAt: true },
      }),
      withdrawalFreezeMs(),
      this.isSuperAdmin(userId),
    ]);
    // Super admins never show as frozen in development (testing bypass).
    if ((env.isDev && superAdmin) || freezeMs === 0 || !user.withdrawalPasswordSetAt) {
      return { hasWithdrawalPassword: !!user.withdrawalPasswordHash, frozenUntil: null };
    }
    const until = new Date(user.withdrawalPasswordSetAt.getTime() + freezeMs);
    return {
      hasWithdrawalPassword: !!user.withdrawalPasswordHash,
      frozenUntil: until.getTime() > Date.now() ? until : null,
    };
  },

  /** Verifies the withdrawal password; throws if unset or incorrect. */
  async verifyWithdrawalPassword(userId: string, password: string): Promise<void> {
    const user = await prisma.user.findUniqueOrThrow({
      where: { id: userId },
      select: { withdrawalPasswordHash: true },
    });
    if (!user.withdrawalPasswordHash) {
      throw new BadRequestError('Set a withdrawal password in your profile first', 'NO_WITHDRAWAL_PW');
    }
    const valid = await bcrypt.compare(password, user.withdrawalPasswordHash);
    if (!valid) throw new BadRequestError('Incorrect withdrawal password', 'BAD_WITHDRAWAL_PW');
  },

  /** Verifies the withdrawal password AND that the 24h freeze has elapsed. */
  async assertWithdrawalAllowed(userId: string, password: string): Promise<void> {
    const user = await prisma.user.findUniqueOrThrow({
      where: { id: userId },
      select: { withdrawalPasswordHash: true, withdrawalPasswordSetAt: true },
    });
    if (!user.withdrawalPasswordHash) {
      throw new BadRequestError('Set a withdrawal password in your profile first', 'NO_WITHDRAWAL_PW');
    }
    const valid = await bcrypt.compare(password, user.withdrawalPasswordHash);
    if (!valid) throw new BadRequestError('Incorrect withdrawal password', 'BAD_WITHDRAWAL_PW');
    // SUPER_ADMIN bypass is only active in development to enable end-to-end testing.
    if (env.isDev && await this.isSuperAdmin(userId)) return;
    const freezeMs = await withdrawalFreezeMs();
    const frozenUntil =
      freezeMs > 0 && user.withdrawalPasswordSetAt
        ? new Date(user.withdrawalPasswordSetAt.getTime() + freezeMs)
        : null;
    if (frozenUntil && frozenUntil.getTime() > Date.now()) {
      throw new ForbiddenError(
        `Withdrawals are temporarily locked after a security change. Available after ${frozenUntil.toISOString()}`,
        'WITHDRAWAL_FROZEN',
        { frozenUntil },
      );
    }

    // Schedule check: blocked days + time window (Bangladesh time = UTC+6).
    const schedEnabled = await settingsService.get('withdrawal_schedule_enabled');
    if (schedEnabled !== 'false') {
      const BD_OFFSET_MS = 6 * 60 * 60 * 1000;
      const bdNow = new Date(Date.now() + BD_OFFSET_MS);
      const dayOfWeek = bdNow.getUTCDay(); // 0=Sun … 6=Sat
      const hour = bdNow.getUTCHours();

      const raw = (await settingsService.get('withdrawal_blocked_days')) ?? '5,6';
      const blockedDays = raw.split(',').map(Number).filter((n) => !isNaN(n));
      if (blockedDays.includes(dayOfWeek)) {
        throw new ForbiddenError(
          'Withdrawals are not available on Friday and Saturday. Please try again on a working day.',
          'WITHDRAWAL_SCHEDULE_DAY',
        );
      }

      const openHour = await settingsService.getNumber('withdrawal_open_hour');
      const closeHour = await settingsService.getNumber('withdrawal_close_hour');
      if (hour < openHour || hour >= closeHour) {
        const fmt = (h: number) => `${String(h).padStart(2, '0')}:00`;
        throw new ForbiddenError(
          `Withdrawals are only available between ${fmt(openHour)} – ${fmt(closeHour)} (BD time). Please try again later.`,
          'WITHDRAWAL_SCHEDULE_TIME',
          { openHour, closeHour },
        );
      }
    }
  },
};
