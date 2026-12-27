import { Fragment, type CSSProperties } from 'react';
import { Link, useParams } from 'react-router';
import {
  ArrowRight, BookOpen, Check, Compass, ExternalLink, Hourglass, Scale, Server, Target,
} from 'lucide-react';
import { BackLink } from '../BackLink';
import { BrandLogo } from '../BrandLogo';
import { curriculumOutline as curriculum } from '../../data/curriculumOutline';
import { findCareerPath, type CareerPath } from '../../data/careerPaths';
import { examFor } from '../../data/exams/examIndex';
import { MODULE_ICONS } from '../../data/moduleIcons';
import { PATH_ICONS } from '../../data/pathIcons';
import { usePageSEO } from '../../hooks/useLessonSEO';
import { setCareerPath, useCareerPath } from '../../lib/careerPathChoice';
import { useLocale } from '../../i18n/locale';
import { localizePath } from '../../i18n/paths';
import { CLASS_GUIDE_LINK, CLASS_GUIDE_PATH } from '../../i18n/classGuideLink';
import { PATHS_COPY, careerPathSeo, careerPathsIn, localizeCareerPath, pathsIndexSeo } from '../../i18n/careerPaths';
import { lessonTitle, moduleTitle } from '../../i18n/curriculum';
import { useAlternates } from '../../i18n/useAlternates';
import { LanguageSwitch } from '../../i18n/LanguageSwitch';
import { Badge } from '../ui/badge';
import { Button } from '../ui/button';
import { useOptionalEnvironment } from '../../context/EnvironmentContext';
import { ENV_GLOW } from '../landing/envGlow';
import { NotFound } from '../NotFound';
import { OUTAGE_NAMES, outagesAfter } from '@/lib/machine/outageLessons';
import { MACHINE_READY } from '@/lib/machine/ready';
import { CompetencyFramework } from './CompetencyFramework';
import { WhatWhenWhy } from './WhatWhenWhy';

/** The jobs that repair servers or read their logs. */
const MACHINE_PATHS = ['admin-systeme-devops', 'cybersecurite'];

const linkFocus =
  'rounded-sm focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-emerald-500/60 focus-visible:ring-offset-2 focus-visible:ring-offset-[var(--github-bg)]';

type Lit = CSSProperties & { '--env-glow'?: string; '--tl-accent'?: string };

function stepModules(path: CareerPath) {
  return path.steps.flatMap((step) => {
    const mod = curriculum.find((m) => m.id === step.moduleId);
    return mod ? [{ step, mod }] : [];
  });
}

/**
 * Header shared by the index and each path, with the way back. The page
 * takes the colour of the chosen system, like the landing (absent at build time).
 */
export function PathsShell({ navAria, children }: { navAria?: string; children: React.ReactNode }) {
  const locale = useLocale();
  const t = PATHS_COPY[locale];
  const env = useOptionalEnvironment();
  const style: Lit = env ? { '--env-glow': ENV_GLOW[env] } : {};
  return (
    <div lang={locale} className="tl-page min-h-dvh bg-[var(--github-bg)] text-[var(--github-text-primary)]" style={style}>
      <nav
        aria-label={navAria ?? t.navAria}
        className="border-b border-[var(--github-border-primary)]/50 px-6 pb-4 pt-[max(1rem,var(--inset-top))] flex items-center justify-between gap-4 max-w-5xl mx-auto"
      >
        <Link to={localizePath('/', locale)} className={`flex items-center gap-2.5 min-h-11 ${linkFocus}`}>
          <BrandLogo />
          <span className="font-mono text-sm text-[var(--github-text-primary)]">Terminal Learning</span>
        </Link>
        <div className="flex items-center gap-3">
          <BackLink look="nav" />
          <LanguageSwitch />
        </div>
      </nav>
      <main className="max-w-5xl mx-auto px-6 pb-16">{children}</main>
    </div>
  );
}

