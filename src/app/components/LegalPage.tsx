import type { ComponentType } from 'react';
import { Link } from 'react-router';
import { ArrowLeft, Landmark, ScrollText } from 'lucide-react';
import { BrandLogo } from './BrandLogo';
import { LegalFooterNote } from './LegalFooterNote';
import { ScrollToTop } from './ScrollToTop';
import { Button } from './ui/button';
import { usePageSEO } from '../hooks/useLessonSEO';
import type { LegalCopy } from '../i18n/legalMarkup';
import { LEGAL_NOTICE_COPY } from '../i18n/legalNotice';
import { LEGAL_LINKS, LEGAL_NOTICE_PATH, TERMS_PATH } from '../i18n/legalPages';
import { useLocale, type Locale } from '../i18n/locale';
import { LanguageSwitch } from '../i18n/LanguageSwitch';
import { localizePath } from '../i18n/paths';
import { TERMS_COPY } from '../i18n/terms';
import { useAlternates } from '../i18n/useAlternates';

/** The layout of the privacy policy, for the legal texts made of plain sections. */
function LegalPage({ path, copy, Icon }: { path: string; copy: Record<Locale, LegalCopy>; Icon: ComponentType<{ size?: number; className?: string }> }) {
  const locale = useLocale();
  const t = copy[locale];
  const ui = LEGAL_LINKS[locale];
  usePageSEO({ ...t.seo, path: localizePath(path, locale) });
  useAlternates(path);

  return (
    <div lang={locale} className="min-h-dvh bg-[var(--github-bg)] text-[var(--github-text-primary)]">
      <nav className="border-b border-[var(--github-border-primary)]/50 px-6 pb-4 pt-[max(1rem,var(--inset-top))] flex items-center justify-between max-w-4xl mx-auto">
        <div className="flex items-center gap-2.5">
          <BrandLogo />
          <span className="font-mono text-sm text-[var(--github-text-primary)]">Terminal Learning</span>
        </div>
        <div className="flex items-center gap-3">
          <Button asChild variant="nav-link" size="link-inline" className="text-sm gap-2">
            <Link to={localizePath('/', locale)}>
              <ArrowLeft size={14} aria-hidden="true" />
              {ui.back}
            </Link>
          </Button>
          <LanguageSwitch />
        </div>
      </nav>

      <main className="max-w-4xl mx-auto px-6 py-12">
        <div className="flex items-center gap-3 mb-8">
          <div className="p-2 rounded-lg bg-emerald-500/10 border border-emerald-500/20">
            <Icon size={20} className="text-emerald-400" />
          </div>
          <div>
            <h1 className="tl-display tl-display-lit text-2xl sm:text-3xl font-semibold">{t.title}</h1>
            <p className="text-[var(--github-text-secondary)] text-sm">{t.updated}</p>
          </div>
        </div>

        <p className="mb-8 text-[var(--github-text-primary)] leading-relaxed">{t.intro}</p>

        <div className="space-y-8 text-[var(--github-text-secondary)] leading-relaxed">
          {t.sections.map((section) => (
            <section key={section.title}>
              <h2 className="text-lg font-semibold text-[var(--github-text-primary)] mb-3">{section.title}</h2>
              <div className="space-y-3">
                {section.body.map((paragraph, i) => <p key={i}>{paragraph}</p>)}
                {section.list && (
                  <ul className="list-disc list-inside space-y-2 ml-2">
                    {section.list.map((item, i) => <li key={i}>{item}</li>)}
                  </ul>
                )}
                {section.end && <p>{section.end}</p>}
              </div>
            </section>
          ))}
        </div>
      </main>

      <footer className="border-t border-[var(--github-border-primary)]/50 px-6 pt-6 pb-24 md:pb-[max(1.5rem,env(safe-area-inset-bottom))] text-center text-[var(--github-text-secondary)] text-sm">
        <LegalFooterNote />
        <span className="font-mono">Terminal Learning</span>{ui.footer}
      </footer>

      <ScrollToTop label={ui.scrollTop} />
    </div>
  );
}

export const LegalNotice = () => <LegalPage path={LEGAL_NOTICE_PATH} copy={LEGAL_NOTICE_COPY} Icon={Landmark} />;
export const TermsOfUse = () => <LegalPage path={TERMS_PATH} copy={TERMS_COPY} Icon={ScrollText} />;
