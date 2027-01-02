/**
 * Career path pages (/parcours and /en/parcours) in each language.
 *
 * The French text of the paths themselves stays in data/careerPaths.ts; the
 * English text below is laid over it by slug, so steps, lessons and links
 * are the same objects in both languages. Guarded by src/test/i18n/.
 */
import { CAREER_PATHS, type CareerPath } from '../data/careerPaths';
import type { PageSeo } from '../data/pageSeo';
import type { Locale } from './locale';
import { localizePath } from './paths';

const fr = {
  navAria: 'Navigation des parcours',
  allPaths: 'Tous les parcours',
  indexTitle: 'Parcours par métier',
  indexIntro:
    'Les modules sont les mêmes pour tout le monde. Un parcours te dit lesquels suivre en premier pour ton métier, et mène droit aux leçons qui comptent. Gratuit, sans compte, sur Linux, macOS et Windows.',
  jobsCount: (n: number) => `${n} métiers`,
  modulesCount: (n: number) => `${n} modules`,
  modulesInOrder: (n: number, first: string, last: string) => `${n} modules dans l'ordre, de ${first} à ${last}`,
  keyLessons: (n: number) => `${n} leçons clés`,
  open: 'Voir le parcours',
  stepLessons: 'Leçons clés',
  indexOutro:
    'Terminal Learning simule fidèlement le terminal, pas les outils propres à chaque métier. Pour ceux-là, chaque parcours t’oriente vers des ressources gratuites reconnues.',
  following: 'Tu suis ce parcours : tes leçons te le rappellent.',
  unfollow: 'Ne plus suivre',
  follow: 'Suivre ce parcours',
  yourPath: 'Ton parcours',
  replaces: (title: string) => `Remplace le parcours ${title}.`,
  savedLocally: 'Enregistré sur cet appareil, sans compte.',
  eyebrow: 'Parcours',
  briefTitle: 'Comment t’en servir',
  startFirst: 'Commencer la première leçon',
  teachers: 'Tu enseignes ? Ce parcours est pour tes élèves. Pour l’utiliser avec eux :',
  stepsTitle: 'Les modules, dans l’ordre',
  stepsIntro: 'Chaque lien ouvre la leçon. Son terminal s’ouvre quand les modules d’avant sont terminés ; si tu connais déjà les bases, tu peux tout débloquer depuis la leçon.',
  soonTitle: 'Bientôt dans ce parcours',
  mission: (title: string) => `Mission : ${title}`,
  missionNote: 'En préparation, sur des données fictives.',
  nextTitle: 'Et ensuite',
  nextIntro: 'Des ressources gratuites et externes, pour les outils que ce simulateur ne reproduit pas.',
  machine: 'Réparer un vrai Linux en panne',
  machineNote: 'Un vrai Debian démarre dans le navigateur, avec trois pannes à trouver. À faire après les leçons, sur un ordinateur.',
  machineStep: 'Répare une vraie machine',
  machineWhy: 'Tu as maintenant toute la théorie. Un vrai Linux démarre dans ton navigateur, avec une panne à trouver. Il s’ouvre quand les leçons utiles sont faites.',
  newTab: '(nouvel onglet)',
  seo: {
    indexTitle: 'Parcours par métier — Terminal Learning | Apprendre le terminal pour ton métier',
    indexDescription:
      'Développeur, admin système, data, cybersécurité, hacking éthique, support informatique, créatifs, études en informatique : le chemin à suivre dans les modules du terminal pour ton métier, avec des liens directs vers les leçons. Gratuit, Linux, macOS et Windows.',
    pathTitle: (title: string) => `Parcours ${title} — apprendre le terminal | Terminal Learning`,
    pathDescription: (audience: string) =>
      `${audience} Les modules du terminal à suivre dans l'ordre, les leçons clés en lien direct et des ressources gratuites pour la suite. Gratuit, sans compte, Linux, macOS et Windows.`,
    notFoundTitle: 'Parcours introuvable — Terminal Learning',
  },
};

export type PathsCopy = typeof fr;

