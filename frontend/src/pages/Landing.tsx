import { useMemo, useState, type ReactNode } from 'react';
import { useNavigate } from 'react-router-dom';
import { useTranslation } from 'react-i18next';
import {
  Shield, Eye, Zap, Users, Headset, Activity, ChevronDown, Search, Star,
  ArrowRight, Download, TrendingUp, Clock, CheckCircle2, Sparkles,
  Building2, Globe, Coins, MapPin,
} from 'lucide-react';
import { LANDING, type Lang } from '@/landing/content';
import { Button } from '@/components/ui/Button';
import { Reveal } from '@/components/ui/Reveal';
import { AnimatedCounter } from '@/components/ui/AnimatedCounter';
import { LanguageToggle } from '@/components/layout/LanguageToggle';
import { LegalFooter } from '@/components/LegalFooter';
import { usePlatformStats, usePlans, useReferralStructure } from '@/lib/queries';
import { usePwaInstall } from '@/hooks/usePwaInstall';
import { useAuth } from '@/store/auth';
import { formatMoney, localizeNumber } from '@/lib/format';

const ICONS = { shield: Shield, eye: Eye, zap: Zap, users: Users, headset: Headset, activity: Activity };

const EARN_ICONS = [Building2, Globe, Coins];


export default function Landing() {
  const { i18n } = useTranslation();
  const lang: Lang = i18n.language.startsWith('bn') ? 'bn' : 'en';
  const c = LANDING[lang];
  const navigate = useNavigate();
  const authed = useAuth((s) => s.status === 'authenticated');

  const { data: stats } = usePlatformStats();
  const { data: plans } = usePlans();
  const { data: tiers } = useReferralStructure();
  const { installed, canInstall, requestInstall } = usePwaInstall();

  const years = useMemo(() => {
    if (!stats?.launchDate) return 0;
    return Math.max(0, (Date.now() - new Date(stats.launchDate).getTime()) / (365 * 86400000));
  }, [stats?.launchDate]);

  return (
    <div className="min-h-screen bg-bg">
      {/* Top nav */}
      <header className="sticky top-0 z-40 border-b border-line/70 bg-surface/80 backdrop-blur-xl">
        <div className="container-app flex h-16 items-center justify-between">
          <span className="font-display text-xl font-extrabold tracking-tight">
            Smart<span className="gradient-text">Exchange</span>
          </span>
          <div className="flex items-center gap-2">
            <LanguageToggle />
            {authed ? (
              <Button size="sm" onClick={() => navigate('/dashboard')}>{c.openApp}</Button>
            ) : (
              <>
                <Button size="sm" variant="ghost" onClick={() => navigate('/login')}>{c.ctaSecondary}</Button>
                <Button size="sm" onClick={() => navigate('/register')}>{c.ctaPrimary}</Button>
              </>
            )}
          </div>
        </div>
      </header>

      {/* Hero */}
      <section className="relative overflow-hidden bg-grad-mesh">
        <div className="container-app relative py-14 sm:py-20">
          <Reveal className="mx-auto max-w-2xl text-center">
            <span className="inline-flex items-center gap-1.5 rounded-full border border-primary/20 bg-primary-soft px-3 py-1 text-xs font-semibold text-primary">
              <Sparkles className="h-3.5 w-3.5" /> {c.heroBadge}
            </span>
            <h1 className="mt-5 font-display text-4xl font-extrabold leading-tight tracking-tight text-ink sm:text-5xl">
              {c.heroTitle} <span className="gradient-text">{c.heroHighlight}</span>
            </h1>
            <p className="mx-auto mt-4 max-w-xl text-base leading-relaxed text-muted">{c.heroSubtitle}</p>
            <div className="mt-7 flex flex-col items-center justify-center gap-3 sm:flex-row">
              <Button size="lg" className="w-full shadow-glow sm:w-auto" onClick={() => navigate(authed ? '/dashboard' : '/register')}>
                {authed ? c.openApp : c.ctaPrimary} <ArrowRight className="h-4 w-4" />
              </Button>
              {!installed && (
                <Button size="lg" variant="secondary" className="w-full sm:w-auto" onClick={() => void requestInstall()}>
                  <Download className="h-4 w-4" /> {c.installApp}
                </Button>
              )}
            </div>
            <div className="mt-6 flex flex-wrap items-center justify-center gap-x-5 gap-y-2 text-xs font-medium text-muted">
              {[c.features[0].title, c.features[2].title, c.features[1].title].map((f) => (
                <span key={f} className="inline-flex items-center gap-1.5">
                  <CheckCircle2 className="h-4 w-4 text-emerald" /> {f}
                </span>
              ))}
            </div>
          </Reveal>
        </div>
      </section>

      {/* Trust stats (live data) */}
      <section className="container-app -mt-6 pb-4">
        <Reveal className="grid grid-cols-2 gap-3 rounded-3xl border border-line bg-surface p-5 shadow-float lg:grid-cols-4">
          <Stat label={c.members} value={stats?.totalUsers ?? 0} lang={lang} compact />
          <Stat label={c.deposits} value={Math.round(Number(stats?.totalDeposit ?? 0))} lang={lang} prefix="৳ " compact />
          <Stat label={c.paidOut} value={Math.round(Number(stats?.totalEarning ?? 0))} lang={lang} prefix="৳ " compact />
          <Stat label={c.yearsRunning} value={Number(years.toFixed(1))} lang={lang} decimals={1} />
        </Reveal>
      </section>

      {/* Active investments trust line */}
      <section className="container-app pb-2">
        <Reveal className="rounded-2xl border border-line bg-surface p-3 text-center shadow-card">
          <span className="text-xs text-muted">{c.activePlans}: </span>
          <span className="text-sm font-bold text-ink">
            <AnimatedCounter value={stats?.activeInvestments ?? 0} lang={lang} />
          </span>
        </Reveal>
      </section>

      {/* ── How We Earn For You ── */}
      <Section title={c.howWeEarnTitle} subtitle={c.howWeEarnSubtitle}>
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
          {c.howWeEarnCards.map((card, i) => {
            const Icon = EARN_ICONS[i];
            const palettes = [
              { bg: 'bg-gold-soft', text: 'text-gold', border: 'border-gold/20' },
              { bg: 'bg-primary-soft', text: 'text-primary', border: 'border-primary/20' },
              { bg: 'bg-emerald-soft', text: 'text-emerald', border: 'border-emerald/20' },
            ];
            const p = palettes[i];
            return (
              <Reveal key={card.title} delay={i * 70}>
                <div className="h-full rounded-2xl border border-line bg-surface p-5 shadow-card transition-transform hover:-translate-y-1">
                  <span className={`flex h-11 w-11 items-center justify-center rounded-xl ${p.bg}`}>
                    <Icon className={`h-5 w-5 ${p.text}`} />
                  </span>
                  <h3 className="mt-3 font-semibold text-ink">{card.title}</h3>
                  <p className="mt-1 text-sm leading-relaxed text-muted">{card.body}</p>
                </div>
              </Reveal>
            );
          })}
        </div>
        {/* No-loss guarantee note */}
        <Reveal>
          <div className="mt-5 flex items-start gap-3 rounded-2xl border border-emerald/20 bg-emerald-soft px-4 py-3.5">
            <CheckCircle2 className="mt-0.5 h-5 w-5 shrink-0 text-emerald" />
            <p className="text-sm font-medium leading-relaxed text-emerald">{c.howWeEarnNote}</p>
          </div>
        </Reveal>
      </Section>

      {/* Why choose us */}
      <Section title={c.whyTitle} subtitle={c.whySubtitle}>
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {c.features.map((f, i) => {
            const Icon = ICONS[f.icon as keyof typeof ICONS];
            return (
              <Reveal key={f.title} delay={i * 60}>
                <div className="h-full rounded-2xl border border-line bg-surface p-5 shadow-card transition-transform hover:-translate-y-1">
                  <span className="flex h-11 w-11 items-center justify-center rounded-xl bg-grad-primary text-white shadow-glow">
                    <Icon className="h-5 w-5" />
                  </span>
                  <h3 className="mt-3 font-semibold text-ink">{f.title}</h3>
                  <p className="mt-1 text-sm leading-relaxed text-muted">{f.body}</p>
                </div>
              </Reveal>
            );
          })}
        </div>
      </Section>

      {/* Plans preview */}
      <Section title={c.plansTitle} subtitle={c.plansSubtitle}>
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {plans?.slice(0, 3).map((p, i) => (
            <Reveal key={p.id} delay={i * 60}>
              <div className="relative h-full overflow-hidden rounded-2xl border border-line bg-surface p-5 shadow-card">
                {i === 1 && (
                  <span className="absolute right-4 top-4 rounded-full bg-gold-soft px-2 py-0.5 text-[10px] font-bold text-gold">
                    POPULAR
                  </span>
                )}
                <h3 className="font-display text-lg font-bold text-ink">{p.name}</h3>
                <div className="mt-2 flex items-end gap-1">
                  <span className="text-3xl font-extrabold gradient-text">৳{localizeNumber(p.price, lang)}</span>
                </div>
                <div className="mt-3 space-y-1.5 text-sm text-muted">
                  <div className="flex items-center gap-2">
                    <TrendingUp className="h-4 w-4 text-emerald" />
                    <b className="text-emerald">{formatMoney(p.dailyProfit)}</b> {c.perDay}
                  </div>
                  <div className="flex items-center gap-2">
                    <Clock className="h-4 w-4 text-primary" />
                    {localizeNumber(p.durationDays, lang)} {c.days}
                  </div>
                </div>
                <Button fullWidth className="mt-4" onClick={() => navigate(authed ? '/plans' : '/register')}>
                  {c.invest}
                </Button>
              </div>
            </Reveal>
          ))}
        </div>
        <div className="mt-6 text-center">
          <Button variant="secondary" onClick={() => navigate(authed ? '/plans' : '/register')}>
            {c.viewAllPlans} <ArrowRight className="h-4 w-4" />
          </Button>
        </div>
      </Section>

      {/* ── Growth Analytics ── */}
      <section className="container-app py-10">
        <Reveal className="mb-7 text-center">
          <h2 className="font-display text-2xl font-bold tracking-tight text-ink sm:text-3xl">{c.growthTitle}</h2>
          <p className="mx-auto mt-2 max-w-xl text-sm text-muted">{c.growthSubtitle}</p>
        </Reveal>

        <Reveal className="overflow-hidden rounded-3xl border border-line bg-surface shadow-float">
          {/* Top bar */}
          <div className="flex items-center justify-between border-b border-line bg-bg px-5 py-3.5">
            <div className="flex items-center gap-2">
              <TrendingUp className="h-4 w-4 text-primary" />
              <span className="text-sm font-semibold text-ink">Market Growth — 2026</span>
            </div>
            <span className="flex items-center gap-1.5 rounded-full bg-emerald-soft px-3 py-1 text-xs font-bold text-emerald">
              <TrendingUp className="h-3 w-3" /> {c.growthBadge}
            </span>
          </div>

          <div className="p-5">
            {/* Metrics grid */}
            <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
              {c.growthMetrics.map((m) => (
                <div key={m.label} className="rounded-xl border border-line bg-bg p-3 text-center">
                  <div className="font-display text-lg font-extrabold text-ink">{m.value}</div>
                  <div className="mt-0.5 text-[11px] text-muted">{m.label}</div>
                </div>
              ))}
            </div>

            {/* Why only growth bullet points */}
            <div className="mt-5 space-y-3 border-t border-line pt-5">
              {c.growthPoints.map((pt, i) => (
                <div key={i} className="flex items-start gap-3">
                  <span className="mt-0.5 flex h-6 w-6 shrink-0 items-center justify-center rounded-full bg-primary-soft">
                    <MapPin className="h-3.5 w-3.5 text-primary" />
                  </span>
                  <div>
                    <div className="text-sm font-semibold text-ink">{pt.title}</div>
                    <div className="mt-0.5 text-xs leading-relaxed text-muted">{pt.body}</div>
                  </div>
                </div>
              ))}
            </div>
          </div>
        </Reveal>
      </section>

      {/* How it works */}
      <Section title={c.howTitle}>
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
          {c.steps.map((s, i) => (
            <Reveal key={s.title} delay={i * 80}>
              <div className="rounded-2xl border border-line bg-surface p-5 text-center shadow-card">
                <span className="mx-auto flex h-12 w-12 items-center justify-center rounded-full bg-grad-royal text-lg font-extrabold text-white">
                  {localizeNumber(i + 1, lang)}
                </span>
                <h3 className="mt-3 font-semibold text-ink">{s.title}</h3>
                <p className="mt-1 text-sm text-muted">{s.body}</p>
              </div>
            </Reveal>
          ))}
        </div>
      </Section>

      {/* Referral + calculator */}
      <Section title={c.referralTitle} subtitle={c.referralSubtitle}>
        <ReferralCalculator
          tiers={(tiers ?? []).map((t) => ({ level: t.level, percent: Number(t.commissionPercent) }))}
          c={c}
          lang={lang}
        />
      </Section>

      {/* Testimonials (placeholder content) */}
      <Section title={c.testimonialsTitle}>
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
          {c.testimonials.map((tm, i) => (
            <Reveal key={i} delay={i * 70}>
              <div className="h-full rounded-2xl border border-line bg-surface p-5 shadow-card">
                <div className="flex gap-0.5 text-gold">
                  {Array.from({ length: 5 }).map((_, s) => (
                    <Star key={s} className={`h-4 w-4 ${s < tm.rating ? 'fill-current' : 'opacity-30'}`} />
                  ))}
                </div>
                <p className="mt-3 text-sm leading-relaxed text-ink">"{tm.text}"</p>
                <div className="mt-4 flex items-center gap-3">
                  <span className="flex h-9 w-9 items-center justify-center rounded-full bg-grad-primary text-sm font-bold text-white">
                    {tm.name.charAt(0)}
                  </span>
                  <div>
                    <div className="text-sm font-semibold text-ink">{tm.name}</div>
                    <div className="text-xs text-muted">{tm.role}</div>
                  </div>
                </div>
              </div>
            </Reveal>
          ))}
        </div>
        <p className="mt-3 text-center text-[11px] text-muted">{c.testimonialsNote}</p>
      </Section>

      {/* FAQ */}
      <Section title={c.faqTitle}>
        <Faq c={c} />
      </Section>

      {/* Download / install */}
      <section className="container-app py-10">
        <Reveal className="overflow-hidden rounded-3xl bg-grad-royal p-8 text-center text-white shadow-float">
          <h2 className="font-display text-2xl font-bold">{c.downloadTitle}</h2>
          <p className="mx-auto mt-2 max-w-md text-sm text-white/85">{c.downloadSubtitle}</p>
          <div className="mt-5 flex justify-center">
            <Button
              size="lg"
              className="bg-white text-primary hover:bg-white/90"
              onClick={() => (installed ? navigate(authed ? '/dashboard' : '/register') : canInstall ? void requestInstall() : navigate(authed ? '/dashboard' : '/register'))}
            >
              <Download className="h-4 w-4" /> {installed ? c.openApp : canInstall ? c.installApp : c.openApp}
            </Button>
          </div>
        </Reveal>
      </section>


      {/* Footer */}
      <footer className="border-t border-line bg-surface">
        <div className="container-app py-8">
          <div className="flex flex-col items-center gap-2 text-center">
            <span className="font-display text-lg font-extrabold">
              Smart<span className="gradient-text">Exchange</span>
            </span>
            <p className="text-sm text-muted">{c.footerTagline}</p>
          </div>
          <div className="mt-5">
            <LegalFooter />
          </div>
          <p className="mt-5 text-center text-[11px] text-muted">
            © {new Date().getFullYear()} Smart Exchange. {c.footerRights}
          </p>
        </div>
      </footer>
    </div>
  );

  function Stat({
    label, value, lang, prefix, compact, decimals,
  }: { label: string; value: number; lang: string; prefix?: string; compact?: boolean; decimals?: number }) {
    return (
      <div className="text-center">
        <div className="font-display text-2xl font-extrabold text-ink tnum sm:text-3xl">
          <AnimatedCounter value={value} lang={lang} prefix={prefix} compact={compact} decimals={decimals} />
        </div>
        <div className="mt-1 text-xs font-medium text-muted">{label}</div>
      </div>
    );
  }
}

