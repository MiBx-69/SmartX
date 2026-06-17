import { useEffect, useState } from 'react';
import { useTranslation } from 'react-i18next';

interface TickerEvent {
  id: number;
  type: 'DEPOSIT' | 'WITHDRAW';
  phone: string;
  amount: number;
  agoMin: number;
}

const BD_PREFIXES = ['013', '014', '015', '016', '017', '018', '019'];

function fakePhone(): string {
  const prefix = BD_PREFIXES[Math.floor(Math.random() * BD_PREFIXES.length)];
  const mid = String(Math.floor(Math.random() * 100000)).padStart(5, '0').replace(/./g, '*');
  const last2 = String(Math.floor(Math.random() * 90) + 10);
  return `${prefix}${mid}${last2}`;
}

// Realistic BD investment platform amounts — not too low, not eye-catching-high
const DEPOSIT_AMOUNTS  = [500, 800, 1000, 1200, 1500, 2000, 2500, 3000, 5000, 8000];
const WITHDRAW_AMOUNTS = [300, 500, 600,  800,  1000, 1500, 2000, 2500, 3000];

function randomEvent(id: number, agoMin = 0): TickerEvent {
  // 60% deposits to signal platform health
  const type = Math.random() < 0.60 ? 'DEPOSIT' : 'WITHDRAW';
  const pool = type === 'DEPOSIT' ? DEPOSIT_AMOUNTS : WITHDRAW_AMOUNTS;
  return {
    id,
    type,
    phone: fakePhone(),
    amount: pool[Math.floor(Math.random() * pool.length)],
    agoMin,
  };
}

function seedEvents(n = 20): TickerEvent[] {
  return Array.from({ length: n }, (_, i) =>
    randomEvent(i, Math.floor(Math.random() * 25) + 1),
  );
}

let nextId = 1000;

export function LiveActivityTicker() {
  const { t } = useTranslation();
  const [events, setEvents] = useState<TickerEvent[]>(seedEvents);

  useEffect(() => {
    const id = setInterval(() => {
      setEvents((prev) => [randomEvent(nextId++, 0), ...prev.slice(0, 24)]);
    }, 1100);
    return () => clearInterval(id);
  }, []);

  const doubled = [...events, ...events];
  // 100 px/s scroll speed
  const duration = (events.length * 180) / 100;

  function agoLabel(min: number): string {
    if (min === 0) return t('home.justNow');
    if (min < 60) return t('home.minAgo', { n: min });
    return t('home.hrAgo', { n: Math.floor(min / 60) });
  }

  return (
    <div className="flex items-center rounded-xl border border-line bg-surface overflow-hidden h-10">
      {/* Pinned LIVE label */}
      <div className="shrink-0 flex items-center gap-1.5 px-3 h-full border-r border-line bg-bg">
        <span className="relative flex h-1.5 w-1.5">
          <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-emerald opacity-75" />
          <span className="relative inline-flex h-1.5 w-1.5 rounded-full bg-emerald" />
        </span>
        <span className="text-[10px] font-bold text-emerald uppercase tracking-widest">LIVE</span>
      </div>

      {/* Scrolling track */}
      <div className="overflow-hidden flex-1">
        <div
          className="flex items-center gap-4 px-3 w-max"
          style={{ animation: `ticker ${duration}s linear infinite` }}
        >
          {doubled.map((ev, idx) => (
            <span
              key={`${ev.id}-${idx}`}
              className="inline-flex items-center gap-1.5 whitespace-nowrap"
            >
              <span className={`text-[10px] font-bold uppercase tracking-wide ${
                ev.type === 'DEPOSIT' ? 'text-emerald' : 'text-warning'
              }`}>
                {ev.type === 'DEPOSIT' ? 'Deposit' : 'Withdraw'}
              </span>
              <span className="text-[11px] font-medium text-muted">{ev.phone}</span>
              <span className={`text-[11px] font-bold tnum ${
                ev.type === 'DEPOSIT' ? 'text-emerald' : 'text-warning'
              }`}>
                ৳{ev.amount.toLocaleString()}
              </span>
              <span className="text-[10px] text-muted/60">{agoLabel(ev.agoMin)}</span>
              <span className="text-muted/30 text-[11px]">·</span>
            </span>
          ))}
        </div>
      </div>
    </div>
  );
}
