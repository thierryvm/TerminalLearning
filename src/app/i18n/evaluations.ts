/**
 * The student's « Mes évaluations » on the profile (Espace enseignement,
 * phase 3, brique 3 bis), in each language. The teacher's words live in
 * teacher.ts (`evaluation`).
 */
import type { EvaluationLevel } from '@/lib/teacher/evaluations';
import type { Locale } from './locale';

export interface MyEvaluationsCopy {
  heading: string;
  intro: string;
  loadError: string;
  levels: Record<EvaluationLevel, string>;
  updated: (date: string) => string;
  dateLocale: string;
}

export const MY_EVALUATIONS_COPY: Record<Locale, MyEvaluationsCopy> = {
  fr: {
    heading: 'Mes évaluations',
    intro: 'Ce que ton enseignant pense de ton travail dans sa classe.',
    loadError: 'Tes évaluations n’ont pas pu être chargées. Recharge la page.',
    levels: { acquired: 'Acquis', in_progress: 'En cours', not_acquired: 'Non acquis' },
    updated: (date) => `Mise à jour le ${date}`,
    dateLocale: 'fr-FR',
  },
  en: {
    heading: 'My assessments',
    intro: 'What your teacher thinks of your work in their class.',
    loadError: 'Your assessments could not be loaded. Reload the page.',
    levels: { acquired: 'Achieved', in_progress: 'In progress', not_acquired: 'Not achieved' },
    updated: (date) => `Updated on ${date}`,
    dateLocale: 'en-GB',
  },
};
