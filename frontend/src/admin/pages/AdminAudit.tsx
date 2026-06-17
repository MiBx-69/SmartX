import { useState } from 'react';
import { Search, Shield, User, Settings, CreditCard, Bell, RotateCcw } from 'lucide-react';
import { Badge } from '@/components/ui/Badge';
import { Skeleton } from '@/components/ui/Skeleton';
import { useAuditLog } from '../adminApi';
import { cn } from '@/lib/cn';

const ACTION_GROUPS: Record<string, { icon: React.ElementType; color: string; tone: 'primary' | 'success' | 'warning' | 'danger' | 'neutral' }> = {
  'tx.': { icon: CreditCard, color: '#2F5BEA', tone: 'primary' },
  'user.': { icon: User, color: '#0FB67A', tone: 'success' },
  'notification.': { icon: Bell, color: '#8B5CF6', tone: 'neutral' },
  'accrual.': { icon: RotateCcw, color: '#E0A227', tone: 'warning' },
  'admin.': { icon: Shield, color: '#EF4444', tone: 'danger' },
};

function getActionStyle(action: string) {
  for (const [prefix, style] of Object.entries(ACTION_GROUPS)) {
    if (action.startsWith(prefix)) return style;
  }
  return { icon: Settings, color: '#94A3B8', tone: 'neutral' as const };
}

function timeAgo(dateStr: string): string {
  const diff = Date.now() - new Date(dateStr).getTime();
  const mins = Math.floor(diff / 60000);
  if (mins < 1) return 'just now';
  if (mins < 60) return `${mins}m ago`;
  const hrs = Math.floor(mins / 60);
  if (hrs < 24) return `${hrs}h ago`;
  const days = Math.floor(hrs / 24);
  if (days < 7) return `${days}d ago`;
  return new Date(dateStr).toLocaleDateString();
}

const QUICK_FILTERS = [
  { label: 'All', value: '' },
  { label: 'Transactions', value: 'tx.' },
  { label: 'Users', value: 'user.' },
  { label: 'Notifications', value: 'notification.' },
  { label: 'Accrual', value: 'accrual.' },
];

export default function AdminAudit() {
  const [action, setAction] = useState('');
  const [quickFilter, setQuickFilter] = useState('');
  const { data, isLoading } = useAuditLog(quickFilter || action);

  function handleQuickFilter(v: string) {
    setQuickFilter(v);
    setAction('');
  }

  return (
    <div className="space-y-5">
      <div>
        <h1 className="text-2xl font-extrabold text-ink">Audit Log</h1>
        <p className="text-sm text-muted mt-0.5">All admin actions are recorded here</p>
      </div>

      {/* Search + quick filters */}
      <div className="space-y-2">
        <div className="relative">
          <Search className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted" />
          <input
            value={action}
            onChange={(e) => { setAction(e.target.value); setQuickFilter(''); }}
            placeholder="Filter by action (e.g. tx.approve, user.ban)…"
            className="h-11 w-full rounded-xl border border-line bg-surface pl-9 pr-3 text-sm focus-ring"
          />
        </div>
        <div className="flex gap-1.5 flex-wrap">
          {QUICK_FILTERS.map(({ label, value }) => (
            <button
              key={value || 'all'}
              onClick={() => handleQuickFilter(value)}
              className={cn(
                'rounded-lg px-3 py-1.5 text-xs font-semibold transition-colors',
                quickFilter === value && !action
                  ? 'bg-ink text-white'
                  : 'border border-line bg-surface text-muted hover:bg-line/60',
              )}
            >
              {label}
            </button>
          ))}
        </div>
      </div>

      {/* Log entries */}
      {isLoading ? (
        <div className="space-y-2">
          {[...Array(6)].map((_, i) => <Skeleton key={i} className="h-16 w-full rounded-2xl" />)}
        </div>
      ) : !data?.length ? (
        <div className="rounded-2xl border border-line bg-surface py-16 text-center">
          <Shield className="h-8 w-8 text-muted mx-auto mb-2" />
          <p className="text-sm font-medium text-ink">No audit entries</p>
          <p className="text-xs text-muted mt-1">Nothing matches the current filter.</p>
        </div>
      ) : (
        <div className="rounded-2xl border border-line bg-surface overflow-hidden">
          <div className="divide-y divide-line">
            {data.map((entry, idx) => {
              const style = getActionStyle(entry.action);
              const Icon = style.icon;
              const isLast = idx === data.length - 1;

              return (
                <div key={entry.id} className="flex items-start gap-3 p-3.5 hover:bg-bg/40 transition-colors">
                  {/* Icon with connecting line */}
                  <div className="flex flex-col items-center shrink-0">
                    <div
                      className="flex h-8 w-8 items-center justify-center rounded-xl"
                      style={{ background: `${style.color}18` }}
                    >
                      <Icon className="h-4 w-4" style={{ color: style.color }} />
                    </div>
                    {!isLast && <div className="mt-1 w-px h-2 bg-line" />}
                  </div>

                  {/* Content */}
                  <div className="min-w-0 flex-1">
                    <div className="flex items-center gap-2 flex-wrap">
                      <Badge tone={style.tone} className="text-[10px] font-mono">
                        {entry.action}
                      </Badge>
                      <span className="text-xs font-medium text-ink">{entry.actorPhone}</span>
                    </div>
                    {(entry.resourceType || entry.ip) && (
                      <div className="flex flex-wrap gap-x-3 mt-0.5 text-xs text-muted">
                        {entry.resourceType && (
                          <span>
                            {entry.resourceType}
                            {entry.resourceId ? ` #${entry.resourceId.slice(0, 8)}` : ''}
                          </span>
                        )}
                        {entry.ip && <span>from {entry.ip}</span>}
                      </div>
                    )}
                  </div>

                  {/* Time */}
                  <div className="shrink-0 text-right">
                    <div className="text-xs font-medium text-muted">{timeAgo(entry.createdAt)}</div>
                    <div className="text-[10px] text-muted/60 mt-0.5">
                      {new Date(entry.createdAt).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
                    </div>
                  </div>
                </div>
              );
            })}
          </div>

          {data.length >= 50 && (
            <div className="border-t border-line px-4 py-3 text-center text-xs text-muted">
              Showing latest 50 entries. Use the search filter to narrow results.
            </div>
          )}
        </div>
      )}
    </div>
  );
}
