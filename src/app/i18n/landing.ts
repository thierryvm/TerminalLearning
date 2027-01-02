/**
 * Texts of the landing page, in French and English.
 *
 * The French and English home pages are the same component (Landing.tsx):
 * only the words change. Visible strings of Landing.tsx, Showreel.tsx and
 * TerminalPreview.tsx live in LANDING_COPY; the data arrays keep their
 * French text in landingContent.ts and get their English text from
 * LANDING_CONTENT_EN through getLandingContent(). src/test/landingI18n.test.ts
 * checks that both languages have the same keys and the same number of items.
 */
import type { Locale } from './locale';
import {
  FEATURES, ROADMAP_AVAILABLE, ROADMAP_IN_PROGRESS, ROADMAP_PLANNED, FOR_TEACHERS,
  TRUST_BADGES, LEVEL_BADGE, MODULE_PREVIEWS, STATS, ENV_LEVELS, TOTAL_COMMANDS, type RoadmapGroup,
} from '../data/landingContent';
import { CAREER_PATHS, type CareerPath } from '../data/careerPaths';
import type { SelectedEnvironment } from '../context/EnvironmentContext';

// ── Interface strings ─────────────────────────────────────────────────────────

const fr = {
  nav: {
    githubAria: 'Voir le projet sur GitHub',
    switchTo: { to: '/en', lang: 'en', label: 'EN', aria: 'EN — English version' },
    login: 'Se connecter',
    start: 'Commencer',
    paths: 'Parcours',
  },
  hero: {
    badge: 'Gratuit · Open Source · Pour débutants',
    titleStart: 'Maîtrise le terminal',
    titleAccent: 'pas à pas',
    lead: (lessons: number, commands: number) =>
      `${lessons} leçons interactives, ${commands}+ commandes documentées. Pratique réelle dans un terminal simulé — progression sauvegardée, aucune inscription requise.`,
    envTitle: 'Choisis ton environnement',
    wslTitle: 'WSL — bientôt disponible',
    soon: 'bientôt',
    level: (n: number) => `Niveau ${n}`,
    ctaAria: "Commencer l'apprentissage gratuitement",
    cta: "Commencer l'apprentissage",
    careerCta: 'Choisir un parcours métier',
    roadmap: 'Voir la roadmap',
    shareAria: 'Partager Terminal Learning',
    copied: 'Lien copié !',
    share: 'Partager',
    install: "Installer l'app",
  },
  share: {
    url: 'https://terminallearning.dev',
    text: (modules: number) => `Apprends le terminal gratuitement — ${modules} modules interactifs, Linux / macOS / Windows.`,
  },
  showreel: {
    eyebrow: 'En action',
    title: 'Tout ce que Terminal Learning sait faire',
    lead: 'Un terminal qui parle ton système, des exercices vérifiés, une progression claire, un parcours pour ton métier, un tuteur IA et un espace pour les classes.',
  },
  modules: {
    eyebrow: 'Le programme',
    title: (n: number) => `${n} modules progressifs`,
    lead: "Du système de fichiers à Git et à l'IA — cinq niveaux, sans prérequis pour commencer.",
    cardAria: (title: string, description: string) => `Accéder au module ${title} : ${description}`,
    number: (n: number) => `Module ${n}`,
    lessons: (n: number) => `${n} leçons disponibles`,
    included: (n: number) => `${n} modules inclus — aucun compte requis.`,
    careerLink: 'Tu as un métier en tête ? Choisis ton parcours',
    careerFollowing: 'Ton parcours :',
    careerOthers: 'voir les autres parcours',
  },
  careers: {
    eyebrow: 'Parcours par métier',
    title: 'Un chemin tracé pour ton métier',
    lead: 'Les modules sont les mêmes pour tout le monde. Un parcours te dit lesquels suivre en premier pour ton métier, et te mène droit aux leçons qui comptent.',
  },
  features: {
    eyebrow: "L'approche",
    title: 'Pourquoi Terminal Learning ?',
    lead: 'Conçu pour les débutants qui veulent apprendre en faisant.',
  },
  teachers: {
    eyebrow: 'Enseignants et écoles',
    title: 'Le terminal en classe, sans installation',
    lead: "Tes élèves pratiquent dans le navigateur, sur n'importe quel ordinateur de l'école, sans compte obligatoire pour s'entraîner.",
    cta: 'Essayer avec ta classe',
    note: "L'espace enseignant se demande depuis ton profil, une fois connecté. Chaque nouveauté est annoncée dans le changelog.",
  },
  roadmap: {
    eyebrow: 'En toute transparence',
    title: 'Roadmap publique',
    leadStart: "Ce qui est disponible, ce qu'on construit, et ce qui vient ensuite. Le détail de chaque version est dans le",
    changelog: 'changelog',
    available: 'Disponible',
    inProgress: 'En cours',
    later: 'Plus tard',
    showMore: (n: number) => (n === 1 ? 'Voir le dernier point' : `Voir les ${n} autres`),
    showLess: 'Réduire la liste',
  },
  about: {
    badge: 'Projet bénévole · Belgique',
    title: 'À propos du projet',
    p1Start: "Terminal Learning est un projet open source créé avec passion pour rendre l'apprentissage du terminal accessible à tous. L'application restera",
    p1Strong: ' toujours gratuite',
    p1End: ' — sans publicité, sans données vendues, sans friction.',
  },
  support: {
    eyebrow: 'Soutenir le projet',
    title: "Gratuit aujourd'hui, gratuit demain",
    lead: "Toutes les leçons sont ouvertes à tous, et elles le resteront. Si Terminal Learning t'a fait avancer et que l'envie est là, tu peux nous aider à continuer.",
    kofi: {
      title: 'Offrir un café',
      when: 'Une fois',
      text: 'Un petit merci, du montant que tu veux, quand tu veux.',
      cta: 'Ouvrir Ko-fi',
    },
    sponsors: {
      title: 'Devenir sponsor',
      when: 'Une fois',
      text: 'Un coup de pouce directement depuis ton compte GitHub, sans autre compte à créer.',
      cta: 'Ouvrir GitHub Sponsors',
    },
    usesTitle: 'Ce que ton soutien aide à porter',
    uses: [
      { title: 'Du temps', text: 'Écrire les leçons, les tester sur trois systèmes, les traduire et répondre aux signalements.' },
      { title: 'Des outils', text: "Les abonnements d'IA qui servent à construire et à relire l'application." },
      { title: 'De la place pour la suite', text: 'De nouveaux modules et de nouveaux parcours, toujours sans publicité.' },
    ],
    freeStart: "Rien à donner ? C'est très bien aussi. Apprends, partage le lien ou",
    imageLink: "l'image « Je soutiens »",
    image: '/soutien/je-soutiens-terminal-learning.png',
    star: 'ajoute une étoile sur GitHub',
    bug: 'signale un bug',
    freeEnd: 'ou contribue au code, aux leçons et aux traductions.',
    newTab: "s'ouvre dans un nouvel onglet",
  },
  scrollTop: 'Retour en haut',
  footer: {
    aria: 'Pied de page',
    app: 'Application',
    paths: 'Parcours',
    story: 'Notre histoire',
    privacy: 'Confidentialité',
    switchTo: { to: '/en', lang: 'en', label: 'English' },
    madeWith: 'Fait avec',
    love: 'amour',
    inBelgium: 'en Belgique',
  },
  reel: {
    tabsAria: 'Fonctionnalités de Terminal Learning',
    play: 'Relancer la présentation animée',
    pause: 'Mettre en pause la présentation animée',
    scenes: {
      systemes: {
        short: 'Systèmes',
        title: 'Une leçon, trois systèmes',
        caption: 'Linux, macOS ou Windows : chaque leçon te montre les commandes et les réponses de ton propre système.',
      },
      exercices: {
        short: 'Exercices',
        title: "Tu pratiques, l'app vérifie",
        caption: "Tu tapes de vraies commandes dans un terminal simulé, et l'exercice vérifie ce que tu as réellement fait.",
      },
      progression: {
        short: 'Niveaux',
        title: (modules: number) => `${modules} modules, cinq niveaux`,
        caption: "De la navigation à Git et à l'IA, à ton rythme. Ta progression est sauvegardée, même sans compte.",
      },
      parcours: {
        short: 'Parcours',
        title: 'Un parcours pour ton métier',
        caption: (paths: number) => `${paths} parcours, du développement au support informatique : chacun te dit quels modules suivre, dans quel ordre, et pourquoi.`,
      },
      tuteur: {
        short: 'Tuteur IA',
        title: 'Un tuteur qui te met sur la piste',
        caption: "Bloqué ? Le tuteur IA, optionnel et branché sur ta propre clé, t'aide à comprendre plutôt qu'à recopier.",
      },
      classe: {
        short: 'Classe',
        title: 'Une classe en deux minutes',
        caption: "L'enseignant crée une classe et partage son code d'invitation ; les élèves la rejoignent avec leur compte.",
      },
    },
    exercise: {
      title: 'Exercice pratique',
      steps: ['Créez un dossier nommé mon-projet', 'Entrez dans ce dossier', 'Transformez ce dossier en dépôt'],
      done: 'Exercice complété !',
    },
    saved: (done: number, total: number) => `${done} / ${total} modules · sauvegardé`,
    career: { path: 'Parcours', mission: 'Mission', soon: 'en préparation' },
    tutor: {
      name: 'Tuteur IA',
      key: 'optionnel · ta propre clé',
      question: "Pourquoi ça me refuse l'accès ?",
      answerStart: "Le système t'interdit d'exécuter ce fichier. Regarde ses droits avec",
      answerEnd: ' : que vois-tu au début de la ligne ?',
    },
    classroom: {
      space: 'Espace enseignant',
      name: 'Initiation au terminal · 5e B',
      code: "Code d'invitation",
      copied: 'Copié',
      enrolled: 'élèves inscrits',
      isolation: 'Chaque établissement ne voit que ses propres classes.',
    },
  },
};

