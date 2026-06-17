import { useState } from 'react';
import { type ReactNode } from 'react';
import { NavLink, useLocation, useNavigate } from 'react-router-dom';
import {
  Home, Layers, Users, User, Bell, Sparkles, KeyRound,
  ArrowDownToLine, ArrowUpFromLine, History, BookOpen,
  Wallet, TrendingUp, LogOut, Menu,
} from 'lucide-react';
import { useTranslation } from 'react-i18next';
import { cn } from '@/lib/cn';
import { LanguageToggle } from './LanguageToggle';
import { SupportFab } from './SupportFab';
import { NotificationPopup } from '@/components/NotificationPopup';
import { useUserSummary, useChangePassword } from '@/lib/queries';
import { useAuth } from '@/store/auth';
import { apiError } from '@/lib/api';
import { Button } from '@/components/ui/Button';
import { Input } from '@/components/ui/Input';
import { useToast } from '@/components/ui/toast';

const mobileLeft = [
  { to: '/dashboard', icon: Home,   key: 'nav.home',    end: true  },
  { to: '/plans',     icon: Layers, key: 'nav.plans',   end: false },
];
const mobileRight = [
  { to: '/referral',  icon: Users,  key: 'nav.referral', end: false },
  { to: '/profile',   icon: User,   key: 'nav.profile',  end: false },
];
const sidebarNav = [
  { to: '/dashboard', icon: Home,            key: 'nav.home',     end: true  },
  { to: '/plans',     icon: Layers,          key: 'nav.plans',    end: false },
  { to: '/spin',      icon: Sparkles,        key: 'spin.title',   end: false },
  { to: '/deposit',   icon: ArrowDownToLine, key: 'nav.deposit',  end: false },
  { to: '/withdraw',  icon: ArrowUpFromLine, key: 'nav.withdraw', end: false },
  { to: '/history',   icon: History,         key: 'nav.history',  end: false },
  { to: '/referral',  icon: Users,           key: 'nav.referral', end: false },
  { to: '/earnings',  icon: BookOpen,        key: 'nav.earnings', end: false },
  { to: '/profile',   icon: User,            key: 'nav.profile',  end: false },
];