const en: PathsCopy = {
  navAria: 'Career paths navigation',
  allPaths: 'All paths',
  indexTitle: 'Career paths',
  indexIntro:
    'The modules are the same for everyone. A path tells you which ones to take first for your job, and leads straight to the lessons that matter. Free, no account needed, on Linux, macOS and Windows.',
  jobsCount: (n: number) => `${n} jobs`,
  modulesCount: (n: number) => `${n} modules`,
  modulesInOrder: (n: number, first: string, last: string) => `${n} modules in order, from ${first} to ${last}`,
  keyLessons: (n: number) => `${n} key lessons`,
  open: 'View the path',
  stepLessons: 'Key lessons',
  indexOutro:
    'Terminal Learning faithfully simulates the terminal, not the tools specific to each job. For those, each path points you to well-regarded free resources.',
  following: 'You are following this path: your lessons will remind you.',
  unfollow: 'Stop following',
  follow: 'Follow this path',
  yourPath: 'Your path',
  replaces: (title: string) => `Replaces the ${title} path.`,
  savedLocally: 'Saved on this device, no account needed.',
  eyebrow: 'Career path',
  briefTitle: 'How to use it',
  startFirst: 'Start the first lesson',
  teachers: 'Do you teach? This path is for your students. To use it with them:',
  stepsTitle: 'The modules, in order',
  stepsIntro:
    'Each link opens the lesson. Its terminal opens once the earlier modules are done; if you already know the basics, you can unlock everything from the lesson.',
  soonTitle: 'Coming soon to this path',
  mission: (title: string) => `Mission: ${title}`,
  missionNote: 'In preparation, on fictional data.',
  nextTitle: 'What next',
  nextIntro: 'Free external resources, for the tools this simulator does not reproduce.',
  machine: 'Repair a real Linux that broke',
  machineNote: 'A real Debian starts in your browser, with three outages to find. To do after the lessons, on a computer.',
  machineStep: 'Repair a real machine',
  machineWhy: 'You now have all the theory. A real Linux starts in your browser, with an outage to find. It opens once the lessons it needs are done.',
  newTab: '(new tab)',
  seo: {
    indexTitle: 'Career paths — Terminal Learning | Learn the terminal for your job',
    indexDescription:
      'Developer, sysadmin, data, cybersecurity, ethical hacking, IT support, creatives, computing studies: the route to follow through the terminal modules for your job, with direct links to the lessons. Free, Linux, macOS and Windows.',
    pathTitle: (title: string) => `${title} path — learn the terminal | Terminal Learning`,
    pathDescription: (audience: string) =>
      `${audience} The terminal modules to take in order, the key lessons one click away and free resources for what comes next. Free, no account needed, Linux, macOS and Windows.`,
    notFoundTitle: 'Path not found — Terminal Learning',
  },
};

export const PATHS_COPY: Record<Locale, PathsCopy> = { fr, en };

/** The visible text of one career path. `why` and `upcoming` follow the order of the French data. */
export interface CareerPathText {
  title: string;
  audience: string;
  intro: string;
  brief: { what: string; when: string; why: string };
  why: string[];
  upcoming: string[];
  mission: { title: string; pitch: string };
  charter?: { title: string; points: string[] };
}