export type LandingCopy = typeof fr;

const en: LandingCopy = {
  nav: {
    githubAria: 'View the project on GitHub',
    switchTo: { to: '/', lang: 'fr', label: 'FR', aria: 'FR — version française' },
    login: 'Sign in',
    start: 'Start',
    paths: 'Career paths',
  },
  hero: {
    badge: 'Free · Open source · For beginners',
    titleStart: 'Master the terminal',
    titleAccent: 'step by step',
    lead: (lessons: number, commands: number) =>
      `${lessons} interactive lessons, ${commands}+ documented commands. Real practice in a simulated terminal — progress saved, no sign-up required.`,
    envTitle: 'Choose your environment',
    wslTitle: 'WSL — coming soon',
    soon: 'soon',
    level: (n: number) => `Level ${n}`,
    ctaAria: 'Start learning for free',
    cta: 'Start learning',
    careerCta: 'Pick a career path',
    roadmap: 'See the roadmap',
    shareAria: 'Share Terminal Learning',
    copied: 'Link copied!',
    share: 'Share',
    install: 'Install the app',
  },
  share: {
    url: 'https://terminallearning.dev/en',
    text: (modules: number) => `Learn the terminal for free — ${modules} interactive modules, Linux / macOS / Windows.`,
  },
  showreel: {
    eyebrow: 'In action',
    title: 'Everything Terminal Learning can do',
    lead: 'A terminal that speaks your system, checked exercises, clear progress, a path for your job, an AI tutor and a space for classes.',
  },
  modules: {
    eyebrow: 'The curriculum',
    title: (n: number) => `${n} progressive modules`,
    lead: 'From the file system to Git and AI — five levels, no prerequisites to start.',
    cardAria: (title: string, description: string) => `Open the ${title} module: ${description}`,
    number: (n: number) => `Module ${n}`,
    lessons: (n: number) => `${n} lessons available`,
    included: (n: number) => `${n} modules included — no account required.`,
    careerLink: 'Have a job in mind? Pick your path',
    careerFollowing: 'Your path:',
    careerOthers: 'see the other paths',
  },
  careers: {
    eyebrow: 'Career paths',
    title: 'A path mapped out for your job',
    lead: 'The modules are the same for everyone. A path tells you which ones to take first for your job, and leads you straight to the lessons that matter.',
  },
  features: {
    eyebrow: 'The approach',
    title: 'Why Terminal Learning?',
    lead: 'Built for beginners who want to learn by doing.',
  },
  teachers: {
    eyebrow: 'Teachers and schools',
    title: 'The terminal in class, with nothing to install',
    lead: 'Your students practise in the browser, on any school computer, with no account needed to train.',
    cta: 'Try it with your class',
    note: 'Ask for the teacher space from your profile once signed in. Every new feature is announced in the changelog.',
  },
  roadmap: {
    eyebrow: 'In the open',
    title: 'Public roadmap',
    leadStart: "What's available, what we're building, and what comes next. Every release is detailed in the",
    changelog: 'changelog',
    available: 'Available',
    inProgress: 'In progress',
    later: 'Later',
    showMore: (n: number) => (n === 1 ? 'Show the last one' : `Show the ${n} others`),
    showLess: 'Show fewer',
  },
  about: {
    badge: 'Volunteer project · Belgium',
    title: 'About the project',
    p1Start: 'Terminal Learning is an open-source project built with care to make learning the terminal accessible to everyone. The app will',
    p1Strong: ' always be free',
    p1End: ' — no ads, no data sold, no friction.',
  },
  support: {
    eyebrow: 'Support the project',
    title: 'Free today, free tomorrow',
    lead: 'Every lesson is open to everyone, and will stay that way. If Terminal Learning helped you move forward and you feel like it, you can help us keep going.',
    kofi: {
      title: 'Buy us a coffee',
      when: 'One time',
      text: 'A small thank-you, for any amount, whenever you like.',
      cta: 'Open Ko-fi',
    },
    sponsors: {
      title: 'Become a sponsor',
      when: 'One time',
      text: 'A helping hand straight from your GitHub account, with no other account to create.',
      cta: 'Open GitHub Sponsors',
    },
    usesTitle: 'What your support helps carry',
    uses: [
      { title: 'Time', text: 'Writing the lessons, testing them on three systems, translating them and answering reports.' },
      { title: 'Tools', text: 'The AI subscriptions used to build and proofread the app.' },
      { title: 'Room for what comes next', text: 'New modules and new career paths, still without ads.' },
    ],
    freeStart: 'Nothing to give? That is perfectly fine too. Learn, share the link or',
    imageLink: 'the “I support” image',
    image: '/soutien/i-support-terminal-learning.png',
    star: 'star the project on GitHub',
    bug: 'report a bug',
    freeEnd: 'or contribute code, lessons and translations.',
    newTab: 'opens in a new tab',
  },
  scrollTop: 'Back to top',
  footer: {
    aria: 'Footer',
    app: 'App',
    paths: 'Career paths',
    story: 'Our story',
    privacy: 'Privacy',
    switchTo: { to: '/', lang: 'fr', label: 'Français' },
    madeWith: 'Made with',
    love: 'love',
    inBelgium: 'in Belgium',
  },
  reel: {
    tabsAria: 'Terminal Learning features',
    play: 'Resume the animated tour',
    pause: 'Pause the animated tour',
    scenes: {
      systemes: {
        short: 'Systems',
        title: 'One lesson, three systems',
        caption: 'Linux, macOS or Windows: every lesson shows you the commands and the answers of your own system.',
      },
      exercices: {
        short: 'Exercises',
        title: 'You practise, the app checks',
        caption: 'You type real commands in a simulated terminal, and the exercise checks what you actually did.',
      },
      progression: {
        short: 'Levels',
        title: (modules: number) => `${modules} modules, five levels`,
        caption: 'From navigation to Git and AI, at your own pace. Your progress is saved, even without an account.',
      },
      parcours: {
        short: 'Paths',
        title: 'A path for your job',
        caption: (paths: number) => `${paths} paths, from development to IT support: each one tells you which modules to take, in what order, and why.`,
      },
      tuteur: {
        short: 'AI tutor',
        title: 'A tutor that puts you on the right track',
        caption: 'Stuck? The AI tutor, optional and running on your own key, helps you understand rather than copy.',
      },
      classe: {
        short: 'Class',
        title: 'A class in two minutes',
        caption: 'The teacher creates a class and shares its invitation code; students join it with their account.',
      },
    },
    exercise: {
      title: 'Practical exercise',
      steps: ['Create a folder named mon-projet', 'Go into this folder', 'Turn this folder into a repository'],
      done: 'Exercise completed!',
    },
    saved: (done: number, total: number) => `${done} / ${total} modules · saved`,
    career: { path: 'Path', mission: 'Mission', soon: 'coming soon' },
    tutor: {
      name: 'AI tutor',
      key: 'optional · your own key',
      question: 'Why is access denied?',
      answerStart: "The system won't let you run this file. Check its permissions with",
      answerEnd: ': what do you see at the start of the line?',
    },
    classroom: {
      space: 'Teacher space',
      name: 'Intro to the terminal · Class 8B',
      code: 'Invitation code',
      copied: 'Copied',
      enrolled: 'enrolled students',
      isolation: 'Each school only sees its own classes.',
    },
  },
};

