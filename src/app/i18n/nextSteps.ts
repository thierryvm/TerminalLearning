/**
 * The "What next?" page (/et-apres, /en/et-apres): leaving the simulator for
 * the real terminal of one's own computer, in each language. Same structure in
 * both, guarded by src/test/nextSteps.test.tsx.
 *
 * Commands only, never an output: an output shown here would have to come from
 * a real shell (CLAUDE.md, terminal fidelity).
 */
import type { Locale } from './locale';
import type { PageSeo } from '../data/pageSeo';
import { localizePath } from './paths';

export type OsId = 'windows' | 'macos' | 'linux';

export interface NextStepsCopy {
  seo: { title: string; description: string };
  navAria: string;
  back: string;
  eyebrow: string;
  title: string;
  intro: string;
  open: {
    title: string;
    intro: string;
    os: Record<OsId, { name: string; shell: string; steps: string[] }>;
  };
  firstMinutes: {
    title: string;
    intro: string;
    bashLabel: string;
    powershellLabel: string;
    bash: { cmd: string; why: string }[];
    powershell: { cmd: string; why: string }[];
    outro: string;
  };
  differences: { title: string; items: { title: string; body: string }[] };
  further: {
    title: string;
    intro: string;
    links: { href: string; label: string; body: string }[];
    pathsCta: string;
  };
  backToApp: string;
  /** Link to this page from the dashboard. */
  dashboardLink: { title: string; body: string };
}

