import { useState } from 'react';
import { Play, ArrowDownToLine, ArrowUpFromLine, UserPlus, TrendingUp } from 'lucide-react';
import { Button } from '@/components/ui/Button';
import { Skeleton } from '@/components/ui/Skeleton';
import { useToast } from '@/components/ui/toast';
import { useAnalytics, useRunAccrual, type DayBucket } from '../adminApi';
import { apiError } from '@/lib/api';
import { formatMoney } from '@/lib/format';
import { cn } from '@/lib/cn';

function BarChart({
  data,
  heightPx = 160,
  bars,
}: {
  data: DayBucket[];
  heightPx?: number;
  bars: { key: 'deposits' | 'withdrawals'; color: string; label: string }[];
}) {
  const max = Math.max(1, ...data.flatMap((d) => bars.map((b) => Number(d[b.key]))));

  return (
    <div className="overflow-x-auto">
      <div className="flex items-end gap-1 pb-1 min-w-0" style={{ height: heightPx + 20 }}>
        {data.map((d) => (
          <div key={d.date} className="flex min-w-[24px] flex-1 flex-col items-center gap-0.5">
            <div className="flex w-full items-end justify-center gap-0.5" style={{ height: heightPx }}>
              {bars.map((bar) => (
                <div
                  key={bar.key}
                  className="flex-1 rounded-t transition-all hover:opacity-80"
                  style={{
                    height: `${(Number(d[bar.key]) / max) * 100}%`,
                    background: bar.color,
                    minHeight: Number(d[bar.key]) > 0 ? 2 : 0,
                  }}
                  title={`${bar.label}: ৳${formatMoney(d[bar.key])}`}
                />
              ))}
            </div>
            <span className="text-[9px] text-muted rotate-0 whitespace-nowrap">{d.date.slice(5)}</span>
          </div>
        ))}
      </div>
    </div>
  );
}

function SignupChart({ data, heightPx = 80 }: { data: DayBucket[]; heightPx?: number }) {
  const max = Math.max(1, ...data.map((d) => d.signups));
  return (
    <div className="overflow-x-auto">
      <div className="flex items-end gap-1 pb-1 min-w-0" style={{ height: heightPx + 20 }}>
        {data.map((d) => (
          <div key={d.date} className="flex min-w-[24px] flex-1 flex-col items-center gap-0.5">
            <div className="flex w-full items-end justify-center" style={{ height: heightPx }}>
              <div
                className="w-2/3 rounded-t bg-primary/70 transition-all hover:bg-primary"
                style={{ height: `${(d.signups / max) * 100}%`, minHeight: d.signups > 0 ? 2 : 0 }}
                title={`${d.signups} signups`}
              />
            </div>
            <span className="text-[9px] text-muted">{d.date.slice(5)}</span>
          </div>
        ))}
      </div>
    </div>
  );
}

