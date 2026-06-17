import { Router } from 'express';
import { settingsService } from '../../services/settings.service.js';
import { paymentMethodService } from '../payment/paymentMethod.service.js';
import { asyncHandler, ok } from '../../core/http.js';

const router = Router();

/** Public client config: deposit/withdrawal limits, feature flags, channels. */
router.get(
  '/public',
  asyncHandler(async (_req, res) => {
    const [s, channels] = await Promise.all([
      settingsService.getAll(),
      paymentMethodService.availableChannels(),
    ]);
    return ok(res, {
      minDeposit: s.min_deposit,
      maxDeposit: s.max_deposit,
      minWithdrawal: s.min_withdrawal,
      maxWithdrawal: s.max_withdrawal,
      withdrawalFeePercent: s.withdrawal_fee_percent ?? '0',
      depositInstructions: s.deposit_instructions,
      withdrawalInstructions: s.withdrawal_instructions,
      supportTelegramUrl: s.support_telegram_url ?? '',
      supportTelegramUsername: s.support_telegram_username ?? '',
      // Feature flags (string 'true'/'false' — frontend coerces to boolean)
      depositEnabled: s.deposit_enabled !== 'false',
      withdrawalEnabled: s.withdrawal_enabled !== 'false',
      referralEnabled: s.referral_enabled !== 'false',
      supportEnabled: s.support_enabled !== 'false',
      // Security timeout settings (for UI display)
      withdrawAccountWaitDays: s.withdraw_account_wait_days ?? '3',
      withdrawAccountWaitEnabled: s.withdraw_account_wait_enabled !== 'false',
      withdrawPasswordWaitDays: s.withdraw_password_wait_days ?? '1',
      withdrawPasswordWaitEnabled: s.withdraw_password_wait_enabled !== 'false',
      // Withdrawal schedule (for UI display — enforcement is server-side)
      withdrawalScheduleEnabled: s.withdrawal_schedule_enabled !== 'false',
      withdrawalBlockedDays: s.withdrawal_blocked_days ?? '5,6',
      withdrawalOpenHour: Number(s.withdrawal_open_hour ?? '10'),
      withdrawalCloseHour: Number(s.withdrawal_close_hour ?? '17'),
      channels,
    });
  }),
);

export default router;
