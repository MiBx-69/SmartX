import { useTranslation } from 'react-i18next';
import { TrendingUp } from 'lucide-react';
import { Card } from '@/components/ui/Card';
import { Skeleton } from '@/components/ui/Skeleton';
import { useEarnings, useUserSummary } from '@/lib/queries';
import { formatMoney } from '@/lib/format';
import { ClaimEarnings } from '@/components/ClaimEarnings';

const STATUS_STYLES: Record<string, string> = {
  CLAIMED: 'bg-success-soft text-success',
  PENDING: 'bg-warning-soft text-warning',
  EXPIRED: 'bg-line/60 text-muted',
};

export default function Earnings() {
  const { t } = useTranslation();
  const { data, isLoading } = useEarnings(true);
  const { data: summary } = useUserSummary(true);

  return (
    <div className="space-y-5">
      <h1 className="text-xl font-bold text-ink">{t('earnings.title')}</h1>

      <ClaimEarnings />

      <Card className="bg-gradient-to-br from-success to-accent text-white">
        <p className="text-xs opacity-90">{t('earnings.total')}</p>
        <p className="mt-1 text-2xl font-extrabold tnum">{formatMoney(summary?.totalEarned ?? '0')}</p>
      </Card>

      {isLoading ? (
        <Skeleton className="h-40 w-full" />
      ) : !data?.length ? (
        <p className="py-12 text-center text-sm text-muted">{t('earnings.none')}</p>
      ) : (
        <Card className="divide-y divide-line p-0">
          {data.map((e) => (
            <div key={e.id} className="flex items-center justify-between p-3">
              <div className="flex items-center gap-3">
                <span className="flex h-9 w-9 items-center justify-center rounded-full bg-success-soft text-success">
                  <TrendingUp className="h-4 w-4" />
                </span>
                <div>
                  <div className="text-sm font-semibold text-ink">{e.planName}</div>
                  <div className="text-xs text-muted">{new Date(e.forDate).toLocaleDateString()}</div>
                </div>
              </div>
              <div className="text-right">
                <span className={`text-sm font-bold tnum ${e.status === 'EXPIRED' ? 'text-muted line-through' : 'text-success'}`}>
                  +{formatMoney(e.amount)}
                </span>
                <span className={`mt-0.5 block rounded-full px-1.5 py-0.5 text-[10px] font-semibold ${STATUS_STYLES[e.status] ?? ''}`}>
                  {t(`claim.status.${e.status}`)}
                </span>
              </div>
            </div>
          ))}
        </Card>
      )}
    </div>
  );
}
