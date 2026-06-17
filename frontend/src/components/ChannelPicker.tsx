import { cn } from '@/lib/cn';

export const CHANNEL_LABELS: Record<string, string> = {
  BKASH: 'bKash',
  NAGAD: 'Nagad',
  CRYPTO: 'Crypto (USDT)',
  BINANCE: 'Binance',
};

/** Segmented selector for available payment channels. */
export function ChannelPicker({
  channels,
  value,
  onChange,
}: {
  channels: string[];
  value: string | null;
  onChange: (c: string) => void;
}) {
  return (
    <div className="grid grid-cols-2 gap-2">
      {channels.map((c) => (
        <button
          key={c}
          type="button"
          onClick={() => onChange(c)}
          className={cn(
            'rounded-xl border p-3 text-sm font-semibold transition-all',
            value === c
              ? 'border-primary bg-primary-soft text-primary'
              : 'border-line bg-surface text-muted hover:border-primary/40',
          )}
        >
          {CHANNEL_LABELS[c] ?? c}
        </button>
      ))}
    </div>
  );
}
