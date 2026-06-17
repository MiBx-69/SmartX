import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import {
  Copy, Check, Share2, Users,
  ChevronRight, ChevronDown, Zap, ArrowRight,
  Link as LinkIcon,
} from 'lucide-react';
import { Button } from '@/components/ui/Button';
import { Skeleton } from '@/components/ui/Skeleton';
import { useToast } from '@/components/ui/toast';
import {
  useReferralInfo,
  useReferralEarnings,
  useReferralFullTeam,
  type FullTeamLevel,
} from '@/lib/queries';
import { formatMoney, localizeNumber } from '@/lib/format';

// ─── helpers ─────────────────────────────────────────────────────────────────

function fmtCommission(lvl: { commissionType: string; commissionPercent: string; commissionFixed: string | null }, lang: string): string {
  if (lvl.commissionType === 'FIXED' && lvl.commissionFixed) {
    return `৳${formatMoney(lvl.commissionFixed)}`;
  }
  return `${localizeNumber(lvl.commissionPercent, lang)}%`;
}

const LEVEL_COLORS = ['#2F5BEA', '#0FB67A', '#E0A227'] as const;
const LEVEL_BG    = ['bg-primary-soft', 'bg-emerald/10', 'bg-warning-soft'] as const;

// ─── sub-components ──────────────────────────────────────────────────────────

function StatCard({
  label, value, sub, color, loading,
}: { label: string; value: string; sub?: string; color: string; loading: boolean }) {
  return (
    <div className="flex-1 min-w-0 rounded-2xl bg-surface p-3.5 shadow-card">
      <p className="text-[10px] font-semibold uppercase tracking-widest text-muted">{label}</p>
      {loading ? (
        <Skeleton className="mt-1.5 h-6 w-24" />
      ) : (
        <p className="mt-1 text-[1.35rem] font-extrabold leading-none tnum" style={{ color }}>{value}</p>
      )}
      {sub && !loading && <p className="mt-0.5 text-[11px] text-muted">{sub}</p>}
    </div>
  );
}

function LevelCard({
  level, commission, count, loading, color, bg,
}: { level: number; commission: string; count: number; loading: boolean; color: string; bg: string }) {
  const { t, i18n } = useTranslation();
  const lang = i18n.language.startsWith('bn') ? 'bn' : 'en';
  return (
    <div className="flex flex-col items-center gap-1.5 rounded-2xl bg-surface p-3 shadow-card text-center">
      <div className={`flex h-9 w-9 items-center justify-center rounded-xl ${bg}`}>
        <span className="text-sm font-extrabold" style={{ color }}>{level}</span>
      </div>
      <div className="text-[10px] font-semibold uppercase tracking-wider text-muted">
        {t('referral.level', { n: level })}
      </div>
      <div className="text-lg font-extrabold" style={{ color }}>{commission}</div>
      {loading ? (
        <Skeleton className="h-3.5 w-10" />
      ) : (
        <div className="text-xs text-muted">
          {localizeNumber(count, lang)} {t('referral.members')}
        </div>
      )}
    </div>
  );
}

function HowStep({ n, title, desc }: { n: number; title: string; desc: string }) {
  return (
    <div className="flex gap-3">
      <div className="flex h-7 w-7 shrink-0 items-center justify-center rounded-full bg-primary text-xs font-extrabold text-white">
        {n}
      </div>
      <div>
        <p className="text-sm font-semibold text-ink">{title}</p>
        <p className="mt-0.5 text-xs text-muted">{desc}</p>
      </div>
    </div>
  );
}

function TeamLevelPanel({ lvl, defaultOpen }: { lvl: FullTeamLevel; defaultOpen?: boolean }) {
  const { t, i18n } = useTranslation();
  const lang = i18n.language.startsWith('bn') ? 'bn' : 'en';
  const [open, setOpen] = useState(defaultOpen ?? false);
  const color = LEVEL_COLORS[(lvl.level - 1) % 3];
  const commission = fmtCommission(lvl, lang);

  return (
    <div className="overflow-hidden rounded-2xl bg-surface shadow-card">
      <button
        onClick={() => setOpen((v) => !v)}
        className="flex w-full items-center gap-3 px-4 py-3 text-left active:opacity-70"
      >
        <div
          className="flex h-8 w-8 shrink-0 items-center justify-center rounded-xl"
          style={{ background: `${color}18` }}
        >
          <Users className="h-4 w-4" style={{ color }} />
        </div>
        <div className="flex-1 min-w-0">
          <p className="text-sm font-semibold text-ink">{t('referral.teamLevel', { n: lvl.level })}</p>
          <p className="text-xs text-muted">
            {localizeNumber(lvl.count, lang)} {t('referral.members')} · {commission}
          </p>
        </div>
        <div className="flex items-center gap-2">
          <span className="text-sm font-extrabold" style={{ color }}>{commission}</span>
          {open ? <ChevronDown className="h-4 w-4 text-muted" /> : <ChevronRight className="h-4 w-4 text-muted" />}
        </div>
      </button>

      {open && (
        <div className="border-t border-line divide-y divide-line">
          {lvl.members.length === 0 ? (
            <p className="px-4 py-3 text-sm text-muted">{t('referral.noTeam')}</p>
          ) : (
            lvl.members.map((m, i) => (
              <div key={i} className="flex items-center justify-between px-4 py-2.5">
                <div>
                  <p className="text-sm font-medium text-ink">{m.phone}</p>
                  <p className="text-[11px] text-muted">
                    {t('referral.joined')}: {new Date(m.joinedAt).toLocaleDateString()}
                  </p>
                </div>
                <div className="text-right">
                  <p className="text-xs font-semibold text-ink tnum">{formatMoney(m.totalInvested)}</p>
                  <span
                    className={`inline-block text-[10px] font-semibold rounded-full px-1.5 py-0.5 mt-0.5 ${
                      m.isActive ? 'bg-emerald/10 text-emerald' : 'bg-line text-muted'
                    }`}
                  >
                    {m.isActive ? t('referral.active') : t('referral.inactive')}
                  </span>
                </div>
              </div>
            ))
          )}
          {lvl.count > lvl.members.length && (
            <p className="px-4 py-2 text-xs text-center text-muted">
              +{localizeNumber(lvl.count - lvl.members.length, lang)} more
            </p>
          )}
        </div>
      )}
    </div>
  );
}

