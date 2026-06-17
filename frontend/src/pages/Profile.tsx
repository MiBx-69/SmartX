import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { useTranslation } from 'react-i18next';
import {
  ArrowDownToLine,
  ArrowUpFromLine,
  Copy,
  Check,
  LogOut,
  LifeBuoy,
  Receipt,
  ShieldCheck,
  TrendingUp,
  ChevronRight,
  KeyRound,
  ShieldAlert,
  Lock,
  Wallet,
  Plus,
  Save,
  Download,
  Zap,
  BadgeCheck,
  Send,
  ExternalLink,
  User,
  Phone,
  Hash,
} from 'lucide-react';
import { Button } from '@/components/ui/Button';
import { Input } from '@/components/ui/Input';
import { Modal } from '@/components/ui/Modal';
import { Skeleton } from '@/components/ui/Skeleton';
import { useToast } from '@/components/ui/toast';
import {
  useUserSummary,
  useEarnings,
  useWithdrawalSecurity,
  useWithdrawalAccounts,
  useChangePassword,
  useSetWithdrawalPassword,
  useSaveWithdrawalAccount,
  usePublicSettings,
} from '@/lib/queries';
import { useAuth } from '@/store/auth';
import { formatMoney } from '@/lib/format';
import { LegalFooter } from '@/components/LegalFooter';
import { usePwaInstall } from '@/hooks/usePwaInstall';
import { PwaInstallGuide } from '@/components/PwaInstallGuide';

import { CHANNEL_LABELS } from '@/components/ChannelPicker';
import { apiError } from '@/lib/api';

const CHANNELS = ['BKASH', 'NAGAD', 'CRYPTO'];

function MenuRow({
  icon,
  label,
  sub,
  onClick,
  danger = false,
}: {
  icon: React.ReactNode;
  label: string;
  sub?: string;
  onClick?: () => void;
  danger?: boolean;
}) {
  return (
    <button
      onClick={onClick}
      className={`flex w-full items-center gap-3 px-4 py-3 text-left transition-colors active:scale-[0.98] ${
        danger ? 'hover:bg-danger-soft' : 'hover:bg-bg'
      }`}
    >
      <div
        className={`flex h-8 w-8 shrink-0 items-center justify-center rounded-xl ${
          danger ? 'bg-danger-soft' : 'bg-bg'
        }`}
      >
        {icon}
      </div>
      <div className="min-w-0 flex-1">
        <div className={`text-sm font-semibold ${danger ? 'text-danger' : 'text-ink'}`}>{label}</div>
        {sub && <div className="mt-0.5 text-[11px] leading-snug text-muted">{sub}</div>}
      </div>
      <ChevronRight
        className={`h-4 w-4 shrink-0 ${danger ? 'text-danger/40' : 'text-muted'}`}
      />
    </button>
  );
}

