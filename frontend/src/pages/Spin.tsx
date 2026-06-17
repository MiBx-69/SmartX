import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { Gift, Sparkles, Info } from 'lucide-react';
import { Card } from '@/components/ui/Card';
import { Button } from '@/components/ui/Button';
import { Skeleton } from '@/components/ui/Skeleton';
import { useToast } from '@/components/ui/toast';
import { useSpinStatus, useSpin } from '@/lib/queries';
import { apiError } from '@/lib/api';
import { formatMoney } from '@/lib/format';
import { SpinActivityTicker } from '@/components/SpinActivityTicker';

export default function Spin() {
  const { t } = useTranslation();
  const toast = useToast();
  const { data, isLoading } = useSpinStatus(true);
  const spin = useSpin();
  const [rotation, setRotation] = useState(0);
  const [spinning, setSpinning] = useState(false);

  const prizes = data?.prizes ?? [];
  const n = prizes.length || 1;
  const seg = 360 / n;

  async function doSpin() {
    if (spinning || !data || data.credits <= 0 || prizes.length === 0) return;
    setSpinning(true);
    try {
      const res = await spin.mutateAsync();
      const { winnerIndex, prize } = res.data.data as {
        winnerIndex: number;
        prize: { label: string; amount: string };
      };
      // Land the winning segment under the top pointer: several full turns + offset.
      const target = 360 * 6 - (winnerIndex * seg + seg / 2);
      setRotation((r) => r - (r % 360) + target);
      setTimeout(() => {
        setSpinning(false);
        const amt = Number(prize.amount);
        toast(amt > 0 ? `🎉 ${prize.label} — ${formatMoney(prize.amount)}` : prize.label, amt > 0 ? 'success' : 'info');
      }, 4200);
    } catch (e) {
      setSpinning(false);
      toast(apiError(e), 'error');
    }
  }

  // Conic-gradient wheel background from prize colors.
  const gradient = prizes.length
    ? `conic-gradient(${prizes
        .map((p, i) => `${p.color} ${i * seg}deg ${(i + 1) * seg}deg`)
        .join(', ')})`
    : 'var(--tw-gradient-from)';

  return (
    <div className="space-y-5">
      <div className="text-center">
        <h1 className="font-display text-2xl font-bold text-ink">{t('spin.title')}</h1>
        <p className="mt-1 text-sm text-muted">{t('spin.subtitle')}</p>
      </div>

      {/* Credits */}
      <Card className="flex items-center justify-between bg-grad-gold text-white">
        <div className="flex items-center gap-2">
          <Gift className="h-5 w-5" />
          <span className="text-sm font-semibold">{t('spin.credits')}</span>
        </div>
        <span className="font-display text-2xl font-extrabold tnum">{data?.credits ?? 0}</span>
      </Card>

      {/* Wheel */}
      <div className="relative mx-auto flex aspect-square w-full max-w-xs items-center justify-center">
        {/* Pointer */}
        <div className="absolute -top-1 z-20 h-0 w-0 border-x-8 border-t-[16px] border-x-transparent border-t-danger" />
        <div
          className="relative h-full w-full overflow-hidden rounded-full border-4 border-white shadow-float"
          style={{
            background: gradient,
            transform: `rotate(${rotation}deg)`,
            transition: spinning ? 'transform 4s cubic-bezier(0.16,1,0.3,1)' : 'none',
          }}
        >
          {/* Segment divider lines */}
          {prizes.length > 1 &&
            prizes.map((p, i) => (
              <div
                key={`line-${p.id}`}
                className="absolute left-1/2 top-0 h-1/2 w-[2px] origin-bottom -translate-x-1/2 bg-white/60"
                style={{ transform: `rotate(${i * seg}deg)` }}
              />
            ))}
          {/* Prize amounts — rendered along each segment's spoke, near the rim */}
          {prizes.map((p, i) => {
            const amt = Number(p.amount);
            const text = amt > 0 ? `৳${amt.toLocaleString('en-US')}` : p.label;
            // Scale the font down as segments get thinner or text gets longer.
            const fontSize = Math.max(10, Math.min(16, 150 / Math.max(text.length, n > 8 ? 10 : 7)));
            return (
              <div
                key={p.id}
                className="absolute inset-0"
                style={{ transform: `rotate(${i * seg + seg / 2}deg)` }}
              >
                <div className="absolute left-1/2 top-[8%] -translate-x-1/2 text-center">
                  <span
                    className="font-display font-extrabold tracking-tight text-white tnum"
                    style={{ fontSize, textShadow: '0 1px 2px rgba(0,0,0,0.55), 0 0 6px rgba(0,0,0,0.35)' }}
                  >
                    {text}
                  </span>
                </div>
              </div>
            );
          })}
        </div>
        {/* Hub */}
        <div className="absolute z-10 flex h-14 w-14 items-center justify-center rounded-full bg-white shadow-float">
          <Sparkles className="h-6 w-6 text-gold" />
        </div>
      </div>

      <Button
        size="lg"
        fullWidth
        loading={spin.isPending || spinning}
        disabled={isLoading || (data?.credits ?? 0) <= 0}
        onClick={doSpin}
      >
        {(data?.credits ?? 0) > 0 ? t('spin.spinNow') : t('spin.noCredits')}
      </Button>

      <p className="flex items-start gap-1.5 text-xs text-muted">
        <Info className="mt-0.5 h-3.5 w-3.5 shrink-0" />
        {t('spin.howTo')}
      </p>

      {/* Live spin activity ticker */}
      <SpinActivityTicker prizes={prizes} />

      {/* History */}
      <section className="space-y-2">
        <h2 className="text-sm font-semibold text-ink">{t('spin.history')}</h2>
        {isLoading ? (
          <Skeleton className="h-20 w-full" />
        ) : !data?.history.length ? (
          <p className="text-sm text-muted">{t('spin.noHistory')}</p>
        ) : (
          <Card className="divide-y divide-line p-0">
            {data.history.map((h) => (
              <div key={h.id} className="flex items-center justify-between p-3">
                <div>
                  <div className="text-sm font-medium text-ink">{h.label}</div>
                  <div className="text-xs text-muted">{new Date(h.createdAt).toLocaleString()}</div>
                </div>
                {Number(h.amount) > 0 && (
                  <span className="text-sm font-bold text-emerald tnum">+{formatMoney(h.amount)}</span>
                )}
              </div>
            ))}
          </Card>
        )}
      </section>
    </div>
  );
}
