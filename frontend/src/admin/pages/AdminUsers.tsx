import { useState } from 'react';
import {
  Search, Ban, ShieldCheck, Wallet, Bell, ChevronDown,
  TrendingUp, Calendar, Phone, Hash, KeyRound, Lock,
} from 'lucide-react';
import { Button } from '@/components/ui/Button';
import { Input } from '@/components/ui/Input';
import { Badge } from '@/components/ui/Badge';
import { Modal } from '@/components/ui/Modal';
import { Skeleton } from '@/components/ui/Skeleton';
import { useToast } from '@/components/ui/toast';
import {
  useAdminUsers, useBanUser, useAdjustBalance, useSendUserNotification,
  useAdminSetPassword, useAdminSetWithdrawalPassword, type AdminUser,
} from '../adminApi';
import { apiError } from '@/lib/api';
import { formatMoney } from '@/lib/format';
import { cn } from '@/lib/cn';

const statusTone: Record<string, 'success' | 'danger' | 'warning' | 'neutral'> = {
  ACTIVE: 'success', BANNED: 'danger', SUSPENDED: 'warning', INACTIVE: 'neutral',
};
const statusColors: Record<string, string> = {
  ACTIVE: '#0FB67A', BANNED: '#EF4444', SUSPENDED: '#E0A227', INACTIVE: '#94A3B8',
};