const fr: NextStepsCopy = {
  seo: {
    title: 'Et après ? Passer au vrai terminal — Terminal Learning',
    description:
      "Tu as pratiqué dans le simulateur : voici comment ouvrir le vrai terminal de ton ordinateur (Windows, macOS, Linux), tes cinq premières minutes sans risque, les différences qui comptent et où continuer gratuitement.",
  },
  navAria: 'Navigation de la page Et après',
  back: 'Retour aux leçons',
  eyebrow: 'Et après ?',
  title: 'Passer au vrai terminal, sans stress',
  intro:
    "Le simulateur t'a appris le langage. Le terminal de ton ordinateur parle le même. La seule différence : là-bas, les commandes agissent pour de vrai. Voici comment faire le premier pas tranquillement.",
  open: {
    title: '1. Ouvrir ton terminal',
    intro: 'Il est déjà installé, rien à télécharger.',
    os: {
      windows: {
        name: 'Windows',
        shell: 'PowerShell',
        steps: [
          'Appuie sur la touche Windows.',
          'Tape « Terminal » (Windows 11) ou « PowerShell » (Windows 10).',
          'Appuie sur Entrée. Une ligne qui commence par PS C:\\Users\\… t’attend.',
        ],
      },
      macos: {
        name: 'macOS',
        shell: 'zsh',
        steps: [
          'Appuie sur Cmd + Espace pour ouvrir Spotlight.',
          'Tape « Terminal ».',
          'Appuie sur Entrée. Ta ligne se termine par %.',
        ],
      },
      linux: {
        name: 'Linux',
        shell: 'bash',
        steps: [
          'Appuie sur Ctrl + Alt + T (Ubuntu et la plupart des distributions).',
          'Sinon, cherche « Terminal » dans le menu des applications.',
          'Ta ligne se termine par $.',
        ],
      },
    },
  },
  firstMinutes: {
    title: '2. Tes cinq premières minutes',
    intro:
      'Crée-toi un terrain de jeu : un dossier à toi, où rien d’important ne traîne. Tu y pratiques ce que tu as appris, sans risque pour le reste.',
    bashLabel: 'macOS et Linux',
    powershellLabel: 'Windows (PowerShell)',
    bash: [
      { cmd: 'pwd', why: 'Où suis-je ?' },
      { cmd: 'ls', why: 'Qu’y a-t-il ici ?' },
      { cmd: 'mkdir terrain-de-jeu', why: 'Crée ton dossier d’essai.' },
      { cmd: 'cd terrain-de-jeu', why: 'Entre dedans.' },
      { cmd: 'echo "bonjour" > note.txt', why: 'Crée un premier fichier.' },
      { cmd: 'cat note.txt', why: 'Lis-le.' },
    ],
    powershell: [
      { cmd: 'Get-Location', why: 'Où suis-je ?' },
      { cmd: 'Get-ChildItem', why: 'Qu’y a-t-il ici ?' },
      { cmd: 'New-Item -ItemType Directory terrain-de-jeu', why: 'Crée ton dossier d’essai.' },
      { cmd: 'Set-Location terrain-de-jeu', why: 'Entre dedans.' },
      { cmd: '"bonjour" | Out-File note.txt', why: 'Crée un premier fichier.' },
      { cmd: 'Get-Content note.txt', why: 'Lis-le.' },
    ],
    outro:
      'Tant que tes commandes visent des fichiers de ce dossier, le risque est faible. Attention : un chemin qui en sort (../, un chemin complet comme /etc ou C:\\) ou une commande lancée en administrateur peut toucher le reste de l’ordinateur.',
  },
  differences: {
    title: '3. Ce qui change pour de vrai',
    items: [
      {
        title: 'Pas de corbeille',
        body: 'rm et Remove-Item effacent pour de bon. Vérifie où tu es (pwd) avant de supprimer.',
      },
      {
        title: 'Les droits d’administrateur, plus tard',
        body: 'sudo ou « Exécuter en tant qu’administrateur » donnent tous les pouvoirs. Garde-les pour quand tu sais exactement pourquoi.',
      },
      {
        title: 'Ne colle pas ce que tu ne comprends pas',
        body: 'Une commande trouvée sur Internet peut tout faire. Lis-la d’abord, morceau par morceau, comme dans la leçon « Anatomie d’une commande ».',
      },
      {
        title: 'Une erreur ne casse rien',
        body: 'Un message rouge, c’est le terminal qui te parle. Lis-le : il dit souvent quoi corriger.',
      },
      {
        title: 'Tes réflexes marchent',
        body: 'Ctrl + C arrête une commande bloquée, la flèche du haut rappelle la précédente, Tab complète les noms.',
      },
    ],
  },
  further: {
    title: '5. Où continuer, gratuitement',
    intro: 'Terminal Learning t’amène au niveau intermédiaire. Pour la suite, ces ressources libres sont sérieuses :',
    links: [
      {
        href: 'https://overthewire.org/wargames/bandit/',
        label: 'OverTheWire : Bandit',
        body: 'Un jeu de niveaux dans un vrai Linux à distance (en anglais). Idéal après le module Réseau & SSH.',
      },
      {
        href: 'https://sadservers.com/',
        label: 'SadServers',
        body: 'De vrais serveurs Linux en panne, à réparer dans ton navigateur (en anglais). Compte et partie gratuite, avec une limite par jour.',
      },
      {
        href: 'https://missing.csail.mit.edu/',
        label: 'The Missing Semester (MIT)',
        body: 'Le cours du MIT sur le shell, les scripts, Git et les outils du quotidien (en anglais).',
      },
      {
        href: 'https://learn.microsoft.com/fr-fr/powershell/scripting/learn/ps101/00-introduction',
        label: 'PowerShell 101 (Microsoft Learn)',
        body: 'Le guide officiel pour aller plus loin sous Windows.',
      },
      {
        href: 'https://git-scm.com/book/fr/v2',
        label: 'Pro Git',
        body: 'Le livre de référence sur Git, gratuit et en français.',
      },
    ],
    pathsCta: 'Voir les parcours par métier',
  },
  backToApp: 'Reprendre mes leçons',
  dashboardLink: {
    title: 'Et après ? Passer au vrai terminal',
    body: 'Ouvrir le terminal de ton ordinateur, tes premières minutes sans risque, et où continuer.',
  },
};

