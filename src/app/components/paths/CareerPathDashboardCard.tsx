import { Link } from 'react-router';
import { ArrowRight, Compass } from 'lucide-react';
import { curriculum } from '../../data/curriculum';
import { useProgress } from '../../context/ProgressContext';
import { keyLessons, nextKeyLesson, useCareerPath } from '../../lib/careerPathChoice';
import { Card } from '../ui/card';
import { Progress } from '../ui/progress';

const linkClass =
  'inline-flex items-center gap-1 min-h-11 text-sm text-emerald-400 hover:text-emerald-300 rounded-sm focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-emerald-500/60';

/**
 * On the dashboard: the followed path with its key lessons done and the next
 * one, or a single link to choose a path. Progress comes from ProgressContext,
 * read only.
 */
export function CareerPathDashboardCard() {
  const path = useCareerPath();
  const { isLessonCompleted, isModuleUnlocked } = useProgress();

  if (!path) {
    return (
      <p className="mb-8 text-sm text-[var(--github-text-secondary)]">
        <Compass size={14} className="inline text-emerald-400 mr-1.5 -mt-0.5" aria-hidden="true" />
        Tu vises un métier ?{' '}
        <Link to="/parcours" className="text-emerald-400 hover:text-emerald-300 underline underline-offset-2 rounded-sm focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-emerald-500/60">
          Choisis un parcours
        </Link>{' '}
        : il te dit quelles leçons faire en premier.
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
      <div className="flex items-center gap-2 mb-2">
        <Compass size={16} className="text-emerald-400" aria-hidden="true" />
        <h2 className="text-[var(--github-text-primary)]">
          Ton parcours :{' '}
          <Link to={`/parcours/${path.slug}`} className="hover:underline underline-offset-2 rounded-sm focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-emerald-500/60">
            {path.title}
          </Link>
        </h2>
      </div>
      <Progress
        value={all.length > 0 ? Math.round((done / all.length) * 100) : 0}
        aria-label={`Leçons clés terminées : ${done} sur ${all.length}`}
        variant="tl"
        className="h-1.5 mb-1"
      />
      <p className="text-xs text-[var(--github-text-secondary)] mb-1">
        Tronc commun : {done}/{all.length} leçons clés terminées
      </p>
      <p className="text-xs text-[var(--github-text-secondary)] mb-1">
        Niveaux métier validés : 0/3. Ils se valideront par des épreuves sans indice, en préparation.
      </p>
      {nextMod && nextLesson ? (
        <Link to={`/app/learn/${nextMod.id}/${nextLesson.id}`} className={linkClass}>
          <span>
            Prochaine leçon clé : {nextLesson.title}
            {!isModuleUnlocked(nextMod.id) && ' (en aperçu, module pas encore débloqué)'}
          </span>
          <ArrowRight size={12} className="shrink-0" aria-hidden="true" />
        </Link>
      ) : (
        <p className="text-sm text-emerald-400">Tronc commun terminé pour ce parcours. Les épreuves métier arrivent bientôt.</p>
      )}
    </Card>
  );
}
