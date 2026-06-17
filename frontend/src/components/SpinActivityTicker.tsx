import { useEffect, useState } from 'react';
import { Sparkles } from 'lucide-react';
import type { SpinPrize } from '@/lib/queries';

interface SpinEvent {
  id: number;
  phone: string;
  amount: number;
}

const BD_PREFIXES = ['013', '014', '015', '016', '017', '018', '019'];

function fakePhone(): string {
  const prefix = BD_PREFIXES[Math.floor(Math.random() * BD_PREFIXES.length)];
  const mid = String(Math.floor(Math.random() * 100000)).padStart(5, '0').replace(/./g, '*');
  const last2 = String(Math.floor(Math.random() * 90) + 10);
  return `${prefix}${mid}${last2}`;
}

// Build a weighted pool from real prize amounts.
// Highest amounts get 4× weight, second-highest 2×, rest 1× each.
function buildPool(prizes: SpinPrize[]): number[] {
  if (!prizes.length) return [10, 20, 30, 50, 75, 100];

  const amounts = prizes
    .map((p) => Number(p.amount))
    .filter((a) => a > 0)
    .sort((a, b) => a - b);

  if (!amounts.length) return [10, 20, 30];

  const pool: number[] = [];
  amounts.forEach((a, i) => {
    // Top prize: 4× weight; second-to-top: 2×; rest: 1×
    const weight =
      i === amounts.length - 1 ? 4
      : i === amounts.length - 2 ? 2
      : 1;
    for (let w = 0; w < weight; w++) pool.push(a);
  });
  return pool;
}

function randomEvent(id: number, pool: number[]): SpinEvent {
  return {
    id,
    phone: fakePhone(),
    amount: pool[Math.floor(Math.random() * pool.length)],
  };
}

let nextId = 9000;

export function SpinActivityTicker({ prizes }: { prizes: SpinPrize[] }) {
  const pool = buildPool(prizes);

  const [events, setEvents] = useState<SpinEvent[]>(() =>
    Array.from({ length: 28 }, (_, i) => randomEvent(i, pool)),
  );

  // Refresh pool when prizes change (admin updates)
  useEffect(() => {
    if (prizes.length) {
      const p = buildPool(prizes);
      setEvents(Array.from({ length: 28 }, (_, i) => randomEvent(i, p)));
    }
  }, [prizes.length]); // eslint-disable-line react-hooks/exhaustive-deps

  // New event every 1.1 s
  useEffect(() => {
    const id = setInterval(() => {
      const p = buildPool(prizes);
      setEvents((prev) => [randomEvent(nextId++, p), ...prev.slice(0, 40)]);
    }, 1100);
    return () => clearInterval(id);
  }, [prizes]); // eslint-disable-line react-hooks/exhaustive-deps

  const doubled = [...events, ...events];
  // 100 px/s scroll speed — fast, lively
  const duration = (events.length * 185) / 100;

  return (
    <div className="flex items-center rounded-xl border border-line bg-surface overflow-hidden h-10">
      {/* Pinned label */}
      <div className="shrink-0 flex items-center gap-1.5 px-3 h-full border-r border-line bg-bg">
        <span className="relative flex h-1.5 w-1.5">
          <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-gold opacity-75" />
          <span className="relative inline-flex h-1.5 w-1.5 rounded-full bg-gold" />
        </span>
        <span className="text-[10px] font-bold text-gold uppercase tracking-widest">LIVE</span>
      </div>

      {/* Scrolling track */}
      <div className="overflow-hidden flex-1">
        <div
          className="flex items-center gap-5 px-3 w-max"
          style={{ animation: `ticker ${duration}s linear infinite` }}
        >
          {doubled.map((ev, idx) => (
            <span
              key={`${ev.id}-${idx}`}
              className="inline-flex items-center gap-1.5 whitespace-nowrap"
            >
              <Sparkles className="h-3 w-3 shrink-0 text-gold" />
              <span className="text-[11px] font-medium text-muted">{ev.phone}</span>
              <span className="text-[10px] text-muted/50">earned</span>
              <span className="text-[11px] font-extrabold tnum text-gold">+৳{ev.amount}</span>
              <span className="text-muted/30 text-[11px]">·</span>
            </span>
          ))}
        </div>
      </div>
    </div>
  );
}
