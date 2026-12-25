/**
 * The teachers' guide (/guide-enseignant, /en/guide-enseignant): how to use
 * Terminal Learning with a class, step by step. Each step says what to do,
 * when and why. Same structure in both languages, guarded by
 * src/test/classGuide.test.tsx, which also compares the button names quoted
 * here with the ones on screen.
 */
import { CLASS_GUIDE_PATH } from './classGuideLink';
import type { Locale } from './locale';
import type { PageSeo } from '../data/pageSeo';
import { localizePath } from './paths';
import { CLASS_GUIDE_MOODLE, type MoodleGuideCopy } from './classGuideMoodle';
import { CLASS_GUIDE_SCHOOL, type SchoolGuideCopy } from './classGuideSchool';

export interface GuideStep {
  when: string;
  title: string;
  what: string;
  why: string;
  link?: { to: string; label: string };
}

export interface ClassGuideCopy {
  seo: { title: string; description: string };
  navAria: string;
  back: string;
  eyebrow: string;
  title: string;
  intro: string;
  ways: { title: string; intro: string; items: { title: string; what: string; when: string; why: string }[] };
  steps: { title: string; intro: string; items: GuideStep[] };
  school: SchoolGuideCopy;
  moodle: MoodleGuideCopy;
  students: { title: string; intro: string; items: { title: string; body: string }[] };
  good: { title: string; items: { title: string; body: string }[] };
  cta: { title: string; body: string; request: string; path: string };
}

