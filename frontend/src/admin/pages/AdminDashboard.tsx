import { useNavigate } from 'react-router-dom';
import {
  Users, Wallet, TrendingUp, ArrowDownToLine, ArrowUpFromLine,
  Clock, AlertCircle, BarChart3, Gift, UserX, CheckCircle2,
} from 'lucide-react';
import { Skeleton } from '@/components/ui/Skeleton';
import { useAdminOverview, useAdminReferralStats } from '../adminApi';
import { formatMoney } from '@/lib/format';
import { cn } from '@/lib/cn';

interface MetricCardProps {
  label: string;
  value: string | number | undefined;
  icon: React.ElementType;
  color: string;
  money?: boolean;
  loading?: boolean;
  sub?: string;
}

function MetricCard({ label, value, icon: Icon, color, money: isMoney, loading, sub }: MetricCardProps) {
  return (
    <div className="rounded-2xl border border-line bg-surface p-4 flex flex-col gap-2">
      <div className="flex items-center justify-between">
        <span className="text-xs font-semibold text-muted uppercase tracking-wide">{label}</span>
        <div className="rounded-xl p-2" style={{ background: `${color}15` }}>
          <Icon className="h-4 w-4" style={{ color }} />
        </div>
      </div>
      {loading || value === undefined ? (
        <Skeleton className="h-8 w-28" />
      ) : (
        <div>
          <div className="text-2xl font-extrabold text-ink tnum">
            {isMoney ? `৳${formatMoney(String(value))}` : String(value)}
          </div>
          {sub && <div className="text-[11px] text-muted mt-0.5">{sub}</div>}
        </div>
      )}
    </div>
  );
}

interface ActionCardProps {
  label: string;
  count: number | undefined;
  type: 'deposit' | 'withdrawal';
  loading?: boolean;
  onClick: () => void;
}

function ActionCard({ label, count, type, loading, onClick }: ActionCardProps) {
  const isDeposit = type === 'deposit';
  return (
    <button
      onClick={onClick}
      className={cn(
        'flex items-center justify-between rounded-2xl border p-4 text-left transition-all hover:shadow-md w-full',
        isDeposit ? 'border-emerald/30 bg-emerald/5 hover:border-emerald/50' : 'border-primary/30 bg-primary/5 hover:border-primary/50',
      )}
    >
      <div className="flex items-center gap-3">
        <div className={cn('rounded-xl p-2.5', isDeposit ? 'bg-emerald/15' : 'bg-primary/15')}>
          {isDeposit ? (
            <ArrowDownToLine className="h-5 w-5 text-emerald" />
          ) : (
            <ArrowUpFromLine className="h-5 w-5 text-primary" />
          )}
        </div>
        <div>
          <div className="font-semibold text-ink">{label}</div>
          <div className="text-xs text-muted mt-0.5">Tap to review</div>
        </div>
      </div>
      <div className="text-right">
        {loading ? (
          <Skeleton className="h-9 w-12" />
        ) : (
          <>
            <div className={cn('text-3xl font-black tnum', isDeposit ? 'text-emerald' : 'text-primary')}>
              {count ?? 0}
            </div>
            {count !== undefined && count > 0 && (
              <div className="flex items-center gap-1 text-[10px] font-semibold text-warning mt-0.5">
                <AlertCircle className="h-3 w-3" /> Needs action
              </div>
            )}
          </>
        )}
      </div>
    </button>
  );
}

