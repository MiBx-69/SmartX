import { useState, useRef } from 'react';
import { Headset } from 'lucide-react';
import { usePublicSettings } from '@/lib/queries';

type Side = 'left' | 'right';

interface Pos { side: Side; yf: number }

const KEY = 'sfab-v1';
const GAP = 14;       // px from screen edge
const SIZE = 52;      // button size
const TOP_GUARD = 72; // below header
const BOT_GUARD = 96; // above bottom nav

function loadPos(): Pos {
  try {
    const raw = localStorage.getItem(KEY);
    if (raw) return JSON.parse(raw);
  } catch {}
  return { side: 'right', yf: 0.62 };
}

function savePos(p: Pos) {
  try { localStorage.setItem(KEY, JSON.stringify(p)); } catch {}
}

export function SupportFab() {
  const { data } = usePublicSettings();
  const url = data?.supportTelegramUrl;
  const [pos, setPos] = useState<Pos>(loadPos);
  const [drag, setDrag] = useState<{ y: number; x: number } | null>(null);
  const anchorRef = useRef<HTMLAnchorElement>(null);
  const origin = useRef<{ py: number; px: number; fy: number; fx: number } | null>(null);
  const moved = useRef(false);

  if (!url) return null;

  const yMax = () => Math.max(TOP_GUARD + SIZE + 8, window.innerHeight - BOT_GUARD - SIZE);
  const yFromFrac = (f: number) => TOP_GUARD + f * (yMax() - TOP_GUARD);
  const fracFromY = (y: number) => {
    const clamped = Math.max(TOP_GUARD, Math.min(yMax(), y));
    return (clamped - TOP_GUARD) / (yMax() - TOP_GUARD);
  };
  const xFromSide = (s: Side) => s === 'left' ? GAP : window.innerWidth - SIZE - GAP;

  const top = drag ? Math.max(TOP_GUARD, Math.min(yMax(), drag.y)) : yFromFrac(pos.yf);
  const left = drag ? drag.x : xFromSide(pos.side);
  const isDragging = drag !== null;

  return (
    <a
      ref={anchorRef}
      href={url}
      target="_blank"
      rel="noopener noreferrer"
      aria-label="Live Support"
      onPointerDown={(e) => {
        e.preventDefault();
        anchorRef.current?.setPointerCapture(e.pointerId);
        moved.current = false;
        origin.current = { py: e.clientY, px: e.clientX, fy: top, fx: left };
        setDrag({ y: top, x: left });
      }}
      onPointerMove={(e) => {
        if (!origin.current) return;
        const dy = e.clientY - origin.current.py;
        const dx = e.clientX - origin.current.px;
        if (Math.abs(dy) + Math.abs(dx) > 6) moved.current = true;
        setDrag({ y: origin.current.fy + dy, x: origin.current.fx + dx });
      }}
      onPointerUp={(e) => {
        if (!origin.current) return;
        const snap: Side = e.clientX < window.innerWidth / 2 ? 'left' : 'right';
        const next: Pos = { side: snap, yf: Math.max(0, Math.min(1, fracFromY(drag?.y ?? top))) };
        setPos(next);
        savePos(next);
        setDrag(null);
        origin.current = null;
      }}
      onClick={(e) => {
        if (moved.current) {
          e.preventDefault();
          moved.current = false;
        }
      }}
      style={{
        position: 'fixed',
        top,
        left,
        width: SIZE,
        height: SIZE,
        zIndex: 50,
        touchAction: 'none',
        userSelect: 'none',
        cursor: isDragging ? 'grabbing' : 'pointer',
        transform: isDragging ? 'scale(0.88)' : 'scale(1)',
        transition: isDragging
          ? 'transform 0.12s ease, box-shadow 0.12s ease, opacity 0.12s ease'
          : 'top 0.46s cubic-bezier(0.34,1.56,0.64,1), left 0.46s cubic-bezier(0.34,1.56,0.64,1), transform 0.3s cubic-bezier(0.34,1.56,0.64,1), box-shadow 0.3s ease',
        willChange: 'top, left, transform',
        opacity: isDragging ? 0.82 : 1,
        boxShadow: isDragging
          ? '0 4px 14px rgba(15,182,122,0.28), 0 1px 4px rgba(0,0,0,0.14)'
          : '0 8px 30px -4px rgba(15,182,122,0.58), 0 2px 10px rgba(0,0,0,0.13)',
      }}
      className="group relative flex items-center justify-center rounded-2xl bg-grad-emerald text-white select-none outline-none"
    >
      {/* Glow ring — only when idle */}
      {!isDragging && (
        <span className="pointer-events-none absolute inset-0 -z-10 animate-pulse-ring rounded-2xl bg-emerald/30" />
      )}

      {/* Drag-state indicator bar at top */}
      {isDragging && (
        <span className="pointer-events-none absolute -top-2 left-1/2 -translate-x-1/2 flex gap-[3px]">
          <span className="h-1 w-1 rounded-full bg-white/70" />
          <span className="h-1 w-1 rounded-full bg-white/70" />
          <span className="h-1 w-1 rounded-full bg-white/70" />
        </span>
      )}

      {/* Glass highlight */}
      <span className="pointer-events-none absolute inset-0 rounded-2xl bg-gradient-to-b from-white/20 to-transparent" />

      <Headset className="relative h-[22px] w-[22px] drop-shadow-sm" />
    </a>
  );
}
