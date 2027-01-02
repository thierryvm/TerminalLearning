/**
 * English text of the curriculum, laid over data/curriculum.ts by module and
 * lesson id. curriculum.ts keeps the French text and everything that is not
 * text (validators, steps, setups), so an exercise is checked by the same
 * code in every language.
 *
 * This file holds the titles only, so the pages that just name a lesson (career
 * paths, home page) stay light. The lesson bodies live in ./lessons/, one file
 * per module, behind ./lessons/index.ts.
 */
import type { Lesson, Module } from '../data/curriculum';
import type { Locale } from './locale';

export interface ModuleText {
  title: string;
  lessons: Record<string, { title: string }>;
}

export const CURRICULUM_EN: Record<string, ModuleText> = {
  navigation: {
    title: 'Navigation',
    lessons: {
      orientation: { title: 'How to ask for help' },
      pwd: { title: 'pwd — Where am I?' },
      ls: { title: 'ls — List files' },
      'ls-la': { title: 'ls -la — Details and hidden files' },
      'command-anatomy': { title: 'Anatomy of a command' },
      cd: { title: 'cd — Move around' },
      'mission-navigation': { title: 'Mission — Find the Durand folder' },
    },
  },
  fichiers: {
    title: 'Files & Folders',
    lessons: {
      mkdir: { title: 'mkdir — Create directories' },
      touch: { title: 'touch — Create files' },
      cp: { title: 'cp — Copy' },
      mv: { title: 'mv — Move & Rename' },
      rm: { title: 'rm — Delete' },
      arborescence: { title: 'mkdir -p, cp -r, rmdir — Organise your folders' },
      'espace-disque': { title: 'df & du — Free up room' },
      tar: { title: 'tar — Archive a folder' },
      zip: { title: 'zip & unzip — Send and open an archive' },
      find: { title: 'find — Find a file' },
      'mission-fichiers': { title: 'Mission — Tidy up the Downloads folder' },
    },
  },
  lecture: {
    title: 'Reading files',
    lessons: {
      cat: { title: 'cat — Display contents' },
      less: { title: 'less — Read a long file' },
      'head-tail': { title: 'head & tail — Start and end' },
      grep: { title: 'grep — Search inside files' },
      wc: { title: 'wc — Count contents' },
      sort: { title: 'sort — Sort lines' },
      uniq: { title: 'uniq — Count repetitions' },
      cut: { title: 'cut — Keep one column' },
      diff: { title: 'diff — Compare two files' },
      'mission-lecture': { title: 'Mission — Make a sales file talk' },
    },
  },
  permissions: {
    title: 'Permissions',
    lessons: {
      'comprendre-permissions': { title: 'Understanding permissions' },
      chmod: { title: 'chmod — Change permissions' },
      'droits-dossiers': { title: 'Permissions on a folder' },
      sudo: { title: 'sudo — Elevated privileges' },
      chown: { title: 'chown — File ownership' },
      'suid-sgid-sticky': { title: 'SUID, SGID and sticky bit — Special permissions' },
      'security-permissions': { title: 'Security — Best practices' },
      'mission-permissions': { title: 'Mission — Put the locks back' },
    },
  },
  processus: {
    title: 'Processes',
    lessons: {
      ps: { title: 'ps — List processes' },
      kill: { title: 'kill — Stop a process' },
      top: { title: 'top — Real-time monitoring' },
      background: { title: 'Background processes' },
      'mission-processus': { title: 'Mission — The machine that crawls' },
    },
  },
  redirection: {
    title: 'Redirection & Pipes',
    lessons: {
      'redirection-sortie': { title: '> and >> — Output redirection' },
      pipes: { title: '| — Pipes' },
      stderr: { title: 'Error redirection' },
      tee: { title: 'tee — Display AND save' },
      'mission-redirection': { title: 'Mission — The faults of the till' },
    },
  },
  verifier: {
    title: 'Check before you run',
    lessons: {
      'effacer-large': { title: 'Deleting several files: look first' },
      ecraser: { title: 'Overwriting a file: check first' },
      'commande-a-coller': { title: 'A command to paste: read it first' },
      'ia-dev-capacites': { title: 'What AI can really do' },
      'ia-dev-limites': { title: 'What AI cannot do' },
      'ia-dev-valider': { title: 'Review a script before you run it' },
    },
  },
  variables: {
    title: 'Variables & Scripts',
    lessons: {
      'env-vars': { title: 'Environment variables' },
      'path-variable': { title: '$PATH — Where commands are found' },
      'shell-config': { title: 'Shell configuration files' },
      'shell-history': { title: 'Shell history — What your commands give away' },
      dotenv: { title: '.env files — Secrets and configuration' },
      scripts: { title: 'Bash scripts — Automate your tasks' },
      cron: { title: 'cron — Schedule tasks' },
      'mission-variables': { title: 'Mission — One script for every team' },
    },
  },
  scripts: {
    title: 'Scripts & automation',
    lessons: {
      conditions: { title: 'if — Let the script decide' },
      boucles: { title: 'Loops — One command, a hundred files' },
      arguments: { title: 'Arguments and exit codes — A script that works everywhere' },
      renommer: { title: 'Batch renaming — Two hundred photos before noon' },
      'lire-une-liste': { title: 'Reading a list — One file, one action per line' },
      'mission-scripts': { title: 'Mission — The accountant\'s spreadsheets' },
    },
  },
  donnees: {
    title: 'Data & calculations',
    lessons: {
      remplacer: { title: 'Replacing text — Change a word everywhere' },
      colonnes: { title: 'Choosing columns — Reading a CSV file' },
      calculer: { title: 'Calculating — Total, average, detail per person' },
      'mission-donnees': { title: 'Mission — The Monday report' },
      python: { title: 'Python — Run and repair a program' },
    },
  },
  personnaliser: {
    title: 'Make your terminal your own',
    lessons: {
      raccourcis: { title: 'Aliases — Your own shortcuts' },
      invite: { title: 'The prompt — A terminal you like' },
      themes: { title: 'Themes and plugins — A terminal ready to use' },
      'theme-perso': { title: 'Your own theme — Your colours, your segments' },
    },
  },
  reseau: {
    title: 'Network & SSH',
    lessons: {
      ping: { title: 'ping — Test connectivity' },
      curl: { title: 'curl — HTTP requests' },
      wget: { title: 'wget — Download files' },
      dns: { title: 'DNS — Resolve domain names' },
      ssh: { title: 'SSH — Secure remote connection' },
      scp: { title: 'scp — Copy files over SSH' },
      'mission-mise-en-ligne': { title: 'Mission — Put a site online' },
    },
  },
  depannage: {
    title: 'Troubleshooting a computer',
    lessons: {
      'fiche-du-poste': { title: 'The sheet of a computer — Knowing where you put your hands' },
      'panne-reseau': { title: '"The Internet is down" — From near to far' },
      services: { title: 'Services — Starting again what stopped' },
      'mission-poste': { title: 'Mission — The slow computer in accounting' },
    },
  },
  administrer: {
    title: 'Managing a system',
    lessons: {
      paquets: { title: 'Software — Installing and updating cleanly' },
      comptes: { title: 'Accounts — An arrival, a departure' },
      groupes: { title: 'Groups — One folder for the whole team' },
      'editeur-nano': { title: 'nano — Changing a file without leaving the terminal' },
      'editeur-vim': { title: 'vim — The editor you find everywhere' },
      'mission-systeme': { title: 'Mission — A morning in accounting' },
    },
  },
  git: {
    title: 'Git Fundamentals',
    lessons: {
      'git-init': { title: 'git init — Initialise a repository' },
      'git-config': { title: 'git config — Set up your identity' },
      'git-add-commit': { title: 'git add & commit — Record your changes' },
      'git-status-log': { title: 'git status & log — Keep an eye on your repository' },
      'git-diff-gitignore': { title: 'git diff & .gitignore — Compare and filter' },
      'git-undo': { title: 'git restore & reset — Undo without panicking' },
      'git-branch': { title: 'git branch — Work with branches' },
      'git-merge': { title: 'git merge — Merge branches' },
      'git-stash': { title: 'git stash — Put your work aside' },
      'git-history': { title: 'git log, show & tag — Read the history' },
      'mission-git': { title: 'Mission — Clean up a repository' },
    },
  },
  'github-collaboration': {
    title: 'GitHub & Collaboration',
    lessons: {
      'git-remote': { title: 'git remote — Connect to the remote repository' },
      'git-push-pull': { title: 'git push & pull — Sync with GitHub' },
      'git-fetch-clone': { title: 'git fetch & clone — Fetch and clone' },
      'cloner-projet': { title: 'Join a project — Clone, explore, begin' },
      'envoi-refuse': { title: 'Push refused — When a colleague was faster' },
      'pull-requests': { title: 'Pull Requests — Code Review & Collaboration' },
      'relire-pull-request': { title: 'Review a Pull Request — Read, try, answer' },
      'merge-strategies': { title: 'Merge strategies — Merge commit, Squash, Rebase' },
      conflicts: { title: 'Merge conflicts — Resolve them like a pro' },
      'github-actions': { title: 'GitHub Actions — Automated CI/CD' },
      'mission-github': { title: 'Mission — Two people, one title' },
    },
  },
  'ia-dev': {
    title: 'AI as a dev tool',
    lessons: {
      'ia-dev-intro': { title: 'AI in 2026: a tool, not an oracle' },
      'ia-dev-prompts-basics': { title: 'Writing a good prompt — the basics' },
      'ia-dev-prompts-avances': { title: 'Advanced prompts — giving technical context' },
      'ia-dev-debug': { title: 'Debugging with AI — a practical workflow' },
      'ia-dev-securite': { title: 'Security & AI — what you must never share' },
      'ia-dev-claude-cli': { title: 'Claude Code CLI — AI in the terminal' },
      'ia-dev-metiers': { title: 'AI by career path' },
      'ia-dev-posture': { title: 'Senior mindset: AI as an amplifier' },
      'ia-dev-workflow': { title: 'Full workflow — from brief to deployment with AI' },
    },
  },
  'securite-offensive': {
    title: 'Offensive security',
    lessons: {
      'methode-pentest': { title: 'The method — A penetration test, from mandate to report' },
      reconnaissance: { title: 'Reconnaissance — Who am I, where am I?' },
      'chasse-aux-secrets': { title: 'The hunt for secrets — Forgotten passwords' },
      'encoder-hacher-chiffrer': { title: 'Encode, hash, encrypt — Three words, three jobs' },
      'elevation-privileges': { title: 'Privilege escalation — From an ordinary account to administrator' },
      'web-ligne-de-commande': { title: 'The web on the command line — What a site shows without meaning to' },
      'durcir-une-machine': { title: 'Hardening a machine — Close what is not needed' },
      'rapport-pentest': { title: 'The report — What the client really buys' },
      'mission-atelier-soir': { title: 'Mission — An evening at Atelier Verdier' },
    },
  },
  journaux: {
    title: 'Logs and detection',
    lessons: {
      'lire-un-journal': { title: 'Reading a log — The memory of the machine' },
      connexions: { title: 'Who came in? — Reading the logins' },
      'force-brute': { title: 'Brute force — Counting to understand' },
      'journal-web': { title: 'The log of a site — Following a visitor' },
      'mission-enquete': { title: 'Mission — The night of the bike shop' },
      'mission-atelier-matin': { title: 'Mission — The next day at Atelier Verdier' },
    },
  },
  'securite-reseau': {
    title: 'Network security',
    lessons: {
      'adresses-reseau': { title: 'Addresses and local network — Who can see me?' },
      'ports-exposes': { title: 'Open ports — Which doors can be seen?' },
      'dns-domaines-trompeurs': { title: 'DNS and deceptive domains — Who is writing to me?' },
      'empreinte-serveur': { title: 'The fingerprint of a server — Is it really the one?' },
      'pare-feu': { title: 'The firewall — Closed by default' },
      'mission-reseau': { title: 'Mission — The audit of the bookshop' },
      'pc-pirate': { title: 'Mission — My PC has been hacked, what do I do?' },
    },
  },
};

export function moduleTitle(mod: Pick<Module, 'id' | 'title'>, locale: Locale): string {
  return (locale === 'en' && CURRICULUM_EN[mod.id]?.title) || mod.title;
}

export function lessonTitle(moduleId: string, lesson: Pick<Lesson, 'id' | 'title'>, locale: Locale): string {
  return (locale === 'en' && CURRICULUM_EN[moduleId]?.lessons[lesson.id]?.title) || lesson.title;
}
