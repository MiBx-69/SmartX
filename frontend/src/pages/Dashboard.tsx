import { useState, useEffect, useRef, useCallback } from 'react';
import { useNavigate } from 'react-router-dom';
import { useTranslation } from 'react-i18next';
import {
  ArrowDownToLine, ArrowUpFromLine, UserPlus, Gift, Users,
  ShieldCheck, Download, ArrowRight, TrendingUp,
  BadgeCheck, Zap, Headphones, Lock, HelpCircle, ChevronDown,
  Building2,
} from 'lucide-react';
import { Reveal } from '@/components/ui/Reveal';
import { AnimatedCounter } from '@/components/ui/AnimatedCounter';
import { usePlatformStats, useUserSummary } from '@/lib/queries';
import { useAuth } from '@/store/auth';
import { useUptime } from '@/hooks/useUptime';
import { usePwaInstall } from '@/hooks/usePwaInstall';
import { PwaInstallGuide } from '@/components/PwaInstallGuide';
import { ClaimEarnings } from '@/components/ClaimEarnings';
import { LiveActivityTicker } from '@/components/LiveActivityTicker';
import { localizeNumber } from '@/lib/format';

const quickActions = [
  { icon: ArrowDownToLine, key: 'home.quickDeposit',  to: '/deposit',  cls: 'bg-emerald-soft text-emerald' },
  { icon: ArrowUpFromLine, key: 'home.quickWithdraw', to: '/withdraw', cls: 'bg-primary-soft text-primary' },
  { icon: UserPlus,        key: 'home.quickInvite',   to: '/referral', cls: 'bg-gold-soft text-gold' },
  { icon: Gift,            key: 'home.quickReward',   to: '/spin',     cls: 'bg-warning-soft text-warning' },
  { icon: Users,           key: 'home.quickTeam',     to: '/referral', cls: 'bg-bg text-ink' },
];

function greeting(t: (k: string) => string): string {
  const h = new Date().getHours();
  if (h < 12) return t('dash.morning');
  if (h < 18) return t('dash.afternoon');
  return t('dash.evening');
}

