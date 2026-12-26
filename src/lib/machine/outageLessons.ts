/**
 * What the paths and the lessons need to know about the outages of /app/machine:
 * their name, and the lessons that teach everything a repair asks for. Kept apart
 * from the texts of the page (i18n/machine.ts), which only that page loads.
 */
import type { OutageId } from './outages';

interface LessonRef {
  moduleId: string;
  lessonId: string;
  /** Written after the outage opened: whoever could already open it keeps it, and only gets the advice. */
  addedLater?: true;
}
const lesson = (moduleId: string, lessonId: string): LessonRef => ({ moduleId, lessonId });

export const OUTAGE_NAMES: Record<OutageId, { fr: string; en: string }> = {
  config: { fr: 'Le site ne démarre plus', en: 'The site no longer starts' },
  rights: { fr: 'Accès refusé pour tout le monde', en: 'Access denied for everyone' },
  disk: { fr: 'La sauvegarde a échoué', en: 'The backup failed' },
};

export const OUTAGE_LESSONS: Record<OutageId, LessonRef[]> = {
  config: [lesson('depannage', 'services'), lesson('administrer', 'editeur-nano')],
  rights: [lesson('permissions', 'comprendre-permissions'), lesson('permissions', 'chmod'), { ...lesson('permissions', 'droits-dossiers'), addedLater: true }, lesson('journaux', 'lire-un-journal')],
  disk: [lesson('fichiers', 'espace-disque'), lesson('journaux', 'lire-un-journal'), lesson('depannage', 'services')],
};

const IDS = Object.keys(OUTAGE_LESSONS) as OutageId[];
type IsEarned = (moduleId: string, lessonId: string) => boolean;

/**
 * The lessons still to do before an outage opens. Once done, a lesson counts for good, and an
 * outage opened once never closes: nothing records the opening, but having done all its first
 * lessons proves it. A newcomer still meets the added lesson before: « Journaux », the last
 * step, asks for the whole « Permissions » module.
 */
export const missingLessons = (id: OutageId, isEarned: IsEarned) => {
  const missing = OUTAGE_LESSONS[id].filter((l) => !isEarned(l.moduleId, l.lessonId));
  return missing.every((l) => l.addedLater) ? [] : missing;
};

/** The outages this lesson prepares, all their other lessons being done too. */
export const outagesOpenedBy = (moduleId: string, lessonId: string, isEarned: IsEarned) =>
  IDS.filter((id) => OUTAGE_LESSONS[id].some((l) => l.moduleId === moduleId && l.lessonId === lessonId) && missingLessons(id, isEarned).length === 0);

/** In a path, the outages to repair right after a module: the last one that teaches what they ask. */
export function outagesAfter(steps: readonly { moduleId: string; lessons: readonly string[] }[], moduleId: string): OutageId[] {
  return IDS.filter((id) => {
    const at = OUTAGE_LESSONS[id].map((l) => steps.findIndex((s) => s.moduleId === l.moduleId && s.lessons.includes(l.lessonId)));
    return !at.includes(-1) && steps[Math.max(...at)].moduleId === moduleId;
  });
}
