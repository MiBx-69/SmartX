/** Formats a BDT amount (string/number) like "৳ 12,500.00". */
export function formatMoney(value: string | number, currency = '৳'): string {
  const n = typeof value === 'string' ? Number(value) : value;
  const safe = Number.isFinite(n) ? n : 0;
  return `${currency} ${safe.toLocaleString('en-US', {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  })}`;
}

/** Converts western digits in a string to Bangla digits (for bn locale). */
const BN_DIGITS = ['০', '১', '২', '৩', '৪', '৫', '৬', '৭', '৮', '৯'];
export function toBnDigits(input: string | number): string {
  return String(input).replace(/\d/g, (d) => BN_DIGITS[Number(d)]);
}

/** Locale-aware number: Bangla digits when lang=bn. */
export function localizeNumber(value: string | number, lang: string): string {
  const formatted = Number(value).toLocaleString('en-US');
  return lang === 'bn' ? toBnDigits(formatted) : formatted;
}
