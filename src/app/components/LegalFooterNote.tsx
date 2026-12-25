import { Link } from 'react-router';
import { useLocale } from '../i18n/locale';
import { LEGAL_LINKS, LEGAL_NOTICE_PATH, PRIVACY_PATH, PUBLIABLE_URL, TERMS_PATH } from '../i18n/legalPages';
import { localizePath } from '../i18n/paths';

/** Bottom of the three legal pages: the way to the others, and the tool that helped to check them. */
export function LegalFooterNote() {
  const locale = useLocale();
  const t = LEGAL_LINKS[locale];
  const links = [
    { to: PRIVACY_PATH, label: t.privacy },
    { to: LEGAL_NOTICE_PATH, label: t.notice },
    { to: TERMS_PATH, label: t.terms },
  ];
  return (
    <>
      <nav aria-label={t.navAria} className="mb-4 flex flex-wrap items-center justify-center gap-x-4">
        {links.map(({ to, label }) => (
          <Link
            key={to}
            to={localizePath(to, locale)}
            className="inline-flex min-h-11 items-center px-2 hover:text-[var(--github-text-primary)] transition-colors"
          >
            {label}
          </Link>
        ))}
      </nav>
      <p className="mx-auto mb-4 max-w-2xl text-xs leading-relaxed">
        {t.tool.before}
        <a href={PUBLIABLE_URL} target="_blank" rel="noopener" className="text-emerald-400 hover:text-emerald-300 underline">
          {t.tool.name}
        </a>
        {t.tool.after}
      </p>
    </>
  );
}