/** The top of each page: lit from its upper edge, like the sections of the landing. */
export function PathsHero({ eyebrow, title, children }: { eyebrow: string; title: string; children: React.ReactNode }) {
  return (
    <header className="tl-lit -mx-6 px-6 pt-12 pb-10 md:pt-16 mb-4">
      <div className="tl-lit-glow" aria-hidden="true" />
      <p className="font-mono text-xs uppercase tracking-widest text-emerald-400 mb-3">{eyebrow}</p>
      <h1 className="tl-display tl-display-lit text-3xl md:text-4xl font-semibold mb-4">{title}</h1>
      {children}
    </header>
  );
}

/** The list of paths, without hooks: also rendered at build time (scripts/prerender-entry.tsx). */
export function CareerPathIndexContent() {
  const locale = useLocale();
  const t = PATHS_COPY[locale];
  // Prerendered HTML has no followed path (server snapshot); the badge appears after hydration.
  const followed = useCareerPath();
  return (
    <PathsShell>
      <PathsHero eyebrow={t.jobsCount(careerPathsIn(locale).length)} title={t.indexTitle}>
        <p className="text-[var(--github-text-secondary)] leading-relaxed max-w-2xl">{t.indexIntro}</p>
      </PathsHero>

      <ul className="grid grid-cols-1 sm:grid-cols-2 gap-4">
        {careerPathsIn(locale).map((path) => {
          const Icon = PATH_ICONS[path.slug] ?? Compass;
          const mods = stepModules(path);
          const lessons = path.steps.reduce((n, s) => n + s.lessons.length, 0);
          const isFollowed = followed?.slug === path.slug;
          return (
            <li key={path.slug}>
              <Link
                to={localizePath(`/parcours/${path.slug}`, locale)}
                className={`tl-card tl-card-link group flex h-full flex-col rounded-2xl p-5 ${isFollowed ? 'tl-path-followed' : ''} focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-emerald-500/60 focus-visible:ring-offset-2 focus-visible:ring-offset-[var(--github-bg)]`}
              >
                <div className="flex items-start justify-between gap-3 mb-4">
                  <span className="tl-path-icon" aria-hidden="true">
                    <Icon size={20} />
                  </span>
                  {isFollowed && (
                    <Badge variant="pill-emerald">
                      <Check size={12} aria-hidden="true" />
                      {t.yourPath}
                    </Badge>
                  )}
                </div>
                <h2 className="tl-display text-lg font-semibold mb-1">{path.title}</h2>
                <p className="text-[var(--github-text-secondary)] text-sm leading-relaxed mb-5">{path.audience}</p>
                <div className="mt-auto space-y-3">
                  <div className="tl-route-mini" aria-hidden="true">
                    {mods.map(({ mod }, i) => (
                      <span key={mod.id} style={{ '--tl-accent': mod.color } as Lit}>
                        {i + 1}
                      </span>
                    ))}
                  </div>
                  <p className="text-xs leading-relaxed text-[var(--github-text-secondary)]">
                    {mods.length > 0
                      ? t.modulesInOrder(
                          mods.length,
                          moduleTitle(mods[0].mod, locale),
                          moduleTitle(mods[mods.length - 1].mod, locale),
                        )
                      : t.modulesCount(0)}
                  </p>
                  <div className="flex flex-wrap items-center justify-between gap-x-4 gap-y-1 text-sm">
                    <span className="font-mono text-xs text-[var(--github-text-secondary)]">
                      {t.keyLessons(lessons)}
                    </span>
                    <span className="tl-path-open inline-flex items-center gap-1.5 font-medium">
                      {t.open}
                      <ArrowRight size={14} aria-hidden="true" />
                    </span>
                  </div>
                </div>
              </Link>
            </li>
          );
        })}
      </ul>

      <p className="mt-10 text-sm text-[var(--github-text-secondary)] leading-relaxed max-w-2xl">
        {t.indexOutro}
      </p>
    </PathsShell>
  );
}

/**
 * Follow or stop following this path. Before JavaScript runs (prerendered
 * HTML) it shows the "follow" state, the server snapshot of the store.
 */