export default function AdminDashboard() {
  const { data, isLoading } = useAdminOverview();
  const { data: refStats } = useAdminReferralStats();
  const navigate = useNavigate();

  const today = new Date().toLocaleDateString('en-US', { weekday: 'long', month: 'long', day: 'numeric' });

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex items-start justify-between">
        <div>
          <h1 className="text-2xl font-extrabold text-ink">Dashboard</h1>
          <p className="text-sm text-muted mt-0.5">{today}</p>
        </div>
        <div className="hidden sm:flex items-center gap-2 rounded-xl bg-emerald/10 border border-emerald/20 px-3 py-1.5">
          <CheckCircle2 className="h-4 w-4 text-emerald" />
          <span className="text-xs font-semibold text-emerald">System Online</span>
        </div>
      </div>

      {/* Pending action cards */}
      <div>
        <p className="text-xs font-bold uppercase tracking-widest text-muted mb-2">Pending Actions</p>
        <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
          <ActionCard
            label="Pending Deposits"
            count={data?.pendingDeposits}
            type="deposit"
            loading={isLoading}
            onClick={() => navigate('/admin/approvals?type=DEPOSIT')}
          />
          <ActionCard
            label="Pending Withdrawals"
            count={data?.pendingWithdrawals}
            type="withdrawal"
            loading={isLoading}
            onClick={() => navigate('/admin/approvals?type=WITHDRAWAL')}
          />
        </div>
      </div>

      {/* Users & Platform */}
      <div>
        <p className="text-xs font-bold uppercase tracking-widest text-muted mb-2">Users & Platform</p>
        <div className="grid grid-cols-2 gap-3 sm:grid-cols-3">
          <MetricCard
            label="Total Users"
            value={data?.users}
            icon={Users}
            color="#2F5BEA"
            loading={isLoading}
          />
          <MetricCard
            label="Active Plans"
            value={data?.activeInvestments}
            icon={TrendingUp}
            color="#0FB67A"
            loading={isLoading}
            sub="currently running"
          />
          <MetricCard
            label="Banned Users"
            value={data?.banned}
            icon={UserX}
            color="#EF4444"
            loading={isLoading}
          />
        </div>
      </div>

      {/* Financials */}
      <div>
        <p className="text-xs font-bold uppercase tracking-widest text-muted mb-2">Financials</p>
        <div className="grid grid-cols-2 gap-3 sm:grid-cols-3">
          <MetricCard
            label="User Balances"
            value={data?.totalBalance}
            icon={Wallet}
            color="#2F5BEA"
            money
            loading={isLoading}
            sub="held in wallets"
          />
          <MetricCard
            label="Total Deposited"
            value={data?.totalDeposited}
            icon={ArrowDownToLine}
            color="#0FB67A"
            money
            loading={isLoading}
          />
          <MetricCard
            label="Total Withdrawn"
            value={data?.totalWithdrawn}
            icon={ArrowUpFromLine}
            color="#E0A227"
            money
            loading={isLoading}
          />
          <MetricCard
            label="Total Invested"
            value={data?.totalInvested}
            icon={BarChart3}
            color="#8B5CF6"
            money
            loading={isLoading}
          />
          <MetricCard
            label="Total Earned"
            value={data?.totalEarned}
            icon={TrendingUp}
            color="#0FB67A"
            money
            loading={isLoading}
            sub="profit credited to users"
          />
          {refStats && (
            <MetricCard
              label="Referral Commissions"
              value={refStats.totalCommissionPaid}
              icon={Gift}
              color="#F59E0B"
              money
              sub={`${refStats.totalReferrals} total referrals`}
            />
          )}
        </div>
      </div>

      {/* Quick nav */}
      <div>
        <p className="text-xs font-bold uppercase tracking-widest text-muted mb-2">Quick Access</p>
        <div className="grid grid-cols-2 gap-2 sm:grid-cols-4">
          {[
            { label: 'All Users', icon: Users, to: '/admin/users', color: '#2F5BEA' },
            { label: 'Analytics', icon: BarChart3, to: '/admin/analytics', color: '#8B5CF6' },
            { label: 'Broadcast', icon: Gift, to: '/admin/notifications', color: '#0FB67A' },
            { label: 'Audit Log', icon: Clock, to: '/admin/audit', color: '#E0A227' },
          ].map(({ label, icon: Icon, to, color }) => (
            <button
              key={to}
              onClick={() => navigate(to)}
              className="flex items-center gap-2.5 rounded-xl border border-line bg-surface px-3 py-2.5 text-sm font-medium text-ink hover:bg-line/50 transition-colors text-left"
            >
              <Icon className="h-4 w-4 shrink-0" style={{ color }} />
              {label}
            </button>
          ))}
        </div>
      </div>
    </div>
  );
}
