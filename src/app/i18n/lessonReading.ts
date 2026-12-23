/**
 * The few words of the lesson as plain reading (LessonReading.tsx), the page a
 * crawler receives before the application starts. The lesson itself comes from
 * curriculum.ts (French) and i18n/lessons (English).
 */
import type { Locale } from './locale';

interface LessonReadingCopy {
  exerciseAria: string;
  exerciseHeading: string;
  neighbours: string;
  allModules: string;
  commandPages: string;
  commandPagesAria: string;
}

export const LESSON_READING_COPY: Record<Locale, LessonReadingCopy> = {
  fr: {
    exerciseAria: 'Exercice',
    exerciseHeading: 'Exercice dans le terminal',
    neighbours: 'Leçons voisines',
    allModules: '← Tous les modules',
    commandPages: 'Options et exemples :',
    commandPagesAria: 'Fiches des commandes de la leçon',
  },
  en: {
    exerciseAria: 'Exercise',
    exerciseHeading: 'Exercise in the terminal',
    neighbours: 'Neighbouring lessons',
    allModules: '← All modules',
    commandPages: 'Options and examples:',
    commandPagesAria: 'Pages of the commands in this lesson',
  },
};