export const LANDING_COPY: Record<Locale, LandingCopy> = { fr, en };

// ── Data arrays in English ────────────────────────────────────────────────────

interface Text { title: string; description: string }

export const LANDING_CONTENT_EN = {
  features: [
    { title: 'A terminal to practise in', description: 'Type real commands in a simulated terminal that answers like the one on your system. Nothing can break.' },
    { title: (commands: number) => `${commands}+ documented commands`, description: 'Every command with its syntax, examples, common mistakes and the variant for each environment.' },
    { title: 'Progress saved', description: 'Pick up exactly where you left off. Sign in only if you want to sync across devices.' },
    { title: '100% free & open source', description: 'No mandatory sign-up, no paywall, no aggressive tracking. Just learning.' },
  ],
  roadmapAvailable: [
    {
      group: 'Learn',
      items: [
        '20 progressive modules, from navigation to cybersecurity',
        'A terminal to practise in: pipes, redirections, scripts, Git',
        'Scripts that decide and repeat, in bash and PowerShell',
        'Data files cleaned, filtered and added up, without a spreadsheet',
        'A first lesson in real Python, run in your browser',
        'A broken computer to repair: network, services, disk, on Windows too',
        'A system to manage: software, accounts, groups, the nano and vim editors',
        'A real Linux in your browser, with three outages to repair',
        'Sort, count, cut and compare text, with real questions',
        'In every module, a mission without a given command or a full project',
        'Your terminal your way: shortcuts, prompt, and a theme in your own colours',
        'Security from both sides: attack, detect, react to a break-in',
        (commands: number) => `A reference of ${commands}+ commands, every example ready to try`,
        'Linux, macOS and Windows: every lesson adapts to your system',
      ],
    },
    {
      group: 'Paths and classes',
      items: [
        '8 paths, one of them to start your computing studies: what to do, when and why',
        'The whole site and app in French and English',
        'A teacher space on request: classes, invitation code, assignments, and a guide to using it with a class',
        'Hint-free tests to pass the three levels of every career path',
        'Passed lessons verified by the server, visible to the teacher',
        'Teacher evaluations',
        'A certificate to share, with the career path levels and lessons passed',
      ],
    },
    {
      group: 'For schools',
      items: [
        'Launch Terminal Learning from a Moodle course, account linked, grade sent back to the gradebook',
        'A school that manages its own teachers: invitations, requests, departures',
      ],
    },
    {
      group: 'With confidence',
      items: [
        'Free, ad-free, no account required',
        'An optional AI tutor with your own key',
        'A written reply to every report, read inside the app',
        'Keyboard and mobile accessible, data protected (GDPR)',
        'Every change checked by more than 4,000 tests',
      ],
    },
  ],
  roadmapInProgress: [
    {
      group: 'With a first school',
      items: [
        'A full trial with real students, a course linked to a class',
      ],
    },
    {
      group: 'An ever more faithful terminal',
      items: [
        'Answers identical to a real bash or PowerShell',
        'Multi-step exercises, checked against what you actually did',
      ],
    },
  ],
  roadmapPlanned: [
    { group: 'Even more languages', items: ['Dutch and German'] },
    {
      group: 'Other tools for schools',
      items: [
        'Other course platforms (Canvas…)',
        'Recognised skill badges',
      ],
    },
  ],
  forTeachers: [
    { title: 'Today, with nothing to ask for', description: 'Your students open the site and practise right away: no account, no install. Free access opens every lesson in one click.' },
    { title: 'A teacher space, on request', description: "Ask for it from your profile. Once approved, you create a class, share an invitation code, set a career path as an assignment and follow each student's progress." },
    { title: 'A school space', description: 'A school, university or training centre invites, approves and removes its own teachers, and only sees its own classes. It opens on request.' },
  ],
  trustBadges: ['A+ Security Rating', '100% Open Source', 'Free Forever', 'Data protected (GDPR)', '4,000+ tests · CI green'],
  stats: ['Modules', 'Lessons', 'Commands', 'Environments'],
  modules: {
    navigation: { title: 'Navigation', description: 'Find your way around the file system' },
    fichiers: { title: 'Files & Folders', description: 'Create, copy, move and delete files and folders' },
    lecture: { title: 'Reading files', description: 'Display, search and analyse the contents of files' },
    permissions: { title: 'Permissions', description: 'Control who can access files and folders' },
    processus: { title: 'Processes', description: 'Manage running programs' },
    redirection: { title: 'Redirection & Pipes', description: 'Chain commands and redirect data streams' },
    verifier: { title: 'Check before you run', description: 'Read a command found on the web or suggested by an AI, then accept it, correct it or refuse it' },
    variables: { title: 'Variables & Scripts', description: 'Master environment variables, config files and automation' },
    scripts: { title: 'Scripts & automation', description: 'Conditions, loops, arguments, bulk renaming: put the computer to work for you' },
    donnees: { title: 'Data & calculations', description: 'Replace, filter columns, add up: get a report out of a data file, without a spreadsheet' },
    personnaliser: { title: 'Make your terminal your own', description: 'Shortcuts, prompt, themes, colours: a terminal you like, on Linux, macOS and Windows' },
    reseau: { title: 'Network & SSH', description: 'Test connectivity, make HTTP requests and connect to remote servers' },
    depannage: { title: 'Troubleshooting a computer', description: 'The sheet of a computer, a network failure, a stopped service: the moves of a technician, then a real investigation on a fictional machine' },
    administrer: { title: 'Managing a system', description: 'Software, accounts, groups, settings with nano and vim: the daily life of whoever looks after a server' },
    git: { title: 'Git Fundamentals', description: "Master version control with Git — every professional developer's essential tool" },
    'github-collaboration': { title: 'GitHub & Collaboration', description: 'Sync with remote repositories, open pull requests and collaborate like a team at work' },
    'securite-offensive': { title: 'Offensive security', description: 'Attack to defend better: search, prove, fix, harden, write the report, on made-up machines' },
    journaux: { title: 'Logs and detection', description: 'The defender\'s side: read a log, spot an intrusion, follow the attacker and lead the investigation, on made-up machines' },
    'securite-reseau': { title: 'Network security', description: 'What a machine shows to the network: addresses, open ports, deceptive domains, server fingerprints, firewall, and what to do when a PC is hacked, on made-up machines' },
    'ia-dev': { title: 'AI as a dev tool', description: 'Use AI to amplify your skills — from prompt to deployment' },
  } as Record<string, Text>,
  envLevels: {
    linux: [
      { label: 'Navigation & files', description: "You move around, create, copy and read files — you're no longer lost in a terminal." },
      { label: 'System & search', description: 'You watch processes, filter content and chain commands — everyday developer use.' },
      { label: 'Automation & network', description: 'You write scripts, connect remotely and version your code with Git.' },
    ],
    macos: [
      { label: 'Navigation & files', description: 'You move around the macOS file system and open apps from the terminal.' },
      { label: 'System & search', description: 'You control processes, search inside files and chain commands.' },
      { label: 'Network & automation', description: 'You connect remotely, download files and version your code with Git.' },
    ],
    windows: [
      { label: 'Navigation & files', description: 'You find your way in PowerShell, create and read files — solid Windows basics.' },
      { label: 'System & search', description: 'You manage processes, search inside files and control access rights.' },
      { label: 'Developer & automation', description: 'You download files, run background jobs and version your code with Git.' },
    ],
  } as Record<SelectedEnvironment, { label: string; description: string }[]>,
  careers: {
    developpeur: { title: 'Web and app developer', audience: 'You code or want to code, and the terminal still slows you down.' },
    'admin-systeme-devops': { title: 'System administration and DevOps', audience: 'You are aiming for servers, infrastructure or automation.' },
    data: { title: 'Data and science', audience: 'You analyse data, in a company or in research.' },
    cybersecurite: {
      title: 'Cybersecurity (defensive)',
      audience: 'You want to protect systems and understand what happens on them.',
      why: [
        'Move fast around an unfamiliar system.',
        'Find a forgotten backup or an unusually large file.',
        'Search logs and count what comes up the most.',
        'Spot a file that is too open and know who can become administrator.',
        "Identify a process that shouldn't be there.",
        'Isolate the suspicious lines of a long log.',
        'Recognise the fake "prove you are human" page, which makes people paste a booby-trapped command.',
        'Read back what commands left behind, passwords included.',
        'Automate a check, and understand what a script found on a machine does.',
        'Keep the useful columns of an export, and count by address or by account.',
        'Understand connections and SSH keys.',
        'See a machine through the eyes of an attacker, then close what they would have found. The last mission leaves traces: you will find them right after.',
        'The heart of the job: read the logs, spot the intrusion, piece the facts together, seal the evidence, then repair.',
        'Know what your machine shows to the network, check who you are talking to and close the rest. Then take back control of a hacked PC.',
      ],
      mission: 'Who logged in last night?',
    },
    'hacking-ethique': { title: 'Ethical hacking (penetration testing)', audience: 'You want to learn how to attack a system so you can defend it better.' },
    'support-informatique': { title: 'IT support', audience: 'You fix workstations and help users day to day.' },
    'creatifs-bureautique': { title: 'Creatives and office work', audience: 'Photographer, videographer, assistant: you handle a lot of files.' },
    'enseignants-etudiants': { title: 'Starting your computing studies', audience: 'You are starting computing studies or training, and the terminal is new to you.' },
  } as Record<string, { title: string; audience: string; why?: string[]; mission?: string }>,
};

