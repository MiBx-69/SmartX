import { useEffect, useState } from 'react';
import { Plus, Pencil, Power, Trash2, Save, Info, ChevronDown } from 'lucide-react';
import { Button } from '@/components/ui/Button';
import { Input } from '@/components/ui/Input';
import { Badge } from '@/components/ui/Badge';
import { Modal } from '@/components/ui/Modal';
import { Skeleton } from '@/components/ui/Skeleton';
import { useToast } from '@/components/ui/toast';
import {
  useAdminSpinPrizes, useSaveSpinPrize, useDeleteSpinPrize,
  useAdminSettings, useSaveSettings, type AdminSpinPrize,
} from '../adminApi';
import { apiError } from '@/lib/api';
import { formatMoney } from '@/lib/format';
import { cn } from '@/lib/cn';

type Draft = { label: string; amount: string; weight: string; color: string; position: string };
const empty: Draft = { label: '', amount: '', weight: '10', color: '#2F5BEA', position: '0' };

const ODDS_KEYS = [
  { key: 'spin_reward_min', label: 'LOW min (৳)', hint: 'Minimum amount for low-tier prizes' },
  { key: 'spin_reward_max', label: 'LOW max (৳)', hint: 'Maximum amount for low-tier prizes' },
  { key: 'spin_mid_max', label: 'MID max (৳)', hint: 'Maximum amount for mid-tier prizes' },
  { key: 'spin_mid_chance_percent', label: 'MID chance (%)', hint: 'Probability of winning a mid-tier prize (0–100)' },
  { key: 'spin_high_chance_percent', label: 'HIGH chance (%)', hint: 'Probability of winning a high-tier prize (0–100)' },
] as const;

const TIER_COLORS: Record<string, { bg: string; text: string; label: string }> = {
  LOW: { bg: 'bg-emerald/10', text: 'text-emerald', label: 'LOW' },
  MID: { bg: 'bg-warning/10', text: 'text-warning', label: 'MID' },
  HIGH: { bg: 'bg-danger/10', text: 'text-danger', label: 'HIGH' },
  NONE: { bg: 'bg-line', text: 'text-muted', label: 'No Win' },
};

