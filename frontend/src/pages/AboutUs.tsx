import { useState, type ReactNode } from 'react';
import { useTranslation } from 'react-i18next';
import {
  Shield, Eye, Zap, Users, Headset, Activity, ChevronDown, Search, Star,
  TrendingUp, CheckCircle2, Building2, Globe, Coins, MapPin,
} from 'lucide-react';
import { LANDING, type Lang } from '@/landing/content';
import { Reveal } from '@/components/ui/Reveal';
import { useReferralStructure } from '@/lib/queries';
import { localizeNumber } from '@/lib/format';

const ICONS = { shield: Shield, eye: Eye, zap: Zap, users: Users, headset: Headset, activity: Activity };
const EARN_ICONS = [Building2, Globe, Coins];

export default function AboutUs() {
  const { i18n } = useTranslation();
  const lang: Lang = i18n.language.startsWith('bn') ? 'bn' : 'en';
  const c = LANDING[lang];
  const { data: tiers } = useReferralStructure();

  return (
    <div className="space-y-0 pb-6">

      {/* Logo banner */}
      <div
        className="relative overflow-hidden rounded-3xl bg-white mb-4"
        style={{ boxShadow: '0 2px 4px rgba(11,20,55,0.06), 0 8px 24px rgba(11,20,55,0.10), 0 24px 48px rgba(47,91,234,0.08)' }}
      >
        <div className="absolute inset-x-0 top-0 h-px bg-gradient-to-r from-transparent via-white/80 to-transparent" />
        <img
          src="/logo.png"
          alt="Smart Exchange"
          className="block w-full object-contain"
          style={{ maxHeight: '220px' }}
          draggable={false}
        />
        <div className="absolute inset-x-0 bottom-0 h-px bg-gradient-to-r from-transparent via-line to-transparent" />
      </div>

      {/* Brand hero banner */}
      <div className="rounded-3xl bg-grad-royal px-6 py-8 text-center text-white shadow-float mb-6">
        <p className="text-xs font-semibold uppercase tracking-widest opacity-70 mb-2">{c.heroBadge}</p>
        <h1 className="font-display text-2xl font-extrabold leading-tight sm:text-3xl">
          Smart<span className="opacity-80">Exchange</span>
        </h1>
        <p className="mx-auto mt-3 max-w-sm text-sm leading-relaxed text-white/80">{c.heroSubtitle}</p>
      </div>

      {/* How we earn */}
      <Section title={c.howWeEarnTitle} subtitle={c.howWeEarnSubtitle}>
        <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
          {c.howWeEarnCards.map((card, i) => {
            const Icon = EARN_ICONS[i];
            const palettes = [
              { bg: 'bg-gold-soft', text: 'text-gold' },
              { bg: 'bg-primary-soft', text: 'text-primary' },
              { bg: 'bg-emerald-soft', text: 'text-emerald' },
            ];
            const p = palettes[i];
            return (
              <Reveal key={card.title} delay={i * 60}>
                <div className="h-full rounded-2xl border border-line bg-surface p-4 shadow-card">
                  <span className={`flex h-10 w-10 items-center justify-center rounded-xl ${p.bg}`}>
                    <Icon className={`h-5 w-5 ${p.text}`} />
                  </span>
                  <h3 className="mt-3 text-sm font-semibold text-ink">{card.title}</h3>
                  <p className="mt-1 text-xs leading-relaxed text-muted">{card.body}</p>
                </div>
              </Reveal>
            );
          })}
        </div>
        <Reveal>
          <div className="mt-4 flex items-start gap-3 rounded-2xl border border-emerald/20 bg-emerald-soft px-4 py-3">
            <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-emerald" />
            <p className="text-xs font-medium leading-relaxed text-emerald">{c.howWeEarnNote}</p>
          </div>
        </Reveal>
      </Section>

      {/* Growth metrics + why grows */}
      <Section title={c.growthTitle} subtitle={c.growthSubtitle}>
        <Reveal className="overflow-hidden rounded-2xl border border-line bg-surface shadow-card">
          <div className="flex items-center justify-between border-b border-line bg-bg px-4 py-3">
            <span className="text-sm font-semibold text-ink">2026</span>
            <span className="flex items-center gap-1.5 rounded-full bg-emerald-soft px-3 py-1 text-xs font-bold text-emerald">
              <TrendingUp className="h-3 w-3" /> {c.growthBadge}
            </span>
          </div>
          <div className="p-4">
            <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
              {c.growthMetrics.map((m) => (
                <div key={m.label} className="rounded-xl border border-line bg-bg p-3 text-center">
                  <div className="font-display text-base font-extrabold text-ink">{m.value}</div>
                  <div className="mt-0.5 text-[10px] text-muted">{m.label}</div>
                </div>
              ))}
            </div>
            <div className="mt-4 space-y-3 border-t border-line pt-4">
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
      </Section>

      {/* Why choose us */}
      <Section title={c.whyTitle} subtitle={c.whySubtitle}>
        <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
          {c.features.map((f, i) => {
            const Icon = ICONS[f.icon as keyof typeof ICONS];
            return (
              <Reveal key={f.title} delay={i * 50}>
                <div className="flex items-start gap-3 rounded-2xl border border-line bg-surface p-4 shadow-card">
                  <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-grad-primary text-white">
                    <Icon className="h-4 w-4" />
                  </span>
                  <div>
                    <h3 className="text-sm font-semibold text-ink">{f.title}</h3>
                    <p className="mt-0.5 text-xs leading-relaxed text-muted">{f.body}</p>
                  </div>
                </div>
              </Reveal>
            );
          })}
        </div>
      </Section>

      {/* How it works */}
      <Section title={c.howTitle}>
        <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
          {c.steps.map((s, i) => (
            <Reveal key={s.title} delay={i * 70}>
              <div className="rounded-2xl border border-line bg-surface p-4 text-center shadow-card">
                <span className="mx-auto flex h-10 w-10 items-center justify-center rounded-full bg-grad-royal text-sm font-extrabold text-white">
                  {localizeNumber(i + 1, lang)}
                </span>
                <h3 className="mt-3 text-sm font-semibold text-ink">{s.title}</h3>
                <p className="mt-1 text-xs text-muted">{s.body}</p>
              </div>
            </Reveal>
          ))}
        </div>
      </Section>

      {/* Referral commission levels */}
      {tiers && tiers.length > 0 && (
        <Section title={c.referralTitle} subtitle={c.referralSubtitle}>
          <ReferralLevels
            tiers={tiers.map((t) => ({ level: t.level, percent: Number(t.commissionPercent) }))}
            c={c}
            lang={lang}
          />
        </Section>
      )}

      {/* Testimonials */}
      <Section title={c.testimonialsTitle}>
        <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
          {c.testimonials.map((tm, i) => (
            <Reveal key={i} delay={i * 60}>
              <div className="h-full rounded-2xl border border-line bg-surface p-4 shadow-card">
                <div className="flex gap-0.5 text-gold">
                  {Array.from({ length: 5 }).map((_, s) => (
                    <Star key={s} className={`h-3.5 w-3.5 ${s < tm.rating ? 'fill-current' : 'opacity-30'}`} />
                  ))}
                </div>
                <p className="mt-2.5 text-xs leading-relaxed text-ink">"{tm.text}"</p>
                <div className="mt-3 flex items-center gap-2.5">
                  <span className="flex h-8 w-8 items-center justify-center rounded-full bg-grad-primary text-xs font-bold text-white">
                    {tm.name.charAt(0)}
                  </span>
                  <div>
                    <div className="text-xs font-semibold text-ink">{tm.name}</div>
                    <div className="text-[10px] text-muted">{tm.role}</div>
                  </div>
                </div>
              </div>
            </Reveal>
          ))}
        </div>
        <p className="mt-2 text-center text-[10px] text-muted">{c.testimonialsNote}</p>
      </Section>

      {/* FAQ */}
      <Section title={c.faqTitle}>
        <Faq c={c} />
      </Section>

    </div>
  );
}