// ── Localised content ─────────────────────────────────────────────────────────

const EN = LANDING_CONTENT_EN;

function pick<T>(list: readonly T[], i: number, what: string): T {
  const value = list[i];
  if (value === undefined) throw new Error(`Missing English text for ${what} #${i}`);
  return value;
}

function text(value: string | ((n: number) => string), n: number): string {
  return typeof value === 'function' ? value(n) : value;
}

function roadmapEn(fr: readonly RoadmapGroup[], en: typeof EN.roadmapAvailable, commands: number): RoadmapGroup[] {
  return fr.map((group, g) => ({
    group: pick(en, g, 'roadmap group').group,
    items: group.items.map((_, i) => text(pick(pick(en, g, 'roadmap group').items, i, `${group.group} item`), commands)),
  }));
}

function buildEnglish() {
  const commands = TOTAL_COMMANDS;
  return {
    FEATURES: FEATURES.map((f, i) => {
      const t = pick(EN.features, i, 'feature');
      return { ...f, title: text(t.title, commands), description: t.description };
    }),
    ROADMAP_AVAILABLE: roadmapEn(ROADMAP_AVAILABLE, EN.roadmapAvailable, commands),
    ROADMAP_IN_PROGRESS: roadmapEn(ROADMAP_IN_PROGRESS, EN.roadmapInProgress, commands),
    ROADMAP_PLANNED: roadmapEn(ROADMAP_PLANNED, EN.roadmapPlanned, commands),
    FOR_TEACHERS: FOR_TEACHERS.map((item, i) => ({ ...item, ...pick(EN.forTeachers, i, 'teachers item') })),
    TRUST_BADGES: TRUST_BADGES.map((b, i) => ({ ...b, label: pick(EN.trustBadges, i, 'trust badge') })),
    LEVEL_BADGE: Object.fromEntries(
      Object.entries(LEVEL_BADGE).map(([k, b]) => [k, { ...b, label: LANDING_COPY.en.hero.level(Number(k)) }]),
    ) as typeof LEVEL_BADGE,
    MODULE_PREVIEWS: MODULE_PREVIEWS.map((m) => ({ ...m, ...(EN.modules[m.id] ?? {}) })),
    STATS: STATS.map((s, i) => ({ ...s, label: pick(EN.stats, i, 'stat') })),
    ENV_LEVELS: Object.fromEntries(
      (Object.keys(ENV_LEVELS) as SelectedEnvironment[]).map((env) => [
        env,
        ENV_LEVELS[env].map((lvl, i) => ({ ...lvl, ...pick(EN.envLevels[env] ?? [], i, `${env} level`) })),
      ]),
    ) as typeof ENV_LEVELS,
  };
}

