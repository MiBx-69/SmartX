import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { TrendingUp, Clock, Users, Lock, ArrowRight, CheckCircle2, Zap } from 'lucide-react';
import { Button } from '@/components/ui/Button';
import { Modal } from '@/components/ui/Modal';
import { useToast } from '@/components/ui/toast';
import {
  usePlans,
  useMyInvestments,
  usePurchasePlan,
  type Plan,
} from '@/lib/queries';
import { useAuth } from '@/store/auth';
import { apiError } from '@/lib/api';
import { formatMoney, localizeNumber } from '@/lib/format';

// ─── Per-card accent colours (cycles) ────────────────────────────────────────
const ACCENTS = [
  { grad: 'linear-gradient(135deg,#152C73 0%,#2F5BEA 60%,#22A7F0 100%)', glow: 'rgba(47,91,234,0.28)', dot: '#2F5BEA' },
  { grad: 'linear-gradient(135deg,#065f46 0%,#0FB67A 60%,#22A7F0 100%)', glow: 'rgba(15,182,122,0.28)', dot: '#0FB67A' },
  { grad: 'linear-gradient(135deg,#3730a3 0%,#7C3AED 60%,#a855f7 100%)', glow: 'rgba(124,58,237,0.28)', dot: '#7C3AED' },
  { grad: 'linear-gradient(135deg,#78350f 0%,#E0A227 60%,#fcd34d 100%)', glow: 'rgba(224,162,39,0.28)', dot: '#E0A227' },
];

function formatDate(iso: string, lang: string): string {
  const d = new Date(iso);
  if (lang === 'bn') {
    const m = ['জানু','ফেব','মার্চ','এপ্রিল','মে','জুন','জুলাই','আগস্ট','সেপ্টে','অক্টো','নভে','ডিসে'];
    return `${d.getDate()} ${m[d.getMonth()]}`;
  }
  return d.toLocaleDateString('en-US', { month: 'short', day: 'numeric' });
}

// ─── Skeleton ────────────────────────────────────────────────────────────────
function CardSkeleton() {
  return (
    <div className="rounded-2xl overflow-hidden border border-line bg-surface shadow-card animate-pulse">
      <div className="h-20 bg-line/70" />
      <div className="p-3 space-y-2.5">
        <div className="grid grid-cols-2 gap-2">
          <div className="h-14 bg-line rounded-xl" />
          <div className="h-14 bg-line rounded-xl" />
        </div>
        <div className="h-10 bg-line rounded-xl" />
        <div className="h-9 bg-line rounded-xl" />
      </div>
    </div>
  );
}

// ─── Purchase limit bar ──────────────────────────────────────────────────────
function LimitBar({
  totalPurchaseLimit,
  purchaseCount,
  perUserLimit,
  lang,
  t,
}: {
  totalPurchaseLimit: number | null;
  purchaseCount: number;
  perUserLimit: number | null;
  lang: string;
  t: (k: string, opts?: Record<string, unknown>) => string;
}) {
  const hasTotal = totalPurchaseLimit !== null;
  const slotsLeft = hasTotal ? totalPurchaseLimit - purchaseCount : null;
  const soldOut = slotsLeft !== null && slotsLeft <= 0;
  const fillPct = hasTotal ? Math.min(100, (purchaseCount / totalPurchaseLimit) * 100) : 0;
  const urgent = slotsLeft !== null && !soldOut && slotsLeft <= Math.ceil((totalPurchaseLimit ?? 0) * 0.15);

  return (
    <div className="px-3 py-1.5 border-t border-line bg-bg/50">
      {/* Total slot info */}
      <div className="flex items-center justify-between mb-1">
        <div className="flex items-center gap-1.5">
          <Users className="h-3 w-3 text-muted shrink-0" />
          {hasTotal ? (
            <span className="text-[11px] text-ink font-semibold">
              {t('plans.purchasedOf', {
                done: localizeNumber(purchaseCount, lang),
                total: localizeNumber(totalPurchaseLimit!, lang),
              })}
            </span>
          ) : (
            <span className="text-[11px] text-muted">{t('plans.unlimited')}</span>
          )}
        </div>
        {slotsLeft !== null && !soldOut && (
          <span
            className={`text-[10px] font-bold px-2 py-0.5 rounded-full ${
              urgent ? 'bg-warning-soft text-warning' : 'bg-emerald-soft text-emerald'
            }`}
          >
            {t('plans.slotsLeft', { n: localizeNumber(slotsLeft, lang) })}
          </span>
        )}
        {soldOut && (
          <span className="text-[10px] font-bold px-2 py-0.5 rounded-full bg-danger-soft text-danger">
            {t('plans.soldOut')}
          </span>
        )}
      </div>

      {/* Progress bar — only when there's a total limit */}
      {hasTotal && (
        <div className="h-1 rounded-full bg-line overflow-hidden mb-1.5">
          <div
            className="h-full rounded-full transition-all duration-700"
            style={{
              width: `${fillPct}%`,
              background: soldOut ? '#E23D49' : urgent ? '#D9870B' : '#0FB67A',
            }}
          />
        </div>
      )}

      {/* Per-user limit */}
      <div className="flex items-center gap-1.5">
        <Lock className="h-3 w-3 text-muted shrink-0" />
        {perUserLimit !== null ? (
          <span className="text-[11px] text-muted">
            {t('plans.perPersonMax', { n: localizeNumber(perUserLimit, lang) })}
          </span>
        ) : (
          <span className="text-[11px] text-muted">{t('plans.noLimitUser')}</span>
        )}
      </div>
    </div>
  );
}