export const CAREER_PATHS_EN: Record<string, CareerPathText> = {
  developpeur: {
    title: 'Web and app developer',
    audience: 'You code or want to code, and the terminal still slows you down.',
    intro:
      'A developer spends the day between the editor and the terminal: starting a project, searching through the code, versioning with Git, collaborating on GitHub. This path goes straight to those everyday moves.',
    brief: {
      what: 'Open the first lesson, read the theory, then do the exercise in the terminal on the page. Then repeat the same moves in a project of your own.',
      when: 'Alongside learning to code, one lesson at a time and in order. When a step feels easy, move on to the next one, then try the exam of the level.',
      why: 'Starting a project, tracking down an error, sharing your code: these moves come back every day. This path does not teach you to program: for that, also follow one of the courses suggested at the bottom of the page.',
    },
    why: [
      'Find your way around a project without a mouse.',
      "Create, move and tidy up a project's files.",
      'Make a script executable without opening its rights to everyone.',
      'Spot a forgotten local server and stop it to free its port.',
      'Chain commands and filter output that is too long.',
      'Review a command or a script suggested by an AI before you run it in your project.',
      'Understand environment variables, protect your secrets and write a first script.',
      'Write a script that checks before acting, handles several files and says whether it succeeded.',
      'Change an address or a version in a whole file, and be able to go back.',
      'Create your own shortcuts and see your Git branch at every command, in a terminal you like.',
      'Query an API without a browser and connect to a server with an SSH key.',
      'Correct a file directly on a server, and get out of vim when Git opens it without warning.',
      'Version your work, the tool every recruiter expects.',
      'Pull Requests, teamwork and automated tests, as in a company.',
      'Use AI as a tool, without trusting it blindly.',
    ],
    upcoming: [],
    mission: {
      title: 'The build is broken',
      pitch: 'Read a fictional error log and track down the commit that broke everything.',
    },
  },
  'admin-systeme-devops': {
    title: 'System administration and DevOps',
    audience: 'You are aiming for servers, infrastructure or automation.',
    intro:
      'A system administrator lives in the terminal, often remotely, with no graphical interface. Permissions, processes, network, SSH: this path builds the reflexes of the job.',
    brief: {
      what: 'Do the lessons in order, on Linux if you can: it is the system most servers run, and the one used in the exams for this job.',
      when: 'Before you touch a real server, then alongside it. Take the exam at the end of each level, before starting the next one.',
      why: 'On a server there is often nothing but the terminal, and a mistake is expensive. Here you can get it wrong without breaking anything. To aim for a job, you will also need practice on real machines: the links at the bottom of the page take you there.',
    },
    why: [
      'Find your way around a server you cannot see.',
      'Handle files and folders with no safety net.',
      'Read logs, count what comes up again and see what changed in a configuration.',
      'Who is allowed to do what: the foundation of server security.',
      'Monitor what is running and stop what goes off the rails.',
      'Filter output and keep a record in a file.',
      'On a server, nothing comes back from a recycle bin: read a command found online before you paste it.',
      'Configure the environment and automate your first tasks.',
      'The daily work of the job: a script that refuses a bad request, handles a whole list and returns a code the other tools can read.',
      'Correct a configuration in one line, then get a figure out of a long report.',
      'Shorten what you type all day, and always see which machine you are on.',
      'Test a connection and work remotely over SSH.',
      'Take the state of a machine, follow a network failure and start a service again with systemctl.',
      'The heart of the job: install and update, open and close accounts, share a folder, correct a setting remotely.',
      'Close what is not needed, without cutting off your own access to the server.',
      'Find the service that stopped last night, and who logged in.',
      'Check which ports your servers expose, and set the firewall without locking yourself out.',
    ],
    upcoming: [],
    mission: {
      title: 'The server is overloaded',
      pitch: 'Find out what is filling the disk and which service stopped last night.',
    },
  },
  data: {
    title: 'Data and science',
    audience: 'You analyse data, in a company or in research.',
    intro:
      'Before Python or a spreadsheet, the terminal can open a file of several million lines, filter it and summarise it in a single command. This path lays that groundwork.',
    brief: {
      what: 'Do the lessons in order, then replay the commands on a copy of one of your own files, a CSV export for example.',
      when: 'Before learning Python or SQL, or as soon as a file gets too big for your spreadsheet. Take the exam when you can filter and count without rereading the lesson.',
      why: 'You will be able to check, clean and summarise a file in a few commands, and do it again next month without starting over. Python, SQL and statistics are learned elsewhere: the links at the bottom of the page take you there.',
    },
    why: [
      'Find your datasets.',
      'Organise raw data and results.',
      'Explore a huge file, take a column out of it, sort it, count it, and summarise a first CSV.',
      'Make the script that replays an analysis executable.',
      'Chain filtering, sorting and counting with pipes.',
      'Check the figure or the command of an AI at the source, and keep your original data intact.',
      'Prepare your first scripts that replay an analysis.',
      'Replay the same analysis on a new file, or on a hundred, without typing it again.',
      'The heart of the job without a spreadsheet: clean, filter, add up, deliver a report that is right, then repair a first Python program.',
    ],
    upcoming: ['CSV data: going further'],
    mission: {
      title: 'The Monday report',
      pitch: 'Summarise a CSV file of fictional sales in a few commands.',
    },
  },
  cybersecurite: {
    title: 'Cybersecurity (defensive)',
    audience: 'You want to protect systems and understand what is happening on them.',
    intro:
      'Security starts with knowing how to read a system: who has access to what, what is running, who logged in. This path lays those foundations. Attack tools are not simulated here: we point you to platforms built for that.',
    brief: {
      what: 'Do the lessons in order, on Linux if you can: the exams for this job take place on Linux. With each command, ask yourself what it tells you about the machine.',
      when: 'Before the challenge platforms, which assume you already know how to use the terminal. Take the exam at the end of each level.',
      why: 'To spot an intrusion, you first need to know what a normal system looks like. This is a solid base in defence, not complete training: carry on with the labs listed at the bottom of the page.',
    },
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
    upcoming: ['Workstation hygiene and security'],
    mission: {
      title: 'Who logged in last night?',
      pitch: 'Spot suspicious login attempts in a fictional log.',
    },
  },
  'hacking-ethique': {
    title: 'Ethical hacking (penetration testing)',
    audience: 'You want to learn how to attack a system so you can defend it better.',
    intro:
      'A penetration tester gets into a system with the written consent of its owner, finds the flaws before the criminals do, then explains how to close them. It all happens in the terminal: searching, finding what is hidden, spotting a permission that is too wide or a forgotten secret. Here, everything takes place on fictional servers, and every flaw you find must also be fixed.',
    brief: {
      what: 'Read the charter first, just below. Then do the lessons in order, on Linux if you can: the exams for this job take place on Linux.',
      when: 'Before labs such as Root-Me or TryHackMe. Keep the penetration testing module for later: it uses everything you learn before it.',
      why: 'Finding a flaw is not enough: you have to prove it, fix it and explain it. To make it your job, add the labs at the bottom of the page and a recognised certification.',
    },
    why: [
      'See hidden files, the first reflex of any reconnaissance.',
      'Find in one command what is lying around: a .env, a key, a backup.',
      'Search files and logs for a clue, then sort what comes out.',
      'A permission that is too wide is the classic way in, a SUID root program the shortcut to the top, and sudo the key to the safe.',
      'See what is running, and under which account.',
      'Sort a large amount of data and keep your loot in a file.',
      'Read a script found online before you run it: it may target your own machine.',
      'Secrets left in the shell history or a .env file, and the list of scheduled tasks, which an attacker always reads.',
      'Read someone else’s script to find its mistake, and repeat a check without typing it again.',
      'Understand SSH keys and query a web server.',
      'Find a password forgotten in the history of a repository.',
      'A complete test, from mandate to report: reconnaissance, forgotten passwords, privilege escalation, web site, hardening. Then a mission with no command given.',
      'See the attack from the other side: the traces you leave, and how a defender finds you. The same case, the next morning.',
      'Read a machine from the network, unmask a fake sender or a fake server, then close the doors. And live a break-in from the victim\'s side.',
    ],
    upcoming: [],
    mission: {
      title: 'The small business server',
      pitch: "With the client's written authorisation, capture the flags on their server, fix every flaw, then write the report.",
    },
    charter: {
      title: 'The charter, before the first command',
      points: [
        'Getting into a system without its owner’s permission is a criminal offence, in Belgium as in France, even "just to look".',
        'A test is always done with written authorisation and within the agreed scope, no more, no less.',
        'In Belgium, the law of 26 April 2024 (NIS2, in force since 18 October 2024) protects someone who finds a flaw in good faith, under strict conditions: stay proportionate, report it to the organisation and to the Centre for Cybersecurity Belgium within 24 hours, then in full within 72 hours, and not make it public without that Centre’s agreement. Some systems (police, intelligence, justice) require an agreement before any test.',
        'Here, everything takes place on fictional servers, in the simulator. To practise on real machines, use the platforms built for that (see "What next").',
      ],
    },
  },
  'support-informatique': {
    title: 'IT support',
    audience: 'You troubleshoot computers and help users day to day.',
    intro:
      'In support, the terminal is faster than ten settings windows: finding a file, seeing what is slowing a computer down, testing the connection. This path works just as well on Windows (PowerShell) as on Linux and macOS.',
    brief: {
      what: 'First choose the system of the computers you troubleshoot, Windows for example, then do the lessons in order.',
      when: 'One lesson between two tickets, or before you start in support. When you can repeat a move without rereading the lesson, try it on your own computer, then take the exam of the level.',
      why: 'You find the cause of the problem faster, and you keep a record to attach to the ticket. Dealing with users is something you learn on the job.',
    },
    why: [
      'Get to grips with an unknown computer and find a misplaced file.',
      'Copy, restore and tidy up without breaking anything.',
      'Read a configuration file or a log.',
      'Know when an action needs administrator rights, and when to do without them.',
      'Find the program that is slowing the computer to a crawl.',
      'Keep the result of a diagnosis in a file to attach to the ticket.',
      'Explain to a colleague why that line must not be pasted, and check the ones you run on their computer.',
      'Write and run a first script, before making it repeat things.',
      'Run the same check on every computer with a script, instead of ten clicks.',
      'Read the inventory exported by another program, and keep only the computers concerned.',
      'Test the connection before blaming the router.',
      'The heart of the job: write the sheet of a computer, follow a network failure, start a service again, then repair on your own and report.',
      'Prepare a computer for a new colleague: the software in one command, and an account in their name.',
      'Read the latest events of a computer to know why a service fell.',
    ],
    upcoming: [],
    mission: {
      title: 'The accounting PC is crawling',
      pitch: 'Diagnose a fictional computer: disk, processes, network.',
    },
  },
  'creatifs-bureautique': {
    title: 'Creatives and office work',
    audience: 'Photographer, videographer, assistant: you handle a lot of files.',
    intro:
      'Renaming hundreds of photos, sorting folders, tidying by file type: the terminal does in one command what takes an hour with the mouse. We start with the basic moves, then let the computer repeat them. No need to be a developer.',
    brief: {
      what: 'Do the lessons in order, then try them on a copy of one of your folders, never on your only originals.',
      when: 'When you catch yourself repeating the same mouse move twenty times. One lesson at a time is enough, and you have nothing to prepare.',
      why: 'You save time on what repeats: renaming, sorting, tidying. It is not a new job, it is one more tool in yours.',
    },
    why: [
      'Move around your folders without the file explorer.',
      'Copy, rename, find and tidy your files properly.',
      'Check the contents of a text file, then sort a list and its duplicates.',
      'Allow a script to run before launching it.',
      'Create a list of files and keep it.',
      'See which files a command will touch, before it touches your originals.',
      'Write and run a first script, before making it repeat things.',
      'Copy or rename two hundred photos at once, after a dry run.',
      'Correct a client list, take two columns out of it and add them up, without opening a spreadsheet.',
    ],
    upcoming: [],
    mission: {
      title: '200 photos to rename before noon',
      pitch: 'Rename and tidy a folder of fictional photos in a few commands.',
    },
  },
  'enseignants-etudiants': {
    title: 'Starting your computing studies',
    audience: 'You are starting computing studies or training, and the terminal is new to you.',
    intro:
      'Here you learn the basic moves of a first terminal course, on Linux, macOS or Windows. By the end, you can tidy and find files from the keyboard, read access permissions, chain commands and write a first script.',
    brief: {
      what: 'Open the first lesson, read the theory, then do the exercise in the terminal on the page. Nothing can damage your computer.',
      when: 'One lesson at a time, in order, before term starts or alongside your classes. When the lessons feel easy, take the exam of the level.',
      why: 'On the day of the lab class, you listen instead of wondering where to type. And the exam shows you what you can do without being given the commands.',
    },
    why: [
      'First contact, with no fear of breaking something.',
      'The basic moves, repeated until they become reflexes.',
      'Read a file, search for a word in it and sort a list.',
      'Understand permissions, a notion that comes back in every course.',
      'See what a computer is really doing.',
      'The idea of pipes, at the heart of the Unix philosophy.',
      'Use an AI to learn, without taking its word for it.',
      'Go from a typed command to a first program.',
      'Choice and repetition, the two ideas at the heart of any programming course.',
    ],
    upcoming: ['Challenge of the week for classes'],
    mission: {
      title: 'One mission a week',
      pitch: 'A short challenge, the same for the whole class, with no hints.',
    },
  },
};