export default function AdminSpin() {
  const toast = useToast();
  const { data: prizes, isLoading } = useAdminSpinPrizes();
  const save = useSaveSpinPrize();
  const del = useDeleteSpinPrize();
  const { data: settings } = useAdminSettings();
  const saveSettings = useSaveSettings();

  const [editing, setEditing] = useState<AdminSpinPrize | null>(null);
  const [open, setOpen] = useState(false);
  const [draft, setDraft] = useState<Draft>(empty);
  const [odds, setOdds] = useState<Record<string, string>>({});
  const [howToOpen, setHowToOpen] = useState(false);

  useEffect(() => {
    if (settings) {
      const next: Record<string, string> = {};
      for (const { key } of ODDS_KEYS) next[key] = settings[key] ?? '';
      setOdds(next);
    }
  }, [settings]);

  function openNew() {
    setEditing(null);
    setDraft({ ...empty, position: String(prizes?.length ?? 0) });
    setOpen(true);
  }

  function openEdit(p: AdminSpinPrize) {
    setEditing(p);
    setDraft({ label: p.label, amount: p.amount, weight: String(p.weight), color: p.color, position: String(p.position) });
    setOpen(true);
  }

  async function submit() {
    try {
      await save.mutateAsync({
        id: editing?.id,
        body: { label: draft.label, amount: Number(draft.amount), weight: Number(draft.weight), color: draft.color, position: Number(draft.position) },
      });
      toast(editing ? 'Prize updated' : 'Prize created', 'success');
      setOpen(false);
    } catch (e) {
      toast(apiError(e), 'error');
    }
  }

  async function toggle(p: AdminSpinPrize) {
    try {
      await save.mutateAsync({ id: p.id, body: { isActive: !p.isActive } });
      toast('Prize updated', 'success');
    } catch (e) {
      toast(apiError(e), 'error');
    }
  }

  async function remove(p: AdminSpinPrize) {
    if (!window.confirm(`Delete prize "${p.label}"?`)) return;
    try {
      await del.mutateAsync(p.id);
      toast('Prize deleted', 'success');
    } catch (e) {
      toast(apiError(e), 'error');
    }
  }

  async function submitOdds() {
    try {
      await saveSettings.mutateAsync(odds);
      toast('Spin odds saved', 'success');
    } catch (e) {
      toast(apiError(e), 'error');
    }
  }

  const lowMax = Number(odds.spin_reward_max || 0);
  const midMax = Number(odds.spin_mid_max || 0);

  function tierOf(amount: string) {
    const a = Number(amount);
    if (a <= 0) return TIER_COLORS.NONE;
    if (a <= lowMax) return TIER_COLORS.LOW;
    if (a <= midMax) return TIER_COLORS.MID;
    return TIER_COLORS.HIGH;
  }

  const lowChance = Math.max(0, 100 - Number(odds.spin_mid_chance_percent || 0) - Number(odds.spin_high_chance_percent || 0));

  return (
    <div className="space-y-5">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-extrabold text-ink">Lucky Spin</h1>
          <p className="text-sm text-muted mt-0.5">{prizes?.length ?? 0} wheel segments</p>
        </div>
        <Button onClick={openNew}>
          <Plus className="h-4 w-4" /> New Prize
        </Button>
      </div>

      {/* How it works accordion */}
      <div className="rounded-2xl border border-primary/20 bg-primary/5 overflow-hidden">
        <button
          onClick={() => setHowToOpen((v) => !v)}
          className="flex w-full items-center gap-3 px-4 py-3.5 text-left"
        >
          <Info className="h-4 w-4 shrink-0 text-primary" />
          <span className="text-sm font-semibold text-primary flex-1">How Lucky Spin works — setup guide</span>
          <ChevronDown className={cn('h-4 w-4 text-primary/70 transition-transform', howToOpen && 'rotate-180')} />
        </button>
        {howToOpen && (
          <div className="px-4 pb-4 space-y-3 text-sm text-ink border-t border-primary/15">
            <div className="pt-3 space-y-2">
              <p className="font-semibold">3-Tier Reward System</p>
              <div className="space-y-1.5 text-muted text-xs leading-relaxed">
                <p><span className="font-semibold text-emerald">LOW tier:</span> Base prizes between your LOW min and LOW max. These are the most common wins. Probability = 100% minus MID chance minus HIGH chance.</p>
                <p><span className="font-semibold text-warning">MID tier:</span> Better prizes between LOW max and MID max. Set MID chance (e.g. 15%) to control how often users land here.</p>
                <p><span className="font-semibold text-danger">HIGH tier:</span> Best prizes above MID max. Set HIGH chance (e.g. 2%) for jackpot-level wins.</p>
              </div>
            </div>
            <div className="space-y-1.5 text-xs text-muted leading-relaxed">
              <p className="font-semibold text-ink">Prize segments (wheel)</p>
              <p>Each prize you create becomes a segment on the spin wheel. Within each tier, prizes are chosen randomly by weight — higher weight = higher chance of that specific prize being selected.</p>
              <p>If a tier rolls but has no active prize, the system falls back to LOW tier automatically.</p>
            </div>
            <div className="space-y-1 text-xs text-muted">
              <p className="font-semibold text-ink">Example setup:</p>
              <p>LOW min ৳5 · LOW max ৳50 · MID max ৳200 · MID chance 15% · HIGH chance 2%</p>
              <p>→ LOW wins 83% of the time, MID 15%, HIGH 2%</p>
            </div>
          </div>
        )}
      </div>

      {/* Odds configuration */}
      <div className="rounded-2xl border border-line bg-surface p-4 space-y-4">
        <div className="flex items-center justify-between">
          <h2 className="font-semibold text-ink">Tier Odds Configuration</h2>
          <Button size="sm" loading={saveSettings.isPending} onClick={submitOdds}>
            <Save className="h-4 w-4" /> Save Odds
          </Button>
        </div>

        <div className="grid grid-cols-2 gap-3 sm:grid-cols-5">
          {ODDS_KEYS.map(({ key, label, hint }) => (
            <div key={key} className="space-y-1.5">
              <label className="block text-xs font-semibold text-ink">{label}</label>
              <input
                type="number"
                value={odds[key] ?? ''}
                onChange={(e) => setOdds({ ...odds, [key]: e.target.value })}
                placeholder="0"
                className="h-10 w-full rounded-xl border border-line bg-bg px-3 text-sm focus-ring"
              />
              <p className="text-[10px] text-muted leading-tight">{hint}</p>
            </div>
          ))}
        </div>

        {/* Probability summary */}
        <div className="rounded-xl bg-bg border border-line p-3 flex flex-wrap gap-4 text-xs">
          <span className="flex items-center gap-1.5">
            <span className="h-2.5 w-2.5 rounded-sm bg-emerald" />
            <span className="text-muted">LOW:</span>
            <span className="font-bold text-emerald">{lowChance.toFixed(1)}%</span>
          </span>
          <span className="flex items-center gap-1.5">
            <span className="h-2.5 w-2.5 rounded-sm bg-warning" />
            <span className="text-muted">MID:</span>
            <span className="font-bold text-warning">{Number(odds.spin_mid_chance_percent || 0).toFixed(1)}%</span>
          </span>
          <span className="flex items-center gap-1.5">
            <span className="h-2.5 w-2.5 rounded-sm bg-danger" />
            <span className="text-muted">HIGH:</span>
            <span className="font-bold text-danger">{Number(odds.spin_high_chance_percent || 0).toFixed(1)}%</span>
          </span>
          {Number(odds.spin_mid_chance_percent || 0) + Number(odds.spin_high_chance_percent || 0) > 100 && (
            <span className="text-danger font-semibold">⚠ MID + HIGH exceeds 100%</span>
          )}
        </div>
      </div>

      {/* Prize segments */}
      {isLoading ? (
        <div className="space-y-2">
          {[...Array(4)].map((_, i) => <Skeleton key={i} className="h-16 w-full rounded-2xl" />)}
        </div>
      ) : !prizes?.length ? (
        <div className="rounded-2xl border border-dashed border-line bg-surface py-12 text-center">
          <p className="text-sm text-muted">No prize segments yet. Add wheel segments with "New Prize".</p>
        </div>
      ) : (
        <div className="space-y-2">
          {prizes.map((p) => {
            const tier = tierOf(p.amount);
            return (
              <div key={p.id} className={cn(
                'rounded-2xl border border-line bg-surface flex items-center gap-3 p-3',
                !p.isActive && 'opacity-60',
              )}>
                {/* Color swatch */}
                <div
                  className="h-10 w-10 shrink-0 rounded-xl border-2 border-white/20 shadow-sm"
                  style={{ background: p.color }}
                />

                <div className="min-w-0 flex-1">
                  <div className="flex items-center gap-2 flex-wrap">
                    <span className="font-semibold text-ink text-sm">{p.label}</span>
                    <span className="text-sm font-extrabold text-ink tnum">৳{formatMoney(p.amount)}</span>
                    <span className={cn('rounded-lg px-2 py-0.5 text-[10px] font-bold', tier.bg, tier.text)}>
                      {tier.label}
                    </span>
                    {!p.isActive && <Badge tone="neutral">Inactive</Badge>}
                  </div>
                  <div className="text-xs text-muted mt-0.5">Weight {p.weight} · Position {p.position}</div>
                </div>

                <div className="flex gap-1.5 shrink-0">
                  <Button size="sm" variant="secondary" onClick={() => openEdit(p)}>
                    <Pencil className="h-3.5 w-3.5" />
                  </Button>
                  <Button size="sm" variant={p.isActive ? 'ghost' : 'success'} onClick={() => toggle(p)}>
                    <Power className="h-3.5 w-3.5" />
                  </Button>
                  <Button size="sm" variant="ghost" onClick={() => remove(p)}>
                    <Trash2 className="h-3.5 w-3.5 text-danger" />
                  </Button>
                </div>
              </div>
            );
          })}
        </div>
      )}

      <Modal
        open={open}
        onClose={() => setOpen(false)}
        title={editing ? 'Edit Prize' : 'New Prize Segment'}
        footer={
          <>
            <Button variant="ghost" fullWidth onClick={() => setOpen(false)}>Cancel</Button>
            <Button fullWidth loading={save.isPending} onClick={submit}>Save</Button>
          </>
        }
      >
        <div className="space-y-3">
          <Input label="Label (shown on wheel)" value={draft.label} onChange={(e) => setDraft({ ...draft, label: e.target.value })} />
          <div className="grid grid-cols-2 gap-3">
            <Input label="Amount (৳)" type="number" value={draft.amount} onChange={(e) => setDraft({ ...draft, amount: e.target.value })} />
            <Input
              label="Weight (higher = more likely)"
              type="number"
              value={draft.weight}
              onChange={(e) => setDraft({ ...draft, weight: e.target.value })}
              hint="Within the same tier"
            />
          </div>
          <div className="grid grid-cols-2 gap-3">
            <div className="space-y-1.5">
              <label className="block text-sm font-medium text-ink">Segment color</label>
              <input
                type="color"
                value={draft.color}
                onChange={(e) => setDraft({ ...draft, color: e.target.value })}
                className="h-11 w-full cursor-pointer rounded-xl border border-line bg-surface px-2"
              />
            </div>
            <Input label="Position (order on wheel)" type="number" value={draft.position} onChange={(e) => setDraft({ ...draft, position: e.target.value })} />
          </div>
          {draft.amount && (
            <div className={cn('rounded-xl px-3 py-2 text-xs font-semibold', tierOf(draft.amount).bg, tierOf(draft.amount).text)}>
              This prize is {tierOf(draft.amount).label} tier (৳{formatMoney(draft.amount)})
            </div>
          )}
        </div>
      </Modal>
    </div>
  );
}
