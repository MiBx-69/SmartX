import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { useTranslation } from 'react-i18next';
import {
  ShieldCheck, Plus, Lock, X, Wallet, ArrowRight, Info,
} from 'lucide-react';
import { Card } from '@/components/ui/Card';
import { Button } from '@/components/ui/Button';
import { Input } from '@/components/ui/Input';
import { useToast } from '@/components/ui/toast';
import { CHANNEL_LABELS } from '@/components/ChannelPicker';
import {
  usePublicSettings, useCreateWithdrawal, useUserSummary, useWithdrawalAccounts,
  useWithdrawalSecurity,
} from '@/lib/queries';
import { apiError } from '@/lib/api';
import { formatMoney } from '@/lib/format';

const QUICK_AMOUNTS = [500, 1000, 2000, 5000, 10000, 20000, 50000];

export default function Withdraw() {
  const { t } = useTranslation();
  const navigate = useNavigate();
  const toast = useToast();

  const { data: settings } = usePublicSettings();
  const { data: summary } = useUserSummary(true);
  const { data: wa } = useWithdrawalAccounts(true);
  const { data: sec } = useWithdrawalSecurity(true);
  const createWithdrawal = useCreateWithdrawal();

  const [amount, setAmount] = useState('');
  const [channel, setChannel] = useState<string | null>(null);
  const [windowOpen, setWindowOpen] = useState(false);
  const [wpassword, setWpassword] = useState('');

  const savedChannels = wa?.accounts.map((a) => a.channel) ?? [];
  const selectedAccount = wa?.accounts.find((a) => a.channel === channel);

  const balance = Number(summary?.balance ?? 0);
  const min = Number(settings?.minWithdrawal ?? 0);
  const max = Number(settings?.maxWithdrawal ?? Infinity);
  const feePercent = Number(settings?.withdrawalFeePercent ?? 0);
  const amt = Number(amount);
  const amountValid = Boolean(amount) && Number.isFinite(amt) && amt >= min && amt <= max && amt <= balance;

  const fee = Math.round((amt * feePercent) / 100 * 100) / 100;
  const net = Math.round((amt - fee) * 100) / 100;

  const hasWp = sec?.hasWithdrawalPassword ?? false;
  const frozenUntil = sec?.frozenUntil ? new Date(sec.frozenUntil) : null;

  // Check withdrawal schedule (Bangladesh time = UTC+6)
  const scheduleBlock = (() => {
    if (!settings?.withdrawalScheduleEnabled) return null;
    const BD_OFFSET_MS = 6 * 60 * 60 * 1000;
    const bdNow = new Date(Date.now() + BD_OFFSET_MS);
    const day = bdNow.getUTCDay();
    const hour = bdNow.getUTCHours();
    const blockedDays = (settings.withdrawalBlockedDays ?? '5,6').split(',').map(Number);
    const DAY_NAMES = ['Sunday','Monday','Tuesday','Wednesday','Thursday','Friday','Saturday'];
    const open = settings.withdrawalOpenHour ?? 10;
    const close = settings.withdrawalCloseHour ?? 17;
    const fmt = (h: number) => `${String(h % 12 || 12).toString()}:00 ${h < 12 ? 'AM' : 'PM'}`;
    if (blockedDays.includes(day)) {
      const offDays = blockedDays.map((d) => DAY_NAMES[d]).join(' & ');
      return `Withdrawals are not available on ${offDays}. Withdrawal is allowed ${fmt(open)} – ${fmt(close)} BD time on working days.`;
    }
    if (hour < open || hour >= close) {
      return `Withdrawal is only allowed from ${fmt(open)} to ${fmt(close)} BD time on working days.`;
    }
    return null;
  })();

  function openWindow(c: string) {
    if (scheduleBlock) {
      toast(scheduleBlock, 'warning');
      return;
    }
    setChannel(c);
    setWpassword('');
    setWindowOpen(true);
  }
  function closeWindow() {
    if (createWithdrawal.isPending) return;
    setWindowOpen(false);
  }

  async function confirmWithdraw() {
    if (createWithdrawal.isPending || !channel) return;
    if (scheduleBlock) { toast(scheduleBlock, 'warning'); return; }
    if (!amountValid) return toast(t('tx.amountRange', { min, max }), 'error');
    if (!wpassword) return toast(t('tx.withdrawalPasswordPrompt'), 'error');
    try {
      await createWithdrawal.mutateAsync({ channel, amount: amt, withdrawalPassword: wpassword });
      setWindowOpen(false);
      setWpassword('');
      toast(t('tx.withdrawOk'), 'success');
      navigate('/history');
    } catch (err) {
      toast(apiError(err, t('errors.generic')), 'error');
    }
  }

  if (settings && settings.withdrawalEnabled === false) {
    return (
      <div className="space-y-4">
        <h1 className="text-xl font-bold text-ink">{t('tx.withdrawTitle')}</h1>
        <Card className="text-center">
          <Lock className="mx-auto h-8 w-8 text-warning" />
          <p className="mt-2 font-semibold text-warning">{t('tx.withdrawalDisabled')}</p>
          <p className="mt-1 text-sm text-muted">{t('tx.featureDisabledHint')}</p>
        </Card>
      </div>
    );
  }

  return (
    <div className="space-y-5">
      <h1 className="text-xl font-bold text-ink">{t('tx.withdrawTitle')}</h1>

      <Card className="bg-grad-royal text-white">
        <p className="text-xs opacity-90">{t('tx.availableBalance')}</p>
        <p className="mt-1 text-2xl font-extrabold tnum">{formatMoney(summary?.balance ?? '0')}</p>
      </Card>

      {!hasWp ? (
        <Card className="text-center">
          <Lock className="mx-auto h-8 w-8 text-warning" />
          <p className="mt-2 text-sm text-muted">{t('tx.needWithdrawalPassword')}</p>
          <Button className="mt-3" onClick={() => navigate('/profile')}>
            <ShieldCheck className="h-4 w-4" /> {t('security.setWithdrawalPassword')}
          </Button>
        </Card>
      ) : frozenUntil ? (
        <Card className="text-center">
          <Lock className="mx-auto h-8 w-8 text-warning" />
          <p className="mt-2 text-sm text-muted">
            {t('security.frozenUntil', { date: frozenUntil.toLocaleString() })}
          </p>
        </Card>
      ) : savedChannels.length === 0 ? (
        <Card className="text-center">
          <ShieldCheck className="mx-auto h-8 w-8 text-primary" />
          <p className="mt-2 text-sm text-muted">{t('tx.noWithdrawAccount')}</p>
          <Button className="mt-3" onClick={() => navigate('/profile')}>
            <Plus className="h-4 w-4" /> {t('tx.addWithdrawAccount')}
          </Button>
        </Card>
      ) : (
        <>
          {/* Step 1 — amount */}
          <section className="space-y-3">
            <div className="flex items-center gap-2">
              <span className="flex h-6 w-6 items-center justify-center rounded-full bg-primary text-xs font-bold text-white">1</span>
              <p className="text-sm font-semibold text-ink">{t('tx.chooseAmount')}</p>
            </div>
            <div className="grid grid-cols-4 gap-2">
              {QUICK_AMOUNTS.filter((q) => q <= max).map((q) => (
                <button
                  key={q}
                  type="button"
                  onClick={() => setAmount(String(q))}
                  disabled={q > balance}
                  className={`rounded-xl border py-2.5 text-xs font-semibold tnum transition-colors disabled:opacity-40 ${
                    amount === String(q)
                      ? 'border-primary bg-primary-soft text-primary'
                      : 'border-line bg-surface text-muted hover:border-primary/40'
                  }`}
                >
                  ৳{q.toLocaleString()}
                </button>
              ))}
            </div>
            <Input
              label={t('tx.customAmount')}
              type="number"
              inputMode="decimal"
              min={settings?.minWithdrawal}
              max={settings?.maxWithdrawal}
              hint={t('tx.amountRange', { min: settings?.minWithdrawal, max: settings?.maxWithdrawal })}
              value={amount}
              onChange={(e) => setAmount(e.target.value)}
              placeholder="0"
            />
          </section>

          {/* Step 2 — payment method */}
          <section className={`space-y-3 transition-opacity ${amountValid ? '' : 'pointer-events-none opacity-40'}`}>
            <div className="flex items-center gap-2">
              <span className="flex h-6 w-6 items-center justify-center rounded-full bg-primary text-xs font-bold text-white">2</span>
              <p className="text-sm font-semibold text-ink">{t('tx.choosePaymentMethod')}</p>
            </div>
            <div className="grid grid-cols-2 gap-2">
              {savedChannels.map((c) => (
                <button
                  key={c}
                  type="button"
                  disabled={!amountValid}
                  onClick={() => openWindow(c)}
                  className="flex items-center justify-between rounded-2xl border border-line bg-surface p-4 text-left shadow-card transition-all hover:border-primary/40 active:scale-[.99] disabled:cursor-not-allowed"
                >
                  <span className="text-sm font-semibold text-ink">{CHANNEL_LABELS[c] ?? c}</span>
                  <ArrowRight className="h-4 w-4 text-primary" />
                </button>
              ))}
            </div>
          </section>
        </>
      )}

      {/* ── Withdrawal window (separate full-screen) ── */}
      {windowOpen && channel && selectedAccount && (
        <div className="fixed inset-0 z-50 flex flex-col bg-bg animate-fade-in">
          <header className="flex items-center justify-between border-b border-line bg-surface px-4 py-3">
            <div className="flex items-center gap-2">
              <span className="flex h-8 w-8 items-center justify-center rounded-xl bg-grad-royal text-white">
                <ShieldCheck className="h-4 w-4" />
              </span>
              <span className="font-display text-base font-extrabold text-ink">{t('app.name')}</span>
            </div>
            <button
              onClick={closeWindow}
              disabled={createWithdrawal.isPending}
              className="rounded-lg p-1.5 text-muted hover:bg-line/60 focus-ring disabled:opacity-40"
              aria-label={t('common.cancel')}
            >
              <X className="h-5 w-5" />
            </button>
          </header>

          <div className="mx-auto w-full max-w-md flex-1 space-y-4 overflow-y-auto p-5">
            <div className="text-center">
              <p className="text-xs font-medium uppercase tracking-wide text-muted">{CHANNEL_LABELS[channel] ?? channel}</p>
              <h2 className="mt-0.5 text-lg font-bold text-ink">{t('tx.confirmWithdrawTitle')}</h2>
            </div>

            {/* Payout account (as set by the user) */}
            <div className="rounded-2xl border border-line bg-surface p-4 shadow-card">
              <p className="flex items-center gap-1.5 text-xs font-medium text-muted">
                <Wallet className="h-3.5 w-3.5" /> {t('tx.payoutTo')}
              </p>
              <div className="mt-1 text-lg font-extrabold text-ink tnum">{selectedAccount.accountValue}</div>
              {selectedAccount.accountName && <div className="text-xs text-muted">{selectedAccount.accountName}</div>}
            </div>

            {/* Breakdown */}
            <div className="space-y-2 rounded-2xl border border-line bg-surface p-4 shadow-card">
              <Row label={t('tx.amountWithdrawn')} value={`৳${amt.toLocaleString()}`} />
              <Row label={t('tx.handlingFee', { pct: feePercent })} value={`-৳${fee.toLocaleString()}`} danger />
              <div className="my-1 border-t border-line" />
              <Row label={t('tx.receivedAmount')} value={`৳${net.toLocaleString()}`} strong />
            </div>

            {/* Withdrawal password */}
            <Input
              label={t('tx.withdrawalPasswordPrompt')}
              type="password"
              value={wpassword}
              onChange={(e) => setWpassword(e.target.value)}
              autoFocus
            />

            <p className="flex items-start gap-1.5 text-xs text-muted">
              <Info className="mt-0.5 h-3.5 w-3.5 shrink-0" /> {t('tx.holdNote')}
            </p>

            <Button
              type="button"
              fullWidth
              size="lg"
              loading={createWithdrawal.isPending}
              disabled={!wpassword}
              onClick={() => void confirmWithdraw()}
            >
              {t('tx.confirmWithdraw')}
            </Button>
          </div>
        </div>
      )}
    </div>
  );
}

function Row({ label, value, danger, strong }: { label: string; value: string; danger?: boolean; strong?: boolean }) {
  return (
    <div className="flex items-center justify-between">
      <span className={`text-sm ${strong ? 'font-semibold text-ink' : 'text-muted'}`}>{label}</span>
      <span className={`tnum text-sm ${danger ? 'font-semibold text-danger' : strong ? 'text-lg font-extrabold text-emerald' : 'font-semibold text-ink'}`}>
        {value}
      </span>
    </div>
  );
}
