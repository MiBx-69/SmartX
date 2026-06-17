import { useState } from 'react';
import { Plus, Pencil, Power, TrendingUp, Users, Infinity } from 'lucide-react';
import { Button } from '@/components/ui/Button';
import { Input } from '@/components/ui/Input';
import { Badge } from '@/components/ui/Badge';
import { Modal } from '@/components/ui/Modal';
import { Skeleton } from '@/components/ui/Skeleton';
import { useToast } from '@/components/ui/toast';
import { useAdminPlans, useSavePlan, useDeletePlan, type AdminPlan } from '../adminApi';
import { apiError } from '@/lib/api';
import { formatMoney } from '@/lib/format';
import { cn } from '@/lib/cn';

type Draft = {
  name: string; price: string; dailyProfit: string;
  expiryUnit: string; expiryValue: string;
  description: string; totalPurchaseLimit: string; perUserLimit: string;
};

const empty: Draft = {
  name: '', price: '', dailyProfit: '',
  expiryUnit: 'DAYS', expiryValue: '30',
  description: '', totalPurchaseLimit: '', perUserLimit: '',
};

function toNullableInt(v: string): number | null {
  const n = parseInt(v, 10);
  return v.trim() === '' || isNaN(n) || n <= 0 ? null : n;
}

function roiPct(plan: AdminPlan): string {
  const price = Number(plan.price);
  const total = Number(plan.totalProfit);
  if (!price) return '—';
  return ((total / price) * 100).toFixed(1) + '%';
}

