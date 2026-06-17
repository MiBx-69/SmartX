import { useParams, useNavigate, Navigate } from 'react-router-dom';
import { useTranslation } from 'react-i18next';
import { ArrowLeft } from 'lucide-react';
import { LEGAL, type LegalSlug, type Lang } from '@/legal/content';
import { LanguageToggle } from '@/components/layout/LanguageToggle';

export default function Legal() {
  const { slug } = useParams<{ slug: string }>();
  const navigate = useNavigate();
  const { i18n } = useTranslation();
  const lang: Lang = i18n.language.startsWith('bn') ? 'bn' : 'en';

  if (!slug || !(slug in LEGAL)) return <Navigate to="/" replace />;
  const doc = LEGAL[slug as LegalSlug][lang];

  return (
    <div className="min-h-screen bg-bg">
      <header className="sticky top-0 z-30 border-b border-line bg-surface/90 backdrop-blur">
        <div className="container-app flex h-14 items-center justify-between">
          <button
            onClick={() => navigate(-1)}
            className="flex items-center gap-1.5 text-sm font-medium text-muted hover:text-ink"
          >
            <ArrowLeft className="h-4 w-4" /> Back
          </button>
          <LanguageToggle />
        </div>
      </header>

      <main className="container-app py-6">
        <h1 className="text-2xl font-bold text-ink">{doc.title}</h1>
        <p className="mt-1 text-xs text-muted">Last updated: {doc.updated}</p>

        <div className="mt-6 space-y-5">
          {doc.sections.map((s, i) => (
            <section key={i}>
              <h2 className="text-sm font-semibold text-ink">{s.heading}</h2>
              <p className="mt-1 text-sm leading-relaxed text-muted">{s.body}</p>
            </section>
          ))}
        </div>
      </main>
    </div>
  );
}