export function AppShell({ children }: { children: ReactNode }) {
  const { t } = useTranslation();
  const navigate = useNavigate();
  const location = useLocation();
  const authed = useAuth((s) => s.status === 'authenticated');
  const user = useAuth((s) => s.user);
  const setUser = useAuth((s) => s.setUser);
  const logout = useAuth((s) => s.logout);
  const { data: summary } = useUserSummary(authed);
  const spinActive = location.pathname === '/spin';
  const toast = useToast();
  const changePassword = useChangePassword();
  const mustChange = user?.mustChangePassword === true;
  const [curPw, setCurPw] = useState('');
  const [newPw, setNewPw] = useState('');
  const [confirmPw, setConfirmPw] = useState('');
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);

  async function submitForceChange() {
    if (newPw !== confirmPw) { toast('Passwords do not match', 'error'); return; }
    if (newPw.length < 8) { toast('Password must be at least 8 characters', 'error'); return; }
    try {
      await changePassword.mutateAsync({ currentPassword: curPw, newPassword: newPw });
      if (user) setUser({ ...user, mustChangePassword: false });
      setCurPw(''); setNewPw(''); setConfirmPw('');
      toast('Password changed successfully', 'success');
    } catch (e) {
      toast(apiError(e), 'error');
    }
  }

  /* Mobile bottom tab */
  const mobileTab = (item: { to: string; icon: typeof Home; key: string; end: boolean }) => (
    <NavLink
      key={item.to}
      to={item.to}
      end={item.end}
      className={({ isActive }) =>
        cn(
          'flex flex-col items-center gap-1 py-2.5 text-[11px] font-medium transition-colors',
          isActive ? 'text-primary' : 'text-muted',
        )
      }
    >
      <item.icon className="h-5 w-5" />
      {t(item.key)}
    </NavLink>
  );

  /* Sidebar content — shared between desktop fixed sidebar and mobile drawer */
  const sidebarContent = (
    <div className="flex h-full flex-col">
      {/* Brand */}
      <div className="flex h-16 shrink-0 items-center gap-3 border-b border-line px-5">
        <div className="flex h-8 w-8 items-center justify-center rounded-xl bg-primary text-white text-xs font-black shrink-0">
          SE
        </div>
        <div className="leading-tight">
          <div className="text-sm font-bold text-ink">Smart Exchange</div>
          <div className="text-[10px] text-muted">Investment Platform</div>
        </div>
      </div>

      {/* Balance summary card */}
      {summary && (
        <div className="mx-3 mt-4 rounded-2xl bg-primary px-4 py-3">
          <div className="flex items-center gap-1.5 text-white/70 text-[10px] font-medium mb-1">
            <Wallet className="h-3 w-3" /> Balance
          </div>
          <div className="text-xl font-extrabold text-white tnum">
            ৳{Number(summary.balance).toLocaleString('en-BD', { minimumFractionDigits: 2 })}
          </div>
          <div className="mt-1.5 flex items-center gap-1 text-white/70 text-[10px]">
            <TrendingUp className="h-3 w-3" />
            Invested: ৳{Number(summary.totalInvested).toLocaleString('en-BD', { minimumFractionDigits: 2 })}
          </div>
        </div>
      )}

      {/* Nav */}
      <nav className="flex-1 overflow-y-auto py-3 px-2 space-y-0.5">
        {sidebarNav.map((item) => (
          <NavLink
            key={item.to}
            to={item.to}
            end={item.end}
            onClick={() => setMobileMenuOpen(false)}
            className={({ isActive }) =>
              cn(
                'flex items-center gap-3 rounded-xl px-3 py-2.5 text-sm font-medium transition-colors',
                isActive
                  ? 'bg-primary text-white'
                  : 'text-muted hover:bg-line/60 hover:text-ink',
              )
            }
          >
            <item.icon className="h-4 w-4 shrink-0" />
            <span className="flex-1">{t(item.key)}</span>
            {item.to === '/spin' && summary && summary.spinCredits > 0 && (
              <span className="flex h-5 min-w-[20px] items-center justify-center rounded-full bg-danger px-1 text-[10px] font-bold text-white">
                {summary.spinCredits}
              </span>
            )}
          </NavLink>
        ))}
      </nav>

      {/* Footer */}
      <div className="shrink-0 border-t border-line px-3 py-3 space-y-1">
        {/* User info */}
        <div className="flex items-center gap-2.5 rounded-xl px-3 py-2">
          <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-xl bg-primary/10 text-primary text-xs font-bold">
            {(user?.displayName ?? user?.phone ?? 'U')[0].toUpperCase()}
          </div>
          <div className="min-w-0 flex-1">
            <div className="text-xs font-semibold text-ink truncate">{user?.displayName ?? user?.phone}</div>
            <div className="text-[10px] text-muted">{user?.role}</div>
          </div>
        </div>

        <div className="flex items-center gap-1">
          <LanguageToggle />
          <button
            onClick={() => navigate('/notifications')}
            className="relative flex-1 flex items-center justify-center gap-1.5 rounded-xl px-3 py-2 text-xs font-medium text-muted hover:bg-line/60 hover:text-ink transition-colors"
          >
            <Bell className="h-4 w-4" />
            {summary && summary.unreadNotifications > 0 && (
              <span className="flex h-4 min-w-[16px] items-center justify-center rounded-full bg-danger px-1 text-[10px] font-bold text-white">
                {summary.unreadNotifications > 99 ? '99+' : summary.unreadNotifications}
              </span>
            )}
          </button>
          <button
            onClick={() => void logout()}
            className="flex items-center justify-center rounded-xl px-3 py-2 text-xs font-medium text-danger hover:bg-danger/8 transition-colors"
            title="Sign out"
          >
            <LogOut className="h-4 w-4" />
          </button>
        </div>
      </div>
    </div>
  );

  return (
    <div className="min-h-screen bg-bg">

      {/* ── Desktop sidebar — visible md+ ─────────────────────────────── */}
      <aside className="hidden md:block fixed inset-y-0 left-0 w-64 border-r border-line bg-surface z-40">
        {sidebarContent}
      </aside>

      {/* ── Mobile drawer overlay ──────────────────────────────────────── */}
      {mobileMenuOpen && (
        <div className="fixed inset-0 z-50 md:hidden">
          <div
            className="absolute inset-0 bg-ink/40 backdrop-blur-sm"
            onClick={() => setMobileMenuOpen(false)}
          />
          <aside className="absolute inset-y-0 left-0 w-72 bg-surface shadow-2xl">
            {sidebarContent}
          </aside>
        </div>
      )}

      {/* ── Main column ───────────────────────────────────────────────── */}
      <div className="flex flex-col min-h-screen md:pl-64">

        {/* Top header */}
        <header className="sticky top-0 z-30 border-b border-line bg-surface/90 backdrop-blur-sm">
          <div className="flex h-14 items-center justify-between px-4 md:px-6">

            {/* Mobile: hamburger + brand */}
            <div className="flex items-center gap-3 md:hidden">
              <button
                onClick={() => setMobileMenuOpen(true)}
                className="rounded-xl p-2 text-muted hover:bg-line/60 transition-colors"
              >
                <Menu className="h-5 w-5" />
              </button>
              <span className="font-display text-base font-bold tracking-tight text-primary">
                Smart<span className="text-ink">Exchange</span>
              </span>
            </div>

            {/* Desktop: greeting */}
            <div className="hidden md:block">
              <span className="text-sm font-semibold text-ink">
                {user?.displayName ? `Welcome, ${user.displayName}` : 'Welcome back'}
              </span>
            </div>

            {/* Right actions */}
            <div className="flex items-center gap-2">
              <LanguageToggle />
              <button
                onClick={() => navigate('/notifications')}
                className="relative rounded-xl p-2 text-muted hover:bg-line/60 focus-ring transition-colors"
                aria-label="Notifications"
              >
                <Bell className="h-5 w-5" />
                {summary && summary.unreadNotifications > 0 && (
                  <span className="absolute -right-0.5 -top-0.5 flex h-5 min-w-[20px] items-center justify-center rounded-full bg-danger px-1 text-[10px] font-bold text-white">
                    {summary.unreadNotifications > 99 ? '99+' : summary.unreadNotifications}
                  </span>
                )}
              </button>
            </div>
          </div>
        </header>

        {/* Notification popup */}
        <NotificationPopup />

        {/* Force-change password overlay */}
        {mustChange && (
          <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 backdrop-blur-sm px-4">
            <div className="w-full max-w-sm rounded-2xl bg-surface border border-line shadow-2xl p-6 space-y-4">
              <div className="flex items-center gap-3">
                <span className="flex h-10 w-10 items-center justify-center rounded-xl bg-warning-soft">
                  <KeyRound className="h-5 w-5 text-warning" />
                </span>
                <div>
                  <h2 className="text-base font-extrabold text-ink">Password Change Required</h2>
                  <p className="text-xs text-muted mt-0.5">Your password was reset by an admin. Please set a new one to continue.</p>
                </div>
              </div>
              <div className="space-y-3">
                <Input
                  label="Current (admin-set) password"
                  type="password"
                  value={curPw}
                  onChange={(e) => setCurPw(e.target.value)}
                  placeholder="Enter the password given by admin"
                />
                <Input
                  label="New password"
                  type="password"
                  value={newPw}
                  onChange={(e) => setNewPw(e.target.value)}
                  placeholder="Min 8 characters"
                />
                <Input
                  label="Confirm new password"
                  type="password"
                  value={confirmPw}
                  onChange={(e) => setConfirmPw(e.target.value)}
                  placeholder="Repeat new password"
                />
              </div>
              <Button fullWidth loading={changePassword.isPending} onClick={submitForceChange}>
                <KeyRound className="h-4 w-4" /> Set New Password
              </Button>
            </div>
          </div>
        )}

        {/* Page content */}
        <main className="flex-1 py-4 pb-28 md:pb-8 px-4 md:px-8">
          <div className="mx-auto w-full max-w-2xl">
            {children}
          </div>
        </main>

        {/* Floating support button */}
        <SupportFab />

        {/* ── Mobile bottom nav (hidden on desktop) ─────────────────── */}
        <nav className="fixed inset-x-0 bottom-0 z-40 border-t border-line bg-surface/95 backdrop-blur pb-safe md:hidden">
          <div className="mx-auto w-full max-w-lg px-4 grid grid-cols-5 items-end">
            {mobileLeft.map(mobileTab)}

            {/* Center Spin FAB */}
            <div className="relative flex justify-center">
              <button
                onClick={() => navigate('/spin')}
                aria-label={t('spin.title')}
                className={cn(
                  'absolute -top-7 flex h-14 w-14 items-center justify-center rounded-full text-white shadow-glow transition-transform active:scale-95',
                  spinActive ? 'bg-grad-gold' : 'bg-grad-primary',
                )}
              >
                {summary && summary.spinCredits > 0 && (
                  <span className="absolute -right-0.5 -top-0.5 flex h-5 min-w-[20px] items-center justify-center rounded-full bg-danger px-1 text-[10px] font-bold text-white">
                    {summary.spinCredits}
                  </span>
                )}
                <Sparkles className="h-6 w-6" />
              </button>
              <span className={cn('mt-9 pb-2.5 text-[11px] font-medium', spinActive ? 'text-primary' : 'text-muted')}>
                {t('spin.title')}
              </span>
            </div>

            {mobileRight.map(mobileTab)}
          </div>
        </nav>

      </div>
    </div>
  );
}