const en: NextStepsCopy = {
  seo: {
    title: 'What next? Moving to the real terminal — Terminal Learning',
    description:
      'You have practised in the simulator: here is how to open the real terminal on your computer (Windows, macOS, Linux), your first five risk-free minutes, the differences that matter and where to carry on for free.',
  },
  navAria: 'What next page navigation',
  back: 'Back to the lessons',
  eyebrow: 'What next?',
  title: 'Moving to the real terminal, stress-free',
  intro:
    'The simulator taught you the language. Your computer’s terminal speaks the same one. The only difference: there, commands act for real. Here is how to take the first step calmly.',
  open: {
    title: '1. Open your terminal',
    intro: 'It is already installed, nothing to download.',
    os: {
      windows: {
        name: 'Windows',
        shell: 'PowerShell',
        steps: [
          'Press the Windows key.',
          'Type “Terminal” (Windows 11) or “PowerShell” (Windows 10).',
          'Press Enter. A line starting with PS C:\\Users\\… is waiting for you.',
        ],
      },
      macos: {
        name: 'macOS',
        shell: 'zsh',
        steps: [
          'Press Cmd + Space to open Spotlight.',
          'Type “Terminal”.',
          'Press Enter. Your line ends with %.',
        ],
      },
      linux: {
        name: 'Linux',
        shell: 'bash',
        steps: [
          'Press Ctrl + Alt + T (Ubuntu and most distributions).',
          'Otherwise, look for “Terminal” in the applications menu.',
          'Your line ends with $.',
        ],
      },
    },
  },
  firstMinutes: {
    title: '2. Your first five minutes',
    intro:
      'Make yourself a playground: a folder of your own, with nothing important in it. Practise what you have learnt there, at no risk to the rest.',
    bashLabel: 'macOS and Linux',
    powershellLabel: 'Windows (PowerShell)',
    bash: [
      { cmd: 'pwd', why: 'Where am I?' },
      { cmd: 'ls', why: 'What is in here?' },
      { cmd: 'mkdir terrain-de-jeu', why: 'Create your practice folder.' },
      { cmd: 'cd terrain-de-jeu', why: 'Step into it.' },
      { cmd: 'echo "bonjour" > note.txt', why: 'Create a first file.' },
      { cmd: 'cat note.txt', why: 'Read it.' },
    ],
    powershell: [
      { cmd: 'Get-Location', why: 'Where am I?' },
      { cmd: 'Get-ChildItem', why: 'What is in here?' },
      { cmd: 'New-Item -ItemType Directory terrain-de-jeu', why: 'Create your practice folder.' },
      { cmd: 'Set-Location terrain-de-jeu', why: 'Step into it.' },
      { cmd: '"bonjour" | Out-File note.txt', why: 'Create a first file.' },
      { cmd: 'Get-Content note.txt', why: 'Read it.' },
    ],
    outro:
      'As long as your commands target files inside this folder, the risk is low. Careful: a path that leads out of it (../, a full path such as /etc or C:\\) or a command run as administrator can still reach the rest of the computer.',
  },
  differences: {
    title: '3. What changes for real',
    items: [
      {
        title: 'No recycle bin',
        body: 'rm and Remove-Item delete for good. Check where you are (pwd) before deleting.',
      },
      {
        title: 'Administrator rights, later',
        body: 'sudo or “Run as administrator” give full power. Keep them for when you know exactly why.',
      },
      {
        title: 'Do not paste what you do not understand',
        body: 'A command found on the Internet can do anything. Read it first, piece by piece, as in the “Anatomy of a command” lesson (“Anatomie d’une commande”).',
      },
      {
        title: 'An error breaks nothing',
        body: 'A red message is the terminal talking to you. Read it: it often says what to fix.',
      },
      {
        title: 'Your reflexes work',
        body: 'Ctrl + C stops a stuck command, the up arrow brings back the previous one, Tab completes names.',
      },
    ],
  },
  further: {
    title: '5. Where to carry on, for free',
    intro: 'Terminal Learning takes you to an intermediate level. For what comes next, these free resources are serious:',
    links: [
      {
        href: 'https://overthewire.org/wargames/bandit/',
        label: 'OverTheWire: Bandit',
        body: 'A game of levels on a real remote Linux. Ideal after the Network & SSH module (“Réseau & SSH”).',
      },
      {
        href: 'https://sadservers.com/',
        label: 'SadServers',
        body: 'Real broken Linux servers to repair in your browser. An account and a free tier, with a daily limit.',
      },
      {
        href: 'https://missing.csail.mit.edu/',
        label: 'The Missing Semester (MIT)',
        body: 'MIT’s course on the shell, scripts, Git and everyday tools.',
      },
      {
        href: 'https://learn.microsoft.com/en-us/powershell/scripting/learn/ps101/00-introduction',
        label: 'PowerShell 101 (Microsoft Learn)',
        body: 'The official guide to go further on Windows.',
      },
      {
        href: 'https://git-scm.com/book/en/v2',
        label: 'Pro Git',
        body: 'The reference book on Git, free to read.',
      },
    ],
    pathsCta: 'See the career paths',
  },
  backToApp: 'Back to my lessons',
  dashboardLink: {
    title: 'What next? Moving to the real terminal',
    body: 'Opening the terminal on your computer, your first risk-free minutes, and where to carry on.',
  },
};

export const NEXT_STEPS_COPY: Record<Locale, NextStepsCopy> = { fr, en };

/** Title, description and address of the page, in the given language. */
export function nextStepsSeo(locale: Locale): PageSeo {
  const { seo } = NEXT_STEPS_COPY[locale];
  return {
    title: seo.title,
    description: seo.description,
    path: localizePath('/et-apres', locale),
    ...(locale === 'en' ? { lang: 'en' as const } : {}),
  };
}
