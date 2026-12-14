import { Link, useParams } from 'react-router';
import { ArrowLeft, ArrowRight, BookOpen, Check, Compass, ExternalLink, Hourglass, Terminal, Target } from 'lucide-react';
import { curriculum } from '../../data/curriculum';
import { findCareerPath, type CareerPath } from '../../data/careerPaths';
import { MODULE_ICONS } from '../../data/landingContent';
import { usePageSEO } from '../../hooks/useLessonSEO';
import { setCareerPath, useCareerPath } from '../../lib/careerPathChoice';
import { useLocale } from '../../i18n/locale';
import { localizePath } from '../../i18n/paths';
import { PATHS_COPY, careerPathSeo, careerPathsIn, localizeCareerPath, pathsIndexSeo } from '../../i18n/careerPaths';
import { lessonTitle, moduleTitle } from '../../i18n/curriculum';
import { useAlternates } from '../../i18n/useAlternates';
import { LanguageSwitch } from '../../i18n/LanguageSwitch';
import { Badge } from '../ui/badge';
import { Button } from '../ui/button';
import { Card } from '../ui/card';
import { NotFound } from '../NotFound';
import { CompetencyFramework } from './CompetencyFramework';

const linkFocus =
  'rounded-sm focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-emerald-500/60 focus-visible:ring-offset-2 focus-visible:ring-offset-[var(--github-bg)]';

/** Header shared by the index and each path, with a crawlable link back. */
function PathsShell({ back, backLabel, children }: { back: string; backLabel: string; children: React.ReactNode }) {
  const locale = useLocale();
  const t = PATHS_COPY[locale];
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
            to={localizePath(back, locale)}
            className={`inline-flex items-center gap-2 min-h-11 text-sm text-[var(--github-text-secondary)] hover:text-[var(--github-text-primary)] ${linkFocus}`}
          >
            <ArrowLeft size={14} aria-hidden="true" />
            {backLabel}
          </Link>
          <LanguageSwitch />
        </div>
      </nav>
      <main className="max-w-4xl mx-auto px-6 py-10">{children}</main>
    </div>
  );
}