// ─── Main page ────────────────────────────────────────────────────────────────
export default function Plans() {
  const { t, i18n } = useTranslation();
  const lang = i18n.language.startsWith('bn') ? 'bn' : 'en';
  const toast = useToast();
  const authed = useAuth((s) => s.status === 'authenticated');

  const { data: plans, isLoading } = usePlans();
  const { data: investments } = useMyInvestments(authed);
  const purchase = usePurchasePlan();
  const [selected, setSelected] = useState<Plan | null>(null);

  async function confirmPurchase() {
    if (!selected) return;
    try {
      await purchase.mutateAsync(selected.id);
      toast(t('plans.purchased'), 'success');
      setSelected(null);
    } catch (err) {
      toast(apiError(err, t('errors.generic')), 'error');
    }
  }

  return (
    <div className="space-y-4 pb-4">

      {/* ── Header ─────────────────────────────────────────────────── */}
      <div className="flex items-center gap-2 pt-0.5">
        <div className="p-1.5 rounded-xl bg-primary-soft">
          <TrendingUp className="h-4 w-4 text-primary" />
        </div>
        <h1 className="text-base font-bold text-ink">{t('plans.title')}</h1>
      </div>

      {/* ── Plan cards ─────────────────────────────────────────────── */}
      {isLoading ? (
        <div className="space-y-3">
          {[0,1,2].map(i => <CardSkeleton key={i} />)}
        </div>
      ) : (
        <div className="space-y-3">
          {plans?.slice().sort((a, b) => Number(a.price) - Number(b.price)).map((plan, idx) => {
            const accent = ACCENTS[idx % ACCENTS.length];
            const slotsLeft =
              plan.totalPurchaseLimit !== null
                ? plan.totalPurchaseLimit - plan.purchaseCount
                : null;
            const soldOut = slotsLeft !== null && slotsLeft <= 0;
            const dailyPct = ((Number(plan.dailyProfit) / Number(plan.price)) * 100).toFixed(2).replace(/\.?0+$/, '');

            return (
              <div
                key={plan.id}
                className="rounded-2xl overflow-hidden border border-line bg-surface shadow-card"
                style={{
                  opacity: soldOut ? 0.6 : 1,
                  animation: `slide-up 280ms cubic-bezier(0.16,1,0.3,1) ${idx * 55}ms both`,
                }}
              >
                {/* ── Gradient header: name + plan label ── */}
                <div
                  className="px-3 pt-2.5 pb-2 flex items-center justify-between gap-2"
                  style={{ background: accent.grad }}
                >
                  <div className="min-w-0">
                    <p className="text-white/55 text-[9px] font-semibold uppercase tracking-widest leading-none mb-0.5">
                      {lang === 'bn' ? 'বিনিয়োগ প্ল্যান' : 'Investment Plan'}
                    </p>
                    <h3 className="text-white font-extrabold text-sm leading-tight truncate">
                      {plan.name}
                    </h3>
                    {plan.description && (
                      <p className="text-white/50 text-[10px] mt-0.5 line-clamp-1">
                        {plan.description}
                      </p>
                    )}
                  </div>
                  {soldOut && (
                    <span className="shrink-0 bg-white/20 text-white text-[10px] font-bold px-2 py-0.5 rounded-full border border-white/30">
                      {t('plans.soldOut')}
                    </span>
                  )}
                </div>

                {/* ── Invest → Return highlight row ── */}
                <div className="grid grid-cols-2 divide-x divide-line border-b border-line">
                  {/* Invest amount */}
                  <div className="px-3 py-2 bg-surface">
                    <p className="text-[9px] font-bold uppercase tracking-widest text-muted mb-0.5">
                      {t('plans.invest')}
                    </p>
                    <p className="text-lg font-extrabold tnum leading-tight text-ink">
                      {formatMoney(plan.price)}
                    </p>
                  </div>

                  {/* Return amount */}
                  <div
                    className="px-3 py-2 relative overflow-hidden"
                    style={{ background: 'linear-gradient(135deg,rgba(15,182,122,0.08) 0%,rgba(34,167,240,0.06) 100%)' }}
                  >
                    <p className="text-[9px] font-bold uppercase tracking-widest text-emerald/80 mb-0.5">
                      {t('plans.returns')}
                    </p>
                    <p className="text-lg font-extrabold tnum leading-tight" style={{ color: '#0FB67A' }}>
                      {formatMoney(plan.totalProfit)}
                    </p>
                  </div>
                </div>

                {/* ── Stats strip: daily / days / roi ── */}
                <div className="grid grid-cols-3 divide-x divide-line border-b border-line bg-bg/40">
                  <div className="py-1.5 text-center">
                    <p className="text-[9px] uppercase tracking-wide text-muted font-semibold mb-0.5">
                      {t('plans.dailyEarn')}
                    </p>
                    <p className="text-xs font-extrabold text-emerald tnum">
                      {formatMoney(plan.dailyProfit)}
                    </p>
                  </div>
                  <div className="py-1.5 text-center">
                    <p className="text-[9px] uppercase tracking-wide text-muted font-semibold mb-0.5">
                      {t('plans.duration')}
                    </p>
                    <p className="text-xs font-extrabold text-ink tnum">
                      {localizeNumber(plan.durationDays, lang)}
                      <span className="text-[10px] font-normal text-muted ml-0.5">{t('home.days')}</span>
                    </p>
                  </div>
                  <div className="py-1.5 text-center">
                    <p className="text-[9px] uppercase tracking-wide text-muted font-semibold mb-0.5">
                      {t('plans.roi')}
                    </p>
                    <p className="text-xs font-extrabold tnum" style={{ color: accent.dot }}>
                      +{dailyPct}%
                    </p>
                  </div>
                </div>

                {/* ── Purchase limit info ── */}
                <LimitBar
                  totalPurchaseLimit={plan.totalPurchaseLimit}
                  purchaseCount={plan.purchaseCount}
                  perUserLimit={plan.perUserLimit}
                  lang={lang}
                  t={t as (k: string, opts?: Record<string, unknown>) => string}
                />

                {/* ── CTA ── */}
                <div className="px-3 pb-2.5 pt-2 bg-surface">
                  <button
                    disabled={soldOut}
                    onClick={() => { if (!soldOut) setSelected(plan); }}
                    className="w-full h-9 rounded-xl font-bold text-sm flex items-center justify-center gap-1.5 transition-all duration-150 active:scale-[0.97] disabled:cursor-not-allowed"
                    style={
                      soldOut
                        ? { background: '#E4E9F4', color: '#64708A' }
                        : { background: accent.grad, color: '#fff', boxShadow: `0 4px 16px -4px ${accent.glow}` }
                    }
                  >
                    {soldOut ? (
                      t('plans.soldOut')
                    ) : (
                      <>
                        {t('plans.activate')}
                        <ArrowRight className="h-4 w-4" />
                      </>
                    )}
                  </button>
                </div>
              </div>
            );
          })}
        </div>
      )}

      {/* ── My investments ─────────────────────────────────────────── */}
      {authed && (
        <section
          className="space-y-3"
          style={{ animation: 'reveal-up 500ms cubic-bezier(0.16,1,0.3,1) 100ms both' }}
        >
          <div className="flex items-center gap-2 pt-1">
            <span className="h-1.5 w-1.5 rounded-full bg-emerald shrink-0" />
            <h2 className="text-sm font-bold text-ink">{t('plans.myInvestments')}</h2>
          </div>

          {!investments?.length ? (
            <div className="rounded-2xl border border-dashed border-line bg-surface py-8 text-center">
              <TrendingUp className="h-7 w-7 text-line mx-auto mb-2" />
              <p className="text-sm text-muted">{t('plans.noInvestments')}</p>
            </div>
          ) : (
            <div className="space-y-3">
              {investments.map((inv, idx) => {
                const progress = Math.min(100, Math.round((inv.runningDays / inv.durationDays) * 100));
                const isActive = inv.status === 'ACTIVE';
                const isCompleted = inv.status === 'COMPLETED';

                return (
                  <div
                    key={inv.id}
                    className="rounded-2xl bg-surface border border-line shadow-card overflow-hidden"
                    style={{ animation: `slide-up 280ms cubic-bezier(0.16,1,0.3,1) ${idx * 55 + 150}ms both` }}
                  >
                    {/* Header */}
                    <div className="flex items-center justify-between px-3.5 pt-3 pb-2.5 border-b border-line">
                      <div className="flex items-center gap-2 min-w-0">
                        <span
                          className="h-2 w-2 rounded-full shrink-0"
                          style={{
                            background: isActive ? '#0FB67A' : isCompleted ? '#2F5BEA' : '#64708A',
                            boxShadow: isActive ? '0 0 5px rgba(15,182,122,0.7)' : 'none',
                          }}
                        />
                        <div className="min-w-0">
                          <p className="font-bold text-ink text-sm leading-tight truncate">{inv.planName}</p>
                          <p className="text-[10px] text-muted">
                            {t('plans.purchasedOn')} {formatDate(inv.purchasedAt, lang)}
                          </p>
                        </div>
                      </div>
                      <span
                        className={`text-[10px] font-bold px-2 py-0.5 rounded-full shrink-0 ${
                          isActive ? 'bg-emerald-soft text-emerald' :
                          isCompleted ? 'bg-primary-soft text-primary' :
                          'bg-line text-muted'
                        }`}
                      >
                        {t(`common.${inv.status.toLowerCase()}`)}
                      </span>
                    </div>

                    {/* Today's earn — hero row */}
                    <div className="flex items-center justify-between px-3.5 py-2.5 bg-emerald-soft/35 border-b border-line">
                      <div className="flex items-center gap-2">
                        <div className="p-1 rounded-lg bg-emerald-soft">
                          <Zap className="h-3 w-3 text-emerald" />
                        </div>
                        <span className="text-[11px] font-semibold text-emerald/90">
                          {t('plans.todayEarned')}
                        </span>
                      </div>
                      <span className="font-extrabold text-emerald tnum text-base">
                        +{formatMoney(inv.todayEarned)}
                      </span>
                    </div>

                    {/* 3-col stats */}
                    <div className="grid grid-cols-3 divide-x divide-line border-b border-line">
                      <div className="px-2.5 py-2.5 text-center">
                        <p className="text-[9px] uppercase tracking-wide text-muted font-semibold mb-0.5">
                          {t('plans.invested')}
                        </p>
                        <p className="text-sm font-extrabold text-ink tnum">
                          {formatMoney(inv.amountInvested)}
                        </p>
                      </div>
                      <div className="px-2.5 py-2.5 text-center">
                        <p className="text-[9px] uppercase tracking-wide text-muted font-semibold mb-0.5">
                          {t('plans.totalEarned')}
                        </p>
                        <p className="text-sm font-extrabold text-primary tnum">
                          {formatMoney(inv.totalProfit)}
                        </p>
                      </div>
                      <div className="px-2.5 py-2.5 text-center">
                        <p className="text-[9px] uppercase tracking-wide text-muted font-semibold mb-0.5">
                          {t('plans.dailyProfit')}
                        </p>
                        <p className="text-sm font-extrabold text-ink tnum">
                          {formatMoney(inv.dailyProfit)}
                          <span className="text-[9px] font-normal text-muted">/d</span>
                        </p>
                      </div>
                    </div>

                    {/* Progress */}
                    <div className="px-3.5 py-3">
                      <div className="flex items-center justify-between text-[10px] text-muted mb-1.5">
                        <span className="font-semibold text-ink">
                          {t('plans.runningDays', {
                            n: localizeNumber(inv.runningDays, lang),
                            total: localizeNumber(inv.durationDays, lang),
                          })}
                        </span>
                        <span className="flex items-center gap-0.5">
                          <Clock className="h-3 w-3 shrink-0" />
                          {t('plans.expiresOn')} {formatDate(inv.expiresAt, lang)}
                        </span>
                      </div>
                      <div className="h-2 rounded-full bg-line overflow-hidden">
                        <div
                          className="h-full rounded-full transition-all duration-1000 ease-out"
                          style={{
                            width: `${progress}%`,
                            background: isCompleted
                              ? 'linear-gradient(90deg,#2F5BEA,#22A7F0)'
                              : 'linear-gradient(90deg,#0FB67A,#22A7F0)',
                          }}
                        />
                      </div>
                      <div className="flex justify-end mt-1">
                        <span
                          className={`text-[10px] font-extrabold tnum ${isCompleted ? 'text-primary' : 'text-emerald'}`}
                        >
                          {localizeNumber(progress, lang)}%
                        </span>
                      </div>
                    </div>

                    {isCompleted && (
                      <div className="mx-3 mb-3 flex items-center gap-2 bg-primary-soft rounded-xl px-3 py-2">
                        <CheckCircle2 className="h-3.5 w-3.5 text-primary shrink-0" />
                        <span className="text-[11px] font-semibold text-primary">
                          {t('plans.completed')}
                        </span>
                      </div>
                    )}
                  </div>
                );
              })}
            </div>
          )}
        </section>
      )}

      {/* ── Confirm modal ──────────────────────────────────────────── */}
      <Modal
        open={!!selected}
        onClose={() => setSelected(null)}
        title={t('plans.confirmTitle')}
        footer={
          <>
            <Button variant="ghost" fullWidth onClick={() => setSelected(null)}>
              {t('common.cancel')}
            </Button>
            <Button fullWidth loading={purchase.isPending} onClick={confirmPurchase}>
              {t('plans.buy')}
            </Button>
          </>
        }
      >
        {selected && (() => {
          const selIdx = (plans?.findIndex(p => p.id === selected.id) ?? 0);
          const accent = ACCENTS[selIdx % ACCENTS.length];
          const roi = (((Number(selected.totalProfit) - Number(selected.price)) / Number(selected.price)) * 100).toFixed(0);

          return (
            <div className="space-y-3">
              {/* Mini gradient card */}
              <div className="rounded-xl px-4 py-3" style={{ background: accent.grad }}>
                <p className="text-white/60 text-[10px] uppercase tracking-widest mb-0.5">
                  {selected.name}
                </p>
                <div className="flex items-center justify-between">
                  <div>
                    <p className="text-white/70 text-[9px] mb-0.5">{t('plans.invest')}</p>
                    <p className="text-white font-extrabold text-lg tnum">{formatMoney(selected.price)}</p>
                  </div>
                  <ArrowRight className="h-4 w-4 text-white/50" />
                  <div className="text-right">
                    <p className="text-white/70 text-[9px] mb-0.5">{t('plans.returns')}</p>
                    <p className="text-white font-extrabold text-lg tnum">{formatMoney(selected.totalProfit)}</p>
                  </div>
                </div>
              </div>

              {/* Stats row */}
              <div className="grid grid-cols-3 rounded-xl border border-line divide-x divide-line overflow-hidden bg-bg">
                <div className="p-2.5 text-center">
                  <p className="text-[9px] uppercase tracking-wide text-muted font-semibold mb-0.5">
                    {t('plans.dailyEarn')}
                  </p>
                  <p className="text-sm font-extrabold text-emerald tnum">{formatMoney(selected.dailyProfit)}</p>
                </div>
                <div className="p-2.5 text-center">
                  <p className="text-[9px] uppercase tracking-wide text-muted font-semibold mb-0.5">
                    {t('plans.duration')}
                  </p>
                  <p className="text-sm font-extrabold text-ink tnum">
                    {localizeNumber(selected.durationDays, lang)}{t('home.days')}
                  </p>
                </div>
                <div className="p-2.5 text-center">
                  <p className="text-[9px] uppercase tracking-wide text-muted font-semibold mb-0.5">
                    {t('plans.roi')}
                  </p>
                  <p className="text-sm font-extrabold text-primary tnum">+{localizeNumber(Number(roi), lang)}%</p>
                </div>
              </div>

              <p className="text-[11px] text-muted text-center">
                {formatMoney(selected.price)} {lang === 'bn' ? 'আপনার ব্যালেন্স থেকে কাটা হবে।' : 'will be deducted from your balance.'}
              </p>
            </div>
          );
        })()}
      </Modal>
    </div>
  );
}
