import { useTranslation } from 'react-i18next';
import { setLanguage } from '@/i18n';
import { cn } from '@/lib/cn';

/** Compact bn/en switch. Bangla is the platform default. */
export function LanguageToggle({ className }: { className?: string }) {
  const { i18n } = useTranslation();
  const lang = i18n.language.startsWith('bn') ? 'bn' : 'en';
  return (
    <div className={cn('inline-flex rounded-lg border border-line bg-surface p-0.5', className)}>
      {(['bn', 'en'] as const).map((l) => (
        <button
          key={l}
          onClick={() => setLanguage(l)}
          className={cn(
            'rounded-md px-2.5 py-1 text-xs font-semibold transition-colors',
            lang === l ? 'bg-primary text-white' : 'text-muted hover:text-ink',
          )}
        >
          {l === 'bn' ? 'বাং' : 'EN'}
        </button>
      ))}
    </div>
  );
}
