/**
 * Texts of the épreuve pages (/app/epreuve/<id>) and of the buttons that lead
 * there, in each language. The titles and the task statements live with each
 * exam (src/app/data/exams/) so they cannot drift from the checks.
 * Guarded by src/test/i18n/exams.test.tsx.
 */
import type { Locale } from './locale';

export interface ExamCopy {
  seoTitle: (level: number, title: string) => string;
  kicker: (level: number) => string;
  rules: (level: number, tasks: number) => string[];
  /** The learner studies on another system than the one of the exam. */
  onLinux: string;
  guest: string;
  signIn: string;
  tasksTitle: string;
  terminalLabel: string;
  welcome: (level: number, site: string) => string[];
  resumed: (n: number) => string;
  submit: string;
  newSite: string;
  newSiteAria: string;
  score: (met: number, total: number) => string;
  taskMet: string;
  taskMissed: string;
  failed: string;
  passedLocal: string;
  checking: string;
  verified: (level: number) => string;
  notVerified: string;
  unavailable: string;
  tooLong: string;
  alreadyPassed: string;
  /** Under a validated level: the way to the certificate. */
  certificate: string;
  backToPath: string;
  backToDashboard: string;
  levelValidated: string;
  /** Where the site is: context, not a hint. */
  siteIs: (site: string) => string;
  progress: {
    label: (met: number, total: number) => string;
    taskDone: (n: number, met: number, total: number, cheer: string) => string;
    /** On resuming: where the learner stands and which tasks remain, by number only. */
    recap: (met: number, total: number, left: number[]) => string;
    cheers: string[];
    halfway: string;
    allDone: (total: number) => string;
    undone: (n: number) => string;
  };
  help: {
    unlocked: string;
    review: string;
    newTab: string;
    showHint: string;
    hideHint: string;
  };
}

const listFr = (n: number[]) => (n.length > 1 ? `${n.slice(0, -1).join(', ')} et ${n[n.length - 1]}` : String(n[0]));
const listEn = (n: number[]) => (n.length > 1 ? `${n.slice(0, -1).join(', ')} and ${n[n.length - 1]}` : String(n[0]));