function Section({ title, subtitle, children }: { title: string; subtitle?: string; children: ReactNode }) {
  return (
    <section className="py-6">
      <Reveal className="mb-5 text-center">
        <h2 className="font-display text-xl font-bold tracking-tight text-ink">{title}</h2>
        {subtitle && <p className="mx-auto mt-1.5 max-w-sm text-xs text-muted">{subtitle}</p>}
      </Reveal>
      {children}
    </section>
  );
}

function ReferralLevels({
  tiers, c, lang,
}: { tiers: { level: number; percent: number }[]; c: (typeof LANDING)['en']; lang: Lang }) {
  return (
    <Reveal className="mx-auto max-w-sm space-y-2">
      {tiers.map((t) => (
        <div key={t.level} className="flex items-center justify-between rounded-xl border border-line bg-surface px-4 py-3 text-sm shadow-card">
          <span className="text-muted">{c.level} {localizeNumber(t.level, lang)} · {localizeNumber(t.percent, lang)}%</span>
          <span className="font-bold text-emerald">{localizeNumber(t.percent, lang)}% {lang === 'bn' ? 'কমিশন' : 'commission'}</span>
        </div>
      ))}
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
      <div className="relative mb-3">
        <Search className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted" />
        <input
          value={query}
          onChange={(e) => setQuery(e.target.value)}
          placeholder={c.faqSearch}
          className="h-10 w-full rounded-xl border border-line bg-surface pl-9 pr-3 text-sm focus-ring"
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
            {open === i && <p className="px-4 pb-4 text-xs leading-relaxed text-muted">{f.a}</p>}
          </div>
        ))}
      </div>
    </div>
  );
}
