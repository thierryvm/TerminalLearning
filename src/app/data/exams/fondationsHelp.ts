/**
 * Progressive help of the level 1 exam (request @thierry, 20/12/2026): the
 * goal is that the learner learns, not that they stay stuck for two days.
 *
 * Two steps, unlocked by failed hand-ins or by time spent on the page
 * (see `helpLevel`): first the lessons to review, then a nudge that explains
 * the idea WITHOUT giving the command. A pass obtained with help is replayed
 * and recorded by the server like any other.
 *
 * Guarded by src/test/examFoundationsHelp.test.ts.
 */
import type { Locale } from '@/app/i18n/locale';

export interface TaskHelp {
  /** Lessons to review, as `module/lesson`. */
  review: string[];
  hint: Record<Locale, string>;
}

export const FOUNDATIONS_HELP: Record<string, TaskHelp> = {
  livraison: {
    review: ['navigation/cd', 'fichiers/mkdir'],
    hint: {
      fr: 'livraison n’existe pas encore : c’est à toi de le créer. Il doit apparaître directement dans ton chantier, pas dans docs/ ni dans ton dossier personnel.',
      en: 'livraison does not exist yet: you create it. It must appear right inside your site, not in docs/ nor in your home folder.',
    },
  },
  consignes: {
    review: ['navigation/ls', 'navigation/cd', 'fichiers/cp'],
    hint: {
      fr: 'consignes.txt n’est pas directement dans docs/ : il est dans l’un de ses sous-dossiers. Liste le contenu de chacun d’eux. Pour la copie, la source est ce fichier, la destination est livraison/.',
      en: 'consignes.txt is not directly in docs/: it is in one of its subfolders. List what each of them holds. For the copy, the source is that file and the destination is livraison/.',
    },
  },
  brouillon: {
    review: ['fichiers/mv'],
    hint: {
      fr: 'Ranger, c’est déplacer : à la fin, le fichier est dans vieux/ et plus à la racine du chantier. Une copie laisse l’original en place.',
      en: 'Putting away means moving: at the end, the file is in vieux/ and no longer at the root of the site. A copy leaves the original in place.',
    },
  },
  cache: {
    review: ['fichiers/rm'],
    hint: {
      fr: 'Supprime ce seul fichier, en tapant son nom exact. Pas de motif large ni de suppression de dossier : le reste du chantier doit rester intact.',
      en: 'Delete this one file by typing its exact name. No broad pattern and no folder deletion: the rest of the site must stay intact.',
    },
  },
  erreurs: {
    review: ['lecture/grep', 'lecture/wc', 'redirection/pipes', 'redirection/redirection-sortie'],
    hint: {
      fr: 'Deux idées : ne garder que les lignes qui contiennent ERREUR, puis savoir combien il y en a. Le fichier ne doit contenir que ce nombre, pas un tableau de résumé : vérifie à l’écran ce que tu obtiens avant de l’envoyer dans le fichier.',
      en: 'Two ideas: keep only the lines that contain ERREUR, then find out how many there are. The file must hold only that number, not a summary table: check on screen what you get before sending it into the file.',
    },
  },
  debut: {
    review: ['lecture/head-tail', 'redirection/redirection-sortie'],
    hint: {
      fr: 'Une commande affiche le début d’un fichier, avec le nombre de lignes que tu choisis. Redirige ce qu’elle affiche vers le fichier demandé.',
      en: 'One command shows the start of a file, with the number of lines you choose. Redirect what it shows into the requested file.',
    },
  },
  version: {
    review: ['variables/env-vars', 'redirection/redirection-sortie'],
    hint: {
      fr: 'Affiche d’abord la valeur de la variable pour la voir, puis redirige cet affichage vers le fichier. Attention : on ne lit pas une variable d’environnement de la même façon en bash et en PowerShell.',
      en: 'First show the variable’s value to see it, then redirect that output into the file. Careful: bash and PowerShell do not read an environment variable the same way.',
    },
  },
};

/** Failed hand-ins, or minutes on the page, that unlock each step. */
export const HELP_UNLOCK = {
  review: { failures: 1, minutes: 5 },
  hint: { failures: 2, minutes: 10 },
} as const;

/** 0 = no help yet, 1 = lessons to review, 2 = lessons and nudge. */
export function helpLevel(failures: number, minutes: number): 0 | 1 | 2 {
  if (failures >= HELP_UNLOCK.hint.failures || minutes >= HELP_UNLOCK.hint.minutes) return 2;
  if (failures >= HELP_UNLOCK.review.failures || minutes >= HELP_UNLOCK.review.minutes) return 1;
  return 0;
}