export default function Profile() {
  const { t } = useTranslation();
  const navigate = useNavigate();
  const toast = useToast();
  const user = useAuth((s) => s.user);
  const logout = useAuth((s) => s.logout);

  const { data, isLoading } = useUserSummary(true);
  const { data: earnings } = useEarnings(true);
  const { data: sec } = useWithdrawalSecurity(true);
  const { data: accountsData } = useWithdrawalAccounts(true);
  const changePassword = useChangePassword();
  const setWithdrawalPassword = useSetWithdrawalPassword();
  const saveAccount = useSaveWithdrawalAccount();
  const { installed } = usePwaInstall();
  const [installOpen, setInstallOpen] = useState(false);

  const { data: settings } = usePublicSettings();

  const [copied, setCopied] = useState(false);
  const [pwOpen, setPwOpen] = useState(false);
  const [wpOpen, setWpOpen] = useState(false);
  const [accountsOpen, setAccountsOpen] = useState(false);
  const [supportOpen, setSupportOpen] = useState(false);

  // Change password form
  const [cur, setCur] = useState('');
  const [next, setNext] = useState('');
  const [confirm, setConfirm] = useState('');

  // Withdrawal password form
  const [wCur, setWCur] = useState('');
  const [wNext, setWNext] = useState('');
  const [wConfirm, setWConfirm] = useState('');

  // Withdrawal account form
  const [channel, setChannel] = useState('BKASH');
  const [acctValue, setAcctValue] = useState('');
  const [acctName, setAcctName] = useState('');
  const [wPass, setWPass] = useState('');

  const hasWp = sec?.hasWithdrawalPassword ?? false;
  const frozenUntil = sec?.frozenUntil ? new Date(sec.frozenUntil) : null;
  const canEdit = accountsData?.canEdit ?? true;
  const accountCount = accountsData?.accounts.length ?? 0;

  // Yesterday's income from earnings records
  const yesterday = new Date();
  yesterday.setDate(yesterday.getDate() - 1);
  const yStr = yesterday.toISOString().split('T')[0];
  const yesterdayIncome =
    earnings?.reduce(
      (sum, e) => (e.forDate.startsWith(yStr) ? sum + Number(e.amount) : sum),
      0,
    ) ?? null;

  const displayName = data?.displayName ?? user?.displayName ?? user?.phone ?? '';
  const phone = user?.phone ?? '';
  const referralCode = data?.referralCode ?? user?.referralCode ?? '';

  async function copyCode() {
    await navigator.clipboard.writeText(referralCode);
    setCopied(true);
    toast(t('common.copied'), 'success');
    setTimeout(() => setCopied(false), 1500);
  }

  async function submitPassword() {
    if (next !== confirm) return toast(t('auth.passwordMismatch'), 'error');
    try {
      await changePassword.mutateAsync({ currentPassword: cur, newPassword: next });
      toast(t('security.passwordChanged'), 'success');
      setPwOpen(false);
      setCur(''); setNext(''); setConfirm('');
    } catch (e) {
      toast(apiError(e), 'error');
    }
  }

  async function submitWithdrawalPassword() {
    if (wNext !== wConfirm) return toast(t('auth.passwordMismatch'), 'error');
    try {
      await setWithdrawalPassword.mutateAsync({
        currentPassword: hasWp ? wCur : undefined,
        withdrawalPassword: wNext,
      });
      toast(t('security.withdrawalPasswordSet'), 'success');
      setWpOpen(false);
      setWCur(''); setWNext(''); setWConfirm('');
    } catch (e) {
      toast(apiError(e), 'error');
    }
  }

  async function submitAccount() {
    try {
      await saveAccount.mutateAsync({
        channel,
        accountValue: acctValue,
        accountName: acctName || undefined,
        withdrawalPassword: wPass,
      });
      toast(t('tx.accountSaved'), 'success');
      setAcctValue(''); setAcctName(''); setWPass('');
    } catch (e) {
      toast(apiError(e), 'error');
    }
  }

  const stats: { label: string; value: string | undefined; color: string; Icon: typeof TrendingUp }[] = [
    { label: t('profile.totalProfit'),     value: data?.totalEarned,   color: '#0FB67A', Icon: TrendingUp },
    { label: t('profile.totalInvestment'), value: data?.totalInvested,  color: '#2F5BEA', Icon: Wallet },
    { label: t('profile.totalWithdrawal'), value: data?.totalWithdrawn, color: '#E0A227', Icon: ArrowUpFromLine },
    { label: t('profile.totalDeposit'),    value: data?.totalDeposited, color: '#22A7F0', Icon: ArrowDownToLine },
  ];

  return (
    <div className="space-y-2.5 pb-6">

      {/* ── 1. HERO ── */}
      <div
        className="animate-reveal-up rounded-3xl px-4 py-3.5 shadow-float"
        style={{
          background: 'linear-gradient(135deg,#0d1b4b 0%,#152C73 45%,#1a3276 100%)',
          animationDelay: '0ms',
        }}
      >
        <div className="flex items-center gap-3">
          {/* Avatar */}
          <div
            className="relative flex h-11 w-11 shrink-0 items-center justify-center rounded-xl"
            style={{ background: 'rgba(255,255,255,0.13)', backdropFilter: 'blur(6px)' }}
          >
            <span className="text-lg font-extrabold text-white">
              {(displayName || 'U').charAt(0).toUpperCase()}
            </span>
            <span className="absolute -bottom-1 -right-1 flex h-4 w-4 items-center justify-center rounded-full bg-emerald shadow">
              <BadgeCheck className="h-2.5 w-2.5 text-white" strokeWidth={3} />
            </span>
          </div>

          <div className="min-w-0 flex-1">
            {isLoading ? (
              <Skeleton className="h-4 w-28 bg-white/20" />
            ) : (
              <h1 className="truncate text-sm font-extrabold leading-tight text-white">
                {displayName}
              </h1>
            )}
            <p className="mt-0.5 text-xs text-white/50">{phone}</p>
          </div>
        </div>

        {/* Referral code row */}
        <div className="mt-3 flex items-center gap-2">
          <div
            className="flex-1 rounded-xl px-2.5 py-1.5"
            style={{ background: 'rgba(255,255,255,0.1)' }}
          >
            <span className="block text-[9px] font-semibold uppercase tracking-wider text-white/40">
              {t('profile.referCode')}
            </span>
            {isLoading ? (
              <Skeleton className="mt-0.5 h-3.5 w-20 bg-white/20" />
            ) : (
              <span className="mt-0.5 block text-xs font-bold tracking-widest text-white">
                {referralCode || '—'}
              </span>
            )}
          </div>
          <button
            onClick={copyCode}
            className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl active:opacity-60"
            style={{ background: 'rgba(255,255,255,0.15)' }}
          >
            {copied
              ? <Check className="h-4 w-4 text-emerald" />
              : <Copy className="h-4 w-4 text-white" />}
          </button>
        </div>
      </div>

      {/* ── 2. BALANCE CARD ── */}
      <div
        className="animate-reveal-up rounded-3xl bg-surface px-5 py-4 shadow-card"
        style={{ animationDelay: '70ms' }}
      >
        <p className="text-[10px] font-semibold uppercase tracking-widest text-muted">
          {t('profile.balance')}
        </p>
        {isLoading || !data ? (
          <Skeleton className="mt-1.5 h-9 w-36" />
        ) : (
          <p className="mt-1 text-[2.25rem] font-extrabold leading-none tracking-tight text-ink tnum">
            {formatMoney(data.balance)}
          </p>
        )}

        {yesterdayIncome !== null && yesterdayIncome > 0 && (
          <div className="mt-2.5 flex items-center gap-2">
            <span className="text-xs text-muted">{t('profile.yesterdayIncome')}</span>
            <span className="text-[1.15rem] font-extrabold leading-none text-emerald tnum">
              +{formatMoney(yesterdayIncome)}
            </span>
          </div>
        )}

        <div className="mt-4 grid grid-cols-2 gap-2">
          <button
            onClick={() => navigate('/deposit')}
            className="flex h-11 items-center justify-center gap-2 rounded-2xl bg-primary text-sm font-bold text-white transition-opacity active:opacity-80"
          >
            <ArrowDownToLine className="h-4 w-4" /> {t('profile.deposit')}
          </button>
          <button
            onClick={() => navigate('/withdraw')}
            className="flex h-11 items-center justify-center gap-2 rounded-2xl border border-line text-sm font-bold text-ink transition-opacity active:opacity-80"
          >
            <ArrowUpFromLine className="h-4 w-4" /> {t('profile.withdraw')}
          </button>
        </div>
      </div>

      {/* ── 3. STATS GRID ── */}
      <div
        className="animate-reveal-up overflow-hidden rounded-3xl bg-surface shadow-card"
        style={{ animationDelay: '140ms' }}
      >
        <div className="grid grid-cols-2 divide-x divide-y divide-line">
          {stats.map(({ label, value, color, Icon }) => (
            <div key={label} className="p-4">
              <Icon className="mb-2 h-[18px] w-[18px]" style={{ color }} />
              {isLoading || value === undefined ? (
                <Skeleton className="h-5 w-20" />
              ) : (
                <div className="text-[15px] font-extrabold text-ink tnum">{formatMoney(value)}</div>
              )}
              <div className="mt-0.5 text-[11px] text-muted">{label}</div>
            </div>
          ))}
        </div>
      </div>

      {/* ── 4. SECURITY & ACCOUNTS ── */}
      <div
        className="animate-reveal-up overflow-hidden rounded-3xl bg-surface shadow-card"
        style={{ animationDelay: '210ms' }}
      >
        <div className="divide-y divide-line">
          <MenuRow
            icon={
              <ShieldAlert
                className="h-5 w-5"
                style={{ color: hasWp ? '#2F5BEA' : '#D9870B' }}
              />
            }
            label={t('security.withdrawalPassword')}
            sub={hasWp ? undefined : t('security.notSet')}
            onClick={() => setWpOpen(true)}
          />
          <MenuRow
            icon={<KeyRound className="h-5 w-5 text-primary" />}
            label={t('security.changePassword')}
            onClick={() => setPwOpen(true)}
          />
          <MenuRow
            icon={<Wallet className="h-5 w-5 text-primary" />}
            label={t('tx.withdrawAccounts')}
            sub={
              accountCount > 0
                ? t('tx.accountsSaved', { count: accountCount })
                : t('tx.noWithdrawAccount')
            }
            onClick={() => setAccountsOpen(true)}
          />
        </div>
      </div>

      {/* ── 5. NAVIGATION ── */}
      <div
        className="animate-reveal-up overflow-hidden rounded-3xl bg-surface shadow-card"
        style={{ animationDelay: '280ms' }}
      >
        <div className="divide-y divide-line">
          {user && ['ADMIN', 'SUPER_ADMIN', 'MODERATOR'].includes(user.role) && (
            <MenuRow
              icon={<ShieldCheck className="h-5 w-5 text-primary" />}
              label="Admin Panel"
              onClick={() => navigate('/admin')}
            />
          )}
          <MenuRow
            icon={<Zap className="h-5 w-5" style={{ color: '#E0A227' }} />}
            label={t('earnings.title')}
            onClick={() => navigate('/earnings')}
          />
          <MenuRow
            icon={<Receipt className="h-5 w-5 text-primary" />}
            label={t('tx.history')}
            onClick={() => navigate('/history')}
          />
          <MenuRow
            icon={<LifeBuoy className="h-5 w-5 text-primary" />}
            label={t('profile.support')}
            sub={settings?.supportTelegramUsername ? `@${settings.supportTelegramUsername}` : undefined}
            onClick={() => setSupportOpen(true)}
          />
        </div>
      </div>

      {/* ── 6. LOGOUT + INSTALL ── */}
      <div
        className="animate-reveal-up space-y-2.5"
        style={{ animationDelay: '350ms' }}
      >
        <div className="overflow-hidden rounded-3xl bg-surface shadow-card">
          <MenuRow
            icon={<LogOut className="h-5 w-5 text-danger" />}
            label={t('auth.logout')}
            danger
            onClick={() => void logout()}
          />
        </div>

        {!installed && (
          <button
            onClick={() => setInstallOpen(true)}
            className="flex w-full items-center justify-center gap-2 rounded-3xl border border-primary/30 bg-primary-soft py-3.5 text-sm font-semibold text-primary shadow-card transition-colors active:opacity-70"
          >
            <Download className="h-4 w-4" /> {t('dash.install')}
          </button>
        )}
      </div>

      <div className="pt-1">
        <LegalFooter />
      </div>

      {/* ═══ MODALS ═══ */}
      <PwaInstallGuide open={installOpen} onClose={() => setInstallOpen(false)} />

      {/* Support Modal */}
      {(() => {
        const username = settings?.supportTelegramUsername ?? '';
        const url = settings?.supportTelegramUrl ?? '';
        const msgText = [
          `👋 Hello Support,`,
          ``,
          `📋 My Account Details:`,
          `👤 Name: ${displayName || '—'}`,
          `📞 Phone: ${phone || '—'}`,
          `🔑 Referral Code: ${referralCode || '—'}`,
          ``,
          `📝 My Issue:`,
          `[Please describe your issue here]`,
        ].join('\n');
        const encodedMsg = encodeURIComponent(msgText);
        const telegramLink = username
          ? `https://t.me/${username}?text=${encodedMsg}`
          : url || null;

        return (
          <Modal
            open={supportOpen}
            onClose={() => setSupportOpen(false)}
            title={t('profile.support')}
          >
            <div className="space-y-4">
              {/* Admin contact card */}
              {(username || url) ? (
                <div className="rounded-2xl border border-primary/20 bg-primary-soft p-4 flex items-center gap-3">
                  <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-primary text-white">
                    <Send className="h-5 w-5" />
                  </div>
                  <div className="min-w-0 flex-1">
                    <div className="text-xs font-semibold uppercase tracking-wide text-muted mb-0.5">Support Agent</div>
                    {username && (
                      <div className="text-sm font-bold text-primary">@{username}</div>
                    )}
                    {url && (
                      <div className="text-[11px] text-muted truncate">{url}</div>
                    )}
                  </div>
                </div>
              ) : (
                <div className="rounded-2xl bg-bg p-4 text-center text-sm text-muted">
                  Support contact not configured yet.
                </div>
              )}

              {/* User info that will be sent */}
              <div>
                <p className="text-[11px] font-semibold uppercase tracking-wide text-muted mb-2">Your info sent with message</p>
                <div className="rounded-2xl bg-bg p-3 space-y-2">
                  <div className="flex items-center gap-2 text-xs">
                    <User className="h-3.5 w-3.5 text-muted shrink-0" />
                    <span className="text-muted">Name:</span>
                    <span className="font-semibold text-ink">{displayName || '—'}</span>
                  </div>
                  <div className="flex items-center gap-2 text-xs">
                    <Phone className="h-3.5 w-3.5 text-muted shrink-0" />
                    <span className="text-muted">Phone:</span>
                    <span className="font-semibold text-ink">{phone || '—'}</span>
                  </div>
                  <div className="flex items-center gap-2 text-xs">
                    <Hash className="h-3.5 w-3.5 text-muted shrink-0" />
                    <span className="text-muted">Referral Code:</span>
                    <span className="font-semibold text-ink">{referralCode || '—'}</span>
                  </div>
                </div>
              </div>

              {/* Action buttons */}
              {telegramLink && (
                <a
                  href={telegramLink}
                  target="_blank"
                  rel="noopener noreferrer"
                  onClick={() => setSupportOpen(false)}
                  className="flex w-full items-center justify-center gap-2 rounded-2xl bg-primary py-3 text-sm font-bold text-white transition-opacity active:opacity-80"
                >
                  <Send className="h-4 w-4" />
                  Open Telegram &amp; Send Message
                </a>
              )}
              {url && !username && (
                <a
                  href={url}
                  target="_blank"
                  rel="noopener noreferrer"
                  onClick={() => setSupportOpen(false)}
                  className="flex w-full items-center justify-center gap-2 rounded-2xl border border-line py-3 text-sm font-semibold text-ink transition-opacity active:opacity-80"
                >
                  <ExternalLink className="h-4 w-4" />
                  Open Support Link
                </a>
              )}

              <p className="text-center text-[11px] text-muted">
                Available 24/7 — we typically reply within a few hours.
              </p>
            </div>
          </Modal>
        );
      })()}

      {/* Change Password */}
      <Modal
        open={pwOpen}
        onClose={() => setPwOpen(false)}
        title={t('security.changePassword')}
        footer={
          <>
            <Button variant="ghost" fullWidth onClick={() => setPwOpen(false)}>
              {t('common.cancel')}
            </Button>
            <Button fullWidth loading={changePassword.isPending} onClick={() => void submitPassword()}>
              {t('common.save')}
            </Button>
          </>
        }
      >
        <div className="space-y-3">
          <Input
            label={t('security.currentPassword')}
            type="password"
            value={cur}
            onChange={(e) => setCur(e.target.value)}
          />
          <Input
            label={t('security.newPassword')}
            type="password"
            hint="Min 8 chars, a letter and a number"
            value={next}
            onChange={(e) => setNext(e.target.value)}
          />
          <Input
            label={t('auth.confirmPassword')}
            type="password"
            value={confirm}
            onChange={(e) => setConfirm(e.target.value)}
          />
        </div>
      </Modal>

      {/* Withdrawal Password */}
      <Modal
        open={wpOpen}
        onClose={() => setWpOpen(false)}
        title={hasWp ? t('security.changeWithdrawalPassword') : t('security.setWithdrawalPassword')}
        footer={
          <>
            <Button variant="ghost" fullWidth onClick={() => setWpOpen(false)}>
              {t('common.cancel')}
            </Button>
            <Button
              fullWidth
              loading={setWithdrawalPassword.isPending}
              onClick={() => void submitWithdrawalPassword()}
            >
              {t('common.save')}
            </Button>
          </>
        }
      >
        <div className="space-y-3">
          {frozenUntil && (
            <p className="flex items-start gap-1.5 rounded-xl bg-warning-soft p-2.5 text-xs text-warning">
              <Lock className="mt-0.5 h-3.5 w-3.5 shrink-0" />
              {t('security.frozenUntil', { date: frozenUntil.toLocaleString() })}
            </p>
          )}
          <p className="flex items-start gap-1.5 rounded-xl bg-warning-soft p-2.5 text-xs text-warning">
            <Lock className="mt-0.5 h-3.5 w-3.5 shrink-0" />
            {t('security.freezeWarning')}
          </p>
          {hasWp && (
            <Input
              label={t('security.currentWithdrawalPassword')}
              type="password"
              value={wCur}
              onChange={(e) => setWCur(e.target.value)}
            />
          )}
          <Input
            label={t('security.newWithdrawalPassword')}
            type="password"
            hint={t('security.wpHint')}
            value={wNext}
            onChange={(e) => setWNext(e.target.value)}
          />
          <Input
            label={t('auth.confirmPassword')}
            type="password"
            value={wConfirm}
            onChange={(e) => setWConfirm(e.target.value)}
          />
        </div>
      </Modal>

      {/* Withdrawal Accounts */}
      <Modal
        open={accountsOpen}
        onClose={() => setAccountsOpen(false)}
        title={t('tx.withdrawAccounts')}
      >
        <div className="space-y-4">
          {accountCount > 0 && (
            <div className="space-y-2">
              {accountsData!.accounts.map((a) => (
                <div key={a.id} className="flex items-center gap-3 rounded-2xl bg-bg p-3">
                  <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-primary-soft">
                    <Wallet className="h-4 w-4 text-primary" />
                  </div>
                  <div className="min-w-0 flex-1">
                    <div className="text-sm font-semibold text-ink">{a.accountValue}</div>
                    <div className="text-xs text-muted">
                      {CHANNEL_LABELS[a.channel] ?? a.channel}
                      {a.accountName ? ` · ${a.accountName}` : ''}
                    </div>
                  </div>
                </div>
              ))}
            </div>
          )}

          {!hasWp ? (
            <p className="flex items-start gap-1.5 rounded-xl bg-warning-soft p-2.5 text-xs text-warning">
              <Lock className="mt-0.5 h-3.5 w-3.5 shrink-0" />
              {t('tx.needWithdrawalPassword')}
            </p>
          ) : !canEdit && accountsData?.nextEditableAt ? (
            <p className="flex items-start gap-1.5 rounded-xl bg-warning-soft p-2.5 text-xs text-warning">
              <Lock className="mt-0.5 h-3.5 w-3.5 shrink-0" />
              {t('tx.cooldownNote', {
                days: accountsData.cooldownDays,
                date: new Date(accountsData.nextEditableAt).toLocaleString(),
              })}
            </p>
          ) : (
            <div className="space-y-2.5">
              <div className="grid grid-cols-3 gap-1.5">
                {CHANNELS.map((c) => (
                  <button
                    key={c}
                    onClick={() => setChannel(c)}
                    className={`rounded-xl border py-2 text-xs font-semibold transition-all ${
                      channel === c
                        ? 'border-primary bg-primary-soft text-primary'
                        : 'border-line text-muted hover:border-primary/40'
                    }`}
                  >
                    {CHANNEL_LABELS[c] ?? c}
                  </button>
                ))}
              </div>
              <Input
                placeholder={channel === 'CRYPTO' ? t('tx.walletAddress') : t('tx.recipientNumber')}
                value={acctValue}
                onChange={(e) => setAcctValue(e.target.value)}
              />
              <Input
                placeholder={t('tx.accountName')}
                value={acctName}
                onChange={(e) => setAcctName(e.target.value)}
              />
              <Input
                type="password"
                placeholder={t('tx.withdrawalPasswordPrompt')}
                value={wPass}
                onChange={(e) => setWPass(e.target.value)}
              />
              <Button
                fullWidth
                loading={saveAccount.isPending}
                disabled={!acctValue || !wPass}
                onClick={() => void submitAccount()}
              >
                {accountCount > 0 ? <Save className="h-4 w-4" /> : <Plus className="h-4 w-4" />}
                {t('common.save')}
              </Button>
              <p className="text-[11px] text-muted">
                {t('tx.cooldownHint', { days: accountsData?.cooldownDays ?? 3 })}
              </p>
            </div>
          )}
        </div>
      </Modal>
    </div>
  );
}
