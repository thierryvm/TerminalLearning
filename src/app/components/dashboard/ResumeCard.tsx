import type { CSSProperties } from 'react';
import { ChevronRight, Terminal } from 'lucide-react';
import { Button } from '../ui/button';
import { curriculumOutline as curriculum } from '../../data/curriculumOutline';
import { useEnvironment } from '../../context/EnvironmentContext';
import { ENV_GLOW } from '../landing/envGlow';
import { APP_COPY } from '../../i18n/app';
import { useLocale } from '../../i18n/locale';
import { lessonTitle, moduleTitle } from '../../i18n/curriculum';

type Target = { moduleId: string; lessonId: string } | null;

type GlowStyle = CSSProperties & { '--env-glow'?: string };

const RING = 2 * Math.PI * 42; // circumference of the r=42 progress ring
const TOTAL_LESSONS = curriculum.reduce((n, m) => n + m.lessons.length, 0);

/**
 * The first thing on the dashboard (audit UX, 19/12/2026): where the learner
 * picks up, named, with one button, and the overall progress as a ring. It
 * replaces a progress bar, three flat counters and a lone button that said
 * « Continuer » without saying what came next.
 */
export function ResumeCard({ next, totalCompleted, onContinue }: {
  /** First lesson not done in an open module, or null when all are done. */
  next: Target;
  totalCompleted: number;
  onContinue: () => void;
}) {
  const locale = useLocale();
  const t = APP_COPY[locale].dashboard;
  const { selectedEnv } = useEnvironment();
  // No open lesson left but the course is not done: the button goes to the
  // first lesson, so the card names that one (same rule as handleContinue).
  const target = next ?? { moduleId: curriculum[0].id, lessonId: curriculum[0].lessons[0].id };
  const mod = curriculum.find((m) => m.id === target.moduleId);
  const lesson = mod?.lessons.find((l) => l.id === target.lessonId);
  // Counted from the static curriculum: the context's own total stays 0 until
  // a lazy bundle loads, which would flash « 0% » and « 12/0 leçons ».
  const totalLessons = TOTAL_LESSONS;
  const overallProgress = Math.min(100, Math.round((totalCompleted / totalLessons) * 100));
  const allDone = totalCompleted >= totalLessons;
  const eyebrow = allDone ? t.allDone : totalCompleted === 0 ? t.firstLesson : t.nextLesson;
  const cta = totalCompleted === 0 ? t.start : allDone ? t.review : t.resume;
  const style: GlowStyle = { '--env-glow': ENV_GLOW[selectedEnv] };

  return (
    <section aria-labelledby="tl-resume-title" className="tl-resume tl-card rounded-2xl p-5 lg:p-6 mb-8" style={style}>
      <div className="flex flex-col-reverse gap-6 sm:flex-row sm:items-center sm:justify-between">
        <div className="min-w-0">
          <p className="text-xs font-mono uppercase tracking-widest text-emerald-400">{eyebrow}</p>
          {mod && lesson && !allDone ? (
            <>
              <p className="mt-3 flex items-center gap-2 text-sm text-[var(--github-text-secondary)]">
                <span aria-hidden="true" className="size-1.5 rounded-full" style={{ backgroundColor: mod.color }} />
                {moduleTitle(mod, locale)}
              </p>
              <h2 id="tl-resume-title" className="tl-display mt-1 text-xl lg:text-2xl">
                {lessonTitle(mod.id, lesson, locale)}
              </h2>
            </>
          ) : (
            <h2 id="tl-resume-title" className="tl-display mt-3 text-xl lg:text-2xl">{t.allDoneTitle}</h2>
          )}
          <Button
            variant="emerald"
            size="cta-pill"
            onClick={onContinue}
            className="mt-5 w-full sm:w-auto min-h-11"
          >
            <Terminal size={18} aria-hidden="true" />
            <span>{cta}</span>
            <ChevronRight size={16} aria-hidden="true" />
          </Button>
        </div>

        <div className="flex items-center gap-4 sm:flex-col sm:gap-2 shrink-0">
          <div
            role="progressbar"
            aria-label={t.overallAria(overallProgress)}
            aria-valuemin={0}
            aria-valuemax={100}
            aria-valuenow={overallProgress}
            className="relative size-24 sm:size-28"
          >
            <svg viewBox="0 0 100 100" className="size-full -rotate-90" aria-hidden="true">
              <circle cx="50" cy="50" r="42" fill="none" strokeWidth="7" className="stroke-[var(--github-border-secondary)]" />
              <circle
                cx="50"
                cy="50"
                r="42"
                fill="none"
                strokeWidth="7"
                strokeLinecap="round"
                className="tl-resume-ring stroke-emerald-400"
                strokeDasharray={RING}
                strokeDashoffset={RING * (1 - overallProgress / 100)}
              />
            </svg>
            <span className="absolute inset-0 flex items-center justify-center font-mono text-lg text-[var(--github-text-heading)]">
              {overallProgress}%
            </span>
          </div>
          <p className="text-xs text-[var(--github-text-secondary)] font-mono sm:text-center">
            {t.ringLessons(totalCompleted, totalLessons)}
            <br />
            {t.lessonCountModules(curriculum.length)}
          </p>
        </div>
      </div>
    </section>
  );
}
