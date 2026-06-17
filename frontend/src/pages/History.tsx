import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { ArrowDownToLine, ArrowUpFromLine } from 'lucide-react';
import { Card } from '@/components/ui/Card';
import { Badge } from '@/components/ui/Badge';
import { Skeleton } from '@/components/ui/Skeleton';
import { useTxHistory } from '@/lib/queries';
import { CHANNEL_LABELS } from '@/components/ChannelPicker';
import { formatMoney } from '@/lib/format';
import { cn } from '@/lib/cn';

type Tab = 'ALL' | 'DEPOSIT' | 'WITHDRAWAL';

const statusTone: Record<string, 'success' | 'warning' | 'danger' | 'neutral'> = {
  COMPLETED: 'success',
  APPROVED: 'success',
  PENDING: 'warning',
  REJECTED: 'danger',
  FAILED: 'danger',
};

export default function History() {
  const { t } = useTranslation();
  const [tab, setTab] = useState<Tab>('ALL');
  const { data, isLoading } = useTxHistory(tab === 'ALL' ? undefined : tab, true);

  const tabs: { key: Tab; label: string }[] = [
    { key: 'ALL', label: t('tx.all') },
    { key: 'DEPOSIT', label: t('tx.deposits') },
    { key: 'WITHDRAWAL', label: t('tx.withdrawals') },
  ];

  return (
    <div className="space-y-4">
      <h1 className="text-xl font-bold text-ink">{t('tx.history')}</h1>

      <div className="inline-flex w-full rounded-xl border border-line bg-surface p-1">
        {tabs.map((tb) => (
          <button
            key={tb.key}
            onClick={() => setTab(tb.key)}
            className={cn(
              'flex-1 rounded-lg py-2 text-sm font-semibold transition-colors',
              tab === tb.key ? 'bg-primary text-white' : 'text-muted',
            )}
          >
            {tb.label}
          </button>
        ))}
      </div>

      {isLoading ? (
        <Skeleton className="h-20 w-full" />
      ) : !data?.length ? (
        <p className="py-12 text-center text-sm text-muted">{t('tx.noHistory')}</p>
      ) : (
        <div className="space-y-2">
          {data.map((tx) => {
            const isDeposit = tx.type === 'DEPOSIT';
            return (
              <Card key={tx.id} className="flex items-center justify-between">
                <div className="flex items-center gap-3">
                  <span
                    className={cn(
                      'flex h-9 w-9 items-center justify-center rounded-full',
                      isDeposit ? 'bg-success-soft text-success' : 'bg-primary-soft text-primary',
                    )}
                  >
                    {isDeposit ? (
                      <ArrowDownToLine className="h-4 w-4" />
                    ) : (
                      <ArrowUpFromLine className="h-4 w-4" />
                    )}
                  </span>
                  <div>
                    <div className="text-sm font-semibold text-ink">
                      {CHANNEL_LABELS[tx.channel] ?? tx.channel}
                    </div>
                    <div className="text-xs text-muted">
                      {new Date(tx.createdAt).toLocaleDateString()}
                    </div>
                  </div>
                </div>
                <div className="text-right">
                  <div className={cn('text-sm font-bold tnum', isDeposit ? 'text-success' : 'text-ink')}>
                    {isDeposit ? '+' : '−'}
                    {formatMoney(tx.amount)}
                  </div>
                  <Badge tone={statusTone[tx.status] ?? 'neutral'}>
                    {t(`common.${tx.status.toLowerCase()}`, tx.status)}
                  </Badge>
                </div>
              </Card>
            );
          })}
        </div>
      )}
    </div>
  );
}