const fr: ClassGuideCopy = {
  seo: {
    title: 'Utiliser Terminal Learning avec sa classe — Guide pour les enseignants | Terminal Learning',
    description:
      'Le guide pour les enseignants : commencer sans compte, demander l’espace enseignant, créer une classe, donner un parcours en devoir, suivre et évaluer les élèves. Étape par étape, gratuit.',
  },
  navAria: 'Navigation du guide pour les enseignants',
  back: 'Accueil',
  eyebrow: 'Guide pour les enseignants',
  title: 'Utiliser Terminal Learning avec sa classe',
  intro:
    'Tu enseignes et tu veux faire pratiquer le terminal à tes élèves ? Ce guide te dit quoi faire, à quel moment et pourquoi, de la préparation du premier cours à l’évaluation.',
  ways: {
    title: 'Deux façons de faire',
    intro: 'Commence par la première si ton cours est bientôt. Tu pourras passer à la seconde plus tard.',
    items: [
      {
        title: 'Sans compte',
        what: 'Tes élèves ouvrent le site et pratiquent. Rien à installer, rien à créer.',
        when: 'Pour un cours isolé, un essai, ou des élèves de moins de 13 ans.',
        why: 'La classe démarre tout de suite. En échange, tu ne vois pas leur progression : elle reste dans le navigateur de chaque élève.',
      },
      {
        title: 'Avec une classe',
        what: 'Tu crées une classe, tes élèves la rejoignent avec un compte gratuit.',
        when: 'Pour plusieurs cours, des devoirs ou une évaluation.',
        why: 'Tu vois qui avance, qui bloque et sur quelle leçon, sans ramasser une seule copie.',
      },
    ],
  },
  steps: {
    title: 'Avec une classe, étape par étape',
    intro: 'Les étapes 1 et 2 se font une seule fois.',
    items: [
      {
        when: 'Quelques jours avant le premier cours',
        title: 'Demande l’espace enseignant',
        what: 'Crée ton compte, ouvre ton profil et clique sur « Je suis enseignant ». Écris en une phrase où et quoi tu enseignes.',
        why: 'Une personne lit chaque demande, pour que n’importe qui ne puisse pas suivre des élèves. Prévois donc un peu d’avance.',
        link: { to: '/app/profile', label: 'Ouvrir mon profil' },
      },
      {
        when: 'Avant le premier cours',
        title: 'Crée ta classe',
        what: 'Dans « Mes classes », clique sur « Créer une classe » et donne-lui un nom. Fais aussi la première leçon toi-même.',
        why: 'La classe te donne un lien d’invitation. Et tu sauras d’avance où tes élèves vont hésiter.',
        link: { to: '/app/teacher', label: 'Ouvrir mes classes' },
      },
      {
        when: 'Au début du premier cours',
        title: 'Invite tes élèves',
        what: 'Clique sur « Copier le lien d’invitation » et partage-le. Chaque élève crée son compte, puis rejoint la classe.',
        why: 'Leur nom apparaît dans ton suivi : tu vois qui a rejoint la classe et qui manque.',
      },
      {
        when: 'À la fin du premier cours',
        title: 'Donne un parcours en devoir',
        what: 'Dans « Devoirs », clique sur « Donner un parcours ». Pour des débutants, choisis « Débuter ses études en informatique ». Ajoute une échéance et une consigne si tu veux.',
        why: 'Chaque élève sait quoi faire et pour quand : le devoir s’affiche sur son tableau de bord, avec sa prochaine leçon.',
        link: { to: '/parcours/enseignants-etudiants', label: 'Voir ce parcours' },
      },
      {
        when: 'Avant chaque cours suivant',
        title: 'Regarde le suivi',
        what: 'Ouvre ta classe : leçons réussies, dernière activité et prochaine leçon de chaque élève. La mention « À relancer » signale ceux qui se sont arrêtés.',
        why: 'Tu commences le cours par la leçon qui bloque, au lieu de deviner.',
      },
      {
        when: 'À la fin de la séquence',
        title: 'Évalue',
        what: 'Dans la colonne « Évaluation », donne à chaque élève un niveau et un commentaire. Le bouton « Exporter en CSV » garde une trace du suivi.',
        why: 'L’élève lit ton retour sur son profil et sait ce qu’il doit retravailler.',
      },
    ],
  },
  school: CLASS_GUIDE_SCHOOL.fr,
  moodle: CLASS_GUIDE_MOODLE.fr,
  students: {
    title: 'Ce que tu peux dire à tes élèves',
    intro: 'Quatre phrases à projeter ou à copier dans ta consigne.',
    items: [
      { title: 'Rejoins la classe', body: 'Au premier cours, ouvre le lien donné par ton enseignant et crée ton compte, pour que ton travail soit compté.' },
      { title: 'Ouvre ton devoir', body: 'Il est sur ton tableau de bord, dans « Mes devoirs ». Il te montre toujours la prochaine leçon à faire.' },
      { title: 'Lis, puis tape', body: 'Lis la théorie avant l’exercice : tout ce qu’il faut pour réussir s’y trouve. Rien de ce que tu tapes ne peut abîmer l’ordinateur.' },
      { title: 'Finis avant l’échéance', body: 'Une leçon compte quand son exercice est réussi. Ton enseignant voit alors où tu en es et peut t’aider.' },
    ],
  },
  good: {
    title: 'Bon à savoir',
    items: [
      { title: 'Les élèves de moins de 13 ans', body: 'Ils ne peuvent pas créer de compte. Ils pratiquent sans compte, avec toutes les leçons.' },
      { title: 'Un mot de passe oublié', body: 'Rien à faire de ton côté : l’élève clique sur « Mot de passe oublié ? » dans la fenêtre de connexion. Il doit ouvrir le lien reçu sur le même appareil, dans le même navigateur.' },
      { title: 'Ce que tu vois d’un élève', body: 'Son nom d’affichage, ses leçons réussies et leurs dates. Jamais son adresse e-mail.' },
      { title: 'Ce que le suivi ne prouve pas', body: '« Vérifiée par le serveur » veut dire que les commandes donnent bien le bon résultat, pas que l’élève a trouvé seul. Pour une note, regarde-le travailler.' },
      { title: 'Les épreuves des parcours', body: 'Tes élèves peuvent les passer pour se tester. Leur résultat ne s’affiche pas encore dans ta classe : demande-leur de te le montrer.' },
      { title: 'Ouvrir une leçon plus loin', body: 'Les modules s’ouvrent dans l’ordre. Si ton cours commence ailleurs, l’élève clique sur « Tout débloquer » dans son tableau de bord.' },
    ],
  },
  cta: {
    title: 'Par quoi commencer ?',
    body: 'Ton cours est demain ? Ouvre le parcours et essaie la première leçon. Tu prépares toute une séquence ? Demande l’espace enseignant dès maintenant.',
    request: 'Demander l’espace enseignant',
    path: 'Voir le parcours pour débuter',
  },
};

