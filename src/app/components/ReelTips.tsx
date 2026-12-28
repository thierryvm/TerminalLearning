/**
 * The page behind the link of the Instagram account (/reels, /en/reels): a
 * first command to type, the comic (announced there too), then each tip of the
 * reels with its lesson.
 */
import { useEffect } from 'react';
import { Link } from 'react-router';
import { ArrowRight } from 'lucide-react';
import { curriculumOutline as curriculum } from '../data/curriculumOutline';
import { FIRST_COMMAND, REEL_GROUPS, reelTipPath, type ReelTip } from '../data/reelTips';
import { usePageSEO } from '../hooks/useLessonSEO';
import { COMIC_COPY } from '../i18n/comic';
import { lessonTitle } from '../i18n/curriculum';
import { useLocale } from '../i18n/locale';
import { localizePath } from '../i18n/paths';
import { REELS_COPY, REELS_PATH, reelsSeo } from '../i18n/reels';
import { useAlternates } from '../i18n/useAlternates';
import { rememberReels } from '@/lib/signUpSource';
import { ComicStoryLink } from './comic/ComicDoors';
import { PathsHero, PathsShell } from './paths/CareerPathPage';
import { Button } from './ui/button';

function TipCard({ tip }: { tip: ReelTip }) {
  const locale = useLocale();
  const t = REELS_COPY[locale];
  const { need, effect } = t.tips[tip.id];
  const lesson = curriculum.find((m) => m.id === tip.moduleId)?.lessons.find((l) => l.id === tip.lessonId);
  return (
    <li className="min-w-0">
      <Link
        to={localizePath(reelTipPath(tip), locale)}
        className="tl-card tl-card-link flex h-full flex-col rounded-2xl p-5 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-emerald-500/60 focus-visible:ring-offset-2 focus-visible:ring-offset-[var(--github-bg)]"
      >
        <h4 className="tl-display text-lg font-semibold mb-3">{need}</h4>
        <code className="block whitespace-pre-wrap break-words rounded-md border border-[var(--github-border-primary)] bg-[var(--github-bg)] px-3 py-2 font-mono text-sm text-emerald-300">
          {tip.command}
        </code>
        <p className="mt-3 mb-4 text-sm leading-relaxed text-[var(--github-text-secondary)]">{effect}</p>
        {lesson && (
          <p className="mt-auto flex items-start justify-between gap-3 text-sm font-medium text-emerald-400">
            <span className="min-w-0">{t.lesson} {lessonTitle(tip.moduleId, lesson, locale)}</span>
            <ArrowRight size={16} className="mt-0.5 shrink-0" aria-hidden="true" />
          </p>
        )}
      </Link>
    </li>
  );
}

/** The page body, without SEO hooks: also rendered at build time (scripts/prerender-entry.tsx). */
export function ReelTipsContent() {
  const locale = useLocale();
  const t = REELS_COPY[locale];
  return (
    <PathsShell navAria={t.navAria}>
      <PathsHero eyebrow={t.eyebrow} title={t.title}>
        <p className="text-[var(--github-text-primary)] leading-relaxed max-w-2xl mb-6">{t.intro}</p>
        <Button asChild variant="emerald" size="cta-hero" className="w-full sm:w-auto focus-visible:ring-emerald-500/60 focus-visible:ring-2 focus-visible:ring-offset-2 focus-visible:ring-offset-[var(--github-bg)]">
          <Link to={localizePath(`/app/learn/${FIRST_COMMAND.moduleId}/${FIRST_COMMAND.lessonId}`, locale)}>
            {t.start}
            <ArrowRight size={18} aria-hidden="true" />
          </Link>
        </Button>
        <p className="mt-3 text-sm text-[var(--github-text-secondary)]">{t.startNote}</p>
      </PathsHero>

      <ComicStoryLink title={COMIC_COPY[locale].title} />

      <section aria-labelledby="tips-title">
        <h2 id="tips-title" className="tl-display text-2xl font-semibold mb-1">{t.tipsTitle}</h2>
        <p className="text-[var(--github-text-secondary)] text-sm leading-relaxed mb-8 max-w-2xl">{t.tipsIntro}</p>
        {REEL_GROUPS.map((group) => (
          <div key={group.id} className="mb-10">
            <h3 className="mb-4 font-mono text-xs uppercase tracking-widest text-emerald-400">{t.groups[group.id]}</h3>
            <ul className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              {group.tips.map((tip) => <TipCard key={tip.id} tip={tip} />)}
            </ul>
          </div>
        ))}
      </section>

      <Button asChild variant="emerald-soft" size="tl-nav-cta">
        <Link to={localizePath('/app', locale)}>{t.all}</Link>
      </Button>
    </PathsShell>
  );
}

export function ReelTips() {
  usePageSEO(reelsSeo(useLocale()));
  useAlternates(REELS_PATH);
  useEffect(rememberReels, []);
  return <ReelTipsContent />;
}
