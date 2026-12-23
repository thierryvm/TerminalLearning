/**
 * Which épreuves exist, without their scenarios: the career path pages and
 * the dashboard read this list, only the épreuve page loads the rest
 * (registry.ts). Kept in step with it by src/test/exams.test.ts.
 */
import { COMPETENCY_LEVELS, type CompetencyLevel } from '../competencies';

export interface ExamEntry {
  id: string;
  /** null: shared by every path. */
  pathSlug: string | null;
  level: CompetencyLevel;
  /** Competencies its tasks check. */
  competencies: readonly string[];
}

const level2 = (pathSlug: string, competencies: string[]): ExamEntry => ({ id: `${pathSlug}-n2`, pathSlug, level: 'operationnel', competencies });

export const EXAM_INDEX: readonly ExamEntry[] = [
  {
    id: 'fondations', pathSlug: null, level: 'fondations',
    competencies: ['gerer-ses-fichiers', 'se-reperer', 'rediriger-enchainer', 'lire-et-chercher', 'variables-environnement'],
  },
  level2('data', ['explorer-un-gros-fichier', 'filtrer-des-lignes', 'extraire-des-colonnes', 'trier-compter-frequences', 'comparer-deux-exports', 'archiver-un-jeu']),
  level2('support-informatique', [
    'retrouver-un-fichier-egare', 'copier-avant-d-agir', 'lire-une-configuration', 'joindre-un-diagnostic', 'lire-un-inventaire',
    'trouver-ce-qui-ralentit', 'faire-de-la-place', 'tester-une-connexion',
  ]),
  level2('creatifs-bureautique', [
    'ranger-par-type', 'supprimer-sans-regret', 'dresser-une-liste', 'retrouver-une-version', 'dupliquer-un-projet',
    'tirer-un-total-d-un-export', 'livrer-une-archive',
  ]),
  level2('enseignants-etudiants', [
    'expliquer-l-arborescence', 'expliquer-les-droits', 'expliquer-un-processus', 'assembler-de-petites-commandes',
    'passer-d-un-systeme-a-l-autre', 'aborder-un-terminal',
  ]),
];

/** Every competency an exam checks today. */
export const EXAMINED: ReadonlySet<string> = new Set(EXAM_INDEX.flatMap((e) => e.competencies));

/** The exam that validates a level of a path, or undefined while it is in preparation. */
export const examFor = (pathSlug: string, level: CompetencyLevel): ExamEntry | undefined =>
  EXAM_INDEX.find((e) => e.level === level && (e.pathSlug === null || e.pathSlug === pathSlug));

/** How many levels of a path the exams recorded by the server validate. */
export function levelsPassed(pathSlug: string, passed: ReadonlySet<string>): number {
  return COMPETENCY_LEVELS.filter((level) => passed.has(examFor(pathSlug, level)?.id ?? '')).length;
}