export default function Dashboard() {
  const { t, i18n } = useTranslation();
  const navigate   = useNavigate();
  const lang       = i18n.language.startsWith('bn') ? 'bn' : 'en';

  const { data: platform } = usePlatformStats();
  const { data: summary }  = useUserSummary(true);
  const user = useAuth((s) => s.user);
  const up   = useUptime(platform?.launchDate);
  const { installed } = usePwaInstall();
  const [installOpen, setInstallOpen] = useState(false);

  return (
    <div className="space-y-5">

      {/* ── Uptime trust strip ── */}
      <div className="rounded-2xl border border-primary/10 bg-primary-soft px-3.5 py-2.5 space-y-1">
        <div className="flex items-center gap-2">
          <ShieldCheck className="h-3.5 w-3.5 text-primary shrink-0" />
          <span className="text-[11px] font-medium text-primary/80">{t('home.uptimeBanner')}</span>
        </div>
        <div className="flex items-center gap-2 tnum text-[13px] font-extrabold text-primary pl-0.5">
          <span>{localizeNumber(up.years, lang)}<span className="text-[10px] font-semibold opacity-70 ml-0.5">{t('home.years')}</span></span>
          <span>{localizeNumber(up.months, lang)}<span className="text-[10px] font-semibold opacity-70 ml-0.5">{t('home.months')}</span></span>
          <span>{localizeNumber(up.days, lang)}<span className="text-[10px] font-semibold opacity-70 ml-0.5">{t('home.days')}</span></span>
          <span className="text-primary/30">·</span>
          <span>{localizeNumber(up.hours, lang)}<span className="text-[10px] font-semibold opacity-70 ml-0.5">{t('home.hours')}</span></span>
          <span>{String(up.minutes).padStart(2,'0')}<span className="text-[10px] font-semibold opacity-70 ml-0.5">{t('home.minutes')}</span></span>
          <span>{String(up.seconds).padStart(2,'0')}<span className="text-[10px] font-semibold opacity-70 ml-0.5">{t('home.seconds')}</span></span>
        </div>
      </div>

      {/* ── Greeting ── */}
      <div className="flex items-center justify-between">
        <div>
          <p className="text-[11px] text-muted">{greeting(t)}</p>
          <h1 className="text-lg font-bold text-ink leading-tight">
            {user?.displayName ?? user?.phone}
          </h1>
        </div>
        {summary?.isActivated ? (
          <span className="inline-flex items-center gap-1 rounded-full bg-emerald-soft px-2.5 py-1 text-[11px] font-semibold text-emerald">
            <BadgeCheck className="h-3.5 w-3.5" /> {t('dash.active')}
          </span>
        ) : (
          <button
            onClick={() => navigate('/plans')}
            className="inline-flex items-center gap-1 rounded-full bg-warning-soft px-2.5 py-1 text-[11px] font-semibold text-warning"
          >
            {t('dash.inactive')}
          </button>
        )}
      </div>

      {/* ── Image slider ── */}
      <ImageSlider />

      {/* ── Claimable earnings ── */}
      <ClaimEarnings />

      {/* ── Quick actions ── */}
      <div className="grid grid-cols-5 gap-2">
        {quickActions.map(({ icon: Icon, key, to, cls }) => (
          <button
            key={key}
            onClick={() => navigate(to)}
            className="flex flex-col items-center gap-1.5 rounded-2xl bg-surface border border-line p-2.5 shadow-card transition-transform active:scale-95"
          >
            <span className={`flex h-10 w-10 items-center justify-center rounded-xl ${cls}`}>
              <Icon className="h-5 w-5" />
            </span>
            <span className="text-center text-[10px] font-medium leading-tight text-muted">
              {t(key)}
            </span>
          </button>
        ))}
      </div>

      {/* ── Platform stats ── */}
      <Reveal>
        <div className="grid grid-cols-3 gap-2">
          <StatTile
            icon={<Users className="h-4 w-4 text-primary" />}
            bg="bg-primary-soft"
            label={t('home.totalUsers')}
            value={platform?.totalUsers}
            lang={lang}
          />
          <StatTile
            icon={<ArrowDownToLine className="h-4 w-4 text-emerald" />}
            bg="bg-emerald-soft"
            label={t('home.totalDeposit')}
            value={Number(platform?.totalDeposit ?? 0)}
            lang={lang}
            prefix="৳"
            compact
          />
          <StatTile
            icon={<TrendingUp className="h-4 w-4 text-gold" />}
            bg="bg-gold-soft"
            label={t('home.totalEarning')}
            value={Number(platform?.totalEarning ?? 0)}
            lang={lang}
            prefix="৳"
            compact
          />
        </div>
      </Reveal>

      {/* ── Invest CTA ── */}
      <button
        onClick={() => navigate('/plans')}
        className="flex w-full items-center justify-center gap-2 rounded-2xl bg-grad-primary py-4 text-[15px] font-bold text-white shadow-glow transition-transform active:scale-[.99]"
      >
        {t('home.purchasePlan')} <ArrowRight className="h-4 w-4" />
      </button>

      {/* ── Trust pill badges ── */}
      <div className="flex flex-wrap items-center justify-center gap-2">
        <TrustPill icon={<Zap       className="h-3 w-3" />} label={t('home.pillDeposit')} cls="bg-emerald-soft  text-emerald" />
        <TrustPill icon={<ArrowDownToLine className="h-3 w-3" />} label={t('home.pillPayment')} cls="bg-primary-soft  text-primary" />
        <TrustPill icon={<Headphones className="h-3 w-3" />} label={t('home.pillSupport')} cls="bg-gold-soft     text-gold" />
        <TrustPill icon={<Lock       className="h-3 w-3" />} label={t('home.pillSafe')}    cls="bg-warning-soft text-warning" />
      </div>

      {/* ── Live activity ticker ── */}
      <LiveActivityTicker />

      {/* ── About Us ── */}
      <button
        onClick={() => navigate('/about')}
        className="flex w-full items-center justify-between gap-3 rounded-2xl border border-line bg-surface p-4 shadow-card transition-transform active:scale-[.99]"
      >
        <div className="flex items-center gap-3">
          <span className="flex h-10 w-10 items-center justify-center rounded-xl bg-gold-soft">
            <Building2 className="h-5 w-5 text-gold" />
          </span>
          <div className="text-left">
            <div className="text-sm font-semibold text-ink">{t('dash.aboutTitle')}</div>
            <div className="text-xs text-muted">{t('dash.aboutBody')}</div>
          </div>
        </div>
        <ArrowRight className="h-4 w-4 shrink-0 text-muted" />
      </button>

      {/* ── Help & FAQ ── */}
      <Reveal>
        <div className="rounded-2xl border border-line bg-surface shadow-card overflow-hidden">
          <div className="flex items-center gap-2 border-b border-line bg-bg px-4 py-2.5">
            <HelpCircle className="h-4 w-4 text-primary" />
            <span className="text-sm font-semibold text-ink">{t('home.faqTitle')}</span>
          </div>
          <div className="px-4 divide-y divide-line">
            {([1, 2, 3, 4, 5] as const).map((n) => (
              <FaqItem key={n} q={t(`home.faqQ${n}`)} a={t(`home.faqA${n}`)} />
            ))}
          </div>
        </div>
      </Reveal>

      {/* ── Install app bar ── */}
      {!installed && (
        <div className="flex items-center justify-between gap-3 rounded-2xl border border-primary/15 bg-primary-soft p-4">
          <div className="flex items-center gap-3">
            <span className="flex h-10 w-10 items-center justify-center rounded-xl bg-grad-primary text-white">
              <Download className="h-5 w-5" />
            </span>
            <div>
              <div className="text-sm font-semibold text-ink">{t('dash.installTitle')}</div>
              <div className="text-xs text-muted">{t('dash.installBody')}</div>
            </div>
          </div>
          <button
            onClick={() => setInstallOpen(true)}
            className="shrink-0 rounded-xl bg-primary px-3 py-2 text-xs font-semibold text-white active:scale-95"
          >
            {t('dash.install')}
          </button>
        </div>
      )}

      <PwaInstallGuide open={installOpen} onClose={() => setInstallOpen(false)} />

    </div>
  );
}

