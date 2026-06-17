import { type ReactNode, useState } from 'react';
import { NavLink, useNavigate } from 'react-router-dom';
import {
  LayoutDashboard, Users, Layers, CheckSquare, Settings2,
  FerrisWheel, Megaphone, ScrollText, BarChart3, LogOut,
  Menu, X, ExternalLink, ChevronRight,
} from 'lucide-react';
import { cn } from '@/lib/cn';
import { useAuth } from '@/store/auth';
import { useAdminOverview } from './adminApi';

type NavGroup = {
  label: string;
  items: { to: string; icon: React.ElementType; label: string; end?: boolean; badge?: number }[];
};

function NavItem({
  to, icon: Icon, label, end, badge, onClick,
}: { to: string; icon: React.ElementType; label: string; end?: boolean; badge?: number; onClick?: () => void }) {
  return (
    <NavLink
      to={to}
      end={end}
      onClick={onClick}
      className={({ isActive }) =>
        cn(
          'group flex items-center justify-between rounded-xl px-3 py-2.5 text-sm font-medium transition-all',
          isActive
            ? 'bg-primary text-white shadow-sm'
            : 'text-muted hover:bg-line/70 hover:text-ink',
        )
      }
    >
      <span className="flex items-center gap-3">
        <Icon className="h-4 w-4 shrink-0" />
        {label}
      </span>
      {badge !== undefined && badge > 0 && (
        <span className="flex h-5 min-w-[20px] items-center justify-center rounded-full px-1 text-[11px] font-bold bg-danger text-white">
          {badge > 99 ? '99+' : badge}
        </span>
      )}
    </NavLink>
  );
}

export function AdminLayout({ children }: { children: ReactNode }) {
  const navigate = useNavigate();
  const logout = useAuth((s) => s.logout);
  const user = useAuth((s) => s.user);
  const [open, setOpen] = useState(false);
  const { data: overview } = useAdminOverview();

  const groups: NavGroup[] = [
    {
      label: 'Overview',
      items: [
        { to: '/admin', icon: LayoutDashboard, label: 'Dashboard', end: true },
      ],
    },
    {
      label: 'Operations',
      items: [
        { to: '/admin/users', icon: Users, label: 'Users' },
        {
          to: '/admin/approvals', icon: CheckSquare, label: 'Approvals',
          badge: (overview?.pendingDeposits ?? 0) + (overview?.pendingWithdrawals ?? 0),
        },
        { to: '/admin/plans', icon: Layers, label: 'Investment Plans' },
      ],
    },
    {
      label: 'Analytics & Games',
      items: [
        { to: '/admin/analytics', icon: BarChart3, label: 'Analytics' },
        { to: '/admin/spin', icon: FerrisWheel, label: 'Lucky Spin' },
      ],
    },
    {
      label: 'System',
      items: [
        { to: '/admin/notifications', icon: Megaphone, label: 'Broadcast' },
        { to: '/admin/config', icon: Settings2, label: 'Configuration' },
        { to: '/admin/audit', icon: ScrollText, label: 'Audit Log' },
      ],
    },
  ];

  const sidebar = (
    <div className="flex h-full flex-col overflow-hidden">
      {/* Logo */}
      <div className="flex h-16 shrink-0 items-center gap-2.5 px-5">
        <div className="flex h-8 w-8 items-center justify-center rounded-xl bg-primary text-white text-sm font-black">
          SE
        </div>
        <div className="leading-tight">
          <div className="text-sm font-bold text-ink">Smart Exchange</div>
          <div className="text-[10px] font-medium text-muted uppercase tracking-wider">Admin Panel</div>
        </div>
      </div>

      <div className="h-px bg-line mx-4" />

      {/* Nav */}
      <nav className="flex-1 overflow-y-auto px-3 py-3 space-y-4">
        {groups.map((group) => (
          <div key={group.label}>
            <p className="mb-1 px-3 text-[10px] font-bold uppercase tracking-widest text-muted/70">
              {group.label}
            </p>
            <div className="space-y-0.5">
              {group.items.map((item) => (
                <NavItem key={item.to} {...item} onClick={() => setOpen(false)} />
              ))}
            </div>
          </div>
        ))}
      </nav>

      <div className="h-px bg-line mx-4" />

      {/* Footer */}
      <div className="shrink-0 px-3 py-3 space-y-0.5">
        <button
          onClick={() => navigate('/')}
          className="flex w-full items-center gap-3 rounded-xl px-3 py-2.5 text-sm font-medium text-muted hover:bg-line/70 hover:text-ink transition-colors"
        >
          <ExternalLink className="h-4 w-4" /> View User App
          <ChevronRight className="ml-auto h-3.5 w-3.5 opacity-50" />
        </button>
        <button
          onClick={() => void logout()}
          className="flex w-full items-center gap-3 rounded-xl px-3 py-2.5 text-sm font-medium text-danger hover:bg-danger/8 transition-colors"
        >
          <LogOut className="h-4 w-4" /> Sign Out
        </button>
      </div>
    </div>
  );

  return (
    <div className="min-h-screen bg-bg">
      {/* Desktop sidebar */}
      <aside className="fixed inset-y-0 left-0 hidden w-64 border-r border-line bg-surface lg:block">
        {sidebar}
      </aside>

      {/* Mobile drawer */}
      {open && (
        <div className="fixed inset-0 z-50 lg:hidden">
          <div className="absolute inset-0 bg-ink/40 backdrop-blur-sm" onClick={() => setOpen(false)} />
          <aside className="absolute inset-y-0 left-0 w-64 bg-surface shadow-float">{sidebar}</aside>
        </div>
      )}

      <div className="lg:pl-64">
        {/* Top bar */}
        <header className="sticky top-0 z-30 flex h-14 items-center justify-between border-b border-line bg-surface/90 px-4 backdrop-blur-sm">
          <button
            className="rounded-xl p-2 text-muted hover:bg-line/60 transition-colors lg:hidden"
            onClick={() => setOpen((v) => !v)}
          >
            {open ? <X className="h-5 w-5" /> : <Menu className="h-5 w-5" />}
          </button>
          <div className="hidden lg:block" />
          <div className="flex items-center gap-3">
            <div className="text-right">
              <div className="text-xs font-semibold text-ink leading-none">
                {user?.displayName ?? user?.phone}
              </div>
              <div className="text-[10px] text-primary font-bold uppercase tracking-wide mt-0.5">
                {user?.role}
              </div>
            </div>
            <div className="h-8 w-8 rounded-xl bg-primary/10 flex items-center justify-center text-primary font-bold text-sm">
              {(user?.displayName ?? user?.phone ?? 'A')[0].toUpperCase()}
            </div>
          </div>
        </header>

        <main className="mx-auto max-w-6xl p-4 sm:p-6">{children}</main>
      </div>
    </div>
  );
}
