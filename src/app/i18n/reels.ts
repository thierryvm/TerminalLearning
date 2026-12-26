/**
 * The page behind the link of the Instagram account (/reels, /en/reels), in
 * each language. The commands and the lessons are in data/reelTips.ts.
 */
import type { PageSeo } from '../data/pageSeo';
import type { ReelGroupId, ReelTipId } from '../data/reelTips';
import type { Locale } from './locale';
import { localizePath } from './paths';

export const REELS_PATH = '/reels';

export interface ReelsCopy {
  seo: { title: string; description: string };
  navAria: string;
  back: string;
  eyebrow: string;
  title: string;
  intro: string;
  start: string;
  startNote: string;
  tipsTitle: string;
  tipsIntro: string;
  groups: Record<ReelGroupId, string>;
  /** `need`: the situation shown in the reel. `effect`: what the command does. */
  tips: Record<ReelTipId, { need: string; effect: string }>;
  /** Before the title of the lesson. */
  lesson: string;
  all: string;
}

const fr: ReelsCopy = {
  seo: {
    title: 'Les astuces des reels, à essayer — Terminal Learning',
    description:
      'Les astuces de terminal vues sur Instagram, chacune avec sa leçon et un terminal pour l’essayer dans le navigateur. Gratuit, sans inscription.',
  },
  navAria: 'Navigation de la page des reels',
  back: 'Accueil',
  eyebrow: 'Tu viens d’Instagram ?',
  title: 'L’astuce du reel, à toi de la taper',
  intro: 'Un terminal t’attend dans ton navigateur. C’est une simulation : tu peux te tromper, ton ordinateur ne risque rien.',
  start: 'Tape ta première commande',
  startNote: 'Gratuit, sans inscription, rien à installer.',
  tipsTitle: 'Retrouve ton astuce',
  tipsIntro: 'Chaque astuce mène à la leçon qui l’explique. Les commandes ci-dessous sont celles de Linux et macOS ; la leçon s’adapte à ton système, Windows compris. Elle a ses propres fichiers : garde la commande, change le nom.',
  groups: {
    type: 'Taper moins',
    files: 'Chercher, ranger, sauvegarder',
    text: 'Écrire, comparer, compter',
    git: 'Rattraper le coup avec Git',
    run: 'Lancer une commande',
    server: 'Surveiller une machine',
  },
  tips: {
    sudo: { need: 'Tu as oublié sudo ?', effect: 'Rappelle la commande, saute au début de la ligne, ajoute sudo. La leçon montre aussi sudo !!' },
    alias: { need: 'La même longue commande, dix fois par jour ?', effect: 'Deux lettres suffisent : gl.' },
    cd: { need: 'Tu veux revenir au dossier d’avant ?', effect: 'Un aller-retour, sans retaper le chemin.' },
    disk: { need: 'Disque plein ?', effect: 'Pèse chaque dossier et met le plus lourd en bas.' },
    grep: { need: 'Un mot perdu dans tes fichiers ?', effect: 'Donne le fichier et le numéro de la ligne.' },
    rename: { need: 'Cent photos à renommer ?', effect: 'Avec echo, c’est un essai : rien ne bouge. Retire echo pour renommer.' },
    replace: { need: 'Une année à changer partout ?', effect: 'Affiche le résultat. Pour l’écrire dans les fichiers : sed -i sous Linux, sed -i \'\' sur Mac.' },
    backup: { need: 'Pas encore de sauvegarde ?', effect: 'Range tout un dossier dans un seul fichier compressé.' },
    restore: { need: 'Fichier vidé par erreur ?', effect: 'Reprend la version gardée par Git. Tes changements non enregistrés sont perdus.' },
    stash: { need: 'Une urgence en plein travail ?', effect: 'Met tes changements de côté ; git stash pop les ramène.' },
    find: { need: 'Un fichier perdu, et juste le début de son nom ?', effect: 'Le cherche dans tous les sous-dossiers. Garde les guillemets.' },
    mkdir: { need: 'Des dossiers à créer un par un ?', effect: 'Crée tout le chemin d’un coup, sans rien effacer.' },
    ask: { need: 'Peur de supprimer le mauvais fichier ?', effect: 'Demande avant chaque fichier : y supprime, n garde.' },
    append: { need: 'Une ligne à ajouter sans perdre le reste ?', effect: 'Deux chevrons ajoutent à la fin. Un seul remplace tout le fichier.' },
    diff: { need: 'Ça marchait hier ?', effect: 'Ne montre que les lignes qui ont changé.' },
    total: { need: 'Une colonne à additionner ?', effect: 'Additionne la deuxième colonne d’un fichier CSV.' },
    undo: { need: 'Commit parti trop vite ?', effect: 'Annule le dernier commit et garde ton travail. Seulement s’il n’est pas encore envoyé.' },
    secret: { need: 'Un mot de passe dans ton projet ?', effect: 'Git ignore ce fichier dès maintenant. Déjà envoyé ? Change le mot de passe.' },
    script: { need: 'Ton script répond « Permission denied » ?', effect: 'Donne une fois le droit de le lancer, puis le lance.' },
    background: { need: 'Une commande qui bloque ton terminal ?', effect: 'Travaille en arrière-plan. jobs la montre, fg la ramène.' },
    errors: { need: 'La réponse noyée dans les erreurs ?', effect: 'Cache les messages d’erreur. Lis-les une fois avant.' },
    follow: { need: 'Un journal à surveiller ?', effect: 'Affiche chaque nouvelle ligne en direct. Ctrl + C pour arrêter.' },
    count: { need: 'Qui frappe à la porte de ton serveur ?', effect: 'Compte chaque adresse, la plus insistante en haut.' },
    kill: { need: 'Port déjà utilisé ?', effect: 'Arrête le programme qui l’occupe. Son numéro se lit avec ps.' },
  },
  lesson: 'Leçon :',
  all: 'Voir tous les modules',
};