function Section({
  title, subtitle, children,
}: { title: string; subtitle?: string; children: ReactNode }) {
  return (
    <section className="container-app py-10">
      <Reveal className="mb-7 text-center">
        <h2 className="font-display text-2xl font-bold tracking-tight text-ink sm:text-3xl">{title}</h2>
        {subtitle && <p className="mx-auto mt-2 max-w-xl text-sm text-muted">{subtitle}</p>}
      </Reveal>
      {children}
    </section>
  );
}

function ReferralCalculator({
  tiers, c, lang,
}: { tiers: { level: number; percent: number }[]; c: (typeof LANDING)['en']; lang: Lang }) {
  const [amount, setAmount] = useState('10000');
  const base = Number(amount) || 0;
  return (
    <Reveal className="mx-auto max-w-lg rounded-2xl border border-line bg-surface p-5 shadow-card">
      <label className="text-sm font-semibold text-ink">{c.calcLabel}</label>
      <input
        type="number"
        value={amount}
        onChange={(e) => setAmount(e.target.value)}
        className="mt-2 h-11 w-full rounded-xl border border-line bg-bg px-3.5 text-sm focus-ring"
        placeholder={c.calcInvested}
      />
      <div className="mt-4 space-y-2">
        {tiers.map((t) => (
          <div key={t.level} className="flex items-center justify-between rounded-lg bg-bg px-3 py-2 text-sm">
            <span className="text-muted">{c.level} {localizeNumber(t.level, lang)} · {localizeNumber(t.percent, lang)}%</span>
            <span className="font-bold text-emerald tnum">
              + ৳{localizeNumber(Math.round((base * t.percent) / 100), lang)}
            </span>
          </div>
        ))}
      </div>
    </Reveal>
  );
}