function FollowPathButton({ path }: { path: CareerPath }) {
  const locale = useLocale();
  const t = PATHS_COPY[locale];
  const followed = useCareerPath();
  const isFollowed = followed?.slug === path.slug;
  if (isFollowed) {
    return (
      <div className="flex flex-wrap items-center gap-x-3 gap-y-1">
        <span role="status" className="inline-flex items-center gap-1.5 text-sm text-emerald-400">
          <Check size={14} aria-hidden="true" />
          {t.following}
        </span>
        <Button type="button" variant="nav-link" size="tl-nav-inline" onClick={() => setCareerPath(null)}>
          {t.unfollow}
        </Button>
      </div>
    );
  }
  return (
    <div className="flex flex-wrap items-center gap-x-3 gap-y-1">
      <Button type="button" variant="emerald-soft" size="tl-nav-cta" onClick={() => setCareerPath(path.slug)}>
        <Compass size={14} aria-hidden="true" />
        {t.follow}
      </Button>
      <span className="text-xs text-[var(--github-text-secondary)]">
        {followed ? t.replaces(localizeCareerPath(followed, locale).title) : t.savedLocally}
      </span>
    </div>
  );
}

/** The one path whose name used to mention teachers: it sends them to their own guide. */
const STUDENT_PATH = 'enseignants-etudiants';