const en: ReelsCopy = {
  seo: {
    title: 'The tips from our reels, to try — Terminal Learning',
    description:
      'The terminal tips seen on Instagram, each with its lesson and a terminal to try it in your browser. Free, no sign-up.',
  },
  navAria: 'Reels page navigation',
  back: 'Home',
  eyebrow: 'Coming from Instagram?',
  title: 'The tip from the reel, now type it yourself',
  intro: 'A terminal is waiting in your browser. It is a simulation: you can make mistakes, your computer is safe.',
  start: 'Type your first command',
  startNote: 'Free, no sign-up, nothing to install.',
  tipsTitle: 'Find your tip',
  tipsIntro: 'Each tip leads to the lesson that explains it. The commands below are for Linux and macOS; the lesson adapts to your system, Windows included. It has its own files: keep the command, change the name.',
  groups: {
    type: 'Type less',
    files: 'Search, sort, back up',
    text: 'Write, compare, add up',
    git: 'Undo a mistake with Git',
    run: 'Run a command',
    server: 'Keep an eye on a machine',
  },
  tips: {
    sudo: { need: 'Forgot sudo?', effect: 'Bring the command back, jump to the start of the line, add sudo. The lesson also shows sudo !!' },
    alias: { need: 'The same long command, ten times a day?', effect: 'Two letters are enough: gl.' },
    cd: { need: 'Want to go back to the previous folder?', effect: 'There and back, without typing the path again.' },
    disk: { need: 'Disk full?', effect: 'Weighs every folder and puts the heaviest at the bottom.' },
    grep: { need: 'A word lost in your files?', effect: 'Gives the file and the line number.' },
    rename: { need: 'A hundred photos to rename?', effect: 'With echo, it is a dry run: nothing moves. Remove echo to rename.' },
    replace: { need: 'A year to change everywhere?', effect: 'Shows the result. To write it to the files: sed -i on Linux, sed -i \'\' on a Mac.' },
    backup: { need: 'No backup yet?', effect: 'Packs a whole folder into a single compressed file.' },
    restore: { need: 'Emptied a file by mistake?', effect: 'Takes back the version kept by Git. Your unsaved changes are lost.' },
    stash: { need: 'An emergency in the middle of your work?', effect: 'Sets your changes aside; git stash pop brings them back.' },
    find: { need: 'A lost file, and only the start of its name?', effect: 'Looks for it in every subfolder. Keep the quotes.' },
    mkdir: { need: 'Folders to create one by one?', effect: 'Creates the whole path at once, and erases nothing.' },
    ask: { need: 'Afraid of deleting the wrong file?', effect: 'Asks before each file: y deletes, n keeps.' },
    append: { need: 'A line to add without losing the rest?', effect: 'Two arrows add at the end. A single one replaces the whole file.' },
    diff: { need: 'It worked yesterday?', effect: 'Shows only the lines that changed.' },
    total: { need: 'A column to add up?', effect: 'Adds up the second column of a CSV file.' },
    undo: { need: 'Committed too fast?', effect: 'Undoes the last commit and keeps your work. Only if you have not pushed it yet.' },
    secret: { need: 'A password in your project?', effect: 'Git ignores this file from now on. Already pushed? Change the password.' },
    script: { need: 'Your script says “Permission denied”?', effect: 'Gives it the right to run, once, then runs it.' },
    background: { need: 'A command that blocks your terminal?', effect: 'Works in the background. jobs shows it, fg brings it back.' },
    errors: { need: 'The answer drowned in errors?', effect: 'Hides the error messages. Read them once first.' },
    follow: { need: 'A log to watch?', effect: 'Shows each new line live. Ctrl + C to stop.' },
    count: { need: 'Who keeps knocking on your server?', effect: 'Counts every address, the most insistent one on top.' },
    kill: { need: 'Port already in use?', effect: 'Stops the program that holds it. Read its number with ps.' },
  },
  lesson: 'Lesson:',
  all: 'See all the modules',
};

export const REELS_COPY: Record<Locale, ReelsCopy> = { fr, en };

export function reelsSeo(locale: Locale): PageSeo {
  return {
    ...REELS_COPY[locale].seo,
    path: localizePath(REELS_PATH, locale),
    ...(locale === 'en' ? { lang: 'en' as const } : {}),
  };
}