function UserCard({
  user,
  onBalance,
  onBan,
  onNotify,
  onResetPassword,
  onResetWithdrawalPassword,
  banPending,
}: {
  user: AdminUser;
  onBalance: () => void;
  onBan: () => void;
  onNotify: () => void;
  onResetPassword: () => void;
  onResetWithdrawalPassword: () => void;
  banPending: boolean;
}) {
  const [expanded, setExpanded] = useState(false);
  const color = statusColors[user.status] ?? '#94A3B8';

  return (
    <div className="rounded-2xl border border-line bg-surface overflow-hidden">
      <div className="p-4">
        <div className="flex items-start gap-3">
          {/* Avatar */}
          <div
            className="h-10 w-10 shrink-0 rounded-xl flex items-center justify-center text-white text-sm font-bold"
            style={{ background: color }}
          >
            {(user.displayName ?? user.phone)[0].toUpperCase()}
          </div>

          {/* Main info */}
          <div className="min-w-0 flex-1">
            <div className="flex items-center gap-2 flex-wrap">
              <span className="font-semibold text-ink">{user.displayName ?? '—'}</span>
              <Badge tone={statusTone[user.status] ?? 'neutral'} className="text-[10px]">
                {user.status}
              </Badge>
            </div>
            <div className="flex items-center gap-3 mt-1 text-xs text-muted flex-wrap">
              <span className="flex items-center gap-1">
                <Phone className="h-3 w-3" /> {user.phone}
              </span>
              <span className="flex items-center gap-1">
                <Hash className="h-3 w-3" /> {user.referralCode}
              </span>
            </div>
          </div>

          {/* Expand toggle */}
          <button
            onClick={() => setExpanded((v) => !v)}
            className="rounded-lg p-1.5 text-muted hover:bg-line/60 transition-colors"
          >
            <ChevronDown className={cn('h-4 w-4 transition-transform', expanded && 'rotate-180')} />
          </button>
        </div>

        {/* Balance row */}
        <div className="mt-3 grid grid-cols-3 gap-2">
          <div className="rounded-xl bg-bg p-2.5 text-center">
            <div className="text-[10px] font-medium text-muted mb-0.5">Balance</div>
            <div className="text-sm font-extrabold text-ink tnum">৳{formatMoney(user.balance)}</div>
          </div>
          <div className="rounded-xl bg-bg p-2.5 text-center">
            <div className="text-[10px] font-medium text-muted mb-0.5">Deposited</div>
            <div className="text-sm font-extrabold text-emerald tnum">৳{formatMoney(user.totalDeposited)}</div>
          </div>
          <div className="rounded-xl bg-bg p-2.5 text-center">
            <div className="text-[10px] font-medium text-muted mb-0.5">Invested</div>
            <div className="text-sm font-extrabold text-primary tnum">৳{formatMoney(user.totalInvested)}</div>
          </div>
        </div>

        {/* Action buttons */}
        <div className="mt-3 grid grid-cols-2 sm:grid-cols-4 gap-2">
          <Button size="sm" variant="secondary" className="flex-1" onClick={onBalance}>
            <Wallet className="h-3.5 w-3.5" /> Balance
          </Button>
          <Button size="sm" variant="secondary" className="flex-1" onClick={onNotify}>
            <Bell className="h-3.5 w-3.5" /> Notify
          </Button>
          <Button size="sm" variant="secondary" className="flex-1" onClick={onResetPassword}>
            <KeyRound className="h-3.5 w-3.5" /> Reset Password
          </Button>
          <Button size="sm" variant="secondary" className="flex-1" onClick={onResetWithdrawalPassword}>
            <Lock className="h-3.5 w-3.5" /> Reset W/D PIN
          </Button>
        </div>
        <div className="mt-2">
          <Button
            size="sm"
            variant={user.status === 'BANNED' ? 'success' : 'danger'}
            loading={banPending}
            onClick={onBan}
            className="w-full"
          >
            {user.status === 'BANNED' ? (
              <><ShieldCheck className="h-3.5 w-3.5" /> Unban User</>
            ) : (
              <><Ban className="h-3.5 w-3.5" /> Ban User</>
            )}
          </Button>
        </div>
      </div>

      {/* Expanded detail */}
      {expanded && (
        <div className="border-t border-line px-4 py-3 bg-bg/50">
          <div className="grid grid-cols-2 gap-3 text-xs">
            <div>
              <span className="text-muted">Joined</span>
              <div className="font-medium text-ink flex items-center gap-1 mt-0.5">
                <Calendar className="h-3 w-3" />
                {new Date(user.createdAt).toLocaleDateString()}
              </div>
            </div>
            <div>
              <span className="text-muted">Total Invested</span>
              <div className="font-medium text-ink flex items-center gap-1 mt-0.5">
                <TrendingUp className="h-3 w-3 text-primary" />
                ৳{formatMoney(user.totalInvested)}
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

const NOTIFY_TYPES = ['INFO', 'SUCCESS', 'WARNING', 'DANGER'] as const;
const notifyTypeColor: Record<string, string> = {
  INFO: 'border-primary/40 bg-primary/8 text-primary',
  SUCCESS: 'border-emerald/40 bg-emerald/8 text-emerald',
  WARNING: 'border-warning/40 bg-warning/8 text-warning',
  DANGER: 'border-danger/40 bg-danger/8 text-danger',
};

export default function AdminUsers() {
  const toast = useToast();
  const [search, setSearch] = useState('');
  const [status, setStatus] = useState('');
  const { data, isLoading } = useAdminUsers(search, status);
  const banUser = useBanUser();
  const adjust = useAdjustBalance();
  const sendNotif = useSendUserNotification();

  const [balanceTarget, setBalanceTarget] = useState<AdminUser | null>(null);
  const [amount, setAmount] = useState('');
  const [direction, setDirection] = useState<'add' | 'subtract'>('add');
  const [reason, setReason] = useState('');

  const [notifTarget, setNotifTarget] = useState<AdminUser | null>(null);
  const [notifTitle, setNotifTitle] = useState('');
  const [notifBody, setNotifBody] = useState('');
  const [notifType, setNotifType] = useState<'INFO' | 'SUCCESS' | 'WARNING' | 'DANGER'>('INFO');

  const setPassword = useAdminSetPassword();
  const setWithdrawalPassword = useAdminSetWithdrawalPassword();
  const [pwTarget, setPwTarget] = useState<AdminUser | null>(null);
  const [pwValue, setPwValue] = useState('');
  const [wdTarget, setWdTarget] = useState<AdminUser | null>(null);
  const [wdValue, setWdValue] = useState('');

  async function toggleBan(u: AdminUser) {
    try {
      await banUser.mutateAsync({ id: u.id, banned: u.status !== 'BANNED' });
      toast(u.status === 'BANNED' ? 'User reinstated' : 'User banned', 'success');
    } catch (e) {
      toast(apiError(e), 'error');
    }
  }

  async function submitAdjust() {
    if (!balanceTarget) return;
    try {
      await adjust.mutateAsync({ id: balanceTarget.id, amount: Number(amount), direction, reason: reason || undefined });
      toast('Balance updated', 'success');
      setBalanceTarget(null);
      setAmount('');
      setReason('');
    } catch (e) {
      toast(apiError(e), 'error');
    }
  }

  async function submitNotif() {
    if (!notifTarget) return;
    try {
      await sendNotif.mutateAsync({
        userId: notifTarget.id,
        title: notifTitle,
        body: notifBody,
        type: notifType,
        recipient: 'SELECTED',
      });
      toast('Notification sent', 'success');
      setNotifTarget(null);
      setNotifTitle('');
      setNotifBody('');
      setNotifType('INFO');
    } catch (e) {
      toast(apiError(e), 'error');
    }
  }

  async function submitSetPassword() {
    if (!pwTarget) return;
    try {
      await setPassword.mutateAsync({ id: pwTarget.id, password: pwValue });
      toast(`Password reset for ${pwTarget.phone}. User must change it on next login.`, 'success');
      setPwTarget(null);
      setPwValue('');
    } catch (e) { toast(apiError(e), 'error'); }
  }

  async function submitSetWithdrawalPassword() {
    if (!wdTarget) return;
    try {
      await setWithdrawalPassword.mutateAsync({ id: wdTarget.id, password: wdValue });
      toast(`Withdrawal PIN reset for ${wdTarget.phone}.`, 'success');
      setWdTarget(null);
      setWdValue('');
    } catch (e) { toast(apiError(e), 'error'); }
  }

  const statuses = ['', 'ACTIVE', 'INACTIVE', 'BANNED', 'SUSPENDED'];

  return (
    <div className="space-y-5">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-extrabold text-ink">Users</h1>
          {data && <p className="text-sm text-muted mt-0.5">{data.length} result{data.length !== 1 ? 's' : ''}</p>}
        </div>
      </div>

      {/* Search + filters */}
      <div className="flex flex-col gap-3">
        <div className="relative">
          <Search className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted" />
          <input
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search by phone, name or referral code…"
            className="h-11 w-full rounded-xl border border-line bg-surface pl-9 pr-3 text-sm focus-ring"
          />
        </div>
        <div className="flex gap-1.5 flex-wrap">
          {statuses.map((s) => (
            <button
              key={s || 'all'}
              onClick={() => setStatus(s)}
              className={cn(
                'rounded-lg px-3 py-1.5 text-xs font-semibold transition-colors',
                status === s
                  ? 'bg-ink text-white'
                  : 'bg-surface text-muted border border-line hover:bg-line/60',
              )}
            >
              {s || 'All'}
            </button>
          ))}
        </div>
      </div>

      {/* List */}
      {isLoading ? (
        <div className="space-y-3">
          {[...Array(4)].map((_, i) => <Skeleton key={i} className="h-36 w-full rounded-2xl" />)}
        </div>
      ) : !data?.length ? (
        <div className="rounded-2xl border border-line bg-surface py-16 text-center">
          <p className="text-sm text-muted">No users found.</p>
        </div>
      ) : (
        <div className="space-y-3">
          {data.map((u) => (
            <UserCard
              key={u.id}
              user={u}
              onBalance={() => setBalanceTarget(u)}
              onBan={() => toggleBan(u)}
              onNotify={() => setNotifTarget(u)}
              onResetPassword={() => { setPwTarget(u); setPwValue(''); }}
              onResetWithdrawalPassword={() => { setWdTarget(u); setWdValue(''); }}
              banPending={banUser.isPending}
            />
          ))}
        </div>
      )}

      {/* Balance modal */}
      <Modal
        open={!!balanceTarget}
        onClose={() => setBalanceTarget(null)}
        title={`Adjust Balance — ${balanceTarget?.phone}`}
        footer={
          <>
            <Button variant="ghost" fullWidth onClick={() => setBalanceTarget(null)}>Cancel</Button>
            <Button fullWidth loading={adjust.isPending} onClick={submitAdjust}>Apply</Button>
          </>
        }
      >
        <div className="space-y-3">
          <div className="grid grid-cols-2 gap-2">
            {(['add', 'subtract'] as const).map((d) => (
              <button
                key={d}
                onClick={() => setDirection(d)}
                className={cn(
                  'rounded-xl border py-2.5 text-sm font-semibold capitalize transition-colors',
                  direction === d
                    ? d === 'add' ? 'border-emerald/40 bg-emerald/10 text-emerald' : 'border-danger/40 bg-danger/10 text-danger'
                    : 'border-line text-muted',
                )}
              >
                {d === 'add' ? '+ Credit Balance' : '− Deduct Balance'}
              </button>
            ))}
          </div>
          <Input type="number" placeholder="Amount (৳)" value={amount} onChange={(e) => setAmount(e.target.value)} />
          <Input placeholder="Reason (optional)" value={reason} onChange={(e) => setReason(e.target.value)} />
          {balanceTarget && (
            <div className="rounded-xl bg-bg p-3 text-xs text-muted">
              Current balance: <span className="font-bold text-ink">৳{formatMoney(balanceTarget.balance)}</span>
              {amount && (
                <span className="ml-2">
                  → <span className={cn('font-bold', direction === 'add' ? 'text-emerald' : 'text-danger')}>
                    ৳{formatMoney(String(
                      direction === 'add'
                        ? Number(balanceTarget.balance) + Number(amount)
                        : Number(balanceTarget.balance) - Number(amount)
                    ))}
                  </span>
                </span>
              )}
            </div>
          )}
        </div>
      </Modal>

      {/* Notify modal */}
      <Modal
        open={!!notifTarget}
        onClose={() => setNotifTarget(null)}
        title={`Send Notification — ${notifTarget?.phone}`}
        footer={
          <>
            <Button variant="ghost" fullWidth onClick={() => setNotifTarget(null)}>Cancel</Button>
            <Button fullWidth loading={sendNotif.isPending} disabled={!notifTitle || !notifBody} onClick={submitNotif}>
              <Bell className="h-4 w-4" /> Send
            </Button>
          </>
        }
      >
        <div className="space-y-3">
          <Input label="Title" value={notifTitle} onChange={(e) => setNotifTitle(e.target.value)} />
          <div className="space-y-1.5">
            <label className="block text-sm font-medium text-ink">Message</label>
            <textarea
              rows={3}
              value={notifBody}
              onChange={(e) => setNotifBody(e.target.value)}
              className="w-full rounded-xl border border-line bg-surface p-3 text-sm focus-ring"
              placeholder="Notification message…"
            />
          </div>
          <div className="space-y-1.5">
            <label className="block text-sm font-medium text-ink">Type</label>
            <div className="grid grid-cols-4 gap-1.5">
              {NOTIFY_TYPES.map((t) => (
                <button
                  key={t}
                  onClick={() => setNotifType(t)}
                  className={cn(
                    'rounded-lg border py-2 text-xs font-semibold transition-colors',
                    notifType === t ? notifyTypeColor[t] : 'border-line text-muted',
                  )}
                >
                  {t}
                </button>
              ))}
            </div>
          </div>
        </div>
      </Modal>

      {/* Reset login password modal */}
      <Modal
        open={!!pwTarget}
        onClose={() => setPwTarget(null)}
        title={`Reset Password — ${pwTarget?.phone}`}
        footer={
          <>
            <Button variant="ghost" fullWidth onClick={() => setPwTarget(null)}>Cancel</Button>
            <Button fullWidth loading={setPassword.isPending} onClick={submitSetPassword} disabled={pwValue.length < 8}>
              <KeyRound className="h-4 w-4" /> Set Password
            </Button>
          </>
        }
      >
        <div className="space-y-3">
          <p className="text-xs text-muted">Set a temporary password for this user. They will be required to change it on their next login.</p>
          <Input
            label="New password (min 8 chars)"
            type="password"
            value={pwValue}
            onChange={(e) => setPwValue(e.target.value)}
            placeholder="Enter temporary password"
          />
        </div>
      </Modal>

      {/* Reset withdrawal PIN modal */}
      <Modal
        open={!!wdTarget}
        onClose={() => setWdTarget(null)}
        title={`Reset Withdrawal PIN — ${wdTarget?.phone}`}
        footer={
          <>
            <Button variant="ghost" fullWidth onClick={() => setWdTarget(null)}>Cancel</Button>
            <Button fullWidth loading={setWithdrawalPassword.isPending} onClick={submitSetWithdrawalPassword} disabled={wdValue.length < 6}>
              <Lock className="h-4 w-4" /> Set PIN
            </Button>
          </>
        }
      >
        <div className="space-y-3">
          <p className="text-xs text-muted">Set a new withdrawal PIN for this user. Share it with them securely — they can change it from their profile.</p>
          <Input
            label="New withdrawal PIN (min 6 chars)"
            type="password"
            value={wdValue}
            onChange={(e) => setWdValue(e.target.value)}
            placeholder="Enter new PIN"
          />
        </div>
      </Modal>
    </div>
  );
}
