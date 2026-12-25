/**
 * The teachers' guide (/guide-enseignant, /en/guide-enseignant): what to do
 * with a class, when and why. The words live in i18n/classGuide.ts.
 */
import type { ReactNode } from 'react';
import { Link } from 'react-router';
import { ArrowRight } from 'lucide-react';
import { usePageSEO } from '../hooks/useLessonSEO';
import { toolSettings } from '@/lib/lti/platformForm';
import { CLASS_GUIDE_COPY, classGuideSeo } from '../i18n/classGuide';
import { CLASS_GUIDE_PATH } from '../i18n/classGuideLink';
import type { GuideRole } from '../i18n/classGuideSchool';
import { useLocale } from '../i18n/locale';
import { localizePath } from '../i18n/paths';
import { useAlternates } from '../i18n/useAlternates';
import { PathsHero, PathsShell } from './paths/CareerPathPage';
import { WhatWhenWhy } from './paths/WhatWhenWhy';
import { Button } from './ui/button';

/** Who does what, in order; the first card takes the whole width. */
function RoleCard({ role, wide, children }: { role: GuideRole; wide: boolean; children?: ReactNode }) {
  return (
    <li className={`tl-card rounded-2xl p-5 min-w-0 ${wide ? 'lg:col-span-2' : ''}`}>
      <h3 className="tl-display text-lg font-semibold">{role.title}</h3>
      <p className="text-xs uppercase tracking-wide text-emerald-400 mb-3">{role.when}</p>
      <ol className="list-decimal pl-5 space-y-2 text-sm leading-relaxed text-[var(--github-text-primary)] marker:text-emerald-400 break-words">
        {role.steps.map((step) => (
          <li key={step} className="pl-1">{step}</li>
        ))}
      </ol>
      {children}
    </li>
  );
}