/** One path, without page hooks: also rendered at build time (scripts/prerender-entry.tsx). */
export function CareerPathContent({ path: source }: { path: CareerPath }) {
  const locale = useLocale();
  const t = PATHS_COPY[locale];
  const path = localizeCareerPath(source, locale);
  const finalExam = examFor(path.slug, 'autonome');
  const Icon = PATH_ICONS[path.slug] ?? Compass;
  const mods = stepModules(path);
  const lessons = path.steps.reduce((n, s) => n + s.lessons.length, 0);
  const firstLesson = path.steps[0] && `/app/learn/${path.steps[0].moduleId}/${path.steps[0].lessons[0]}`;
  return (
    <PathsShell>
      <PathsHero eyebrow={t.eyebrow} title={path.title}>
        <p className="text-lg text-[var(--github-text-secondary)] mb-4 max-w-2xl">{path.audience}</p>
        <p className="text-[var(--github-text-primary)] leading-relaxed mb-6 max-w-2xl">{path.intro}</p>
        <p className="flex flex-wrap items-center gap-2 mb-6 text-sm">
          <span className="tl-card inline-flex items-center gap-2 rounded-full px-3 py-1.5">
            <Icon size={14} className="text-emerald-400" aria-hidden="true" />
            {t.modulesCount(mods.length)}
          </span>
          <span className="tl-card inline-flex items-center gap-2 rounded-full px-3 py-1.5">
            <BookOpen size={14} className="text-emerald-400" aria-hidden="true" />
            {t.keyLessons(lessons)}
          </span>
        </p>
        <FollowPathButton path={path} />
      </PathsHero>

      <section aria-labelledby="mode-emploi-title" className="mb-14">
        <h2 id="mode-emploi-title" className="tl-display text-2xl font-semibold mb-6">{t.briefTitle}</h2>
        <div className="tl-card rounded-2xl p-5 max-w-3xl">
          <WhatWhenWhy {...path.brief} locale={locale} />
          {firstLesson && (
            <Button asChild variant="emerald-nav" className="mt-5 min-h-11 whitespace-normal">
              <Link to={localizePath(firstLesson, locale)}>
                {t.startFirst}
                <ArrowRight size={14} aria-hidden="true" />
              </Link>
            </Button>
          )}
        </div>
        {path.slug === STUDENT_PATH && (
          <p className="mt-4 text-sm text-[var(--github-text-secondary)]">
            {t.teachers}{' '}
            <Link
              to={localizePath(CLASS_GUIDE_PATH, locale)}
              className={`inline-flex items-center min-h-11 font-medium text-emerald-400 hover:text-emerald-300 underline underline-offset-2 ${linkFocus}`}
            >
              {CLASS_GUIDE_LINK[locale]}
            </Link>
          </p>
        )}
      </section>

      {path.charter && (
        <section aria-labelledby="charte-title" className="mb-14">
          <div className="tl-card rounded-2xl p-5 border-l-2 border-l-amber-400/70">
            <h2 id="charte-title" className="tl-display flex items-center gap-2 text-xl font-semibold mb-3">
              <Scale size={18} className="text-amber-400 shrink-0" aria-hidden="true" />
              {path.charter.title}
            </h2>
            <ul className="space-y-2 text-sm leading-relaxed text-[var(--github-text-primary)] max-w-3xl">
              {path.charter.points.map((point) => (
                <li key={point} className="flex items-start gap-2">
                  <Check size={14} className="text-amber-400 shrink-0 mt-1" aria-hidden="true" />
                  <span>{point}</span>
                </li>
              ))}
            </ul>
          </div>
        </section>
      )}

      <section aria-labelledby="etapes-title" className="mb-14">
        <h2 id="etapes-title" className="tl-display text-2xl font-semibold mb-1">
          {t.stepsTitle}
        </h2>
        <p className="text-[var(--github-text-secondary)] text-sm mb-6 max-w-2xl">
          {t.stepsIntro}
        </p>
        <ol>
          {mods.map(({ step, mod }, i) => {
            const ModIcon = MODULE_ICONS[mod.iconName] ?? BookOpen;
            const outages = MACHINE_READY ? outagesAfter(path.steps, step.moduleId) : [];
            return (
              <Fragment key={step.moduleId}>
              <li className="tl-route-step" style={{ '--tl-accent': mod.color } as Lit}>
                <span className="tl-route-node" aria-hidden="true">{i + 1}</span>
                <div className="tl-card tl-route-card rounded-2xl p-5 min-w-0">
                  <h3 className="tl-display flex items-center gap-2 text-lg font-semibold">
                    <ModIcon size={18} style={{ color: mod.color }} className="shrink-0" aria-hidden="true" />
                    {moduleTitle(mod, locale)}
                  </h3>
                  <p className="text-[var(--github-text-secondary)] text-sm leading-relaxed mt-1 mb-4">{step.why}</p>
                  <ul className="flex flex-wrap gap-2" aria-label={t.stepLessons}>
                    {step.lessons.map((lessonId) => {
                      const lesson = mod.lessons.find((l) => l.id === lessonId);
                      if (!lesson) return null;
                      return (
                        <li key={lessonId} className="max-w-full">
                          <Link
                            to={localizePath(`/app/learn/${mod.id}/${lesson.id}`, locale)}
                            className={`tl-lesson-chip inline-flex max-w-full items-center gap-2 min-h-11 rounded-xl px-3 text-sm ${linkFocus}`}
                          >
                            <ArrowRight size={13} className="shrink-0" aria-hidden="true" />
                            <span className="min-w-0">{lessonTitle(mod.id, lesson, locale)}</span>
                          </Link>
                        </li>
                      );
                    })}
                  </ul>
                </div>
              </li>
              {outages.length > 0 && (
                <li className="tl-route-step">
                  <span className="tl-route-node" aria-hidden="true"><Server size={14} /></span>
                  <div className="tl-card tl-route-card rounded-2xl p-5 min-w-0">
                    <h3 className="tl-display text-lg font-semibold">{t.machineStep}</h3>
                    <p className="text-[var(--github-text-secondary)] text-sm leading-relaxed mt-1 mb-4">{t.machineWhy}</p>
                    <ul className="flex flex-wrap gap-2">
                      {outages.map((id) => (
                        <li key={id} className="max-w-full">
                          <Link
                            to={localizePath(`/app/machine#panne-${id}`, locale)}
                            className={`tl-lesson-chip inline-flex max-w-full items-center gap-2 min-h-11 rounded-xl px-3 text-sm ${linkFocus}`}
                          >
                            <ArrowRight size={13} className="shrink-0" aria-hidden="true" />
                            <span className="min-w-0">{OUTAGE_NAMES[id][locale]}</span>
                          </Link>
                        </li>
                      ))}
                    </ul>
                  </div>
                </li>
              )}
              </Fragment>
            );
          })}
        </ol>
      </section>

      <CompetencyFramework pathSlug={path.slug} locale={locale} />

      {/* The level 3 épreuve is the mission: once it exists, nothing is left to announce. */}
      {(path.upcoming.length > 0 || !finalExam) && (
        <section aria-labelledby="bientot-title" className="mb-14">
          <h2 id="bientot-title" className="tl-display text-2xl font-semibold mb-4">
            {t.soonTitle}
          </h2>
          <ul className="flex flex-wrap gap-2 mb-6">
            {path.upcoming.map((title) => (
              <li key={title}>
                <Badge variant="pill-muted" className="whitespace-normal text-left">
                  <Hourglass size={12} aria-hidden="true" />
                  {title}
                </Badge>
              </li>
            ))}
          </ul>
          {!finalExam && (
            <div className="tl-card rounded-2xl p-5 border-l-2 border-l-amber-400/70">
              <div className="flex items-start gap-3">
                <Target size={18} className="text-amber-400 shrink-0 mt-0.5" aria-hidden="true" />
                <div>
                  <h3 className="tl-display font-semibold">{t.mission(path.mission.title)}</h3>
                  <p className="text-[var(--github-text-secondary)] text-sm leading-relaxed mt-1">
                    {path.mission.pitch} {t.missionNote}
                  </p>
                </div>
              </div>
            </div>
          )}
        </section>
      )}

      <section aria-labelledby="ensuite-title">
        <h2 id="ensuite-title" className="tl-display text-2xl font-semibold mb-1">{t.nextTitle}</h2>
        <p className="text-[var(--github-text-secondary)] text-sm mb-5 max-w-2xl">
          {t.nextIntro}
        </p>
        {MACHINE_READY && MACHINE_PATHS.includes(path.slug) && (
          <Link
            to={localizePath('/app/machine', locale)}
            className="tl-card tl-card-link mb-3 flex flex-col rounded-2xl p-4 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-emerald-500/60 focus-visible:ring-offset-2 focus-visible:ring-offset-[var(--github-bg)]"
          >
            <span className="font-medium text-emerald-400">{t.machine}</span>
            <span className="text-[var(--github-text-secondary)] text-sm mt-1">{t.machineNote}</span>
          </Link>
        )}
        <ul className="grid grid-cols-1 sm:grid-cols-2 gap-3">
          {path.next.map((res) => (
            <li key={res.url}>
              <a
                href={res.url}
                target="_blank"
                rel="noopener noreferrer"
                className="tl-card tl-card-link group flex h-full flex-col rounded-2xl p-4 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-emerald-500/60 focus-visible:ring-offset-2 focus-visible:ring-offset-[var(--github-bg)]"
              >
                <span className="inline-flex items-center gap-1.5 font-medium text-emerald-400">
                  {res.label}
                  <ExternalLink size={12} aria-hidden="true" />
                  <span className="sr-only">{t.newTab}</span>
                </span>
                <span className="text-[var(--github-text-secondary)] text-sm mt-1">{res.note}</span>
              </a>
            </li>
          ))}
        </ul>
        <Button asChild variant="ghost-gh" className="mt-6 min-h-11">
          <Link to={localizePath('/parcours', locale)}>{t.allPaths}</Link>
        </Button>
      </section>
    </PathsShell>
  );
}

export function CareerPathIndex() {
  usePageSEO(pathsIndexSeo(useLocale()));
  useAlternates('/parcours');
  return <CareerPathIndexContent />;
}

export function CareerPathPage() {
  const { pathSlug = '' } = useParams();
  const locale = useLocale();
  const path = findCareerPath(pathSlug);
  // Hooks run unconditionally. An unknown path points its canonical at the
  // index, so a made-up URL never announces itself as a page of the site.
  usePageSEO(path ? careerPathSeo(path, locale) : { ...pathsIndexSeo(locale), title: PATHS_COPY[locale].seo.notFoundTitle });
  useAlternates(path ? `/parcours/${path.slug}` : '/parcours');
  if (!path) return <NotFound />;
  return <CareerPathContent path={path} />;
}
