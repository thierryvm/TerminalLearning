/**
 * CertificatePage (/attestation/:certificateId, /en/attestation/:certificateId)
 * — the public check of a certificate (phase 3, brique 4, migration 044).
 *
 * Everything shown comes from verify_certificate(id): the page is the proof,
 * and its print stylesheet turns it into the PDF. Not indexed: a certificate
 * is shared by its link, never found by a search engine.
 */
import { useNoIndex } from '@/app/hooks/useNoIndex';
import { Helmet } from 'react-helmet-async';
import { Link, useParams } from 'react-router';
import { Printer, ShieldCheck } from 'lucide-react';
import { BackLink } from '../BackLink';
import { BrandLogo } from '../BrandLogo';

import { curriculumOutline as curriculum } from '@/app/data/curriculumOutline';
import { EXAM_INDEX } from '@/app/data/exams/examIndex';
import { COMPETENCY_LEVELS } from '@/app/data/competencies';
import { careerPathsIn } from '@/app/i18n/careerPaths';
import { CERTIFICATES_COPY } from '@/app/i18n/certificates';
import { COMPETENCIES_COPY } from '@/app/i18n/competencies';
import { lessonTitle, moduleTitle } from '@/app/i18n/curriculum';
import { LanguageSwitch } from '@/app/i18n/LanguageSwitch';
import { useLocale } from '@/app/i18n/locale';
import { localizePath } from '@/app/i18n/paths';
import { certificateDate, groupCertificateLessons } from '@/lib/certificates';
import { useCertificate, type Certificate } from '@/lib/hooks/useCertificate';
import type { Locale } from '@/app/i18n/locale';
import { Button } from '../ui/button';
import { Card } from '../ui/card';

const linkFocus =
  'rounded-sm focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-emerald-500/60 focus-visible:ring-offset-2 focus-visible:ring-offset-[var(--github-bg)]';

export function CertificatePage() {
  useNoIndex();
  const { certificateId } = useParams();
  const locale = useLocale();
  const t = CERTIFICATES_COPY[locale];
  const p = t.page;
  const state = useCertificate(certificateId);

  return (
    <div lang={locale} className="min-h-dvh bg-[var(--github-bg)] text-[var(--github-text-primary)] print:bg-white print:text-black">
      <Helmet>
        <title>{p.metaTitle}</title>
      </Helmet>
      <nav
        aria-label={p.navAria}
        className="print:hidden border-b border-[var(--github-border-primary)]/50 px-6 pb-4 pt-[max(1rem,var(--inset-top))] flex items-center justify-between gap-4 max-w-3xl mx-auto"
      >
        <Link to={localizePath('/', locale)} className={`flex items-center gap-2.5 min-h-11 ${linkFocus}`}>
          <BrandLogo />
          <span className="font-mono text-sm">{p.home}</span>
        </Link>
        <div className="flex items-center gap-3">
          <BackLink look="nav" />
          <LanguageSwitch />
        </div>
      </nav>

      <main className="max-w-3xl mx-auto px-6 py-10 print:py-0">
        {state.status === 'loading' && (
          <>
            <h1 className="sr-only">{p.kicker}</h1>
            <p role="status" className="text-sm text-[var(--github-text-secondary)]">
              {p.loading}
            </p>
          </>
        )}

        {(state.status === 'not-found' || state.status === 'error') && (
          <Card variant="tl-surface" className="px-6 py-8 gap-2 text-center items-center">
            <h1 className="text-lg font-semibold">{state.status === 'not-found' ? p.notFoundTitle : p.errorTitle}</h1>
            <p className="text-sm text-[var(--github-text-secondary)] max-w-md">
              {state.status === 'not-found' ? p.notFound : p.error}
            </p>
          </Card>
        )}

        {state.status === 'ready' && (
          <CertificateBody certificate={state.certificate} locale={locale} />
        )}
      </main>
    </div>
  );
}