function Faq({ c }: { c: (typeof LANDING)['en'] }) {
  const [query, setQuery] = useState('');
  const [open, setOpen] = useState<number | null>(0);
  const filtered = c.faqs.filter(
    (f) => f.q.toLowerCase().includes(query.toLowerCase()) || f.a.toLowerCase().includes(query.toLowerCase()),
  );
  return (
    <div className="mx-auto max-w-2xl">
      <div className="relative mb-4">
        <Search className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted" />
        <input
          value={query}
          onChange={(e) => setQuery(e.target.value)}
          placeholder={c.faqSearch}
          className="h-11 w-full rounded-xl border border-line bg-surface pl-9 pr-3 text-sm focus-ring"
        />
      </div>
      <div className="space-y-2">
        {filtered.map((f, i) => (
          <div key={i} className="overflow-hidden rounded-xl border border-line bg-surface">
            <button
              onClick={() => setOpen(open === i ? null : i)}
              className="flex w-full items-center justify-between gap-3 p-4 text-left text-sm font-semibold text-ink"
            >
              {f.q}
              <ChevronDown className={`h-4 w-4 shrink-0 text-muted transition-transform ${open === i ? 'rotate-180' : ''}`} />
            </button>
            {open === i && <p className="px-4 pb-4 text-sm leading-relaxed text-muted">{f.a}</p>}
          </div>
        ))}
      </div>
    </div>
  );
}