export type LandingContent = ReturnType<typeof buildEnglish>;

const FRENCH: LandingContent = {
  FEATURES, ROADMAP_AVAILABLE: [...ROADMAP_AVAILABLE], ROADMAP_IN_PROGRESS: [...ROADMAP_IN_PROGRESS],
  ROADMAP_PLANNED: [...ROADMAP_PLANNED], FOR_TEACHERS: [...FOR_TEACHERS], TRUST_BADGES: [...TRUST_BADGES],
  LEVEL_BADGE, MODULE_PREVIEWS, STATS, ENV_LEVELS,
};

let english: LandingContent | undefined;

/** The landing page's data arrays, with their text in the given language. */
export function getLandingContent(locale: Locale): LandingContent {
  if (locale === 'fr') return FRENCH;
  english ??= buildEnglish();
  return english;
}

/** Career paths with their visible text in the given language (slug, steps and links unchanged). */
export function getCareerPaths(locale: Locale): readonly CareerPath[] {
  if (locale === 'fr') return CAREER_PATHS;
  return CAREER_PATHS.map((path) => {
    const t = EN.careers[path.slug];
    if (!t) return path;
    return {
      ...path,
      title: t.title,
      audience: t.audience,
      steps: path.steps.map((step, i) => ({ ...step, why: t.why?.[i] ?? step.why })),
      mission: t.mission ? { ...path.mission, title: t.mission } : path.mission,
    };
  });
}
