/**
 * Référentiel de compétences des parcours par métier (décision @thierry,
 * 14 décembre 2026 : « maîtrise du terminal pour le métier »).
 *
 * Une compétence est un geste observable du métier. Elle renvoie aux leçons
 * qui l'enseignent, aux commandes de la Référence, et à l'objectif public qui
 * la reconnaît (LPI). Une compétence sans objectif public dit pourquoi le
 * métier en a besoin (`practice`). Les épreuves qui valideront chaque niveau
 * viendront dans une PR suivante : `availableWhen` dit ce qui manque encore.
 *
 * Le texte anglais est dans src/app/i18n/competencies.ts.
 * Gardé par src/test/competencies.test.ts et src/test/i18n/competencies.test.tsx.
 */

export type CompetencyLevel = 'fondations' | 'operationnel' | 'autonome';

export const COMPETENCY_LEVELS: readonly CompetencyLevel[] = ['fondations', 'operationnel', 'autonome'];

export type FrameworkId = 'lpi-010' | 'lpi-101';

/** Référentiels publics cités. Noms officiels, en anglais comme leurs auteurs les publient. */
export const FRAMEWORKS: Record<FrameworkId, { name: string; short: string; url: string; objectives: Record<string, string> }> = {
  'lpi-010': {
    name: 'LPI Linux Essentials (010-200)',
    short: 'LPI Linux Essentials',
    url: 'https://www.lpi.org/our-certifications/exam-010-objectives/',
    objectives: {
      '012.1': 'Command Line Usage',
      '012.2': 'Documentation, Man Pages and Usage Information',
      '012.3': 'Files, Directories and Paths',
      '012.4': 'File and Directory Management',
      '013.1': 'File Archives and Compression',
      '013.2': 'Redirections and String Processing',
      '013.3': 'Shell Scripting Basics',
    },
  },
  'lpi-101': {
    name: 'LPIC-1 (101-500)',
    short: 'LPIC-1',
    url: 'https://www.lpi.org/our-certifications/exam-101-objectives/',
    objectives: {
      '103.1': 'Work on the command line',
      '103.2': 'Process text streams using filters',
    },
  },
};

export interface ObjectiveRef {
  framework: FrameworkId;
  id: string;
}

export interface Competency {
  id: string;
  level: CompetencyLevel;
  /** Le geste, tel qu'on l'écrirait dans une offre d'emploi. */
  statement: string;
  /** Leçons qui l'enseignent, en `module/leçon`. */
  lessons: string[];
  /** Fiches de la Référence (ids de commandCatalogue.ts). */
  commands: string[];
  objectives: ObjectiveRef[];
  /** Pourquoi le métier en a besoin, quand aucun objectif public ne la nomme. */
  practice?: string;
  /** Ce qui doit être livré avant de pouvoir l'évaluer. Absent : évaluable dès maintenant. */
  availableWhen?: string;
}

export interface CareerReferential {
  pathSlug: string;
  competencies: Competency[];
  /** Ce que le métier demande en plus du terminal, à apprendre ailleurs. */
  beyond: string[];
}

/** Le socle commun : validé une fois, il compte pour tous les parcours. */
export const FOUNDATIONS: readonly Competency[] = [
  {
    id: 'se-reperer',
    level: 'fondations',
    statement: 'Savoir où l’on est et se déplacer dans les dossiers, avec des chemins absolus et relatifs.',
    lessons: ['navigation/pwd', 'navigation/ls', 'navigation/ls-la', 'navigation/cd'],
    commands: ['pwd', 'ls', 'cd'],
    objectives: [{ framework: 'lpi-010', id: '012.3' }],
  },
  {
    id: 'lire-une-commande',
    level: 'fondations',
    statement: 'Lire une commande (nom, options, arguments) et trouver son aide sans quitter le terminal.',
    lessons: ['navigation/command-anatomy'],
    commands: ['man'],
    objectives: [{ framework: 'lpi-010', id: '012.1' }, { framework: 'lpi-010', id: '012.2' }],
  },
  {
    id: 'gerer-ses-fichiers',
    level: 'fondations',
    statement: 'Créer, copier, déplacer, renommer et supprimer des fichiers et des dossiers sans rien perdre.',
    lessons: ['fichiers/mkdir', 'fichiers/touch', 'fichiers/cp', 'fichiers/mv', 'fichiers/rm'],
    commands: ['mkdir', 'touch', 'cp', 'mv', 'rm'],
    objectives: [{ framework: 'lpi-010', id: '012.4' }],
  },
  {
    id: 'lire-et-chercher',
    level: 'fondations',
    statement: 'Lire un fichier, en voir le début ou la fin, et y trouver les lignes qui contiennent un mot.',
    lessons: ['lecture/cat', 'lecture/head-tail', 'lecture/grep', 'lecture/wc'],
    commands: ['cat', 'head_tail', 'grep', 'wc'],
    objectives: [{ framework: 'lpi-010', id: '013.2' }],
  },
  {
    id: 'rediriger-enchainer',
    level: 'fondations',
    statement: 'Enregistrer un résultat dans un fichier et enchaîner des commandes avec un pipe.',
    lessons: ['redirection/redirection-sortie', 'redirection/pipes', 'redirection/stderr'],
    commands: ['redirect_output', 'pipes', 'redirect_stderr'],
    objectives: [{ framework: 'lpi-010', id: '013.2' }],
  },
  {
    id: 'variables-environnement',
    level: 'fondations',
    statement: 'Lire et définir une variable d’environnement, et comprendre le PATH.',
    lessons: ['variables/env-vars', 'variables/path-variable'],
    commands: ['export', 'env'],
    objectives: [{ framework: 'lpi-010', id: '012.1' }, { framework: 'lpi-101', id: '103.1' }],
  },
];