// ── Sub-components ────────────────────────────────────────────────────

const SLIDES = ['/logo.png', '/1.png', '/2.png', '/3.png'];
const SLIDE_INTERVAL = 4500;

function ImageSlider() {
  const [idx, setIdx] = useState(0);
  const timerRef = useRef<ReturnType<typeof setInterval> | null>(null);
  const touchStartX = useRef<number | null>(null);

  const next = useCallback(() => setIdx((i) => (i + 1) % SLIDES.length), []);
  const prev = useCallback(() => setIdx((i) => (i - 1 + SLIDES.length) % SLIDES.length), []);

  const resetTimer = useCallback(() => {
    if (timerRef.current) clearInterval(timerRef.current);
    timerRef.current = setInterval(next, SLIDE_INTERVAL);
  }, [next]);

  useEffect(() => {
    resetTimer();
    return () => { if (timerRef.current) clearInterval(timerRef.current); };
  }, [resetTimer]);

  function onTouchStart(e: React.TouchEvent) {
    touchStartX.current = e.touches[0].clientX;
  }
  function onTouchEnd(e: React.TouchEvent) {
    if (touchStartX.current === null) return;
    const dx = e.changedTouches[0].clientX - touchStartX.current;
    touchStartX.current = null;
    if (Math.abs(dx) < 30) return;
    if (dx < 0) { next(); resetTimer(); } else { prev(); resetTimer(); }
  }

  function goTo(i: number) { setIdx(i); resetTimer(); }

  return (
    <div
      className="relative w-full overflow-hidden rounded-xl select-none"
      style={{ aspectRatio: '3 / 2', background: 'transparent' }}
      onTouchStart={onTouchStart}
      onTouchEnd={onTouchEnd}
    >
      {/* Each slide is absolute-positioned; offset by (i - idx) × 100% of its own width */}
      {SLIDES.map((src, i) => (
        <div
          key={src}
          className="absolute inset-0 transition-transform duration-700 ease-in-out"
          style={{ transform: `translateX(${(i - idx) * 100}%)` }}
        >
          <img
            src={src}
            alt={`slide ${i + 1}`}
            draggable={false}
            className={`h-full w-full ${i === 0 ? 'object-contain' : 'object-cover'}`}
          />
        </div>
      ))}

      {/* Left arrow */}
      <button
        onClick={() => { prev(); resetTimer(); }}
        aria-label="Previous"
        className="absolute left-2 top-1/2 -translate-y-1/2 flex h-7 w-7 items-center justify-center rounded-full bg-black/30 text-white backdrop-blur-sm transition hover:bg-black/50 active:scale-95"
      >
        <svg className="h-4 w-4" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round"><polyline points="15 18 9 12 15 6" /></svg>
      </button>

      {/* Right arrow */}
      <button
        onClick={() => { next(); resetTimer(); }}
        aria-label="Next"
        className="absolute right-2 top-1/2 -translate-y-1/2 flex h-7 w-7 items-center justify-center rounded-full bg-black/30 text-white backdrop-blur-sm transition hover:bg-black/50 active:scale-95"
      >
        <svg className="h-4 w-4" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round"><polyline points="9 18 15 12 9 6" /></svg>
      </button>

      {/* Dot indicators */}
      <div className="absolute bottom-2 left-0 right-0 flex justify-center gap-1.5">
        {SLIDES.map((_, i) => (
          <button
            key={i}
            onClick={() => goTo(i)}
            className={`rounded-full transition-all duration-300 ${
              i === idx ? 'w-5 h-1.5 bg-white' : 'w-1.5 h-1.5 bg-white/50 hover:bg-white/80'
            }`}
          />
        ))}
      </div>
    </div>
  );
}

