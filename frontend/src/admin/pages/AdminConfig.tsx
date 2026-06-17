import { useEffect, useRef, useState } from 'react';
import {
  Plus, Trash2, Save, TrendingUp, Users, Trophy, Medal,
  ChevronDown, ChevronRight, CreditCard, ShieldCheck,
  MessageCircle, Wallet, GitBranch, ArrowDownToLine, Pencil,
  ChevronLeft, Zap,
} from 'lucide-react';
import { Button } from '@/components/ui/Button';
import { Input } from '@/components/ui/Input';
import { Badge } from '@/components/ui/Badge';
import { Skeleton } from '@/components/ui/Skeleton';
import { useToast } from '@/components/ui/toast';
import {
  usePaymentMethods, useSavePaymentMethod, useDeletePaymentMethod,
  useReferralTiers, useSaveTier, useDeleteTier, useAdminSettings, useSaveSettings,
  useAdminReferralStats, useAdminLeaderboard, useAdminCommissionLog,
} from '../adminApi';
import { apiError } from '@/lib/api';
import { cn } from '@/lib/cn';
import { formatMoney } from '@/lib/format';

// ---- Shared UI ----
function Toggle({ checked, onChange }: { checked: boolean; onChange: (v: boolean) => void }) {
  return (
    <button
      type="button"
      onClick={() => onChange(!checked)}
      className={cn(
        'relative inline-flex h-6 w-11 shrink-0 cursor-pointer items-center rounded-full border-2 border-transparent transition-colors focus-ring',
        checked ? 'bg-emerald' : 'bg-line',
      )}
    >
      <span
        className={cn(
          'pointer-events-none inline-block h-5 w-5 transform rounded-full bg-white shadow ring-0 transition-transform',
          checked ? 'translate-x-5' : 'translate-x-0',
        )}
      />
    </button>
  );
}

function SettingRow({ label, hint, children }: { label: string; hint?: string; children: React.ReactNode }) {
  return (
    <div className="flex items-center justify-between gap-4 py-3 border-b border-line last:border-0">
      <div className="min-w-0 flex-1">
        <p className="text-sm font-medium text-ink">{label}</p>
        {hint && <p className="text-xs text-muted mt-0.5">{hint}</p>}
      </div>
      <div className="shrink-0">{children}</div>
    </div>
  );
}

function SaveBar({ loading, dirty, onSave, label }: { loading: boolean; dirty: boolean; onSave: () => void; label?: string }) {
  return (
    <div className="flex justify-end pt-2">
      <Button size="sm" loading={loading} disabled={!dirty} onClick={onSave}>
        <Save className="h-4 w-4" /> {label ?? 'Save Changes'}
      </Button>
    </div>
  );
}

const LEVEL_COLORS = ['#2F5BEA', '#0FB67A', '#E0A227'] as const;

function TabStrip<T extends string>({
  tabs, active, onChange,
}: {
  tabs: { id: T; label: string; icon: React.ElementType }[];
  active: T;
  onChange: (id: T) => void;
}) {
  const scrollRef = useRef<HTMLDivElement>(null);

  function scroll(dir: 'left' | 'right') {
    const el = scrollRef.current;
    if (!el) return;
    el.scrollBy({ left: dir === 'left' ? -160 : 160, behavior: 'smooth' });
  }

  return (
    <div className="relative flex items-center gap-1">
      {/* Left arrow */}
      <button
        onClick={() => scroll('left')}
        className="shrink-0 flex h-8 w-8 items-center justify-center rounded-lg border border-line bg-surface text-muted hover:text-ink hover:bg-line/60 transition-colors"
        aria-label="Scroll left"
      >
        <ChevronLeft className="h-4 w-4" />
      </button>

      {/* Scrollable strip */}
      <div
        ref={scrollRef}
        className="flex flex-1 gap-1 overflow-x-auto scroll-smooth rounded-xl bg-bg border border-line p-1"
        style={{ scrollbarWidth: 'none', msOverflowStyle: 'none' }}
      >
        {tabs.map(({ id, label, icon: Icon }) => (
          <button
            key={id}
            onClick={() => onChange(id)}
            className={cn(
              'flex shrink-0 items-center gap-1.5 rounded-lg px-3 py-2 text-xs font-semibold transition-colors whitespace-nowrap',
              active === id ? 'bg-surface text-ink shadow-sm' : 'text-muted hover:text-ink',
            )}
          >
            <Icon className="h-3.5 w-3.5" /> {label}
          </button>
        ))}
      </div>

      {/* Right arrow */}
      <button
        onClick={() => scroll('right')}
        className="shrink-0 flex h-8 w-8 items-center justify-center rounded-lg border border-line bg-surface text-muted hover:text-ink hover:bg-line/60 transition-colors"
        aria-label="Scroll right"
      >
        <ChevronRight className="h-4 w-4" />
      </button>
    </div>
  );
}

