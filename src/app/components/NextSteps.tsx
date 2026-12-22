/**
 * "What next?" (/et-apres, /en/et-apres): from the simulator to the real
 * terminal of one's own computer. Roadmap Phase 5d, Lot 9 (first part).
 */
import { Link } from 'react-router';
import { ArrowLeft, ArrowRight, ExternalLink, Footprints, Terminal } from 'lucide-react';
import { usePageSEO } from '../hooks/useLessonSEO';
import { useLocale } from '../i18n/locale';
import { localizePath } from '../i18n/paths';
import { useAlternates } from '../i18n/useAlternates';
import { LanguageSwitch } from '../i18n/LanguageSwitch';
import { NEXT_STEPS_COPY, nextStepsSeo, type OsId } from '../i18n/nextSteps';
import { Button } from './ui/button';
import { Card } from './ui/card';

const linkFocus =
  'rounded-sm focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-emerald-500/60 focus-visible:ring-offset-2 focus-visible:ring-offset-[var(--github-bg)]';

const OS_ORDER: OsId[] = ['windows', 'macos', 'linux'];

function CommandList({ label, prompt, items }: { label: string; prompt: string; items: { cmd: string; why: string }[] }) {
  return (
    <Card variant="tl-surface" className="p-4 min-w-0">
      <h3 className="text-sm font-semibold text-[var(--github-text-primary)] mb-3">{label}</h3>
      <ol className="space-y-2.5">
        {items.map(({ cmd, why }) => (
          <li key={cmd} className="min-w-0">
            <pre className="whitespace-pre-wrap break-words rounded-md bg-[var(--github-bg)] border border-[var(--github-border-primary)] px-3 py-2 font-mono text-sm text-emerald-300">
              <span aria-hidden="true" className="text-[var(--github-text-secondary)] select-none">{prompt} </span>
              <code>{cmd}</code>
            </pre>
            <p className="mt-1 text-xs text-[var(--github-text-secondary)]">{why}</p>
          </li>
        ))}
      </ol>
    </Card>
  );
}

