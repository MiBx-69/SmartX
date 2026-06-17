import { useInView } from '@/hooks/useInView';
import { useCountUp } from '@/hooks/useCountUp';
import { toBnDigits } from '@/lib/format';

interface Props {
  value: number;
  lang?: string;
  prefix?: string;
  suffix?: string;
  decimals?: number;
  /** Show 12.5K / 3.2M style compaction for big numbers. */
  compact?: boolean;
  className?: string;
}

function format(n: number, decimals: number, compact: boolean): string {
  if (compact && n >= 1000) {
    const units = [
      { v: 1e9, s: 'B' },
      { v: 1e6, s: 'M' },
      { v: 1e3, s: 'K' },
    ];
    const u = units.find((x) => n >= x.v)!;
    return (n / u.v).toFixed(n / u.v >= 100 ? 0 : 1) + u.s;
  }
  return n.toLocaleString('en-US', {
    minimumFractionDigits: decimals,
    maximumFractionDigits: decimals,
  });
}

/** Counts up from 0 to `value` when scrolled into view. Bangla numerals aware. */
export function AnimatedCounter({
  value,
  lang = 'en',
  prefix = '',
  suffix = '',
  decimals = 0,
  compact = false,
  className,
}: Props) {
  const { ref, inView } = useInView();
  const current = useCountUp(value, inView);
  let text = format(current, decimals, compact);
  if (lang === 'bn') text = toBnDigits(text);
  return (
    <span ref={ref} className={className}>
      {prefix}
      {text}
      {suffix}
    </span>
  );
}