export const EXAM_COPY: Record<Locale, ExamCopy> = {
  fr: {
    seoTitle: (level, title) => `Épreuve du niveau ${level} · ${title}`,
    kicker: (level) => `Épreuve du niveau ${level}`,
    rules: (level, tasks) => [
      'Pas de tuteur, seulement les objectifs : retrouve les commandes toi-même, comme au travail. Si tu bloques, des aides se débloquent (après un essai raté ou quelques minutes) : les leçons à revoir, puis un coup de pouce. Jamais la commande toute faite.',
      `Fais les ${tasks} tâches dans l’ordre que tu veux : chacune se coche dès qu’elle est remplie. Puis rends ta copie. Seul le résultat compte.`,
      'Raté ? Recommence autant de fois que tu veux. « Nouveau chantier » tire d’autres données.',
      `Réussie, l’épreuve est rejouée par le serveur. C’est elle, et elle seule, qui valide le niveau ${level} du parcours.`,
    ],
    onLinux: 'Cette épreuve se passe sur un serveur Linux : son terminal est en bash, même si tu apprends d’habitude sous Windows ou macOS. Les leçons « Revoir » s’ouvrent en version Linux.',
    guest: 'Tu peux t’entraîner sans compte, mais seule une épreuve passée avec un compte valide ton niveau.',
    signIn: 'Se connecter',
    tasksTitle: 'Ce qu’on attend de toi',
    terminalLabel: 'Terminal de l’épreuve',
    welcome: (level, site) => [`📋 Épreuve du niveau ${level} : ton chantier est ~/${site}`, 'Quand tu as fini, clique sur « Rendre ma copie ».', ''],
    resumed: (n) => `↻ Épreuve reprise là où tu l’avais laissée : ${n} commande${n > 1 ? 's' : ''} rejouée${n > 1 ? 's' : ''}.`,
    submit: 'Rendre ma copie',
    newSite: 'Nouveau chantier',
    newSiteAria: 'Recommencer avec un nouveau chantier tiré au hasard',
    score: (met, total) => `${met} tâche${met > 1 ? 's' : ''} réussie${met > 1 ? 's' : ''} sur ${total}`,
    taskMet: 'réussie',
    taskMissed: 'pas encore',
    failed: 'Pas encore. Reprends les tâches qui manquent dans le même terminal, puis rends ta copie à nouveau.',
    passedLocal: 'Toutes les tâches sont faites.',
    checking: 'Le serveur rejoue tes commandes sur ton chantier…',
    verified: (level) => `Niveau ${level} validé. Le serveur a rejoué tes commandes et obtenu le même résultat. Bravo, c’est mérité !`,
    notVerified:
      'Le serveur n’a pas retrouvé ce résultat en rejouant tes commandes (session trop longue, ou commandes tapées dans un autre terminal). Clique sur « Nouveau chantier » et refais l’épreuve d’une traite.',
    unavailable: 'Le serveur ne répond pas pour l’instant. Ta copie est bonne : rends-la à nouveau dans quelques minutes.',
    tooLong: 'Ta session dépasse ce que le serveur rejoue (200 commandes, ou des fichiers trop gros). Clique sur « Nouveau chantier » et refais l’épreuve plus directement.',
    alreadyPassed: 'Tu as déjà validé ce niveau. Tu peux repasser l’épreuve pour t’entraîner.',
    certificate: 'Créer mon attestation dans mon profil',
    backToPath: 'Retour à mon parcours',
    backToDashboard: 'Retour au tableau de bord',
    levelValidated: 'validé',
    siteIs: (site) => `Ton chantier est le dossier ~/${site}. Les chemins des tâches partent de là.`,
    progress: {
      label: (met, total) => `${met} tâche${met > 1 ? 's' : ''} remplie${met > 1 ? 's' : ''} sur ${total}`,
      taskDone: (n, met, total, cheer) => `✓ Tâche ${n} remplie (${met}/${total}). ${cheer}`,
      recap: (met, total, left) =>
        `Où tu en es : ${met}/${total}. ${left.length > 1 ? 'Il te reste les tâches' : 'Il te reste la tâche'} ${listFr(left)}, dans l’ordre que tu veux.`,
      cheers: ['Bien joué !', 'Propre.', 'Tu tiens le rythme.', 'Exactement ça.', 'Comme un pro.', 'Encore une de faite.'],
      halfway: '★ Plus de la moitié du chantier est faite. Continue comme ça, tu y es presque.',
      allDone: (total) => `🏁 Les ${total} tâches sont remplies ! Clique sur « Rendre ma copie » pour faire valider ton niveau.`,
      undone: (n) => `↺ La tâche ${n} n’est plus remplie : ta dernière commande l’a défaite.`,
    },
    help: {
      unlocked: 'Des aides sont apparues sous les tâches. Une réussite avec ces aides valide ton niveau comme les autres.',
      review: 'Revoir :',
      newTab: 's’ouvre dans un nouvel onglet',
      showHint: 'Voir le coup de pouce',
      hideHint: 'Masquer le coup de pouce',
    },
  },
  en: {
    seoTitle: (level, title) => `Level ${level} exam · ${title}`,
    kicker: (level) => `Level ${level} exam`,
    rules: (level, tasks) => [
      'No tutor, only the goals: find the commands yourself, as you would at work. If you get stuck, help unlocks (after a missed attempt or a few minutes): the lessons to review, then a nudge. Never the ready-made command.',
      `Do the ${tasks} tasks in any order: each one is ticked as soon as it is met. Then hand in your work. Only the result counts.`,
      'Missed it? Start again as often as you like. “New site” draws other data.',
      `Once passed, the exam is replayed by the server. It, and it alone, validates level ${level} of the path.`,
    ],
    onLinux: 'This exam takes place on a Linux server: its terminal is bash, even if you usually learn on Windows or macOS. The lessons under “Review” open in their Linux version.',
    guest: 'You can practise without an account, but only an exam passed with an account validates your level.',
    signIn: 'Sign in',
    tasksTitle: 'What is expected of you',
    terminalLabel: 'Exam terminal',
    welcome: (level, site) => [`📋 Level ${level} exam: your site is ~/${site}`, 'When you are done, click “Hand in my work”.', ''],
    resumed: (n) => `↻ Exam resumed where you left it: ${n} command${n > 1 ? 's' : ''} replayed.`,
    submit: 'Hand in my work',
    newSite: 'New site',
    newSiteAria: 'Start again with a new site drawn at random',
    score: (met, total) => `${met} of ${total} task${total > 1 ? 's' : ''} done`,
    taskMet: 'done',
    taskMissed: 'not yet',
    failed: 'Not yet. Finish the missing tasks in the same terminal, then hand in your work again.',
    passedLocal: 'Every task is done.',
    checking: 'The server is replaying your commands on your site…',
    verified: (level) => `Level ${level} validated. The server replayed your commands and got the same result. Well done, you earned it!`,
    notVerified:
      'The server could not reproduce this result by replaying your commands (session too long, or commands typed in another terminal). Click “New site” and take the exam again in one go.',
    unavailable: 'The server is not answering right now. Your work is right: hand it in again in a few minutes.',
    tooLong: 'Your session is more than the server replays (200 commands, or files too large). Click “New site” and take the exam again more directly.',
    alreadyPassed: 'You already validated this level. You can take the exam again to practise.',
    certificate: 'Create my certificate in my profile',
    backToPath: 'Back to my path',
    backToDashboard: 'Back to the dashboard',
    levelValidated: 'validated',
    siteIs: (site) => `Your site is the folder ~/${site}. The paths in the tasks start from there.`,
    progress: {
      label: (met, total) => `${met} of ${total} task${total > 1 ? 's' : ''} met`,
      taskDone: (n, met, total, cheer) => `✓ Task ${n} met (${met}/${total}). ${cheer}`,
      recap: (met, total, left) =>
        `Where you stand: ${met}/${total}. ${left.length > 1 ? 'Tasks' : 'Task'} ${listEn(left)} ${left.length > 1 ? 'remain' : 'remains'}, in any order you like.`,
      cheers: ['Well done!', 'Clean.', 'You are keeping the pace.', 'Exactly that.', 'Like a pro.', 'One more done.'],
      halfway: '★ More than half of the site is done. Keep going, you are nearly there.',
      allDone: (total) => `🏁 All ${total} tasks are met! Click “Hand in my work” to get your level validated.`,
      undone: (n) => `↺ Task ${n} is no longer met: your last command undid it.`,
    },
    help: {
      unlocked: 'Help has appeared under the tasks. A pass with this help validates your level like any other.',
      review: 'Review:',
      newTab: 'opens in a new tab',
      showHint: 'Show the nudge',
      hideHint: 'Hide the nudge',
    },
  },
};