export default function AdminAnalytics() {
  const toast = useToast();
  const [days, setDays] = useState(14);
  const { data, isLoading } = useAnalytics(days);
  const runAccrual = useRunAccrual();

  async function trigger() {
    try {
      const res = await runAccrual.mutateAsync();
      const r = res.data.data as { daysCredited: number; investmentsCompleted: number };
      toast(`Accrued ${r.daysCredited} day(s), completed ${r.investmentsCompleted} investment(s)`, 'success');
    } catch (e) {
      toast(apiError(e), 'error');
    }
  }

  const totalDeposits = data?.reduce((s, d) => s + Number(d.deposits), 0) ?? 0;
  const totalWithdrawals = data?.reduce((s, d) => s + Number(d.withdrawals), 0) ?? 0;
  const totalSignups = data?.reduce((s, d) => s + d.signups, 0) ?? 0;
  const netFlow = totalDeposits - totalWithdrawals;

  return (
    <div className="space-y-5">
      <div className="flex items-start justify-between">
        <div>
          <h1 className="text-2xl font-extrabold text-ink">Analytics</h1>
          <p className="text-sm text-muted mt-0.5">Platform performance over time</p>
        </div>
        <Button size="sm" variant="secondary" loading={runAccrual.isPending} onClick={trigger}>
          <Play className="h-4 w-4" /> Run Accrual
        </Button>
      </div>

      {/* Period selector */}
      <div className="flex gap-1.5">
        {[7, 14, 30].map((d) => (
          <button
            key={d}
            onClick={() => setDays(d)}
            className={cn(
              'rounded-lg px-4 py-1.5 text-sm font-semibold transition-colors',
              days === d ? 'bg-ink text-white' : 'border border-line bg-surface text-muted hover:bg-line/60',
            )}
          >
            {d}d
          </button>
        ))}
      </div>

      {/* Summary cards */}
      <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
        {[
          { label: 'Total Deposits', value: `৳${formatMoney(String(totalDeposits))}`, icon: ArrowDownToLine, color: '#0FB67A' },
          { label: 'Total Withdrawals', value: `৳${formatMoney(String(totalWithdrawals))}`, icon: ArrowUpFromLine, color: '#2F5BEA' },
          { label: `Net Flow`, value: `${netFlow >= 0 ? '+' : ''}৳${formatMoney(String(netFlow))}`, icon: TrendingUp, color: netFlow >= 0 ? '#0FB67A' : '#EF4444' },
          { label: 'New Signups', value: totalSignups, icon: UserPlus, color: '#8B5CF6' },
        ].map(({ label, value, icon: Icon, color }) => (
          <div key={label} className="rounded-2xl border border-line bg-surface p-3">
            <div className="flex items-center gap-1.5 text-xs text-muted mb-1.5">
              <Icon className="h-3.5 w-3.5" style={{ color }} />
              {label}
            </div>
            {isLoading ? (
              <Skeleton className="h-7 w-20" />
            ) : (
              <div className="text-xl font-extrabold tnum" style={{ color }}>{value}</div>
            )}
          </div>
        ))}
      </div>

      {/* Deposits vs Withdrawals chart */}
      <div className="rounded-2xl border border-line bg-surface p-4 space-y-3">
        <div className="flex items-center justify-between">
          <h2 className="font-semibold text-ink">Deposits vs Withdrawals</h2>
          <div className="flex gap-3 text-xs text-muted">
            <span className="flex items-center gap-1.5">
              <span className="h-2.5 w-2.5 rounded-sm" style={{ background: '#0FB67A' }} /> Deposits
            </span>
            <span className="flex items-center gap-1.5">
              <span className="h-2.5 w-2.5 rounded-sm" style={{ background: '#2F5BEA' }} /> Withdrawals
            </span>
          </div>
        </div>
        {isLoading || !data ? (
          <Skeleton className="h-48 w-full" />
        ) : (
          <BarChart
            data={data}
            heightPx={160}
            bars={[
              { key: 'deposits', color: '#0FB67A', label: 'Deposits' },
              { key: 'withdrawals', color: '#2F5BEA', label: 'Withdrawals' },
            ]}
          />
        )}
      </div>

      {/* Signups chart */}
      <div className="rounded-2xl border border-line bg-surface p-4 space-y-3">
        <h2 className="font-semibold text-ink">New Signups</h2>
        {isLoading || !data ? (
          <Skeleton className="h-24 w-full" />
        ) : (
          <SignupChart data={data} heightPx={100} />
        )}
      </div>

      {/* Raw data table */}
      {data && data.length > 0 && (
        <div className="rounded-2xl border border-line bg-surface overflow-hidden">
          <div className="px-4 py-3 border-b border-line">
            <h2 className="font-semibold text-ink text-sm">Daily Breakdown</h2>
          </div>
          <div className="overflow-x-auto">
            <table className="w-full text-xs">
              <thead>
                <tr className="border-b border-line bg-bg">
                  <th className="px-4 py-2.5 text-left font-semibold text-muted">Date</th>
                  <th className="px-4 py-2.5 text-right font-semibold text-muted">Deposits</th>
                  <th className="px-4 py-2.5 text-right font-semibold text-muted">Withdrawals</th>
                  <th className="px-4 py-2.5 text-right font-semibold text-muted">Net</th>
                  <th className="px-4 py-2.5 text-right font-semibold text-muted">Signups</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-line">
                {[...data].reverse().map((d) => {
                  const net = Number(d.deposits) - Number(d.withdrawals);
                  return (
                    <tr key={d.date} className="hover:bg-bg/50">
                      <td className="px-4 py-2.5 font-medium text-ink">{d.date}</td>
                      <td className="px-4 py-2.5 text-right text-emerald font-medium tnum">৳{formatMoney(d.deposits)}</td>
                      <td className="px-4 py-2.5 text-right text-primary font-medium tnum">৳{formatMoney(d.withdrawals)}</td>
                      <td className={cn('px-4 py-2.5 text-right font-semibold tnum', net >= 0 ? 'text-emerald' : 'text-danger')}>
                        {net >= 0 ? '+' : ''}৳{formatMoney(String(net))}
                      </td>
                      <td className="px-4 py-2.5 text-right text-muted">{d.signups}</td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </div>
      )}
    </div>
  );
}