const en: ClassGuideCopy = {
  seo: {
    title: 'Using Terminal Learning with your class — Guide for teachers | Terminal Learning',
    description:
      'The guide for teachers: start without accounts, ask for the teacher space, create a class, set a path as an assignment, follow and assess your students. Step by step, free of charge.',
  },
  navAria: 'Navigation of the guide for teachers',
  back: 'Home',
  eyebrow: 'Guide for teachers',
  title: 'Using Terminal Learning with your class',
  intro:
    'Do you teach, and want your students to practise the terminal? This guide tells you what to do, when and why, from preparing the first lesson to the assessment.',
  ways: {
    title: 'Two ways to go about it',
    intro: 'Start with the first one if your lesson is soon. You can move on to the second one later.',
    items: [
      {
        title: 'Without accounts',
        what: 'Your students open the site and practise. Nothing to install, nothing to create.',
        when: 'For a one-off lesson, a trial, or students under 13.',
        why: 'The class starts straight away. In return, you do not see their progress: it stays in each student’s browser.',
      },
      {
        title: 'With a class',
        what: 'You create a class, your students join it with a free account.',
        when: 'For several lessons, assignments or an assessment.',
        why: 'You see who is moving forward, who is stuck and on which lesson, without collecting a single paper.',
      },
    ],
  },
  steps: {
    title: 'With a class, step by step',
    intro: 'Steps 1 and 2 are done only once.',
    items: [
      {
        when: 'A few days before the first lesson',
        title: 'Ask for the teacher space',
        what: 'Create your account, open your profile and click “I am a teacher”. Say in one sentence where and what you teach.',
        why: 'A person reads every request, so that not just anyone can follow students. Allow a little time for it.',
        link: { to: '/app/profile', label: 'Open my profile' },
      },
      {
        when: 'Before the first lesson',
        title: 'Create your class',
        what: 'In “My classes”, click “Create a class” and give it a name. Do the first lesson yourself too.',
        why: 'The class gives you an invitation link. And you will know in advance where your students will hesitate.',
        link: { to: '/app/teacher', label: 'Open my classes' },
      },
      {
        when: 'At the start of the first lesson',
        title: 'Invite your students',
        what: 'Click “Copy the invitation link” and share it. Each student creates an account, then joins the class.',
        why: 'Their names appear in your tracking: you see who has joined and who is missing.',
      },
      {
        when: 'At the end of the first lesson',
        title: 'Set a path as an assignment',
        what: 'In “Assignments”, click “Assign a path”. For beginners, choose “Starting your computing studies”. Add a due date and instructions if you like.',
        why: 'Each student knows what to do and by when: the assignment shows on their dashboard, with their next lesson.',
        link: { to: '/parcours/enseignants-etudiants', label: 'See this path' },
      },
      {
        when: 'Before each following lesson',
        title: 'Look at the tracking',
        what: 'Open your class: passed lessons, last activity and next lesson of each student. The “Needs a nudge” label marks those who have stopped.',
        why: 'You start with the lesson that blocks them, instead of guessing.',
      },
      {
        when: 'At the end of the sequence',
        title: 'Assess',
        what: 'In the “Assessment” column, give each student a level and a comment. The “Export as CSV” button keeps a record of the tracking.',
        why: 'Students read your feedback on their profile and know what to work on again.',
      },
    ],
  },
  school: CLASS_GUIDE_SCHOOL.en,
  moodle: CLASS_GUIDE_MOODLE.en,
  students: {
    title: 'What you can tell your students',
    intro: 'Four sentences to show on screen or copy into your instructions.',
    items: [
      { title: 'Join the class', body: 'At the first lesson, open the link your teacher gives you and create your account, so that your work counts.' },
      { title: 'Open your assignment', body: 'It is on your dashboard, under “My assignments”. It always shows you the next lesson to do.' },
      { title: 'Read, then type', body: 'Read the theory before the exercise: everything you need to pass is in there. Nothing you type can damage the computer.' },
      { title: 'Finish before the due date', body: 'A lesson counts once its exercise is passed. Your teacher then sees where you are and can help you.' },
    ],
  },
  good: {
    title: 'Good to know',
    items: [
      { title: 'Students under 13', body: 'They cannot create an account. They practise without one, with every lesson.' },
      { title: 'A forgotten password', body: 'Nothing to do on your side: the student clicks “Forgot your password?” in the sign-in window. They must open the link they receive on the same device, in the same browser.' },
      { title: 'What you see of a student', body: 'Their display name, the lessons they passed and the dates. Never their email address.' },
      { title: 'What the tracking does not prove', body: '“Verified by the server” means the commands do give the right result, not that the student found them alone. For a mark, watch them work.' },
      { title: 'The exams of the paths', body: 'Your students can take them to test themselves. Their result does not show in your class yet: ask them to show it to you.' },
      { title: 'Opening a later lesson', body: 'Modules open in order. If your course starts elsewhere, the student clicks “Unlock everything” on their dashboard.' },
    ],
  },
  cta: {
    title: 'Where to start?',
    body: 'Your lesson is tomorrow? Open the path and try the first lesson. You are preparing a whole sequence? Ask for the teacher space now.',
    request: 'Ask for the teacher space',
    path: 'See the path for beginners',
  },
};

export const CLASS_GUIDE_COPY: Record<Locale, ClassGuideCopy> = { fr, en };

export function classGuideSeo(locale: Locale): PageSeo {
  return {
    ...CLASS_GUIDE_COPY[locale].seo,
    path: localizePath(CLASS_GUIDE_PATH, locale),
    ...(locale === 'en' ? { lang: 'en' as const } : {}),
  };
}
