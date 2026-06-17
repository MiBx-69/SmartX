import { Link } from 'react-router-dom';
import { useTranslation } from 'react-i18next';
import { LEGAL_LINKS } from '@/legal/content';

/** Compact legal links row for auth screens and the profile page. */
export function LegalFooter() {
  const { i18n } = useTranslation();
  const lang = i18n.language.startsWith('bn') ? 'bn' : 'en';
  return (
    <div className="flex flex-wrap items-center justify-center gap-x-3 gap-y-1 text-center text-[11px] text-muted">
      {LEGAL_LINKS.map((l, i) => (
        <span key={l.slug} className="flex items-center gap-3">
          {i > 0 && <span className="text-line">·</span>}
          <Link to={`/legal/${l.slug}`} className="hover:text-primary">
            {lang === 'bn' ? l.bn : l.en}
          </Link>
        </span>
      ))}
    </div>
  );
}