function StatTile({
  icon, bg, label, value, lang, prefix, compact,
}: {
  icon: React.ReactNode;
  bg: string;
  label: string;
  value?: number;
  lang: string;
  prefix?: string;
  compact?: boolean;
}) {
  return (
    <div className="rounded-2xl border border-line bg-surface p-3 text-center shadow-card">
      <div className={`mx-auto mb-1.5 flex h-8 w-8 items-center justify-center rounded-xl ${bg}`}>
        {icon}
      </div>
      <div className="font-display text-sm font-extrabold text-ink tnum leading-tight">
        <AnimatedCounter value={value ?? 0} lang={lang} prefix={prefix} compact={compact} />
      </div>
      <div className="mt-0.5 text-[10px] font-medium leading-tight text-muted">{label}</div>
    </div>
  );
}

function TrustPill({
  icon, label, cls,
}: {
  icon: React.ReactNode;
  label: string;
  cls: string;
}) {
  return (
    <span className={`inline-flex items-center gap-1.5 rounded-full px-3 py-1 text-[11px] font-semibold ${cls}`}>
      {icon} {label}
    </span>
  );
}

function FaqItem({ q, a }: { q: string; a: string }) {
  const [open, setOpen] = useState(false);
  return (
    <div>
      <button
        onClick={() => setOpen((v) => !v)}
        className="flex w-full items-center justify-between gap-3 py-3 text-left"
      >
        <span className="text-sm font-medium text-ink">{q}</span>
        <ChevronDown
          className={`h-4 w-4 shrink-0 text-muted transition-transform duration-200 ${open ? 'rotate-180' : ''}`}
        />
      </button>
      {open && <p className="pb-3 text-xs leading-relaxed text-muted">{a}</p>}
    </div>
  );
}