/** The list of paths, without hooks: also rendered at build time (scripts/prerender-entry.tsx). */
export function CareerPathIndexContent() {
  const locale = useLocale();
  const t = PATHS_COPY[locale];
  // Prerendered HTML has no followed path (server snapshot); the badge appears after hydration.
  const followed = useCareerPath();
  return (
    <PathsShell back="/" backLabel={t.home}>
      <div className="flex items-center gap-3 mb-3">
        <div className="p-2 rounded-lg bg-emerald-500/10 border border-emerald-500/20">
          <Compass size={20} className="text-emerald-400" aria-hidden="true" />
        </div>
        <h1 className="text-2xl font-bold text-[var(--github-text-primary)]">{t.indexTitle}</h1>
      </div>
      <p className="text-[var(--github-text-secondary)] leading-relaxed mb-8 max-w-2xl">
        {t.indexIntro}
      </p>

      <ul className="grid grid-cols-1 sm:grid-cols-2 gap-4">
        {careerPathsIn(locale).map((path) => (
          <li key={path.slug}>
            <Link
              to={localizePath(`/parcours/${path.slug}`, locale)}
              className="group block h-full rounded-xl focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-emerald-500/60 focus-visible:ring-offset-2 focus-visible:ring-offset-[var(--github-bg)]"
            >
              <Card
                variant="tl-surface"
                className={`h-full p-5 transition-colors group-hover:border-emerald-500/40 ${followed?.slug === path.slug ? 'border-emerald-500/50' : ''}`}
              >
                {followed?.slug === path.slug && (
                  <Badge variant="pill-emerald" className="mb-2">
                    <Check size={12} aria-hidden="true" />
                    {t.yourPath}
                  </Badge>
                )}
                <h2 className="text-[var(--github-text-primary)] font-semibold mb-1">{path.title}</h2>
                <p className="text-[var(--github-text-secondary)] text-sm leading-relaxed mb-3">{path.audience}</p>
                <span className="inline-flex items-center gap-1.5 text-emerald-400 text-sm">
                  {t.seePath(path.steps.length)}
                  <ArrowRight size={14} aria-hidden="true" />
                </span>
              </Card>
            </Link>
          </li>
        ))}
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
      <div className="flex flex-wrap items-center gap-x-3 gap-y-1 mb-10">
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
    <div className="flex flex-wrap items-center gap-x-3 gap-y-1 mb-10">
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

/** One path, without page hooks: also rendered at build time (scripts/prerender-entry.tsx). */
export function CareerPathContent({ path: source }: { path: CareerPath }) {
  const locale = useLocale();
  const t = PATHS_COPY[locale];
  const path = localizeCareerPath(source, locale);
  return (
    <PathsShell back="/parcours" backLabel={t.allPaths}>
      <p className="text-emerald-400 text-sm font-mono mb-2">{t.eyebrow}</p>
      <h1 className="text-2xl font-bold text-[var(--github-text-primary)] mb-2">{path.title}</h1>
      <p className="text-[var(--github-text-secondary)] mb-4">{path.audience}</p>
      <p className="text-[var(--github-text-primary)] leading-relaxed mb-6 max-w-2xl">{path.intro}</p>
      <FollowPathButton path={path} />

      <section aria-labelledby="etapes-title" className="mb-12">
        <h2 id="etapes-title" className="text-xl font-bold text-[var(--github-text-primary)] mb-1">
          {t.stepsTitle}
        </h2>
        <p className="text-[var(--github-text-secondary)] text-sm mb-6">
          {t.stepsIntro}
        </p>
        <ol className="space-y-4">
          {path.steps.map((step, i) => {
            const mod = curriculum.find((m) => m.id === step.moduleId);
            if (!mod) return null;
            const Icon = MODULE_ICONS[mod.iconName] ?? BookOpen;
            return (
              <li key={step.moduleId}>
                <Card variant="tl-surface" className="p-5">
                  <div className="flex items-start gap-3">
                    <div className="p-2 rounded-lg bg-[var(--github-bg)]/80 border border-[var(--github-border-primary)] shrink-0">
                      <Icon size={16} style={{ color: mod.color }} aria-hidden="true" />
                    </div>
                    <div className="min-w-0">
                      <h3 className="text-[var(--github-text-primary)] font-semibold">
                        <span className="text-[var(--github-text-secondary)] font-mono text-sm mr-2" aria-hidden="true">{i + 1}.</span>
                        {moduleTitle(mod, locale)}
                      </h3>
                      <p className="text-[var(--github-text-secondary)] text-sm leading-relaxed mt-1 mb-3">{step.why}</p>
                      <ul className="space-y-1">
                        {step.lessons.map((lessonId) => {
                          const lesson = mod.lessons.find((l) => l.id === lessonId);
                          if (!lesson) return null;
                          return (
                            <li key={lessonId}>
                              <Link
                                to={localizePath(`/app/learn/${mod.id}/${lesson.id}`, locale)}
                                className={`inline-flex items-center gap-1.5 min-h-11 text-sm text-emerald-400 hover:text-emerald-300 underline-offset-2 hover:underline ${linkFocus}`}
                              >
                                <ArrowRight size={12} className="shrink-0" aria-hidden="true" />
                                <span>{lessonTitle(mod.id, lesson, locale)}</span>
                              </Link>
                            </li>
                          );
                        })}
                      </ul>
                    </div>
                  </div>
                </Card>
              </li>
            );
          })}
        </ol>
      </section>

      <CompetencyFramework pathSlug={path.slug} locale={locale} />

      <section aria-labelledby="bientot-title" className="mb-12">
        <h2 id="bientot-title" className="text-xl font-bold text-[var(--github-text-primary)] mb-4">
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
        <Card variant="tl-surface" className="p-5">
          <div className="flex items-start gap-3">
            <Target size={18} className="text-amber-400 shrink-0 mt-0.5" aria-hidden="true" />
            <div>
              <h3 className="text-[var(--github-text-primary)] font-semibold">{t.mission(path.mission.title)}</h3>
              <p className="text-[var(--github-text-secondary)] text-sm leading-relaxed mt-1">
                {path.mission.pitch} {t.missionNote}
              </p>
            </div>
          </div>
        </Card>
      </section>

      <section aria-labelledby="ensuite-title">
        <h2 id="ensuite-title" className="text-xl font-bold text-[var(--github-text-primary)] mb-1">{t.nextTitle}</h2>
        <p className="text-[var(--github-text-secondary)] text-sm mb-4">
          {t.nextIntro}
        </p>
        <ul className="space-y-3">
          {path.next.map((res) => (
            <li key={res.url}>
              <a
                href={res.url}
                target="_blank"
                rel="noopener noreferrer"
                className={`inline-flex items-center gap-1.5 min-h-11 text-emerald-400 hover:text-emerald-300 font-medium ${linkFocus}`}
              >
                {res.label}
                <ExternalLink size={12} aria-hidden="true" />
                <span className="sr-only">{t.newTab}</span>
              </a>
              <p className="text-[var(--github-text-secondary)] text-sm">{res.note}</p>
            </li>
          ))}
        </ul>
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
