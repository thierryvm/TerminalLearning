import type { Locale } from './locale';

/** What a failure means, for someone who does not write code. */
export interface FailureWords {
  title: string;
  meaning: string;
  /** Often the learner's own doing or their connection: nothing to repair on its own. */
  mild?: true;
}

export interface FailuresCopy {
  title: string;
  intro: string;
  empty: string;
  loading: string;
  failed: string;
  /** By `system-kind`; the codes are sent by lib/python/runner.ts and by the machine. */
  kinds: Record<string, FailureWords>;
  unknown: (code: string) => FailureWords;
  mild: string;
  serious: string;
  times: (n: number) => string;
  last: (date: string) => string;
  where: string;
  devices: string;
  exam: string;
  machinePage: string;
  unknownPage: string;
  /** Shown when a limit of the journal was reached (migration 063). */
  full: string;
  more: (n: number) => string;
  copy: string;
  copied: string;
  copyFailed: string;
  download: string;
  exportHint: string;
}

export const FAILURES_COPY: Record<Locale, FailuresCopy> = {
  fr: {
    title: 'Journal des pannes',
    intro: 'Ce qui a cassé chez les visiteurs, avec ou sans compte, ces 30 derniers jours. Sans nom, ni adresse IP, ni ce qu\'ils ont tapé.',
    empty: 'Aucune panne ces 30 derniers jours. Tout roule.',
    loading: 'Chargement…',
    failed: 'Le journal n\'a pas pu être lu. Réessaie dans un instant.',
    kinds: {
      'python-load_failed': { title: 'Python ne s\'est pas chargé', meaning: 'Le téléchargement ou le démarrage a échoué. Une fois de temps en temps, c\'est la connexion du visiteur. Souvent sur le même navigateur, c\'est chez nous.' },
      'python-load_timeout': { title: 'Python a mis trop de temps à arriver', meaning: 'Plus de 90 secondes de chargement : connexion très lente, ou appareil trop faible.', mild: true },
      'python-worker_refused': { title: 'Le navigateur a refusé Python', meaning: 'Navigateur trop ancien, ou réglage de sécurité qui bloque. L\'élève ne peut pas faire les exercices Python.' },
      'python-crashed': { title: 'Python s\'est arrêté en plein travail', meaning: 'Le programme de l\'élève a fait tomber Python, souvent faute de mémoire. Un nouveau Python démarre à la commande suivante.' },
      'python-bad_answer': { title: 'Python a répondu n\'importe quoi', meaning: 'La réponse n\'avait pas la bonne forme, elle a été refusée. Ce n\'est pas normal : à regarder.' },
      'python-not_resumed': { title: 'Le terminal n\'a pas su reprendre après Python', meaning: 'Le programme a fini, mais ses fichiers n\'ont pas pu revenir dans le terminal. C\'est un défaut de notre code.' },
      'python-too_slow': { title: 'Programme arrêté après 10 secondes', meaning: 'Le plus souvent, une boucle sans fin écrite par l\'élève. À regarder seulement si une même leçon revient beaucoup.', mild: true },
      'machine-load_failed': { title: 'La machine ne s\'est pas chargée', meaning: 'Le téléchargement a échoué. Une fois de temps en temps, c\'est la connexion du visiteur. Souvent, c\'est chez nous.' },
      'machine-start_failed': { title: 'La machine n\'a pas pu démarrer', meaning: 'Tout était téléchargé, mais elle n\'a pas démarré : navigateur trop ancien, ou fichier manquant chez nous.' },
      'machine-load_timeout': { title: 'La machine a mis trop de temps à démarrer', meaning: 'Connexion très lente, ou appareil trop faible.', mild: true },
      'machine-crashed': { title: 'La machine s\'est arrêtée en plein travail', meaning: 'Elle a cessé de répondre pendant l\'exercice.' },
      'machine-check_failed': { title: 'La réparation n\'a pas pu être vérifiée', meaning: 'L\'élève a peut-être réussi, mais la vérification n\'a pas tourné. C\'est un défaut de notre code.' },
    },
    unknown: (code) => ({ title: `Autre panne (${code})`, meaning: 'Une panne que cette page ne sait pas encore expliquer. L\'export contient le détail.' }),
    mild: 'Souvent sans gravité',
    serious: 'À regarder',
    times: (n) => `${n.toLocaleString('fr-BE')} fois`,
    last: (date) => `dernière fois le ${date}`,
    where: 'Où :',
    devices: 'Sur :',
    exam: 'Épreuve',
    machinePage: 'Page de la machine Linux',
    unknownPage: 'Page inconnue',
    full: 'Le journal a atteint sa limite au moins un jour : il manque des pannes. Une grosse panne, ou quelqu\'un qui envoie de fausses pannes exprès.',
    more: (n) => `et ${n} de plus`,
    copy: 'Copier pour Claude',
    copied: 'Copié',
    copyFailed: 'Copie impossible : utilise le téléchargement.',
    download: 'Télécharger',
    exportHint: 'Colle le texte dans une conversation avec Claude : il y trouve le détail technique pour corriger.',
  },
  en: {
    title: 'Failure log',
    intro: 'What broke for visitors, with or without an account, over the last 30 days. No name, no IP address, nothing they typed.',
    empty: 'No failure over the last 30 days. All is well.',
    loading: 'Loading…',
    failed: 'The log could not be read. Try again in a moment.',
    kinds: {
      'python-load_failed': { title: 'Python did not load', meaning: 'The download or the start failed. Once in a while, it is the visitor\'s connection. Often on the same browser, it is on our side.' },
      'python-load_timeout': { title: 'Python took too long to arrive', meaning: 'More than 90 seconds of loading: a very slow connection, or a device that is too weak.', mild: true },
      'python-worker_refused': { title: 'The browser refused Python', meaning: 'A browser that is too old, or a security setting in the way. The learner cannot do the Python exercises.' },
      'python-crashed': { title: 'Python stopped in the middle of its work', meaning: 'The learner\'s program brought Python down, often for lack of memory. A new Python starts with the next command.' },
      'python-bad_answer': { title: 'Python gave a meaningless answer', meaning: 'The answer did not have the right shape and was refused. This is not normal: worth a look.' },
      'python-not_resumed': { title: 'The terminal could not carry on after Python', meaning: 'The program ended, but its files could not come back into the terminal. This is a defect in our code.' },
      'python-too_slow': { title: 'Program stopped after 10 seconds', meaning: 'Most often, an endless loop written by the learner. Worth a look only if one lesson comes back a lot.', mild: true },
      'machine-load_failed': { title: 'The machine did not load', meaning: 'The download failed. Once in a while, it is the visitor\'s connection. Often, it is on our side.' },
      'machine-start_failed': { title: 'The machine could not start', meaning: 'Everything was downloaded, but it did not start: a browser that is too old, or a file missing on our side.' },
      'machine-load_timeout': { title: 'The machine took too long to start', meaning: 'A very slow connection, or a device that is too weak.', mild: true },
      'machine-crashed': { title: 'The machine stopped in the middle of its work', meaning: 'It stopped answering during the exercise.' },
      'machine-check_failed': { title: 'The repair could not be checked', meaning: 'The learner may have succeeded, but the check did not run. This is a defect in our code.' },
    },
    unknown: (code) => ({ title: `Another failure (${code})`, meaning: 'A failure this page cannot explain yet. The export holds the details.' }),
    mild: 'Often harmless',
    serious: 'Worth a look',
    times: (n) => `${n.toLocaleString('en-GB')} ${n === 1 ? 'time' : 'times'}`,
    last: (date) => `last on ${date}`,
    where: 'Where:',
    devices: 'On:',
    exam: 'Exam',
    machinePage: 'Linux machine page',
    unknownPage: 'Unknown page',
    full: 'The log reached its limit on at least one day: some failures are missing. Either a big failure, or someone sending false ones on purpose.',
    more: (n) => `and ${n} more`,
    copy: 'Copy for Claude',
    copied: 'Copied',
    copyFailed: 'Could not copy: use the download.',
    download: 'Download',
    exportHint: 'Paste the text in a conversation with Claude: it holds the technical details needed for a fix.',
  },
};