/** External resources, by URL: their note in English, and their label when it is a French phrase. */
export const RESOURCES_EN: Record<string, { label?: string; note: string }> = {
  'https://overthewire.org/wargames/bandit/': { label: 'OverTheWire: Bandit', note: 'A level-based game for beginners, on a real server over SSH.' },
  'https://sadservers.com/': { note: 'Real broken Linux servers to repair in your browser. An account and a free tier, with a daily limit.' },
  'https://linuxupskillchallenge.org/': { note: 'One month to administer a real Linux server, free and open source.' },
  'https://learn.microsoft.com/training/modules/introduction-to-powershell': {
    label: 'Microsoft Learn: PowerShell',
    note: 'The official documentation to go further on Windows.',
  },
  'https://www.theodinproject.com/about': { note: 'A complete, free web development curriculum.' },
  'https://www.freecodecamp.org/learn/responsive-web-design-v9/': { note: 'Free certifications, starting with the web.' },
  'https://datascienceatthecommandline.com/': { note: 'The reference book, free to read online.' },
  'https://python.sdv.u-pariscite.fr/': {
    label: 'Python course by Fuchs and Poulain',
    note: 'A complete course in French, from the first lines to pandas.',
  },
  'https://sql.sh/': { note: 'SQL commands explained in French, with exercises.' },
  'https://sqlbolt.com/': { note: 'SQL exercises to do in the browser.' },
  'https://picoctf.org/resources.html': { note: 'Challenges from Carnegie Mellon University, designed for students.' },
  'https://www.root-me.org/': { note: 'Hundreds of challenges sorted by topic, free, in French and English.' },
  'https://tryhackme.com/': { note: 'Guided rooms and career paths, with real machines to attack.' },
  'https://portswigger.net/web-security': { note: 'The free reference for website vulnerabilities, with labs.' },
  'https://ffmpeg.org/ffmpeg.html': {
    label: 'FFmpeg documentation',
    note: 'The reference tool for converting audio and video from the command line.',
  },
};