function CertificateBody({
  certificate,
  locale,
}: {
  certificate: Certificate;
  locale: Locale;
}) {
  const t = CERTIFICATES_COPY[locale];
  const p = t.page;
  const modules = groupCertificateLessons(certificate.lessons, curriculum, (mod, lessonId) => {
    const lesson = mod.lessons.find((l) => l.id === lessonId);
    return lesson ? lessonTitle(mod.id, lesson, locale) : lessonId;
  });
  const paths = careerPathsIn(locale);
  const levels = COMPETENCIES_COPY[locale].levels;
  const issued = certificateDate(certificate.issuedAt, t.dateLocale, true);
  const section = 'text-sm font-semibold mb-1 print:text-black';
  const muted = 'text-sm text-[var(--github-text-secondary)] leading-relaxed print:text-neutral-700';

  return (
    <article className="space-y-8">
      <header className="space-y-3">
        <p className="flex items-center gap-2 text-sm font-mono text-emerald-400 print:text-emerald-700">
          <ShieldCheck size={16} aria-hidden="true" />
          {p.kicker}
        </p>
        <h1 className="text-2xl sm:text-3xl font-semibold break-words">{certificate.holderName}</h1>
        <p className="text-base leading-relaxed">{p.statement(certificate.holderName, certificate.lessonCount, certificate.exams.length)}</p>
        <p className={muted}>{p.issued(issued)}</p>
        <Button type="button" variant="emerald-soft" className="min-h-11 gap-2 print:hidden" onClick={() => window.print()}>
          <Printer size={14} aria-hidden="true" />
          {p.print}
        </Button>
      </header>

      {certificate.exams.length > 0 && (
        <section aria-labelledby="certificate-levels">
          <h2 id="certificate-levels" className="text-lg font-semibold mb-3">
            {p.levelsHeading}
          </h2>
          <ul className="space-y-3">
            {certificate.exams.map((e) => {
              const entry = EXAM_INDEX.find((x) => x.id === e.exam)!;
              const path = paths.find((x) => x.slug === entry.pathSlug);
              return (
                <li key={e.exam}>
                  <Card variant="tl-surface" className="px-5 py-4 gap-1 print:border-neutral-300 print:bg-white print:shadow-none break-inside-avoid">
                    <h3 className="text-base font-medium break-words">{path ? path.title : p.everyPath}</h3>
                    <p className="text-sm">{p.level(COMPETENCY_LEVELS.indexOf(entry.level) + 1, levels[entry.level])}</p>
                    <p className="text-xs text-[var(--github-text-secondary)] print:text-neutral-700">
                      {[e.on && p.passedOn(certificateDate(e.on, t.dateLocale, true)), e.env ? t.envs[e.env] : p.unknownEnv].filter(Boolean).join(' · ')}
                    </p>
                  </Card>
                </li>
              );
            })}
          </ul>
        </section>
      )}

      {modules.length > 0 && <section aria-labelledby="certificate-modules">
        <h2 id="certificate-modules" className="text-lg font-semibold mb-3">
          {p.modulesHeading}
        </h2>
        <ul className="space-y-3">
          {modules.map((m) => (
            <li key={m.moduleId}>
              <Card variant="tl-surface" className="px-5 py-4 gap-2 print:border-neutral-300 print:bg-white print:shadow-none break-inside-avoid">
                <div className="flex flex-wrap items-baseline justify-between gap-2">
                  <h3 className="text-base font-medium break-words">{moduleTitle(m.module, locale)}</h3>
                  <span className="font-mono text-xs text-[var(--github-text-secondary)] print:text-neutral-700">
                    {p.moduleCount(m.lessons.length, m.total)}
                  </span>
                </div>
                <ul className="text-sm space-y-1">
                  {m.lessons.map((l) => (
                    <li key={l.lessonId} className="flex flex-wrap gap-x-2">
                      <span className="break-words">{l.title}</span>
                      <span className="text-xs text-[var(--github-text-secondary)] print:text-neutral-700">
                        ({l.env ? t.envs[l.env] : p.unknownEnv})
                      </span>
                    </li>
                  ))}
                </ul>
              </Card>
            </li>
          ))}
        </ul>
      </section>}

      <section className="space-y-4 break-inside-avoid">
        <div>
          <h2 className={section}>{p.proofHeading}</h2>
          <p className={muted}>{p.proof}</p>
          {certificate.exams.length > 0 && <p className={`mt-2 ${muted}`}>{p.levelProof}</p>}
        </div>
        <div>
          <h2 className={section}>{p.limitHeading}</h2>
          <p className={muted}>{p.limit}</p>
        </div>
        <div>
          <h2 className={section}>{p.checkHeading}</h2>
          <p className={muted}>{p.check}</p>
          <p className="mt-1 font-mono text-xs break-all">
            {typeof window !== 'undefined' ? `${window.location.origin}${window.location.pathname}` : ''}
          </p>
        </div>
      </section>
    </article>
  );
}
