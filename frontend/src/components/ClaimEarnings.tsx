import { useTranslation } from 'react-i18next';
import { Gift, Clock } from 'lucide-react';
import { Button } from '@/components/ui/Button';
import { useToast } from '@/components/ui/toast';
import { useClaimable, useClaim } from '@/lib/queries';
import { apiError } from '@/lib/api';
import { formatMoney } from '@/lib/format';

/** Hours/minutes remaining until the soonest earning expires. */
function timeLeft(iso: string | null): string {
  if (!iso) return '';
  const ms = new Date(iso).getTime() - Date.now();
  if (ms <= 0) return '';
  const h = Math.floor(ms / 3_600_000);
  const m = Math.floor((ms % 3_600_000) / 60_000);
  return h > 0 ? `${h}h ${m}m` : `${m}m`;
}

/**
 * Claimable daily-earnings card. Earnings must be claimed within 24h or they
 * expire — the card surfaces the amount, a countdown, and the Claim button.
 * `compact` renders a slim banner (for the dashboard).
 */
export function ClaimEarnings({ compact = false }: { compact?: boolean }) {
  const { t } = useTranslation();
  const toast = useToast();
  const { data } = useClaimable(true);
  const claim = useClaim();

  const amount = Number(data?.claimableAmount ?? 0);
  if (amount <= 0) return null;

  const left = timeLeft(data?.nextExpiresAt ?? null);

  async function onClaim() {
    try {
      const res = await claim.mutateAsync();
      const claimed = (res.data.data as { claimedAmount: string }).claimedAmount;
      toast(t('claim.claimed', { amount: formatMoney(claimed) }), 'success');
    } catch (e) {
      toast(apiError(e), 'error');
    }
  }

  return (
    <div className={`overflow-hidden rounded-2xl bg-grad-gold p-4 text-white shadow-float ${compact ? '' : ''}`}>
      <div className="flex items-center justify-between gap-3">
        <div className="min-w-0">
          <div className="flex items-center gap-1.5 text-xs font-medium opacity-90">
            <Gift className="h-4 w-4" /> {t('claim.title')}
          </div>
          <div className="mt-1 font-display text-2xl font-extrabold tnum">{formatMoney(amount)}</div>
          {left && (
            <div className="mt-0.5 flex items-center gap-1 text-[11px] opacity-90">
              <Clock className="h-3 w-3" /> {t('claim.expiresIn', { time: left })}
            </div>
          )}
        </div>
        <Button
          variant="secondary"
          className="shrink-0 bg-white text-gold hover:bg-white/90"
          loading={claim.isPending}
          onClick={() => void onClaim()}
        >
          {t('claim.claimNow')}
        </Button>
      </div>
    </div>
  );
}