/** One career path with its visible text in the given language (slug, steps, lessons and links unchanged). */
export function localizeCareerPath(path: CareerPath, locale: Locale): CareerPath {
  const t = locale === 'en' ? CAREER_PATHS_EN[path.slug] : undefined;
  if (!t) return path;
  return {
    ...path,
    title: t.title,
    audience: t.audience,
    intro: t.intro,
    brief: t.brief,
    steps: path.steps.map((step, i) => ({ ...step, why: t.why[i] ?? step.why })),
    upcoming: path.upcoming.map((title, i) => t.upcoming[i] ?? title),
    mission: t.mission,
    ...(path.charter ? { charter: t.charter ?? path.charter } : {}),
    next: path.next.map((res) => ({ ...res, ...RESOURCES_EN[res.url] })),
  };
}

export function careerPathsIn(locale: Locale): readonly CareerPath[] {
  return locale === 'fr' ? CAREER_PATHS : CAREER_PATHS.map((path) => localizeCareerPath(path, locale));
}

export function pathsIndexSeo(locale: Locale): PageSeo {
  const { seo } = PATHS_COPY[locale];
  return {
    title: seo.indexTitle,
    description: seo.indexDescription,
    path: localizePath('/parcours', locale),
    ...(locale === 'en' ? { lang: 'en' as const } : {}),
  };
}

/** Title, description and address of the page of one career path, in the given language. */
export function careerPathSeo(path: CareerPath, locale: Locale): PageSeo {
  const { seo } = PATHS_COPY[locale];
  const t = localizeCareerPath(path, locale);
  return {
    title: seo.pathTitle(t.title),
    description: seo.pathDescription(t.audience),
    path: localizePath(`/parcours/${path.slug}`, locale),
    ...(locale === 'en' ? { lang: 'en' as const } : {}),
  };
}
