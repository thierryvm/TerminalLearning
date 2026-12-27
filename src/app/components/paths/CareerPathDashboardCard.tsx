import { Link } from 'react-router';
import { ArrowRight, CheckCircle2, ClipboardCheck, Compass, Lock } from 'lucide-react';
import { curriculumOutline as curriculum } from '../../data/curriculumOutline';
import { useProgress } from '../../context/ProgressContext';
import { keyLessons, nextKeyLesson, useCareerPath } from '../../lib/careerPathChoice';
import { Card } from '../ui/card';
import { Button } from '../ui/button';
import { usePassedExams } from '../../lib/examResults';
import { examFor } from '../../data/exams/examIndex';
import { COMPETENCY_LEVELS, type CompetencyLevel } from '../../data/competencies';
import { APP_COPY } from '@/app/i18n/app';
import { localizeCareerPath } from '@/app/i18n/careerPaths';
import { COMPETENCIES_COPY } from '@/app/i18n/competencies';
import { lessonTitle } from '@/app/i18n/curriculum';
import { useLocale } from '@/app/i18n/locale';
import { useLocalizePath } from '@/app/i18n/useAppLanguage';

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
  const levelNames = COMPETENCIES_COPY[locale];
  const to = useLocalizePath();
  const path = followed && localizeCareerPath(followed, locale);
  const { isLessonCompleted, isModuleUnlocked } = useProgress();
  const { passed, loading } = usePassedExams();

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
  // A level counts only once the server recorded its exam.
  const examOf = (level: CompetencyLevel) => examFor(path.slug, level);
  const levelPassed = (level: CompetencyLevel) => passed.has(examOf(level)?.id ?? '');
  const validated = COMPETENCY_LEVELS.filter(levelPassed).length;
  const nextLevel = COMPETENCY_LEVELS.find((level) => !levelPassed(level));
  const nextExam = nextLevel && examOf(nextLevel);
  const nextNumber = nextLevel ? COMPETENCY_LEVELS.indexOf(nextLevel) + 1 : 0;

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
      {/* The path's own progress: its levels, validated by exams only. The
          module lessons are shown apart, as what to know (Thierry, 19/12/2026:
          lessons done in the modules must not validate the path). */}
      <p className="text-sm text-[var(--github-text-primary)] mb-2">{t.levelsTitle(validated, COMPETENCY_LEVELS.length)}</p>
      <ol className="grid grid-cols-1 sm:grid-cols-3 gap-2 mb-2" aria-label={t.levelsAria(validated, COMPETENCY_LEVELS.length)}>
        {COMPETENCY_LEVELS.map((level, i) => {
          const done = levelPassed(level);
          const open = examOf(level) !== undefined;
          return (
            <li
              key={level}
              className={`min-w-0 rounded-md border px-2 py-1.5 text-xs text-[var(--github-text-secondary)] ${
                done ? 'border-emerald-500/60' : open ? 'border-emerald-500/30' : 'border-dashed border-[var(--github-border-primary)]'
              }`}
            >
              <span className="flex items-start gap-1 text-[var(--github-text-primary)]">
                {done ? (
                  <CheckCircle2 size={11} className="shrink-0 mt-0.5 text-emerald-400" aria-hidden="true" />
                ) : open ? (
                  <ClipboardCheck size={11} className="shrink-0 mt-0.5 text-emerald-400" aria-hidden="true" />
                ) : (
                  <Lock size={11} className="shrink-0 mt-0.5" aria-hidden="true" />
                )}
                <span className="min-w-0">{i + 1}. {levelNames.levels[level]}</span>
              </span>
              <span className={`block mt-0.5${done ? ' text-emerald-400' : ''}`}>
                {done ? t.levelPassed : open ? t.levelOpen : t.levelSoon}
              </span>
            </li>
          );
        })}
      </ol>
      <p className="text-xs text-[var(--github-text-secondary)] mb-3">{t.levelsHow}</p>
      <p className="text-xs text-[var(--github-text-secondary)] mb-1">
        {t.known(done, all.length)}
      </p>
      {nextMod && nextLesson ? (
        <p className="text-xs text-[var(--github-text-secondary)]">
          {copy.lesson.nextKeyLesson} {lessonTitle(nextMod.id, nextLesson, locale)}
          {!isModuleUnlocked(nextMod.id) && copy.lesson.previewOnly}
        </p>
      ) : (
        nextExam && <p className="text-sm text-[var(--github-text-secondary)]">{t.knownDone}</p>
      )}
      {/* The way forward, as a real button (Thierry, 20/12/2026: a newcomer did
          not know where to click to start the path). */}
      <div className="flex flex-wrap items-center gap-2 mt-3">
        {nextMod && nextLesson && (
          <Button asChild variant="emerald-nav">
            <Link to={to(`/app/learn/${nextMod.id}/${nextLesson.id}`)}>
              {t.continuePath}
              <ArrowRight aria-hidden="true" />
            </Link>
          </Button>
        )}
        {!loading && nextExam && (
          <Button asChild variant={nextMod && nextLesson ? 'ghost-gh' : 'emerald-nav'}>
            <Link to={to(`/app/epreuve/${nextExam.id}`)}>
              <ClipboardCheck aria-hidden="true" />
              {t.takeExam(nextNumber)}
            </Link>
          </Button>
        )}
        {!loading && !nextExam && <p className="text-sm text-emerald-400">{nextLevel ? t.nextLevelSoon(nextNumber) : t.allLevels}</p>}
      </div>
    </Card>
  );
}
