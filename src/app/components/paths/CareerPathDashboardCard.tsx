import { Link } from 'react-router';
import { ArrowRight, Compass } from 'lucide-react';
import { curriculum } from '../../data/curriculum';
import { useProgress } from '../../context/ProgressContext';
import { keyLessons, nextKeyLesson, useCareerPath } from '../../lib/careerPathChoice';
import { Card } from '../ui/card';
import { Progress } from '../ui/progress';
import { APP_COPY } from '@/app/i18n/app';
import { localizeCareerPath } from '@/app/i18n/careerPaths';
import { lessonTitle } from '@/app/i18n/curriculum';
import { useLocale } from '@/app/i18n/locale';
import { useLocalizePath } from '@/app/i18n/useAppLanguage';

const linkClass =
  'inline-flex items-center gap-1 min-h-11 text-sm text-emerald-400 hover:text-emerald-300 rounded-sm focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-emerald-500/60';

/**
 * On the dashboard: the followed path with its key lessons done and the next
 * one, or a single link to choose a path. Progress comes from ProgressContext,
 * read only.
 */
export function CareerPathDashboardCard() {
  const followed = useCareerPath();
  const locale = useLocale();
  const copy = APP_COPY[locale];
  const t = copy.pathCard;
  const to = useLocalizePath();
  const path = followed && localizeCareerPath(followed, locale);
  const { isLessonCompleted, isModuleUnlocked } = useProgress();

  if (!path) {
    return (
      <p className="mb-8 text-sm text-[var(--github-text-secondary)]">
        <Compass size={14} className="inline text-emerald-400 mr-1.5 -mt-0.5" aria-hidden="true" />
        {t.aiming}{' '}
        <Link to={to('/parcours')} className="text-emerald-400 hover:text-emerald-300 underline underline-offset-2 rounded-sm focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-emerald-500/60">
          {t.choose}
        </Link>
        {t.chooseWhy}
      </p>
    );
  }

  const all = keyLessons(path);
  const done = all.filter((k) => isLessonCompleted(k.moduleId, k.lessonId)).length;
  const next = nextKeyLesson(path, isLessonCompleted);
  const nextMod = next && curriculum.find((m) => m.id === next.moduleId);
  const nextLesson = nextMod?.lessons.find((l) => l.id === next?.lessonId);

  return (
    <Card variant="tl-surface" className="mb-8 p-4">
      <div className="flex items-start gap-2 mb-2">
        <Compass size={16} className="text-emerald-400 shrink-0 mt-1.5" aria-hidden="true" />
        <h2 className="text-[var(--github-text-primary)]">
          {t.yourPath}{' '}
          <Link to={to(`/parcours/${path.slug}`)} className="hover:underline underline-offset-2 rounded-sm focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-emerald-500/60">
            {path.title}
          </Link>
        </h2>
      </div>
      <Progress
        value={all.length > 0 ? Math.round((done / all.length) * 100) : 0}
        aria-label={t.progressAria(done, all.length)}
        variant="tl"
        className="h-1.5 mb-1"
      />
      <p className="text-xs text-[var(--github-text-secondary)] mb-1">
        {t.core(done, all.length)}
      </p>
      <p className="text-xs text-[var(--github-text-secondary)] mb-1">
        {t.levels}
      </p>
      {nextMod && nextLesson ? (
        <Link to={to(`/app/learn/${nextMod.id}/${nextLesson.id}`)} className={linkClass}>
          <span>
            {copy.lesson.nextKeyLesson} {lessonTitle(nextMod.id, nextLesson, locale)}
            {!isModuleUnlocked(nextMod.id) && copy.lesson.previewOnly}
          </span>
          <ArrowRight size={12} className="shrink-0" aria-hidden="true" />
        </Link>
      ) : (
        <p className="text-sm text-emerald-400">{t.coreDone}</p>
      )}
    </Card>
  );
}