/** The page body, without SEO hooks: also rendered at build time (scripts/prerender-entry.tsx). */
export function ClassGuideContent() {
  const locale = useLocale();
  const t = CLASS_GUIDE_COPY[locale];
  const heading = 'tl-display text-2xl font-semibold mb-1';
  const lead = 'text-[var(--github-text-secondary)] text-sm mb-6 max-w-2xl';
  return (
    <PathsShell back="/" backLabel={t.back} navAria={t.navAria}>
      <PathsHero eyebrow={t.eyebrow} title={t.title}>
        <p className="text-[var(--github-text-primary)] leading-relaxed max-w-2xl">{t.intro}</p>
      </PathsHero>

      <section aria-labelledby="ways-title" className="mb-14">
        <h2 id="ways-title" className={heading}>{t.ways.title}</h2>
        <p className={lead}>{t.ways.intro}</p>
        <ul className="grid grid-cols-1 lg:grid-cols-2 gap-4">
          {t.ways.items.map((way) => (
            <li key={way.title} className="tl-card rounded-2xl p-5 min-w-0">
              <h3 className="tl-display text-lg font-semibold mb-4">{way.title}</h3>
              <WhatWhenWhy {...way} locale={locale} />
            </li>
          ))}
        </ul>
      </section>

      <section aria-labelledby="steps-title" className="mb-14">
        <h2 id="steps-title" className={heading}>{t.steps.title}</h2>
        <p className={lead}>{t.steps.intro}</p>
        <ol>
          {t.steps.items.map((step, i) => (
            <li key={step.title} className="tl-route-step">
              <span className="tl-route-node" aria-hidden="true">{i + 1}</span>
              <div className="tl-card tl-route-card rounded-2xl p-5 min-w-0">
                <h3 className="tl-display text-lg font-semibold mb-4">{step.title}</h3>
                <WhatWhenWhy what={step.what} when={step.when} why={step.why} locale={locale} />
                {step.link && (
                  <Button asChild variant="emerald-soft" size="tl-nav-cta" className="mt-4">
                    <Link to={localizePath(step.link.to, locale)}>
                      {step.link.label}
                      <ArrowRight size={14} aria-hidden="true" />
                    </Link>
                  </Button>
                )}
              </div>
            </li>
          ))}
        </ol>
      </section>

      <section aria-labelledby="school-title" className="mb-14">
        <h2 id="school-title" className={heading}>{t.school.title}</h2>
        <p className={lead}>{t.school.intro}</p>
        <ul className="grid grid-cols-1 lg:grid-cols-2 gap-4">
          {t.school.roles.map((role, i) => (
            <RoleCard key={role.title} role={role} wide={i === 0} />
          ))}
        </ul>
      </section>

      <section aria-labelledby="moodle-title" className="mb-14">
        <h2 id="moodle-title" className={heading}>{t.moodle.title}</h2>
        <p className={lead}>{t.moodle.intro}</p>
        <ul className="grid grid-cols-1 lg:grid-cols-2 gap-4 mb-6">
          {t.moodle.roles.map((role, i) => (
            <RoleCard key={role.title} role={role} wide={i === 0}>
              {i === 0 && (
                <div className="mt-4 rounded-lg border border-[var(--github-border-secondary)] bg-[var(--github-bg)]/60 px-4 py-3">
                  <h4 className="text-sm font-semibold mb-2">{t.moodle.settings.title}</h4>
                  <dl className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-sm">
                    {toolSettings('https://terminallearning.dev').map(({ key, value }) => (
                      <div key={key} className="min-w-0">
                        <dt className="text-[var(--github-text-secondary)]">{t.moodle.settings[key]}</dt>
                        <dd><code className="font-mono text-xs text-emerald-400 break-all">{value}</code></dd>
                      </div>
                    ))}
                  </dl>
                </div>
              )}
            </RoleCard>
          ))}
        </ul>
        <h3 className="tl-display text-lg font-semibold mb-1">{t.moodle.problems.title}</h3>
        <p className={lead}>{t.moodle.problems.intro}</p>
        <dl className="tl-card rounded-2xl p-5 space-y-4 text-sm leading-relaxed">
          {t.moodle.problems.items.map((item) => (
            <div key={item.message}>
              <dt className="font-semibold text-[var(--github-text-heading)]">
                {locale === 'fr' ? `«\u00a0${item.message}\u00a0»` : `“${item.message}”`}
              </dt>
              <dd className="text-[var(--github-text-secondary)]">{item.fix}</dd>
            </div>
          ))}
        </dl>
      </section>

      <section aria-labelledby="students-title" className="mb-14">
        <h2 id="students-title" className={heading}>{t.students.title}</h2>
        <p className={lead}>{t.students.intro}</p>
        <ol className="tl-card rounded-2xl p-5 list-decimal pl-10 space-y-3 text-sm leading-relaxed text-[var(--github-text-primary)] marker:text-emerald-400">
          {t.students.items.map((item) => (
            <li key={item.title} className="pl-1">
              <strong className="font-semibold text-[var(--github-text-heading)]">{item.title}.</strong> {item.body}
            </li>
          ))}
        </ol>
      </section>

      <section aria-labelledby="good-title" className="mb-14">
        <h2 id="good-title" className={`${heading} mb-6`}>{t.good.title}</h2>
        <ul className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          {t.good.items.map((item) => (
            <li key={item.title} className="tl-card rounded-2xl p-5 min-w-0">
              <h3 className="font-semibold text-[var(--github-text-heading)] mb-1">{item.title}</h3>
              <p className="text-sm leading-relaxed text-[var(--github-text-secondary)]">{item.body}</p>
            </li>
          ))}
        </ul>
      </section>

      <section aria-labelledby="start-title">
        <h2 id="start-title" className={heading}>{t.cta.title}</h2>
        <p className={lead}>{t.cta.body}</p>
        <div className="flex flex-wrap gap-3">
          <Button asChild variant="emerald-nav" size="cta-pill-sm" className="min-h-11">
            <Link to={localizePath('/app/profile', locale)}>{t.cta.request}</Link>
          </Button>
          <Button asChild variant="emerald-soft" size="cta-pill-sm" className="min-h-11">
            <Link to={localizePath('/parcours/enseignants-etudiants', locale)}>{t.cta.path}</Link>
          </Button>
        </div>
      </section>
    </PathsShell>
  );
}

export function ClassGuide() {
  usePageSEO(classGuideSeo(useLocale()));
  useAlternates(CLASS_GUIDE_PATH);
  return <ClassGuideContent />;
}
