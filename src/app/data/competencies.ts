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

import { ADMIN_SYSTEME } from './referentials/adminSysteme';
import { CREATIFS_BUREAUTIQUE } from './referentials/creatifsBureautique';
import { CYBERSECURITE } from './referentials/cybersecurite';
import { ENSEIGNANTS_ETUDIANTS } from './referentials/enseignantsEtudiants';
import { SUPPORT_INFORMATIQUE } from './referentials/supportInformatique';

export type CompetencyLevel = 'fondations' | 'operationnel' | 'autonome';

export const COMPETENCY_LEVELS: readonly CompetencyLevel[] = ['fondations', 'operationnel', 'autonome'];

export type FrameworkId = 'lpi-010' | 'lpi-101' | 'lpi-102';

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
      '102.4': 'Use Debian package management',
      '103.1': 'Work on the command line',
      '103.2': 'Process text streams using filters',
      '103.4': 'Use streams, pipes and redirects',
      '103.5': 'Create, monitor and kill processes',
      '103.8': 'Basic file editing',
      '104.5': 'Manage file permissions and ownership',
    },
  },
  'lpi-102': {
    name: 'LPIC-1 (102-500)',
    short: 'LPIC-1',
    url: 'https://learning.lpi.org/en/learning-materials/102-500',
    objectives: {
      '105.1': 'Customize and use the shell environment',
      '107.1': 'Manage user and group accounts and related system files',
      '107.2': 'Automate system administration tasks by scheduling jobs',
      '108.2': 'System logging',
      '109.3': 'Basic network troubleshooting',
      '109.4': 'Configure client side DNS',
      '110.1': 'Perform security administration tasks',
      '110.2': 'Setup host security',
      '110.3': 'Securing data with encryption',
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
    statement: 'Créer, copier, déplacer, renommer, retrouver et supprimer des fichiers et des dossiers sans rien perdre.',
    lessons: ['fichiers/mkdir', 'fichiers/touch', 'fichiers/cp', 'fichiers/mv', 'fichiers/rm', 'fichiers/arborescence', 'fichiers/find', 'fichiers/mission-fichiers'],
    commands: ['mkdir', 'touch', 'cp', 'mv', 'rm', 'rmdir', 'find'],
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
    id: 'verifier-avant-de-lancer',
    level: 'fondations',
    statement: 'Lire une commande venue du web ou d’une IA avant de la lancer, puis l’accepter, la corriger ou la refuser.',
    lessons: ['verifier/effacer-large', 'verifier/ecraser', 'verifier/commande-a-coller', 'verifier/ia-dev-capacites', 'verifier/ia-dev-limites', 'verifier/ia-dev-valider'],
    commands: ['ls', 'rm', 'cp', 'grep'],
    objectives: [],
    practice: 'Une commande agit avec les droits de celui qui la lance : c’est lui qui répond du résultat.',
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
        statement: 'Extraire une colonne d’un fichier CSV, sans sa ligne de titre.',
        lessons: ['lecture/cut', 'lecture/mission-lecture', 'donnees/colonnes'],
        commands: ['cut'],
        objectives: [{ framework: 'lpi-010', id: '013.2' }, { framework: 'lpi-101', id: '103.2' }],
      },
      {
        id: 'trier-compter-frequences',
        level: 'operationnel',
        statement: 'Trier des valeurs (texte ou nombres), supprimer les doublons et sortir les valeurs les plus fréquentes.',
        lessons: ['lecture/sort', 'lecture/uniq', 'lecture/mission-lecture'],
        commands: ['sort', 'uniq'],
        objectives: [{ framework: 'lpi-010', id: '013.2' }, { framework: 'lpi-101', id: '103.2' }],
      },
      {
        id: 'comparer-deux-exports',
        level: 'operationnel',
        statement: 'Comparer deux exports d’un même jeu de données et lire ce qui a changé.',
        lessons: ['lecture/diff'],
        commands: ['diff'],
        objectives: [],
        practice: 'Vérifier qu’un traitement ou une nouvelle extraction n’a rien changé d’inattendu avant de publier un chiffre.',
      },
      {
        id: 'trouver-ses-donnees',
        level: 'operationnel',
        statement: 'Retrouver tous les fichiers de données d’un projet et lancer une commande sur chacun.',
        lessons: ['fichiers/find'],
        commands: ['find', 'xargs'],
        objectives: [{ framework: 'lpi-010', id: '012.3' }],
        availableWhen: 'la leçon sur xargs, qui lance une commande sur chaque fichier trouvé',
      },
      {
        id: 'archiver-un-jeu',
        level: 'operationnel',
        statement: 'Compresser et décompresser un jeu de données (tar.gz, zip).',
        lessons: ['fichiers/tar', 'fichiers/zip'],
        commands: ['tar', 'zip_unzip'],
        objectives: [{ framework: 'lpi-010', id: '013.1' }],
      },
      {
        id: 'transformer-des-champs',
        level: 'autonome',
        statement: 'Remplacer du texte et calculer sur des colonnes (somme, moyenne) sans ouvrir de tableur.',
        lessons: ['donnees/remplacer', 'donnees/colonnes', 'donnees/calculer', 'donnees/python'],
        commands: ['sed', 'awk', 'import_csv'],
        objectives: [{ framework: 'lpi-101', id: '103.2' }],
      },
      {
        id: 'rejouer-une-analyse',
        level: 'autonome',
        statement: 'Écrire un script qui rejoue une analyse complète sur un nouveau fichier, avec un argument et un code de retour.',
        lessons: ['permissions/chmod', 'variables/scripts', 'scripts/conditions', 'scripts/boucles', 'scripts/arguments', 'scripts/lire-une-liste'],
        commands: ['run_script'],
        objectives: [{ framework: 'lpi-010', id: '013.3' }],
      },
      {
        id: 'mission-rapport-du-lundi',
        level: 'autonome',
        statement: 'Produire seul le résumé d’un fichier de ventes fictives : totaux, plus grosses ventes, anomalies, résultat enregistré dans un fichier.',
        lessons: ['donnees/mission-donnees'],
        commands: ['sed', 'awk', 'import_csv'],
        objectives: [{ framework: 'lpi-010', id: '013.2' }, { framework: 'lpi-010', id: '013.3' }],
      },
    ],
    beyond: [
      'Un langage d’analyse : Python (pandas) ou R',
      'SQL, pour interroger une base de données',
      'Les bases de la statistique descriptive',
    ],
  },
  {
    pathSlug: 'developpeur',
    competencies: [
      {
        id: 'versionner-proprement',
        level: 'operationnel',
        statement: 'Enregistrer son travail en commits courts et lisibles : voir ce qui a changé, choisir ce qui part, écrire un message qui dit pourquoi.',
        lessons: ['git/git-config', 'git/git-add-commit', 'git/git-status-log'],
        commands: ['git_config', 'git_status', 'git_add', 'git_commit'],
        objectives: [],
        practice: 'Un historique propre est ce qu’une équipe relit en premier quand quelque chose casse.',
      },
      {
        id: 'lire-l-historique',
        level: 'operationnel',
        statement: 'Retrouver dans l’historique qui a changé quoi, quand, et comparer deux versions d’un fichier.',
        lessons: ['git/git-status-log', 'git/git-history', 'git/git-diff-gitignore'],
        commands: ['git_log', 'git_diff'],
        objectives: [],
        practice: 'Comprendre d’où vient un bogue commence presque toujours par l’historique.',
      },
      {
        id: 'annuler-sans-perdre',
        level: 'operationnel',
        statement: 'Annuler une modification ou un commit sans perdre le travail des autres, en choisissant la bonne commande.',
        lessons: ['git/git-undo'],
        commands: ['git_status', 'git_log'],
        objectives: [],
        practice: 'Tout le monde se trompe ; un développeur sait revenir en arrière sans abîmer le dépôt.',
      },
      {
        id: 'brancher-fusionner',
        level: 'operationnel',
        statement: 'Travailler sur une branche, passer d’une branche à l’autre et fusionner son travail.',
        lessons: ['git/git-branch', 'git/git-merge'],
        commands: ['git_branch', 'git_merge'],
        objectives: [],
        practice: 'Chaque fonctionnalité vit sur sa branche jusqu’à sa relecture : c’est la règle dans presque toutes les équipes.',
      },
      {
        id: 'mettre-de-cote',
        level: 'operationnel',
        statement: 'Mettre un travail en cours de côté pour traiter une urgence, puis le reprendre.',
        lessons: ['git/git-stash'],
        commands: ['git_status'],
        objectives: [],
        practice: 'Un correctif urgent tombe toujours au milieu d’autre chose.',
      },
      {
        id: 'corriger-partout',
        level: 'operationnel',
        statement: 'Remplacer une valeur partout dans un fichier de configuration, vérifier le résultat, et savoir revenir en arrière.',
        lessons: ['donnees/remplacer'],
        commands: ['sed'],
        objectives: [{ framework: 'lpi-101', id: '103.2' }],
        practice: 'Une adresse ou un numéro de version change souvent à dix endroits à la fois.',
      },
      {
        id: 'regler-son-terminal',
        level: 'operationnel',
        statement: 'Créer ses raccourcis et son invite, choisir un thème, et les garder dans le bon fichier de configuration.',
        lessons: ['personnaliser/raccourcis', 'personnaliser/invite', 'personnaliser/themes', 'personnaliser/theme-perso'],
        commands: ['alias'],
        objectives: [],
        practice: 'Un terminal réglé une fois pour toutes fait gagner du temps chaque jour, et l’invite dit toujours où l’on se trouve.',
      },
      {
        id: 'proteger-ses-secrets',
        level: 'operationnel',
        statement: 'Garder les secrets et les fichiers générés hors du dépôt avec .gitignore et un fichier .env.',
        lessons: ['variables/dotenv', 'git/git-diff-gitignore'],
        commands: ['gitignore'],
        objectives: [],
        practice: 'Une clé d’API poussée sur un dépôt public est exploitée en quelques minutes.',
      },
      {
        id: 'synchroniser-avec-l-equipe',
        level: 'operationnel',
        statement: 'Relier son dépôt à un dépôt distant, récupérer le travail des autres et publier le sien.',
        lessons: ['github-collaboration/git-remote', 'github-collaboration/git-push-pull', 'github-collaboration/git-fetch-clone', 'github-collaboration/cloner-projet', 'github-collaboration/envoi-refuse'],
        commands: ['git_clone', 'git_remote', 'git_push', 'git_pull', 'git_fetch'],
        objectives: [],
        practice: 'Le code d’une équipe vit sur un serveur partagé, pas sur un seul ordinateur.',
      },
      {
        id: 'resoudre-un-conflit',
        level: 'operationnel',
        statement: 'Résoudre un conflit de fusion en lisant les deux versions, puis terminer la fusion.',
        lessons: ['github-collaboration/conflicts'],
        commands: ['git_merge', 'git_status'],
        objectives: [],
        practice: 'Deux personnes qui touchent le même fichier, c’est tous les jours.',
      },
      {
        id: 'liberer-un-port',
        level: 'operationnel',
        statement: 'Repérer un serveur local oublié dans la liste des processus, puis l’arrêter pour libérer son port.',
        lessons: ['processus/ps', 'processus/kill'],
        commands: ['ps', 'kill'],
        objectives: [{ framework: 'lpi-101', id: '103.5' }],
      },
      {
        id: 'dialoguer-avec-un-serveur',
        level: 'operationnel',
        statement: 'Interroger une API en ligne de commande et se connecter à un serveur avec une clé SSH.',
        lessons: ['reseau/curl', 'reseau/ssh'],
        commands: ['curl', 'ssh'],
        objectives: [{ framework: 'lpi-102', id: '110.3' }],
        practice: 'Avant d’accuser le code, on vérifie ce que le serveur répond vraiment.',
      },
      {
        id: 'proposer-une-pull-request',
        level: 'autonome',
        statement: 'Préparer une contribution relisible : branche à jour, commits propres, description de la Pull Request.',
        lessons: ['github-collaboration/pull-requests', 'github-collaboration/relire-pull-request'],
        commands: ['git_rebase', 'git_push'],
        objectives: [],
        practice: 'Une Pull Request claire se relit vite et se fusionne plus vite encore.',
      },
      {
        id: 'corriger-un-fichier-sur-un-serveur',
        level: 'autonome',
        statement: 'Changer une ligne d’un fichier avec nano ou vim, sans interface graphique, et quitter l’éditeur sans rien perdre.',
        lessons: ['administrer/editeur-nano', 'administrer/editeur-vim'],
        commands: ['nano', 'vim'],
        objectives: [{ framework: 'lpi-101', id: '103.8' }],
        practice: 'Le jour où Git ouvre vim pour un message de commit, ou quand le serveur n’a rien d’autre.',
      },
      {
        id: 'automatiser-une-tache',
        level: 'autonome',
        statement: 'Écrire un petit script qui enchaîne des commandes et le rendre exécutable.',
        lessons: ['permissions/chmod', 'variables/scripts', 'scripts/conditions', 'scripts/boucles', 'scripts/arguments'],
        commands: ['chmod', 'source'],
        objectives: [{ framework: 'lpi-010', id: '013.3' }],
      },
      {
        id: 'faire-tourner-les-tests',
        level: 'autonome',
        statement: 'Mettre en place un workflow GitHub Actions qui lance les tests à chaque Pull Request.',
        lessons: ['github-collaboration/github-actions'],
        commands: [],
        objectives: [],
        practice: 'Une équipe fusionne ce que ses tests ont vérifié, pas ce qu’on lui promet.',
      },
      {
        id: 'relire-le-code-de-l-ia',
        level: 'autonome',
        statement: 'Relire et vérifier ce qu’un assistant IA propose avant de l’accepter : commandes, secrets, effets de bord.',
        lessons: ['verifier/ia-dev-valider', 'ia-dev/ia-dev-securite', 'ia-dev/ia-dev-claude-cli'],
        commands: [],
        objectives: [],
        practice: 'L’IA écrit vite ; le développeur reste responsable de ce qui part en production.',
      },
      {
        id: 'mission-livrer-une-fonctionnalite',
        level: 'autonome',
        statement: 'Livrer seul une fonctionnalité de bout en bout : branche, commits propres, secrets protégés, conflit résolu, script de vérification, contribution prête à relire.',
        lessons: ['github-collaboration/conflicts', 'variables/dotenv', 'scripts/arguments', 'github-collaboration/pull-requests'],
        commands: [],
        objectives: [],
        practice: 'C’est la journée type d’un développeur junior dans une équipe.',
      },
    ],
    beyond: [
      'Un langage de programmation : JavaScript/TypeScript ou Python pour commencer',
      'L’écriture de tests automatisés dans ton langage',
      'La relecture de code en équipe (revue de Pull Request)',
    ],
  },
  {
    pathSlug: 'hacking-ethique',
    competencies: [
      {
        id: 'cadrer-un-test',
        level: 'operationnel',
        statement: 'Cadrer un test d’intrusion : autorisation écrite, périmètre, étapes, et un journal horodaté de chaque geste.',
        lessons: ['securite-offensive/methode-pentest'],
        commands: ['echo', 'redirect_output', 'whoami', 'date'],
        objectives: [],
        practice: 'Sans autorisation écrite, un test d’intrusion est un délit ; sans journal, rien ne prouve ce que le testeur a fait.',
      },
      {
        id: 'reconnaitre-un-systeme',
        level: 'operationnel',
        statement: 'Faire la reconnaissance d’une machine inconnue : quel compte, quels groupes, quel système, quels fichiers cachés, quels processus.',
        lessons: ['navigation/ls-la', 'processus/ps', 'securite-offensive/reconnaissance'],
        commands: ['whoami', 'id', 'uname', 'ls', 'ps'],
        objectives: [],
        practice: 'Première étape de tout test d’intrusion : savoir où l’on est avant de toucher à quoi que ce soit.',
      },
      {
        id: 'chasser-les-fichiers',
        level: 'operationnel',
        statement: 'Retrouver des fichiers par nom, taille, propriétaire ou droits, fichiers cachés compris.',
        lessons: ['fichiers/find', 'securite-offensive/chasse-aux-secrets'],
        commands: ['find'],
        objectives: [{ framework: 'lpi-010', id: '012.3' }],
      },
      {
        id: 'reperer-droits-dangereux',
        level: 'operationnel',
        statement: 'Repérer un fichier lisible ou modifiable par tous, expliquer pourquoi c’est une faille, puis le refermer.',
        lessons: ['permissions/comprendre-permissions', 'permissions/security-permissions'],
        commands: ['ls', 'chmod'],
        objectives: [],
        practice: 'Les droits trop ouverts sont l’une des portes d’entrée les plus courantes sur un serveur Linux.',
      },
      {
        id: 'traquer-les-secrets',
        level: 'operationnel',
        statement: 'Retrouver un secret qui fuit (fichier .env, historique du shell, historique Git), puis le retirer.',
        lessons: ['variables/shell-history', 'variables/dotenv', 'git/git-add-commit', 'git/git-status-log', 'git/git-diff-gitignore', 'git/git-history', 'securite-offensive/chasse-aux-secrets'],
        commands: ['grep', 'history', 'git_log', 'gitignore'],
        objectives: [],
        practice: 'Un mot de passe oublié en clair suffit souvent à un attaquant : il faut savoir le trouver avant lui.',
      },
      {
        id: 'trier-le-butin',
        level: 'operationnel',
        statement: 'Isoler la ligne utile dans un gros volume de données et garder ses trouvailles dans un fichier.',
        lessons: ['lecture/grep', 'lecture/sort', 'lecture/uniq', 'redirection/pipes', 'redirection/redirection-sortie'],
        commands: ['grep', 'sort', 'uniq', 'pipes', 'redirect_output'],
        objectives: [{ framework: 'lpi-010', id: '013.2' }, { framework: 'lpi-101', id: '103.2' }],
      },
      {
        id: 'encoder-n-est-pas-chiffrer',
        level: 'operationnel',
        statement: 'Distinguer un encodage, une empreinte et un chiffrement, et décoder un texte en base64.',
        lessons: ['securite-offensive/encoder-hacher-chiffrer'],
        commands: ['base64', 'sha256sum'],
        objectives: [],
        practice: 'Un secret « caché » en base64 se lit en une commande : le testeur doit le savoir, le développeur aussi.',
      },
      {
        id: 'interroger-un-service-web',
        level: 'operationnel',
        statement: 'Interroger un serveur web en ligne de commande et lire ses en-têtes.',
        lessons: ['reseau/curl', 'securite-offensive/web-ligne-de-commande'],
        commands: ['curl'],
        objectives: [],
        practice: 'Les en-têtes d’un serveur trahissent souvent son logiciel et sa version : utile à l’attaquant comme au défenseur.',
      },
      {
        id: 'elever-ses-privileges',
        level: 'autonome',
        statement: 'Repérer et prouver une élévation de privilèges (sudo trop large, tâche planifiée modifiable, clé SSH oubliée), puis la corriger.',
        lessons: ['permissions/sudo', 'permissions/suid-sgid-sticky', 'variables/cron', 'reseau/ssh', 'securite-offensive/elevation-privileges'],
        commands: ['sudo', 'crontab', 'ssh'],
        objectives: [],
        practice: 'Passer d’un simple compte à l’administrateur est le cœur d’un test d’intrusion, et la première chose à empêcher en défense.',
      },
      {
        id: 'lire-un-script-inconnu',
        level: 'autonome',
        statement: 'Lire le script d’un autre, y repérer l’erreur qui ouvre une porte, et répéter une vérification sur toute une liste.',
        lessons: ['scripts/conditions', 'scripts/boucles', 'scripts/arguments', 'scripts/lire-une-liste'],
        commands: ['run_script'],
        objectives: [{ framework: 'lpi-010', id: '013.3' }],
      },
      {
        id: 'durcir-une-machine',
        level: 'autonome',
        statement: 'Durcir une machine : lire le réglage en vigueur, le corriger, le vérifier (accès SSH, pare-feu), sans se couper l’accès.',
        lessons: ['securite-offensive/durcir-une-machine'],
        commands: ['ssh', 'sudo'],
        objectives: [],
        practice: 'Un testeur qui sait réparer ce qu’il trouve vaut deux testeurs : le client attend le correctif, pas seulement le constat.',
      },
      {
        id: 'auditer-le-reseau',
        level: 'autonome',
        statement: 'Mener un petit audit réseau : port exposé, serveur qui ne montre pas la bonne empreinte, expéditeur non autorisé, puis fermer ce qui peut l’être.',
        lessons: ['securite-reseau/adresses-reseau', 'securite-reseau/ports-exposes', 'securite-reseau/dns-domaines-trompeurs', 'securite-reseau/empreinte-serveur', 'securite-reseau/pare-feu', 'securite-reseau/mission-reseau'],
        commands: ['ip', 'ss', 'dns', 'ssh_keyscan', 'ufw'],
        objectives: [{ framework: 'lpi-102', id: '110.1' }],
        practice: 'C’est la première matinée d’une vraie mission : regarder ce que la machine montre avant de chercher plus loin.',
      },
      {
        id: 'suivre-les-traces',
        level: 'autonome',
        statement: 'Retrouver dans les journaux les traces d’une attaque : connexions, force brute, pages visitées, et sceller les preuves.',
        lessons: ['journaux/lire-un-journal', 'journaux/connexions', 'journaux/force-brute', 'journaux/journal-web', 'journaux/mission-enquete', 'journaux/mission-atelier-matin', 'securite-reseau/pc-pirate'],
        commands: ['last', 'grep', 'uniq', 'cut', 'sha256sum'],
        objectives: [{ framework: 'lpi-102', id: '108.2' }],
        practice: 'Savoir ce que voit le défenseur permet de lui dire comment détecter la prochaine attaque.',
      },
      {
        id: 'rediger-le-rapport',
        level: 'autonome',
        statement: 'Rédiger un rapport : périmètre, constats classés par gravité, preuve, correctif, contre-visite, sans y laisser fuir un secret.',
        lessons: ['securite-offensive/methode-pentest', 'securite-offensive/rapport-pentest', 'securite-offensive/mission-atelier-soir'],
        commands: ['grep', 'sha256sum'],
        objectives: [],
        practice: 'Le rapport est tout ce qui reste d’un test d’intrusion : c’est lui que le client paie et que le recruteur lit.',
      },
      {
        id: 'mission-serveur-pme',
        level: 'autonome',
        statement: 'Mener seul un test autorisé sur le serveur fictif d’une PME : capturer les drapeaux, réparer chaque faille, rédiger le rapport (périmètre, constats, gravité, correctifs).',
        lessons: ['securite-offensive/elevation-privileges', 'securite-offensive/durcir-une-machine', 'securite-offensive/rapport-pentest', 'securite-offensive/mission-atelier-soir'],
        commands: [],
        objectives: [],
        practice: 'Un test d’intrusion ne vaut que par son rapport : ce qui a été trouvé, sa gravité et comment le corriger.',
      },
    ],
    beyond: [
      'Le réseau : TCP/IP, ports et protocoles, avant les outils de scan comme nmap',
      'Le web et ses failles (OWASP Top 10), par exemple sur la Web Security Academy de PortSwigger',
      'Les outils d’attaque (nmap, Burp Suite, Metasploit), uniquement sur des labos légaux : TryHackMe, Hack The Box, Root-Me',
      'Un langage de script pour automatiser : Python ou bash avancé',
    ],
  },
  ADMIN_SYSTEME,
  CYBERSECURITE,
  SUPPORT_INFORMATIQUE,
  CREATIFS_BUREAUTIQUE,
  ENSEIGNANTS_ETUDIANTS,
];

export function findReferential(pathSlug: string): CareerReferential | undefined {
  return REFERENTIALS.find((r) => r.pathSlug === pathSlug);
}