export const REFERENTIALS: readonly CareerReferential[] = [
  {
    pathSlug: 'data',
    competencies: [
      {
        id: 'explorer-un-gros-fichier',
        level: 'operationnel',
        statement: 'Explorer un fichier de données trop gros pour un tableur : nombre de lignes, en-tête, premières et dernières lignes.',
        lessons: ['lecture/head-tail', 'lecture/wc'],
        commands: ['head_tail', 'wc'],
        objectives: [{ framework: 'lpi-010', id: '013.2' }, { framework: 'lpi-101', id: '103.2' }],
      },
      {
        id: 'filtrer-des-lignes',
        level: 'operationnel',
        statement: 'Garder ou écarter les lignes qui correspondent à un motif, et les compter.',
        lessons: ['lecture/grep', 'redirection/pipes'],
        commands: ['grep'],
        objectives: [{ framework: 'lpi-010', id: '013.2' }],
      },
      {
        id: 'extraire-des-colonnes',
        level: 'operationnel',
        statement: 'Extraire une ou plusieurs colonnes d’un fichier CSV.',
        lessons: [],
        commands: ['cut'],
        objectives: [{ framework: 'lpi-010', id: '013.2' }, { framework: 'lpi-101', id: '103.2' }],
        availableWhen: 'les leçons sur le tri et le découpage de texte',
      },
      {
        id: 'trier-compter-frequences',
        level: 'operationnel',
        statement: 'Trier des valeurs (texte ou nombres), supprimer les doublons et sortir les valeurs les plus fréquentes.',
        lessons: [],
        commands: ['sort', 'uniq'],
        objectives: [{ framework: 'lpi-010', id: '013.2' }, { framework: 'lpi-101', id: '103.2' }],
        availableWhen: 'les leçons sur le tri et le découpage de texte',
      },
      {
        id: 'comparer-deux-exports',
        level: 'operationnel',
        statement: 'Comparer deux exports d’un même jeu de données et lire ce qui a changé.',
        lessons: [],
        commands: ['diff'],
        objectives: [],
        availableWhen: 'la leçon sur la comparaison de fichiers',
        practice: 'Vérifier qu’un traitement ou une nouvelle extraction n’a rien changé d’inattendu avant de publier un chiffre.',
      },
      {
        id: 'trouver-ses-donnees',
        level: 'operationnel',
        statement: 'Retrouver tous les fichiers de données d’un projet et lancer une commande sur chacun.',
        lessons: [],
        commands: ['find', 'xargs'],
        objectives: [{ framework: 'lpi-010', id: '012.3' }],
        availableWhen: 'la leçon sur la recherche de fichiers',
      },
      {
        id: 'archiver-un-jeu',
        level: 'operationnel',
        statement: 'Compresser et décompresser un jeu de données (tar.gz, zip).',
        lessons: [],
        commands: ['tar', 'zip_unzip'],
        objectives: [{ framework: 'lpi-010', id: '013.1' }],
        availableWhen: 'les leçons sur les archives',
      },
      {
        id: 'transformer-des-champs',
        level: 'autonome',
        statement: 'Remplacer du texte et calculer sur des colonnes (somme, moyenne) sans ouvrir de tableur.',
        lessons: [],
        commands: [],
        objectives: [{ framework: 'lpi-101', id: '103.2' }],
        availableWhen: 'les leçons sed et awk',
      },
      {
        id: 'rejouer-une-analyse',
        level: 'autonome',
        statement: 'Écrire un script qui rejoue une analyse complète sur un nouveau fichier, avec un argument et un code de retour.',
        lessons: ['variables/scripts'],
        commands: ['run_script'],
        objectives: [{ framework: 'lpi-010', id: '013.3' }],
        availableWhen: 'le module Scripts',
      },
      {
        id: 'mission-rapport-du-lundi',
        level: 'autonome',
        statement: 'Produire seul le résumé d’un fichier de ventes fictives : totaux, meilleurs produits, anomalies, résultat enregistré dans un fichier.',
        lessons: [],
        commands: [],
        objectives: [{ framework: 'lpi-010', id: '013.2' }, { framework: 'lpi-010', id: '013.3' }],
        availableWhen: 'les leçons sed et awk, puis le module Scripts',
      },
    ],
    beyond: [
      'Un langage d’analyse : Python (pandas) ou R',
      'SQL, pour interroger une base de données',
      'Les bases de la statistique descriptive',
    ],
  },
];

export function findReferential(pathSlug: string): CareerReferential | undefined {
  return REFERENTIALS.find((r) => r.pathSlug === pathSlug);
}
