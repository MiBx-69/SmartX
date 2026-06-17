import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { useTranslation } from 'react-i18next';
import {
  Copy, Check, AlertTriangle, ShieldCheck, X, Wallet, Lock, ArrowRight,
} from 'lucide-react';
import { Button } from '@/components/ui/Button';
import { Input } from '@/components/ui/Input';
import { Skeleton } from '@/components/ui/Skeleton';
import { useToast } from '@/components/ui/toast';
import { CHANNEL_LABELS } from '@/components/ChannelPicker';
import { usePublicSettings, useDepositInfo, useCreateDeposit } from '@/lib/queries';
import { apiError } from '@/lib/api';

const QUICK_AMOUNTS = [500, 1000, 2000, 5000, 10000, 20000, 50000, 100000];

export default function Deposit() {
  const { t } = useTranslation();
  const navigate = useNavigate();
  const toast = useToast();

  const { data: settings } = usePublicSettings();
  const createDeposit = useCreateDeposit();

  const [amount, setAmount] = useState('');
  const [channel, setChannel] = useState<string | null>(null);
  const [windowOpen, setWindowOpen] = useState(false);
  const [txid, setTxid] = useState('');
  const [copied, setCopied] = useState(false);

  // Deposit-info (the rotated wallet to pay) loads once a method is chosen.
  const { data: info, isLoading: infoLoading } = useDepositInfo(windowOpen ? channel : null);

  const min = Number(settings?.minDeposit ?? 0);
  const max = Number(settings?.maxDeposit ?? Infinity);
  const amt = Number(amount);
  const amountValid = Boolean(amount) && Number.isFinite(amt) && amt >= min && amt <= max;
  const channels = settings?.channels ?? [];

  function openPaymentWindow(c: string) {
    setChannel(c);
    setTxid('');
    setWindowOpen(true);
  }

  function closeWindow() {
    if (createDeposit.isPending) return;
    setWindowOpen(false);
  }

  async function copyWallet() {
    if (!info) return;
    await navigator.clipboard.writeText(info.method.accountValue);
    setCopied(true);
    toast(t('common.copied'), 'success');
    setTimeout(() => setCopied(false), 1500);
  }

  async function submitDeposit() {
    if (createDeposit.isPending || !channel || !info) return;
    if (!amountValid) {
      toast(t('tx.amountRange', { min, max }), 'error');
      return;
    }
    if (txid.trim().length < 4) {
      toast(t('tx.tidRequired'), 'error');
      return;
    }
    try {
      await createDeposit.mutateAsync({
        channel,
        paymentMethodId: info.method.id,
        amount: amt,
        referenceId: txid.trim(),
      });
      setWindowOpen(false);
      toast(t('tx.depositOk'), 'success');
      navigate('/history');
    } catch (err) {
      toast(apiError(err, t('errors.generic')), 'error');
    }
  }

  if (settings && settings.depositEnabled === false) {
    return (
      <div className="space-y-4">
        <h1 className="text-xl font-bold text-ink">{t('tx.depositTitle')}</h1>
        <div className="rounded-2xl border border-warning/30 bg-warning-soft p-5 text-center">
          <p className="font-semibold text-warning">{t('tx.depositDisabled')}</p>
          <p className="mt-1 text-sm text-muted">{t('tx.featureDisabledHint')}</p>
        </div>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-xl font-bold text-ink">{t('tx.depositTitle')}</h1>
        <p className="mt-1 text-sm text-muted">{t('tx.depositSubtitle')}</p>
      </div>

      {/* Step 1 — amount */}
      <section className="space-y-3">
        <div className="flex items-center gap-2">
          <span className="flex h-6 w-6 items-center justify-center rounded-full bg-primary text-xs font-bold text-white">1</span>
          <p className="text-sm font-semibold text-ink">{t('tx.chooseAmount')}</p>
        </div>

        <div className="grid grid-cols-4 gap-2">
          {QUICK_AMOUNTS.map((q) => (
            <button
              key={q}
              type="button"
              onClick={() => setAmount(String(q))}
              className={`rounded-xl border py-2.5 text-xs font-semibold tnum transition-colors ${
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
          min={settings?.minDeposit}
          max={settings?.maxDeposit}
          hint={t('tx.amountRange', { min: settings?.minDeposit, max: settings?.maxDeposit })}
          value={amount}
          onChange={(e) => setAmount(e.target.value)}
          placeholder="0"
        />
      </section>

      {/* Step 2 — payment method (revealed once a valid amount is set) */}
      <section className={`space-y-3 transition-opacity ${amountValid ? '' : 'pointer-events-none opacity-40'}`}>
        <div className="flex items-center gap-2">
          <span className="flex h-6 w-6 items-center justify-center rounded-full bg-primary text-xs font-bold text-white">2</span>
          <p className="text-sm font-semibold text-ink">{t('tx.choosePaymentMethod')}</p>
        </div>

        <div className="grid grid-cols-2 gap-2">
          {channels.map((c) => (
            <button
              key={c}
              type="button"
              disabled={!amountValid}
              onClick={() => openPaymentWindow(c)}
              className="flex items-center justify-between rounded-2xl border border-line bg-surface p-4 text-left shadow-card transition-all hover:border-primary/40 active:scale-[.99] disabled:cursor-not-allowed"
            >
              <span className="text-sm font-semibold text-ink">{CHANNEL_LABELS[c] ?? c}</span>
              <ArrowRight className="h-4 w-4 text-primary" />
            </button>
          ))}
        </div>
      </section>

      <p className="flex items-center justify-center gap-1.5 text-xs text-muted">
        <Lock className="h-3.5 w-3.5" /> {t('tx.secured')}
      </p>

      {/* ── Payment window (separate full-screen window) ── */}
      {windowOpen && channel && (
        <div className="fixed inset-0 z-50 flex flex-col bg-bg animate-fade-in">
          {/* App bar / logo */}
          <header className="flex items-center justify-between border-b border-line bg-surface px-4 py-3">
            <div className="flex items-center gap-2">
              <span className="flex h-8 w-8 items-center justify-center rounded-xl bg-grad-primary text-white">
                <ShieldCheck className="h-4 w-4" />
              </span>
              <span className="font-display text-base font-extrabold text-ink">{t('app.name')}</span>
            </div>
            <button
              onClick={closeWindow}
              disabled={createDeposit.isPending}
              className="rounded-lg p-1.5 text-muted hover:bg-line/60 focus-ring disabled:opacity-40"
              aria-label={t('common.cancel')}
            >
              <X className="h-5 w-5" />
            </button>
          </header>

          <div className="mx-auto w-full max-w-md flex-1 space-y-4 overflow-y-auto p-5">
            <div className="text-center">
              <p className="text-xs font-medium uppercase tracking-wide text-muted">
                {CHANNEL_LABELS[channel] ?? channel}
              </p>
              <h2 className="mt-0.5 text-lg font-bold text-ink">{t('tx.completeDeposit')}</h2>
            </div>

            {/* Warning */}
            <div className="flex items-start gap-2 rounded-xl border border-warning/30 bg-warning-soft p-3 text-xs font-medium text-warning">
              <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0" />
              <span>{t('tx.depositWarning')}</span>
            </div>

            {infoLoading || !info ? (
              <Skeleton className="h-40 w-full" />
            ) : (
              <>
                {/* Wallet number */}
                <div className="rounded-2xl border border-line bg-surface p-4 shadow-card">
                  <p className="flex items-center gap-1.5 text-xs font-medium text-muted">
                    <Wallet className="h-3.5 w-3.5" /> {t('tx.walletNumber')}
                  </p>
                  <div className="mt-1 flex items-center justify-between gap-2">
                    <span className="text-xl font-extrabold text-ink tnum">{info.method.accountValue}</span>
                    <Button type="button" size="sm" variant="secondary" onClick={copyWallet}>
                      {copied ? <Check className="h-4 w-4" /> : <Copy className="h-4 w-4" />}
                      {copied ? t('common.copied') : t('common.copy')}
                    </Button>
                  </div>
                  {info.method.label && <p className="mt-1 text-xs text-muted">{info.method.label}</p>}
                </div>

                {/* Amount */}
                <div className="flex items-center justify-between rounded-2xl border border-line bg-surface p-4 shadow-card">
                  <span className="text-sm font-medium text-muted">{t('tx.amount')}</span>
                  <span className="text-xl font-extrabold text-primary tnum">৳{amt.toLocaleString()}</span>
                </div>

                {/* Transaction ID */}
                <div>
                  <Input
                    label={t('tx.txid')}
                    hint={t('tx.tidHint')}
                    value={txid}
                    onChange={(e) => setTxid(e.target.value)}
                    placeholder={t('tx.tidPlaceholder')}
                    autoFocus
                  />
                </div>

                <Button
                  type="button"
                  fullWidth
                  size="lg"
                  loading={createDeposit.isPending}
                  disabled={txid.trim().length < 4}
                  onClick={() => void submitDeposit()}
                >
                  {t('tx.submitDeposit')}
                </Button>

                <p className="flex items-center justify-center gap-1.5 text-[11px] text-muted">
                  <Lock className="h-3 w-3" /> {t('tx.secured')}
                </p>
              </>
            )}
          </div>
        </div>
      )}
    </div>
  );
}
