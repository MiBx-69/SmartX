import type { ReactNode } from 'react';
import { useTranslation } from 'react-i18next';
import { LanguageToggle } from './layout/LanguageToggle';
import { LegalFooter } from './LegalFooter';

/** Centered card layout for login/register screens. */
export function AuthLayout({ title, children }: { title: string; children: ReactNode }) {
  const { t } = useTranslation();
  return (
    <div className="flex min-h-screen flex-col bg-gradient-to-b from-primary-soft to-bg">
      <div className="container-app flex items-center justify-between py-4">
        <span className="font-display text-lg font-bold text-primary">
          Smart<span className="text-ink">Exchange</span>
        </span>
        <LanguageToggle />
      </div>
      <div className="container-app flex flex-1 flex-col justify-center pb-12">
        <div className="mb-6 text-center">
          <h1 className="text-2xl font-bold text-ink">{title}</h1>
          <p className="mt-1 text-sm text-muted">{t('app.tagline')}</p>
        </div>
        <div className="card p-5">{children}</div>
        <div className="mt-6">
          <LegalFooter />
        </div>
      </div>
    </div>
  );
}