type Tab = 'deposit' | 'withdrawal' | 'security' | 'support' | 'payments' | 'referral' | 'boost';

const TABS: { id: Tab; label: string; icon: React.ElementType }[] = [
  { id: 'deposit',    label: 'Deposits',    icon: ArrowDownToLine },
  { id: 'withdrawal', label: 'Withdrawals', icon: Wallet },
  { id: 'security',   label: 'Security',    icon: ShieldCheck },
  { id: 'support',    label: 'Support',     icon: MessageCircle },
  { id: 'payments',   label: 'Payments',    icon: CreditCard },
  { id: 'referral',   label: 'Referral',    icon: GitBranch },
  { id: 'boost',      label: 'Slot Boost',  icon: Zap },
];

export default function AdminConfig() {
  const toast = useToast();
  const { data: settings, isLoading: settingsLoading } = useAdminSettings();
  const saveSettings = useSaveSettings();
  const { data: methods, isLoading: pmLoading } = usePaymentMethods();
  const savePm = useSavePaymentMethod();
  const delPm = useDeletePaymentMethod();
  const { data: tiers } = useReferralTiers();
  const saveTier = useSaveTier();
  const deleteTier = useDeleteTier();
  const { data: refStats } = useAdminReferralStats();
  const { data: leaderboard } = useAdminLeaderboard();
  const { data: commissionLog } = useAdminCommissionLog();

  const [activeTab, setActiveTab] = useState<Tab>('deposit');
  const [form, setForm] = useState<Record<string, string>>({});
  const [dirty, setDirty] = useState(false);
  const [newPm, setNewPm] = useState({ channel: 'BKASH', label: '', accountValue: '' });
  const [tierDraft, setTierDraft] = useState({
    level: '1', commissionType: 'PERCENT' as 'PERCENT' | 'FIXED', commissionPercent: '', commissionFixed: '',
  });
  const [editingTierLevel, setEditingTierLevel] = useState<number | null>(null);
  const [logOpen, setLogOpen] = useState(false);

  useEffect(() => {
    if (settings) { setForm(settings); setDirty(false); }
  }, [settings]);

  const set = (key: string, val: string) => { setForm((f) => ({ ...f, [key]: val })); setDirty(true); };
  const toggle = (key: string) => set(key, form[key] === 'false' ? 'true' : 'false');
  const isOn = (key: string) => form[key] !== 'false';

  async function saveSection(keys: string[], label: string) {
    try {
      const patch: Record<string, string> = {};
      for (const k of keys) if (form[k] !== undefined) patch[k] = form[k];
      await saveSettings.mutateAsync(patch);
      setDirty(false);
      toast(`${label} saved`, 'success');
    } catch (e) {
      toast(apiError(e), 'error');
    }
  }

  async function addPm() {
    try {
      await savePm.mutateAsync({ body: newPm });
      toast('Payment method added', 'success');
      setNewPm({ channel: 'BKASH', label: '', accountValue: '' });
    } catch (e) { toast(apiError(e), 'error'); }
  }

  async function saveTierFn() {
    try {
      await saveTier.mutateAsync({
        level: Number(tierDraft.level),
        commissionType: tierDraft.commissionType,
        commissionPercent: Number(tierDraft.commissionPercent) || 0,
        commissionFixed: tierDraft.commissionFixed ? Number(tierDraft.commissionFixed) : undefined,
        isActive: true,
      });
      toast(editingTierLevel !== null ? `Level ${editingTierLevel} commission updated` : 'Commission tier saved', 'success');
      setTierDraft({ level: '1', commissionType: 'PERCENT', commissionPercent: '', commissionFixed: '' });
      setEditingTierLevel(null);
    } catch (e) { toast(apiError(e), 'error'); }
  }

  function startEditTier(tier: { level: number; commissionType: 'PERCENT' | 'FIXED'; commissionPercent: string; commissionFixed: string | null }) {
    setEditingTierLevel(tier.level);
    setTierDraft({
      level: String(tier.level),
      commissionType: tier.commissionType,
      commissionPercent: tier.commissionPercent,
      commissionFixed: tier.commissionFixed ?? '',
    });
  }

  async function deleteTierFn(level: number) {
    try {
      await deleteTier.mutateAsync(level);
      toast(`Level ${level} tier removed`, 'success');
    } catch (e) { toast(apiError(e), 'error'); }
  }

  if (settingsLoading) return <Skeleton className="h-80 w-full rounded-2xl" />;

  return (
    <div className="space-y-5">
      <div>
        <h1 className="text-2xl font-extrabold text-ink">Configuration</h1>
        <p className="text-sm text-muted mt-0.5">Platform settings and controls</p>
      </div>

      {/* Tab bar with scroll arrows */}
      <TabStrip tabs={TABS} active={activeTab} onChange={(id) => setActiveTab(id as Tab)} />

      {/* ── DEPOSIT TAB ── */}
      {activeTab === 'deposit' && (
        <div className="rounded-2xl border border-line bg-surface p-5 space-y-2">
          <SettingRow label="Deposits enabled" hint="Turn off to block all new deposits immediately">
            <Toggle checked={isOn('deposit_enabled')} onChange={() => toggle('deposit_enabled')} />
          </SettingRow>
          <div className="grid grid-cols-2 gap-3 pt-1">
            <Input label="Min deposit (৳)" type="number" value={form.min_deposit ?? ''} onChange={(e) => set('min_deposit', e.target.value)} />
            <Input label="Max deposit (৳)" type="number" value={form.max_deposit ?? ''} onChange={(e) => set('max_deposit', e.target.value)} />
          </div>
          <Input label="Deposit instructions" value={form.deposit_instructions ?? ''} onChange={(e) => set('deposit_instructions', e.target.value)} />
          <SaveBar
            loading={saveSettings.isPending}
            dirty={dirty}
            onSave={() => saveSection(['deposit_enabled', 'min_deposit', 'max_deposit', 'deposit_instructions'], 'Deposit settings')}
          />
        </div>
      )}

      {/* ── WITHDRAWAL TAB ── */}
      {activeTab === 'withdrawal' && (
        <div className="rounded-2xl border border-line bg-surface p-5 space-y-2">
          <SettingRow label="Withdrawals enabled" hint="Turn off to pause all withdrawal requests">
            <Toggle checked={isOn('withdrawal_enabled')} onChange={() => toggle('withdrawal_enabled')} />
          </SettingRow>
          <div className="grid grid-cols-2 gap-3 pt-1">
            <Input label="Min withdrawal (৳)" type="number" value={form.min_withdrawal ?? ''} onChange={(e) => set('min_withdrawal', e.target.value)} />
            <Input label="Max withdrawal (৳)" type="number" value={form.max_withdrawal ?? ''} onChange={(e) => set('max_withdrawal', e.target.value)} />
          </div>
          <Input label="Handling fee %" type="number" value={form.withdrawal_fee_percent ?? ''} onChange={(e) => set('withdrawal_fee_percent', e.target.value)} />
          <Input label="Withdrawal instructions" value={form.withdrawal_instructions ?? ''} onChange={(e) => set('withdrawal_instructions', e.target.value)} />

          {/* Withdrawal schedule */}
          <div className="border-t border-line pt-3 space-y-3">
            <SettingRow label="Withdrawal schedule" hint="Restrict withdrawals to set days and hours (BD time, UTC+6)">
              <Toggle checked={isOn('withdrawal_schedule_enabled')} onChange={() => toggle('withdrawal_schedule_enabled')} />
            </SettingRow>
            {isOn('withdrawal_schedule_enabled') && (
              <>
                <div>
                  <p className="text-xs text-muted mb-2">Blocked days <span className="text-danger font-medium">(red = withdrawals OFF)</span></p>
                  <div className="flex flex-wrap gap-2">
                    {(['Sun','Mon','Tue','Wed','Thu','Fri','Sat'] as const).map((d, i) => {
                      const blocked = (form.withdrawal_blocked_days ?? '5,6').split(',').filter(Boolean).map(Number);
                      const isBlocked = blocked.includes(i);
                      return (
                        <button
                          key={d}
                          type="button"
                          onClick={() => {
                            const current = (form.withdrawal_blocked_days ?? '5,6').split(',').filter(Boolean).map(Number);
                            const next = isBlocked ? current.filter((x) => x !== i) : [...current, i];
                            set('withdrawal_blocked_days', next.sort((a, b) => a - b).join(','));
                          }}
                          className={cn(
                            'px-3 py-1.5 rounded-lg text-xs font-semibold border transition-colors',
                            isBlocked
                              ? 'bg-danger/10 border-danger/30 text-danger'
                              : 'bg-bg border-line text-muted hover:text-ink',
                          )}
                        >
                          {d}
                        </button>
                      );
                    })}
                  </div>
                </div>
                <div className="grid grid-cols-2 gap-3">
                  <div>
                    <label className="text-xs text-muted block mb-1">Open hour (BD time)</label>
                    <select
                      value={form.withdrawal_open_hour ?? '10'}
                      onChange={(e) => set('withdrawal_open_hour', e.target.value)}
                      className="h-11 w-full rounded-xl border border-line bg-bg px-3 text-sm focus-ring"
                    >
                      {Array.from({ length: 24 }, (_, h) => (
                        <option key={h} value={h}>{String(h).padStart(2, '0')}:00</option>
                      ))}
                    </select>
                  </div>
                  <div>
                    <label className="text-xs text-muted block mb-1">Close hour (BD time)</label>
                    <select
                      value={form.withdrawal_close_hour ?? '17'}
                      onChange={(e) => set('withdrawal_close_hour', e.target.value)}
                      className="h-11 w-full rounded-xl border border-line bg-bg px-3 text-sm focus-ring"
                    >
                      {Array.from({ length: 24 }, (_, h) => (
                        <option key={h} value={h}>{String(h).padStart(2, '0')}:00</option>
                      ))}
                    </select>
                  </div>
                </div>
              </>
            )}
          </div>

          <SaveBar
            loading={saveSettings.isPending}
            dirty={dirty}
            onSave={() => saveSection([
              'withdrawal_enabled', 'min_withdrawal', 'max_withdrawal',
              'withdrawal_fee_percent', 'withdrawal_instructions',
              'withdrawal_schedule_enabled', 'withdrawal_blocked_days',
              'withdrawal_open_hour', 'withdrawal_close_hour',
            ], 'Withdrawal settings')}
          />
        </div>
      )}

      {/* ── SECURITY TAB ── */}
      {activeTab === 'security' && (
        <div className="rounded-2xl border border-line bg-surface p-5 space-y-2">
          <p className="text-xs text-muted pb-1 -mt-1">These waiting periods protect users from unauthorized withdrawals after account changes.</p>
          <SettingRow label="Payout account change cooldown" hint="Users must wait N days after adding/changing a payout account before they can withdraw">
            <Toggle checked={isOn('withdraw_account_wait_enabled')} onChange={() => toggle('withdraw_account_wait_enabled')} />
          </SettingRow>
          <Input
            label="Account change wait (days)"
            type="number"
            value={form.withdraw_account_wait_days ?? ''}
            onChange={(e) => set('withdraw_account_wait_days', e.target.value)}
            disabled={!isOn('withdraw_account_wait_enabled')}
          />
          <SettingRow label="Withdrawal password freeze" hint="Users must wait N days after setting/changing their withdrawal password">
            <Toggle checked={isOn('withdraw_password_wait_enabled')} onChange={() => toggle('withdraw_password_wait_enabled')} />
          </SettingRow>
          <Input
            label="Password change wait (days)"
            type="number"
            value={form.withdraw_password_wait_days ?? ''}
            onChange={(e) => set('withdraw_password_wait_days', e.target.value)}
            disabled={!isOn('withdraw_password_wait_enabled')}
          />
          <SaveBar
            loading={saveSettings.isPending}
            dirty={dirty}
            onSave={() => saveSection(['withdraw_account_wait_enabled', 'withdraw_account_wait_days', 'withdraw_password_wait_enabled', 'withdraw_password_wait_days'], 'Security settings')}
          />
        </div>
      )}

      {/* ── SUPPORT TAB ── */}
      {activeTab === 'support' && (
        <div className="rounded-2xl border border-line bg-surface p-5 space-y-2">
          <SettingRow label="Support button visible" hint="Show/hide the floating support button for users">
            <Toggle checked={isOn('support_enabled')} onChange={() => toggle('support_enabled')} />
          </SettingRow>
          <div className="grid grid-cols-1 gap-3 pt-1 sm:grid-cols-2">
            <Input label="Telegram URL" placeholder="https://t.me/…" value={form.support_telegram_url ?? ''} onChange={(e) => set('support_telegram_url', e.target.value)} />
            <Input label="Telegram username" placeholder="@username" value={form.support_telegram_username ?? ''} onChange={(e) => set('support_telegram_username', e.target.value)} />
          </div>
          <SaveBar
            loading={saveSettings.isPending}
            dirty={dirty}
            onSave={() => saveSection(['support_enabled', 'support_telegram_url', 'support_telegram_username'], 'Support settings')}
          />
        </div>
      )}

      {/* ── PAYMENTS TAB ── */}
      {activeTab === 'payments' && (
        <div className="rounded-2xl border border-line bg-surface p-5 space-y-4">
          <div>
            <p className="text-sm font-semibold text-ink mb-1">Payment Methods</p>
            <p className="text-xs text-muted">Deposit accounts shown to users. Multiple accounts per channel are rotated automatically.</p>
          </div>

          {pmLoading ? (
            <Skeleton className="h-20 w-full" />
          ) : !methods?.length ? (
            <p className="text-sm text-muted text-center py-6 border border-dashed border-line rounded-xl">No payment methods yet.</p>
          ) : (
            <div className="space-y-2">
              {methods.map((m) => (
                <div key={m.id} className="flex items-center gap-3 rounded-xl border border-line p-3">
                  <div className="min-w-0 flex-1">
                    <div className="flex items-center gap-2 flex-wrap">
                      <span className="font-semibold text-ink text-sm">{m.accountValue}</span>
                      <Badge tone="primary" className="text-[10px]">{m.channel}</Badge>
                      {!m.isActive && <Badge tone="neutral" className="text-[10px]">Off</Badge>}
                    </div>
                    {m.label && <div className="text-xs text-muted mt-0.5">{m.label}</div>}
                  </div>
                  <Button size="sm" variant="ghost" onClick={() => void delPm.mutateAsync(m.id)}>
                    <Trash2 className="h-4 w-4 text-danger" />
                  </Button>
                </div>
              ))}
            </div>
          )}

          {/* Add form */}
          <div className="rounded-xl border border-dashed border-line p-3 space-y-2">
            <p className="text-xs font-semibold text-muted">Add payment method</p>
            <div className="grid grid-cols-1 gap-2 sm:grid-cols-4">
              <select
                value={newPm.channel}
                onChange={(e) => setNewPm({ ...newPm, channel: e.target.value })}
                className="h-11 rounded-xl border border-line bg-bg px-3 text-sm focus-ring"
              >
                {['BKASH', 'NAGAD', 'ROCKET', 'CRYPTO', 'BINANCE'].map((c) => (
                  <option key={c} value={c}>{c}</option>
                ))}
              </select>
              <Input placeholder="Account / number" value={newPm.accountValue} onChange={(e) => setNewPm({ ...newPm, accountValue: e.target.value })} />
              <Input placeholder="Label (optional)" value={newPm.label} onChange={(e) => setNewPm({ ...newPm, label: e.target.value })} />
              <Button loading={savePm.isPending} onClick={addPm}><Plus className="h-4 w-4" /> Add</Button>
            </div>
          </div>
        </div>
      )}

      {/* ── REFERRAL TAB ── */}
      {activeTab === 'referral' && (
        <div className="space-y-4">
          {/* Master toggle */}
          <div className="rounded-2xl border border-line bg-surface p-4">
            <SettingRow label="Referral system enabled" hint="Disable to stop paying commissions on new investments">
              <Toggle checked={isOn('referral_enabled')} onChange={() => toggle('referral_enabled')} />
            </SettingRow>
            <SaveBar
              loading={saveSettings.isPending}
              dirty={dirty}
              label="Save"
              onSave={() => saveSection(['referral_enabled'], 'Referral system')}
            />
          </div>

          {/* Analytics */}
          {refStats && (
            <div className="grid grid-cols-2 gap-2 sm:grid-cols-3">
              {[
                { label: 'Total Referrals', value: refStats.totalReferrals.toString(), icon: Users, color: '#2F5BEA' },
                { label: 'Active Members', value: refStats.activeReferrals.toString(), icon: TrendingUp, color: '#0FB67A' },
                { label: 'Commission Paid', value: `৳${formatMoney(refStats.totalCommissionPaid)}`, icon: Trophy, color: '#E0A227' },
                { label: 'This Month', value: `৳${formatMoney(refStats.thisMonthCommission)}`, icon: TrendingUp, color: '#2F5BEA' },
                { label: 'Last Month', value: `৳${formatMoney(refStats.lastMonthCommission)}`, icon: TrendingUp, color: '#8B5CF6' },
                { label: 'New This Month', value: refStats.thisMonthNewReferrals.toString(), icon: Users, color: '#0FB67A' },
              ].map(({ label, value, icon: Icon, color }) => (
                <div key={label} className="rounded-2xl border border-line bg-surface p-3">
                  <div className="flex items-center gap-1.5 text-xs text-muted mb-1.5">
                    <Icon className="h-3.5 w-3.5" style={{ color }} /> {label}
                  </div>
                  <div className="text-xl font-extrabold tnum" style={{ color }}>{value}</div>
                </div>
              ))}
            </div>
          )}

          {/* Commission tiers */}
          <div className="rounded-2xl border border-line bg-surface p-4 space-y-3">
            <p className="text-sm font-semibold text-ink">Commission Tiers <span className="text-muted font-normal">(max 3 levels)</span></p>

            {tiers?.length === 0 && (
              <p className="text-xs text-muted text-center py-4 border border-dashed border-line rounded-xl">No tiers configured.</p>
            )}

            <div className="space-y-2">
              {tiers?.map((tier, i) => (
                <div key={tier.level} className="flex items-center gap-3 rounded-xl border border-line p-3">
                  <div
                    className="flex h-8 w-8 shrink-0 items-center justify-center rounded-xl text-xs font-extrabold text-white"
                    style={{ background: LEVEL_COLORS[i % 3] }}
                  >
                    L{tier.level}
                  </div>
                  <div className="min-w-0 flex-1">
                    <div className="text-sm font-semibold text-ink">
                      {tier.commissionType === 'FIXED'
                        ? `৳${tier.commissionFixed ?? '0'} flat`
                        : `${tier.commissionPercent}% per investment`}
                    </div>
                    <div className="text-[11px] text-muted">Level {tier.level} · {tier.commissionType}</div>
                  </div>
                  <div className="flex items-center gap-2 shrink-0">
                    <Badge tone={tier.isActive ? 'success' : 'neutral'} className="text-[10px]">
                      {tier.isActive ? 'Active' : 'Off'}
                    </Badge>
                    <Button size="sm" variant="secondary" onClick={() => startEditTier(tier)}>
                      <Pencil className="h-3.5 w-3.5" />
                    </Button>
                    <Button size="sm" variant="ghost" loading={deleteTier.isPending} onClick={() => void deleteTierFn(tier.level)}>
                      <Trash2 className="h-3.5 w-3.5 text-danger" />
                    </Button>
                  </div>
                </div>
              ))}
            </div>

            <div className={cn(
              'rounded-xl border p-3 space-y-2',
              editingTierLevel !== null ? 'border-primary/30 bg-primary/5' : 'border-dashed border-line',
            )}>
                <div className="flex items-center justify-between">
                  <p className="text-xs font-semibold text-muted">
                    {editingTierLevel !== null ? `Editing Level ${editingTierLevel}` : 'Add / Update Tier'}
                  </p>
                  {editingTierLevel !== null && (
                    <button
                      onClick={() => { setEditingTierLevel(null); setTierDraft({ level: '1', commissionType: 'PERCENT', commissionPercent: '', commissionFixed: '' }); }}
                      className="text-xs text-muted hover:text-danger"
                    >
                      Cancel
                    </button>
                  )}
                </div>
                <div className="grid grid-cols-2 gap-2">
                  <div>
                    <label className="text-xs text-muted block mb-1">Level (1–3)</label>
                    <Input type="number" placeholder="1" value={tierDraft.level} onChange={(e) => setTierDraft({ ...tierDraft, level: e.target.value })} />
                  </div>
                  <div>
                    <label className="text-xs text-muted block mb-1">Commission type</label>
                    <select
                      value={tierDraft.commissionType}
                      onChange={(e) => setTierDraft({ ...tierDraft, commissionType: e.target.value as 'PERCENT' | 'FIXED' })}
                      className="h-11 w-full rounded-xl border border-line bg-surface px-3 text-sm focus-ring"
                    >
                      <option value="PERCENT">Percentage (%)</option>
                      <option value="FIXED">Fixed Amount (৳)</option>
                    </select>
                  </div>
                </div>
                <div className="flex gap-2">
                  {tierDraft.commissionType === 'PERCENT' ? (
                    <Input
                      type="number"
                      placeholder="Commission %"
                      value={tierDraft.commissionPercent}
                      onChange={(e) => setTierDraft({ ...tierDraft, commissionPercent: e.target.value })}
                    />
                  ) : (
                    <Input
                      type="number"
                      placeholder="Fixed amount (৳)"
                      value={tierDraft.commissionFixed}
                      onChange={(e) => setTierDraft({ ...tierDraft, commissionFixed: e.target.value })}
                    />
                  )}
                  <Button loading={saveTier.isPending} onClick={saveTierFn} className="shrink-0">
                    <Save className="h-4 w-4" /> {editingTierLevel !== null ? 'Update' : 'Save'}
                  </Button>
                </div>
            </div>
          </div>

          {/* Top referrers */}
          {leaderboard && leaderboard.length > 0 && (
            <div className="rounded-2xl border border-line bg-surface p-4 space-y-3">
              <p className="text-sm font-semibold text-ink flex items-center gap-2">
                <Trophy className="h-4 w-4 text-warning" /> Top Referrers
              </p>
              <div className="divide-y divide-line">
                {leaderboard.map((entry, i) => (
                  <div key={i} className="flex items-center gap-3 py-2.5">
                    <div className="flex h-7 w-7 shrink-0 items-center justify-center rounded-full bg-line text-xs font-bold">
                      {i === 0 ? '🥇' : i === 1 ? '🥈' : i === 2 ? '🥉' : i + 1}
                    </div>
                    <div className="min-w-0 flex-1">
                      <p className="text-sm font-semibold text-ink leading-none">{entry.phone}</p>
                      <p className="text-[11px] text-muted mt-0.5">{entry.earningCount} commissions · {entry.referralCode}</p>
                    </div>
                    <span className="text-sm font-extrabold text-emerald tnum">৳{formatMoney(entry.totalCommission)}</span>
                  </div>
                ))}
              </div>
            </div>
          )}

          {/* Commission log */}
          {commissionLog && commissionLog.length > 0 && (
            <div className="rounded-2xl border border-line bg-surface overflow-hidden">
              <button
                onClick={() => setLogOpen((v) => !v)}
                className="flex w-full items-center gap-2 px-4 py-3.5 text-sm font-semibold text-ink hover:bg-bg/50 transition-colors"
              >
                <Medal className="h-4 w-4 text-primary" />
                Commission Log ({commissionLog.length})
                {logOpen ? <ChevronDown className="h-4 w-4 text-muted ml-auto" /> : <ChevronRight className="h-4 w-4 text-muted ml-auto" />}
              </button>
              {logOpen && (
                <div className="max-h-64 overflow-y-auto divide-y divide-line border-t border-line">
                  {commissionLog.map((log) => (
                    <div key={log.id} className="flex items-center gap-3 px-4 py-2.5">
                      <div
                        className="flex h-6 w-6 shrink-0 items-center justify-center rounded-lg text-[10px] font-extrabold"
                        style={{ background: `${LEVEL_COLORS[(log.level - 1) % 3]}18`, color: LEVEL_COLORS[(log.level - 1) % 3] }}
                      >
                        L{log.level}
                      </div>
                      <div className="min-w-0 flex-1">
                        <p className="text-xs font-medium text-ink">{log.earnerPhone} ← {log.sourcePhone}</p>
                        <p className="text-[10px] text-muted">{log.source} · {new Date(log.createdAt).toLocaleDateString()}</p>
                      </div>
                      <span className="text-xs font-extrabold text-emerald tnum">+৳{formatMoney(log.amount)}</span>
                    </div>
                  ))}
                </div>
              )}
            </div>
          )}
        </div>
      )}

      {activeTab === 'boost' && (
        <div className="rounded-2xl border border-line bg-surface p-5 space-y-4">
          <div>
            <p className="text-sm font-semibold text-ink mb-0.5">Slot Boost</p>
            <p className="text-xs text-muted">After each real purchase, schedule sequential fake slot increments to make plans look popular.</p>
          </div>
          <SettingRow label="Enable slot boost" hint="Schedules N fake slot-count increments one-by-one after each real purchase">
            <Toggle checked={isOn('plan_boost_enabled')} onChange={() => toggle('plan_boost_enabled')} />
          </SettingRow>
          <div className="grid grid-cols-2 gap-3">
            <Input
              label="Min fake purchases"
              type="number"
              value={form.plan_boost_min ?? ''}
              onChange={(e) => set('plan_boost_min', e.target.value)}
            />
            <Input
              label="Max fake purchases"
              type="number"
              value={form.plan_boost_max ?? ''}
              onChange={(e) => set('plan_boost_max', e.target.value)}
            />
          </div>
          <div className="grid grid-cols-2 gap-3">
            <Input
              label="Min delay (seconds)"
              type="number"
              value={form.plan_boost_delay_min ?? ''}
              onChange={(e) => set('plan_boost_delay_min', e.target.value)}
            />
            <Input
              label="Max delay (seconds)"
              type="number"
              value={form.plan_boost_delay_max ?? ''}
              onChange={(e) => set('plan_boost_delay_max', e.target.value)}
            />
          </div>
          <SaveBar
            loading={saveSettings.isPending}
            dirty={dirty}
            onSave={() => saveSection(
              ['plan_boost_enabled', 'plan_boost_min', 'plan_boost_max', 'plan_boost_delay_min', 'plan_boost_delay_max'],
              'Boost settings',
            )}
          />
        </div>
      )}
    </div>
  );
}
