import { useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import { Check, X, ArrowDownToLine, ArrowUpFromLine, Clock, RefreshCw } from 'lucide-react';
import { Button } from '@/components/ui/Button';
import { Badge } from '@/components/ui/Badge';
import { Skeleton } from '@/components/ui/Skeleton';
import { useToast } from '@/components/ui/toast';
import { useAdminTransactions, useApproveTx, useRejectTx } from '../adminApi';
import { apiError } from '@/lib/api';
import { formatMoney } from '@/lib/format';
import { cn } from '@/lib/cn';

const statusTone: Record<string, 'success' | 'warning' | 'danger' | 'neutral'> = {
  COMPLETED: 'success', PENDING: 'warning', REJECTED: 'danger',
};

export default function AdminApprovals() {
  const toast = useToast();
  const [params, setParams] = useSearchParams();
  const [status, setStatus] = useState('PENDING');
  const type = params.get('type') ?? '';

  const { data, isLoading, refetch } = useAdminTransactions(status, type);
  const approve = useApproveTx();
  const reject = useRejectTx();

  async function onApprove(id: string) {
    try {
      await approve.mutateAsync(id);
      toast('Transaction approved', 'success');
    } catch (e) {
      toast(apiError(e), 'error');
    }
  }

  async function onReject(id: string) {
    try {
      await reject.mutateAsync({ id, notes: 'Rejected by admin' });
      toast('Transaction rejected', 'success');
    } catch (e) {
      toast(apiError(e), 'error');
    }
  }

  const statuses = [
    { v: 'PENDING', label: 'Pending', color: 'text-warning' },
    { v: 'COMPLETED', label: 'Completed', color: 'text-emerald' },
    { v: 'REJECTED', label: 'Rejected', color: 'text-danger' },
  ];
  const types = [
    { v: '', l: 'All', icon: null },
    { v: 'DEPOSIT', l: 'Deposits', icon: ArrowDownToLine },
    { v: 'WITHDRAWAL', l: 'Withdrawals', icon: ArrowUpFromLine },
  ];

  return (
    <div className="space-y-5">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-extrabold text-ink">Approvals</h1>
          {data && <p className="text-sm text-muted mt-0.5">{data.length} transaction{data.length !== 1 ? 's' : ''}</p>}
        </div>
        <Button size="sm" variant="secondary" onClick={() => void refetch()}>
          <RefreshCw className="h-4 w-4" />
        </Button>
      </div>

      {/* Filters */}
      <div className="flex flex-col gap-2 sm:flex-row sm:items-center">
        {/* Status tabs */}
        <div className="flex gap-1 rounded-xl bg-bg border border-line p-1">
          {statuses.map(({ v, label }) => (
            <button
              key={v}
              onClick={() => setStatus(v)}
              className={cn(
                'flex-1 rounded-lg px-3 py-1.5 text-xs font-semibold transition-colors whitespace-nowrap',
                status === v ? 'bg-surface text-ink shadow-sm' : 'text-muted hover:text-ink',
              )}
            >
              {label}
            </button>
          ))}
        </div>

        <div className="h-px w-full bg-line sm:h-6 sm:w-px" />

        {/* Type filter */}
        <div className="flex gap-1.5">
          {types.map(({ v, l, icon: Icon }) => (
            <button
              key={v || 'all'}
              onClick={() => setParams(v ? { type: v } : {})}
              className={cn(
                'flex items-center gap-1.5 rounded-lg px-3 py-1.5 text-xs font-semibold transition-colors',
                type === v
                  ? 'bg-ink text-white'
                  : 'border border-line bg-surface text-muted hover:bg-line/60',
              )}
            >
              {Icon && <Icon className="h-3.5 w-3.5" />}
              {l}
            </button>
          ))}
        </div>
      </div>

      {/* Transaction list */}
      {isLoading ? (
        <div className="space-y-2">
          {[...Array(5)].map((_, i) => <Skeleton key={i} className="h-24 w-full rounded-2xl" />)}
        </div>
      ) : !data?.length ? (
        <div className="rounded-2xl border border-line bg-surface py-16 text-center">
          <Clock className="h-8 w-8 text-muted mx-auto mb-2" />
          <p className="text-sm font-medium text-ink">No transactions</p>
          <p className="text-xs text-muted mt-1">No {status.toLowerCase()} {type ? type.toLowerCase() : ''} transactions found.</p>
        </div>
      ) : (
        <div className="space-y-2">
          {data.map((tx) => (
            <div key={tx.id} className="rounded-2xl border border-line bg-surface overflow-hidden">
              <div className="flex items-center gap-3 p-4">
                {/* Type icon */}
                <div className={cn(
                  'h-10 w-10 shrink-0 rounded-xl flex items-center justify-center',
                  tx.type === 'DEPOSIT' ? 'bg-emerald/10' : 'bg-primary/10',
                )}>
                  {tx.type === 'DEPOSIT'
                    ? <ArrowDownToLine className="h-5 w-5 text-emerald" />
                    : <ArrowUpFromLine className="h-5 w-5 text-primary" />
                  }
                </div>

                {/* Info */}
                <div className="min-w-0 flex-1">
                  <div className="flex items-center gap-2 flex-wrap">
                    <span className="font-semibold text-ink text-sm">{tx.userPhone}</span>
                    <Badge tone={statusTone[tx.status] ?? 'neutral'} className="text-[10px]">{tx.status}</Badge>
                    <Badge tone={tx.type === 'DEPOSIT' ? 'success' : 'primary'} className="text-[10px]">{tx.channel}</Badge>
                  </div>
                  <div className="flex flex-wrap gap-x-3 mt-1 text-xs text-muted">
                    {tx.accountNumber && <span>→ {tx.accountNumber}</span>}
                    {tx.referenceId && <span>Ref: {tx.referenceId}</span>}
                    <span>{new Date(tx.createdAt).toLocaleString()}</span>
                  </div>
                </div>

                {/* Amount */}
                <div className="text-right shrink-0">
                  <div className={cn(
                    'text-lg font-extrabold tnum',
                    tx.type === 'DEPOSIT' ? 'text-emerald' : 'text-primary',
                  )}>
                    ৳{formatMoney(tx.amount)}
                  </div>
                </div>
              </div>

              {/* Actions for pending */}
              {tx.status === 'PENDING' && (
                <div className="flex border-t border-line divide-x divide-line">
                  <button
                    className="flex-1 flex items-center justify-center gap-2 py-2.5 text-sm font-semibold text-emerald hover:bg-emerald/8 transition-colors"
                    onClick={() => onApprove(tx.id)}
                    disabled={approve.isPending}
                  >
                    <Check className="h-4 w-4" /> Approve
                  </button>
                  <button
                    className="flex-1 flex items-center justify-center gap-2 py-2.5 text-sm font-semibold text-danger hover:bg-danger/8 transition-colors"
                    onClick={() => onReject(tx.id)}
                    disabled={reject.isPending}
                  >
                    <X className="h-4 w-4" /> Reject
                  </button>
                </div>
              )}
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