export default function AdminPlans() {
  const toast = useToast();
  const { data, isLoading } = useAdminPlans();
  const save = useSavePlan();
  const del = useDeletePlan();

  const [editing, setEditing] = useState<AdminPlan | null>(null);
  const [open, setOpen] = useState(false);
  const [draft, setDraft] = useState<Draft>(empty);

  function openNew() { setEditing(null); setDraft(empty); setOpen(true); }

  function openEdit(p: AdminPlan) {
    setEditing(p);
    setDraft({
      name: p.name, price: p.price, dailyProfit: p.dailyProfit,
      expiryUnit: p.expiryUnit, expiryValue: String(p.expiryValue),
      description: p.description ?? '',
      totalPurchaseLimit: p.totalPurchaseLimit !== null ? String(p.totalPurchaseLimit) : '',
      perUserLimit: p.perUserLimit !== null ? String(p.perUserLimit) : '',
    });
    setOpen(true);
  }

  async function submit() {
    try {
      await save.mutateAsync({
        id: editing?.id,
        body: {
          name: draft.name, price: Number(draft.price), dailyProfit: Number(draft.dailyProfit),
          expiryUnit: draft.expiryUnit, expiryValue: Number(draft.expiryValue),
          description: draft.description || undefined,
          totalPurchaseLimit: toNullableInt(draft.totalPurchaseLimit),
          perUserLimit: toNullableInt(draft.perUserLimit),
        },
      });
      toast(editing ? 'Plan updated' : 'Plan created', 'success');
      setOpen(false);
    } catch (e) {
      toast(apiError(e), 'error');
    }
  }

  async function toggle(p: AdminPlan) {
    try {
      if (p.isActive) await del.mutateAsync(p.id);
      else await save.mutateAsync({ id: p.id, body: { isActive: true } });
      toast('Plan updated', 'success');
    } catch (e) {
      toast(apiError(e), 'error');
    }
  }

  return (
    <div className="space-y-5">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-extrabold text-ink">Investment Plans</h1>
          <p className="text-sm text-muted mt-0.5">{data?.length ?? 0} plan{data?.length !== 1 ? 's' : ''}</p>
        </div>
        <Button onClick={openNew}>
          <Plus className="h-4 w-4" /> New Plan
        </Button>
      </div>

      {isLoading ? (
        <div className="space-y-3">
          {[...Array(3)].map((_, i) => <Skeleton key={i} className="h-36 w-full rounded-2xl" />)}
        </div>
      ) : !data?.length ? (
        <div className="rounded-2xl border border-dashed border-line bg-surface py-16 text-center">
          <TrendingUp className="h-8 w-8 text-muted mx-auto mb-2" />
          <p className="text-sm font-medium text-ink">No plans yet</p>
          <p className="text-xs text-muted mt-1">Create your first investment plan.</p>
        </div>
      ) : (
        <div className="space-y-3">
          {data.map((p) => (
            <div key={p.id} className={cn(
              'rounded-2xl border bg-surface overflow-hidden',
              p.isActive ? 'border-line' : 'border-line opacity-60',
            )}>
              {/* Top bar */}
              <div className="px-4 pt-4 pb-3 flex items-start gap-3">
                <div className="h-10 w-10 shrink-0 rounded-xl bg-primary/10 flex items-center justify-center">
                  <TrendingUp className="h-5 w-5 text-primary" />
                </div>
                <div className="min-w-0 flex-1">
                  <div className="flex items-center gap-2 flex-wrap">
                    <span className="font-bold text-ink">{p.name}</span>
                    {!p.isActive && <Badge tone="neutral">Inactive</Badge>}
                  </div>
                  <div className="text-2xl font-extrabold text-primary tnum mt-0.5">
                    ৳{formatMoney(p.price)}
                  </div>
                </div>
                <div className="flex gap-1.5 shrink-0">
                  <Button size="sm" variant="secondary" onClick={() => openEdit(p)}>
                    <Pencil className="h-4 w-4" />
                  </Button>
                  <Button size="sm" variant={p.isActive ? 'danger' : 'success'} onClick={() => toggle(p)}>
                    <Power className="h-4 w-4" />
                  </Button>
                </div>
              </div>

              {/* Stats grid */}
              <div className="grid grid-cols-4 gap-px bg-line mx-4 mb-4 rounded-xl overflow-hidden">
                {[
                  { label: 'Daily', value: `৳${formatMoney(p.dailyProfit)}`, color: '#0FB67A' },
                  { label: 'Duration', value: `${p.durationDays}d`, color: '#2F5BEA' },
                  { label: 'Total Earn', value: `৳${formatMoney(p.totalProfit)}`, color: '#8B5CF6' },
                  { label: 'ROI', value: roiPct(p), color: '#E0A227' },
                ].map(({ label, value, color }) => (
                  <div key={label} className="bg-surface px-2.5 py-2 text-center">
                    <div className="text-[10px] font-medium text-muted">{label}</div>
                    <div className="text-sm font-bold tnum mt-0.5" style={{ color }}>{value}</div>
                  </div>
                ))}
              </div>

              {/* Limits row */}
              <div className="px-4 pb-3 flex gap-4 text-xs text-muted">
                <span className="flex items-center gap-1">
                  <Users className="h-3 w-3" />
                  {p.totalPurchaseLimit !== null ? `Max ${p.totalPurchaseLimit} total slots` : <><Infinity className="h-3 w-3" /> Unlimited slots</>}
                </span>
                {p.perUserLimit !== null && (
                  <span>Max {p.perUserLimit}× per user</span>
                )}
              </div>
            </div>
          ))}
        </div>
      )}

      <Modal
        open={open}
        onClose={() => setOpen(false)}
        title={editing ? `Edit — ${editing.name}` : 'New Investment Plan'}
        footer={
          <>
            <Button variant="ghost" fullWidth onClick={() => setOpen(false)}>Cancel</Button>
            <Button fullWidth loading={save.isPending} onClick={submit}>
              {editing ? 'Update Plan' : 'Create Plan'}
            </Button>
          </>
        }
      >
        <div className="space-y-3">
          <Input label="Plan name" value={draft.name} onChange={(e) => setDraft({ ...draft, name: e.target.value })} />

          <div className="grid grid-cols-2 gap-3">
            <Input label="Price (৳)" type="number" value={draft.price} onChange={(e) => setDraft({ ...draft, price: e.target.value })} />
            <Input label="Daily profit (৳)" type="number" value={draft.dailyProfit} onChange={(e) => setDraft({ ...draft, dailyProfit: e.target.value })} />
          </div>

          {draft.price && draft.dailyProfit && (
            <div className="rounded-xl bg-primary/8 border border-primary/20 p-3 text-xs text-primary">
              Preview: ৳{formatMoney(String(Number(draft.dailyProfit) * Number(draft.expiryValue)))} total earn
              over {draft.expiryValue} days · ROI{' '}
              {Number(draft.price) > 0
                ? ((Number(draft.dailyProfit) * Number(draft.expiryValue) / Number(draft.price)) * 100).toFixed(1)
                : '—'}%
            </div>
          )}

          <div className="grid grid-cols-2 gap-3">
            <div className="space-y-1.5">
              <label className="block text-sm font-medium text-ink">Expiry unit</label>
              <select
                value={draft.expiryUnit}
                onChange={(e) => setDraft({ ...draft, expiryUnit: e.target.value })}
                className="h-11 w-full rounded-xl border border-line bg-surface px-3 text-sm focus-ring"
              >
                <option value="DAYS">Days</option>
                <option value="MONTHS">Months</option>
                <option value="YEARS">Years</option>
              </select>
            </div>
            <Input label="Duration" type="number" value={draft.expiryValue} onChange={(e) => setDraft({ ...draft, expiryValue: e.target.value })} />
          </div>

          <div className="grid grid-cols-2 gap-3">
            <Input label="Total slots (blank = ∞)" type="number" placeholder="Unlimited" value={draft.totalPurchaseLimit} onChange={(e) => setDraft({ ...draft, totalPurchaseLimit: e.target.value })} />
            <Input label="Per-user limit (blank = ∞)" type="number" placeholder="Unlimited" value={draft.perUserLimit} onChange={(e) => setDraft({ ...draft, perUserLimit: e.target.value })} />
          </div>

          <Input label="Description (optional)" value={draft.description} onChange={(e) => setDraft({ ...draft, description: e.target.value })} />
        </div>
      </Modal>
    </div>
  );
}
