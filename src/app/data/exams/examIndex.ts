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

const level3 = (pathSlug: string, competencies: string[]): ExamEntry => ({ id: `${pathSlug}-n3`, pathSlug, level: 'autonome', competencies });

/** Never remove or rename an id: the results and the certificates already issued name it. */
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
  level2('developpeur', [
    'versionner-proprement', 'lire-l-historique', 'annuler-sans-perdre', 'proteger-ses-secrets', 'mettre-de-cote', 'brancher-fusionner',
    'resoudre-un-conflit', 'synchroniser-avec-l-equipe', 'corriger-partout', 'liberer-un-port', 'regler-son-terminal', 'dialoguer-avec-un-serveur',
  ]),
  level2('admin-systeme-devops', [
    'regler-droits-et-proprietaires', 'elever-ses-droits-avec-mesure', 'surveiller-les-processus', 'garder-une-trace', 'relire-un-fichier-de-serveur',
    'corriger-une-configuration', 'configurer-son-shell', 'verifier-un-service-reseau', 'planifier-une-tache', 'lire-les-journaux-du-serveur',
    'liberer-un-disque-plein',
  ]),
  level2('cybersecurite', [
    'inventorier-une-machine', 'auditer-les-droits', 'controler-les-privileges', 'isoler-un-processus-suspect', 'filtrer-un-journal',
    'compter-par-adresse', 'retrouver-un-secret-expose', 'verifier-une-empreinte', 'comprendre-une-connexion', 'surveiller-les-ports',
    'verifier-a-qui-on-parle',
  ]),
  level2('hacking-ethique', [
    'cadrer-un-test', 'reconnaitre-un-systeme', 'chasser-les-fichiers', 'traquer-les-secrets', 'trier-le-butin',
    'encoder-n-est-pas-chiffrer', 'interroger-un-service-web', 'reperer-droits-dangereux',
  ]),
  level3('data', ['transformer-des-champs', 'mission-rapport-du-lundi', 'rejouer-une-analyse']),
  level3('support-informatique', ['examiner-un-poste-windows', 'mission-pc-de-la-compta', 'relancer-un-service', 'scripter-un-controle']),
  level3('creatifs-bureautique', ['mission-200-photos', 'renommer-en-serie']),
  level3('enseignants-etudiants', ['resoudre-sans-indice', 'ecrire-un-premier-script']),
  level3('developpeur', [
    'mission-livrer-une-fonctionnalite', 'automatiser-une-tache', 'faire-tourner-les-tests', 'relire-le-code-de-l-ia', 'proposer-une-pull-request',
  ]),
  level3('admin-systeme-devops', [
    'mission-serveur-sature', 'remettre-un-service-en-route', 'modifier-un-reglage-a-distance', 'gerer-services-et-paquets', 'gerer-comptes-et-groupes',
    'securiser-un-serveur', 'ecrire-un-script-fiable', 'chiffrer-un-long-rapport',
  ]),
  level3('cybersecurite', ['mission-connexions-de-la-nuit', 'reconstituer-une-intrusion', 'automatiser-un-controle', 'fermer-ce-qui-ne-sert-pas']),
  level3('hacking-ethique', [
    'elever-ses-privileges', 'lire-un-script-inconnu', 'auditer-le-reseau', 'durcir-une-machine', 'suivre-les-traces', 'mission-serveur-pme', 'rediger-le-rapport',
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
