import { Link } from 'react-router';
import { ArrowRight, Compass, Lock, Server } from 'lucide-react';
import { COMPETENCY_LEVELS } from '../../data/competencies';
import { curriculumOutline as curriculum } from '../../data/curriculumOutline';
import { OUTAGE_NAMES, outagesAfter, outagesOpenedBy } from '@/lib/machine/outageLessons';
import { MACHINE_READY } from '@/lib/machine/ready';
import { levelsPassed } from '../../data/exams/examIndex';
import { usePassedExams } from '../../lib/examResults';
import { useProgress } from '../../context/ProgressContext';
import { nextKeyLesson, useCareerPath } from '../../lib/careerPathChoice';
import { APP_COPY } from '@/app/i18n/app';
import { localizeCareerPath } from '@/app/i18n/careerPaths';
import { lessonTitle } from '@/app/i18n/curriculum';
import { useLocale } from '@/app/i18n/locale';
import { useLocalizePath } from '@/app/i18n/useAppLanguage';

const linkClass =
  'inline-flex items-center gap-1 min-h-11 text-emerald-400 hover:text-emerald-300 rounded-sm focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-emerald-500/60';

/**
 * A discreet reminder, in a lesson, of the path the learner follows: why this
 * module matters for the job, and the next key lesson of the path. Shown only
 * when the followed path includes this lesson's module; otherwise nothing.
 */
export function CareerPathLessonNote({ moduleId, lessonId }: { moduleId: string; lessonId: string }) {
  const followed = useCareerPath();
  const locale = useLocale();
  const t = APP_COPY[locale].lesson;
  const to = useLocalizePath();
  const path = followed && localizeCareerPath(followed, locale);
  const { isLessonCompleted, isLessonEarned, isModuleUnlocked } = useProgress();
  const { passed } = usePassedExams();
  if (!path) return null;
  const stepIndex = path.steps.findIndex((s) => s.moduleId === moduleId);
  if (stepIndex === -1) return null;

  const step = path.steps[stepIndex];
  const isKey = step.lessons.includes(lessonId);
  const next = nextKeyLesson(path, isLessonCompleted, { moduleId, lessonId });
  const nextMod = next && curriculum.find((m) => m.id === next.moduleId);
  const nextLesson = nextMod?.lessons.find((l) => l.id === next?.lessonId);

  // Only in a path that teaches them all: the others have no use for a server.
  const outages = MACHINE_READY && path.steps.some((s) => outagesAfter(path.steps, s.moduleId).length > 0)
    ? outagesOpenedBy(moduleId, lessonId, isLessonEarned) : [];

  return (
    <aside
      aria-label={t.pathAria(path.title)}
      className="mb-6 rounded-lg border border-[var(--github-border-primary)] bg-[var(--github-border-secondary)] px-3 py-2 text-sm"
    >
      <p className="flex items-start gap-2 text-[var(--github-text-secondary)] leading-relaxed">
        <Compass size={14} className="text-emerald-400 shrink-0 mt-1" aria-hidden="true" />
        <span>
          <Link to={to(`/parcours/${path.slug}`)} className="text-[var(--github-text-primary)] hover:underline underline-offset-2 rounded-sm focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-emerald-500/60">
            {t.pathLink(path.title)}
          </Link>
          {' · '}{t.pathStep(stepIndex + 1, path.steps.length)}
          {isKey ? t.keyLesson : ''}. {step.why}
        </span>
      </p>
      {/* The lesson's own success is module theory: say so, so it never
          reads as a step validated in the path (Thierry, 20/12/2026). */}
      <p className="flex items-start gap-2 mt-1 text-xs text-[var(--github-text-secondary)] leading-relaxed">
        <Lock size={12} className="shrink-0 mt-0.5" aria-hidden="true" />
        <span>{t.pathNotValidated(levelsPassed(path.slug, passed), COMPETENCY_LEVELS.length)}</span>
      </p>
      {outages.map((id) => (
        <Link key={id} to={to(`/app/machine#panne-${id}`)} className={`${linkClass} ml-6`}>
          <Server size={14} className="shrink-0" aria-hidden="true" />
          <span>{t.repair} {OUTAGE_NAMES[id][locale]}</span>
          <ArrowRight size={12} className="shrink-0" aria-hidden="true" />
        </Link>
      ))}
      {nextMod && nextLesson && (
        <Link to={to(`/app/learn/${nextMod.id}/${nextLesson.id}`)} className={`${linkClass} ml-6`}>
          <span>
            {t.nextKeyLesson} {lessonTitle(nextMod.id, nextLesson, locale)}
            {!isModuleUnlocked(nextMod.id) && t.previewOnly}
          </span>
          <ArrowRight size={12} className="shrink-0" aria-hidden="true" />
        </Link>
      )}
    </aside>
  );
}