/** The page body, without SEO hooks: also rendered at build time (scripts/prerender-entry.tsx). */
export function NextStepsContent() {
  const locale = useLocale();
  const t = NEXT_STEPS_COPY[locale];
  const sectionTitle = 'text-xl font-semibold text-[var(--github-text-primary)] mb-2';
  return (
    <div lang={locale} className="min-h-dvh bg-[var(--github-bg)] text-[var(--github-text-primary)]">
      <nav
        aria-label={t.navAria}
        className="border-b border-[var(--github-border-primary)]/50 px-6 pb-4 pt-[max(1rem,var(--inset-top))] flex items-center justify-between gap-4 max-w-4xl mx-auto"
      >
        <Link to={localizePath('/', locale)} className={`flex items-center gap-2.5 min-h-11 ${linkFocus}`}>
          <Terminal size={18} className="text-emerald-400" aria-hidden="true" />
          <span className="font-mono text-sm text-[var(--github-text-primary)]">Terminal Learning</span>
        </Link>
        <div className="flex items-center gap-3">
          <Link
            to={localizePath('/app', locale)}
            className={`inline-flex items-center gap-2 min-h-11 text-sm text-[var(--github-text-secondary)] hover:text-[var(--github-text-primary)] ${linkFocus}`}
          >
            <ArrowLeft size={14} aria-hidden="true" />
            {t.back}
          </Link>
          <LanguageSwitch />
        </div>
      </nav>

      <main className="max-w-4xl mx-auto px-6 py-10 space-y-12">
        <header>
          <p className="flex items-center gap-2 text-sm font-mono text-emerald-400 mb-2">
            <Footprints size={16} aria-hidden="true" />
            {t.eyebrow}
          </p>
          <h1 className="tl-display tl-display-lit text-2xl sm:text-3xl font-semibold mb-3">{t.title}</h1>
          <p className="text-[var(--github-text-secondary)] leading-relaxed max-w-2xl">{t.intro}</p>
        </header>

        <section aria-labelledby="open-title">
          <h2 id="open-title" className={sectionTitle}>{t.open.title}</h2>
          <p className="text-sm text-[var(--github-text-secondary)] mb-4">{t.open.intro}</p>
          <ul className="grid grid-cols-1 md:grid-cols-3 gap-4">
            {OS_ORDER.map((id) => {
              const os = t.open.os[id];
              return (
                <li key={id}>
                  <Card variant="tl-surface" className="h-full p-4">
                    <h3 className="font-semibold text-[var(--github-text-primary)]">
                      {os.name} <span className="font-mono text-xs text-[var(--github-text-secondary)]">· {os.shell}</span>
                    </h3>
                    <ol className="mt-2 list-decimal pl-5 space-y-1.5 text-sm leading-relaxed text-[var(--github-text-secondary)]">
                      {os.steps.map((step) => <li key={step}>{step}</li>)}
                    </ol>
                  </Card>
                </li>
              );
            })}
          </ul>
        </section>

        <section aria-labelledby="first-title">
          <h2 id="first-title" className={sectionTitle}>{t.firstMinutes.title}</h2>
          <p className="text-sm text-[var(--github-text-secondary)] leading-relaxed mb-4 max-w-2xl">{t.firstMinutes.intro}</p>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <CommandList label={t.firstMinutes.bashLabel} prompt="$" items={t.firstMinutes.bash} />
            <CommandList label={t.firstMinutes.powershellLabel} prompt="PS>" items={t.firstMinutes.powershell} />
          </div>
          <p className="mt-4 text-sm text-[var(--github-text-secondary)]">{t.firstMinutes.outro}</p>
        </section>

        <section aria-labelledby="diff-title">
          <h2 id="diff-title" className={sectionTitle}>{t.differences.title}</h2>
          <ul className="grid grid-cols-1 sm:grid-cols-2 gap-3 mt-4">
            {t.differences.items.map((item) => (
              <li key={item.title} className="rounded-lg border border-[var(--github-border-primary)] p-4">
                <h3 className="text-sm font-semibold text-[var(--github-text-primary)] mb-1">{item.title}</h3>
                <p className="text-sm leading-relaxed text-[var(--github-text-secondary)]">{item.body}</p>
              </li>
            ))}
          </ul>
        </section>

        <section aria-labelledby="further-title">
          <h2 id="further-title" className={sectionTitle}>{t.further.title}</h2>
          <p className="text-sm text-[var(--github-text-secondary)] leading-relaxed mb-4">{t.further.intro}</p>
          <ul className="space-y-3">
            {t.further.links.map((link) => (
              <li key={link.href}>
                <a
                  href={link.href}
                  target="_blank"
                  rel="noopener noreferrer"
                  className={`inline-flex items-center gap-1.5 font-medium text-emerald-400 hover:text-emerald-300 ${linkFocus}`}
                >
                  {link.label}
                  <ExternalLink size={13} aria-hidden="true" />
                </a>
                <p className="text-sm text-[var(--github-text-secondary)] leading-relaxed">{link.body}</p>
              </li>
            ))}
          </ul>
          <div className="mt-8 flex flex-wrap gap-3">
            <Button asChild variant="emerald-soft" size="tl-nav-cta">
              <Link to={localizePath('/app', locale)}>{t.backToApp}</Link>
            </Button>
            <Button asChild variant="nav-link" size="tl-nav-inline" className="px-3 text-emerald-400 hover:text-emerald-300">
              <Link to={localizePath('/parcours', locale)}>
                {t.further.pathsCta}
                <ArrowRight size={14} aria-hidden="true" />
              </Link>
            </Button>
          </div>
        </section>
      </main>
    </div>
  );
}

export function NextSteps() {
  usePageSEO(nextStepsSeo(useLocale()));
  useAlternates('/et-apres');
  return <NextStepsContent />;
}