// ─── main page ───────────────────────────────────────────────────────────────

export default function Referral() {
  const { t, i18n } = useTranslation();
  const lang = i18n.language.startsWith('bn') ? 'bn' : 'en';
  const toast = useToast();

  const { data: info, isLoading } = useReferralInfo(true);
  const { data: earnings } = useReferralEarnings(true);
  const { data: fullTeam } = useReferralFullTeam(true);

  const [copied, setCopied] = useState(false);
  const [codeCopied, setCodeCopied] = useState(false);

  const link = `${window.location.origin}/register?ref=${info?.referralCode ?? ''}`;

  async function copyLink() {
    await navigator.clipboard.writeText(link);
    setCopied(true);
    toast(t('common.copied'), 'success');
    setTimeout(() => setCopied(false), 1500);
  }

  async function copyCode() {
    if (!info?.referralCode) return;
    await navigator.clipboard.writeText(info.referralCode);
    setCodeCopied(true);
    toast(t('common.copied'), 'success');
    setTimeout(() => setCodeCopied(false), 1500);
  }

  async function share() {
    if (navigator.share) {
      try {
        await navigator.share({ title: t('app.name'), text: t('referral.subtitle'), url: link });
      } catch { /* user cancelled */ }
    } else {
      await copyLink();
    }
  }

  return (
    <div className="space-y-3 pb-6 animate-reveal-up">

      {/* ── HERO CARD ── */}
      <div
        className="rounded-3xl px-5 py-5 shadow-float"
        style={{ background: 'linear-gradient(135deg,#0d1b4b 0%,#152C73 45%,#1a3276 100%)' }}
      >
        <p className="text-xs font-semibold uppercase tracking-widest text-white/50">{t('referral.title')}</p>
        <h1 className="mt-1 text-xl font-extrabold text-white leading-snug">{t('referral.subtitle')}</h1>

        {/* referral code */}
        <div className="mt-4 flex items-center gap-2">
          <div
            className="flex-1 rounded-2xl px-3.5 py-2.5"
            style={{ background: 'rgba(255,255,255,0.1)' }}
          >
            <p className="text-[9px] font-semibold uppercase tracking-widest text-white/40">{t('referral.yourCode')}</p>
            {isLoading ? (
              <Skeleton className="mt-1 h-5 w-28 bg-white/20" />
            ) : (
              <p className="mt-0.5 text-base font-extrabold tracking-widest text-white tnum">{info?.referralCode ?? '—'}</p>
            )}
          </div>
          <button
            onClick={copyCode}
            className="flex h-11 w-11 shrink-0 items-center justify-center rounded-2xl active:opacity-60"
            style={{ background: 'rgba(255,255,255,0.15)' }}
          >
            {codeCopied ? <Check className="h-4 w-4 text-emerald" /> : <Copy className="h-4 w-4 text-white" />}
          </button>
        </div>

        {/* share row */}
        <div className="mt-3 grid grid-cols-2 gap-2">
          <button
            onClick={share}
            className="flex h-10 items-center justify-center gap-2 rounded-2xl text-sm font-semibold text-white active:opacity-70"
            style={{ background: 'rgba(255,255,255,0.18)' }}
          >
            <Share2 className="h-4 w-4" /> {t('referral.shareLink')}
          </button>
          <button
            onClick={copyLink}
            className="flex h-10 items-center justify-center gap-2 rounded-2xl text-sm font-semibold active:opacity-70"
            style={{ background: copied ? 'rgba(15,182,122,0.25)' : 'rgba(255,255,255,0.1)', color: copied ? '#0FB67A' : 'rgba(255,255,255,0.8)' }}
          >
            {copied ? <Check className="h-4 w-4" /> : <LinkIcon className="h-4 w-4" />}
            {t('referral.copyLink')}
          </button>
        </div>
      </div>

      {/* ── STATS ROW ── */}
      <div className="grid grid-cols-2 gap-2.5">
        <StatCard
          label={t('referral.totalCommission')}
          value={formatMoney(info?.totalCommission ?? '0')}
          sub={info?.thisMonthCommission && Number(info.thisMonthCommission) > 0
            ? `+${formatMoney(info.thisMonthCommission)} ${t('referral.thisMonth')}`
            : undefined}
          color="#2F5BEA"
          loading={isLoading}
        />
        <StatCard
          label={t('referral.totalReferrals')}
          value={localizeNumber(info?.totalReferrals ?? 0, lang)}
          sub={info?.activeReferrals !== undefined
            ? `${localizeNumber(info.activeReferrals, lang)} ${t('referral.activeMembers')}`
            : undefined}
          color="#0FB67A"
          loading={isLoading}
        />
      </div>

      {/* ── COMMISSION STRUCTURE ── */}
      <div>
        <p className="mb-2 text-xs font-semibold uppercase tracking-widest text-muted px-0.5">
          {t('referral.levelStructure')}
        </p>
        <div className="grid grid-cols-3 gap-2">
          {info?.levels && info.levels.length > 0
            ? info.levels.map((lvl, i) => (
                <LevelCard
                  key={lvl.level}
                  level={lvl.level}
                  commission={fmtCommission(lvl, lang)}
                  count={lvl.count}
                  loading={isLoading}
                  color={LEVEL_COLORS[i % 3]}
                  bg={LEVEL_BG[i % 3]}
                />
              ))
            : [1, 2, 3].map((n) => (
                <LevelCard
                  key={n}
                  level={n}
                  commission="—"
                  count={0}
                  loading={isLoading}
                  color={LEVEL_COLORS[(n - 1) % 3]}
                  bg={LEVEL_BG[(n - 1) % 3]}
                />
              ))
          }
        </div>
      </div>

      {/* ── HOW IT WORKS ── */}
      <div className="rounded-3xl bg-surface px-4 py-4 shadow-card space-y-3">
        <div className="flex items-center gap-2 pb-1">
          <Zap className="h-4 w-4 text-primary" />
          <p className="text-sm font-bold text-ink">{t('referral.howItWorks')}</p>
        </div>
        <HowStep n={1} title={t('referral.howStep1Title')} desc={t('referral.howStep1Desc')} />
        <div className="pl-3.5 py-0.5">
          <ArrowRight className="h-3.5 w-3.5 text-muted rotate-90" />
        </div>
        <HowStep n={2} title={t('referral.howStep2Title')} desc={t('referral.howStep2Desc')} />
        <div className="pl-3.5 py-0.5">
          <ArrowRight className="h-3.5 w-3.5 text-muted rotate-90" />
        </div>
        <HowStep n={3} title={t('referral.howStep3Title')} desc={t('referral.howStep3Desc')} />
      </div>

      {/* ── TEAM (3 levels collapsible) ── */}
      <div>
        <p className="mb-2 text-xs font-semibold uppercase tracking-widest text-muted px-0.5">
          {t('referral.myTeam')}
        </p>
        <div className="space-y-2">
          {fullTeam
            ? fullTeam.map((lvl) => (
                <TeamLevelPanel key={lvl.level} lvl={lvl} defaultOpen={lvl.level === 1} />
              ))
            : [1, 2, 3].map((n) => <Skeleton key={n} className="h-14 w-full rounded-2xl" />)
          }
        </div>
      </div>

      {/* ── EARNINGS HISTORY ── */}
      <div>
        <p className="mb-2 text-xs font-semibold uppercase tracking-widest text-muted px-0.5">
          {t('referral.earnings')}
        </p>
        {!earnings?.length ? (
          <div className="rounded-2xl bg-surface px-4 py-5 shadow-card text-center text-sm text-muted">
            {t('referral.noEarnings')}
          </div>
        ) : (
          <div className="overflow-hidden rounded-2xl bg-surface shadow-card divide-y divide-line">
            {earnings.map((e) => {
              const color = LEVEL_COLORS[(e.level - 1) % 3];
              return (
                <div key={e.id} className="flex items-center gap-3 px-4 py-3">
                  <div
                    className="flex h-8 w-8 shrink-0 items-center justify-center rounded-xl text-xs font-extrabold"
                    style={{ background: `${color}18`, color }}
                  >
                    L{e.level}
                  </div>
                  <div className="min-w-0 flex-1">
                    <p className="text-sm font-medium text-ink">{e.sourcePhone}</p>
                    <p className="text-[11px] text-muted">
                      {t(`referral.source_${e.source}` as never, e.source)} ·{' '}
                      {new Date(e.createdAt).toLocaleDateString()}
                    </p>
                  </div>
                  <span className="text-sm font-extrabold tnum" style={{ color: '#0FB67A' }}>
                    +{formatMoney(e.amount)}
                  </span>
                </div>
              );
            })}
          </div>
        )}
      </div>

      {/* ── SHARE CTA ── */}
      <Button fullWidth onClick={share} className="mt-1">
        <Share2 className="h-4 w-4" /> {t('referral.shareLink')}
      </Button>
    </div>
  );
}
