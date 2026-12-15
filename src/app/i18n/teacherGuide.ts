/**
 * Teacher guidance (Espace enseignement) in each language: the « Mes
 * classes » shortcut on the dashboard, the start-up guide and the example
 * table shown on a class nobody has joined yet, and the one-line summary of
 * what « Gérer la classe » does. Same components in both languages; guarded
 * by src/test/i18n/teacherGuide.test.tsx.
 */
import type { Locale } from './locale';

const fr = {
  // Dashboard shortcut
  shortcutLabel: 'Mes classes',
  shortcutLoading: 'Chargement de tes classes…',
  shortcutNone: 'Crée ta première classe : deux minutes, un code à partager.',
  shortcutAllClosed: 'Toutes tes classes sont fermées. Rouvre-en une ou crée la suivante.',
  shortcutError: 'Impossible de charger tes classes pour l’instant. Ouvre la page pour réessayer.',
  shortcutSummary: (classes: number, students: number) =>
    `${classes} classe${classes > 1 ? 's' : ''} ouverte${classes > 1 ? 's' : ''} · ${students} élève${students > 1 ? 's' : ''} inscrit${students > 1 ? 's' : ''}`,

  // « Gérer la classe »
  manageHeading: 'Gérer la classe',
  studentsHeading: 'Élèves',
  manageIntro:
    'Renommer la classe, partager ou changer son code d’invitation, la fermer en fin d’année. Le suivi des élèves se trouve plus bas.',

  // Start-up guide (class with no student)
  guideHeading: 'Démarrer avec ta classe',
  guideIntro: 'Quatre étapes, de l’invitation à l’évaluation. Cette page se remplit au fur et à mesure.',
  guideIntroArchived: 'Cette classe est fermée : rouvre-la pour inviter des élèves et suivre ces quatre étapes.',
  soon: 'Bientôt',
  stepActions: ['Copier le lien d’invitation', 'Aller aux devoirs', 'Voir le suivi des élèves'],
  linkCopied: 'Lien copié',
  linkCopiedStatus: 'Lien d’invitation copié, prêt à partager',
  copyFailed: 'Copie impossible : le code d’invitation est affiché dans « Gérer la classe ».',
  steps: [
    {
      title: 'Invite tes élèves',
      text: 'Copie le lien d’invitation et partage-le. Chaque élève crée un compte gratuit, puis rejoint la classe en un clic.',
    },
    {
      title: 'Donne un parcours en devoir',
      text: 'Dans « Devoirs », choisis un parcours métier et une échéance. Tes élèves le retrouvent sur leur profil, avec ses leçons clés.',
    },
    {
      title: 'Suis leur avancement',
      text: 'Dès qu’un élève réussit un exercice, tu vois ici ses leçons réussies, son dernier passage et sa prochaine leçon. L’export CSV garde une trace.',
    },
    {
      title: 'Évalue',
      text: 'Le mode évaluation arrive : le serveur rejouera chaque exercice pour que la réussite compte comme une preuve, avec une note et une attestation.',
    },
  ],

  // Example table
  exampleHeading: 'Aperçu : ce que tu verras ici',
  exampleBadge: 'Exemple',
  exampleIntro: 'Élèves fictifs, pour montrer le suivi. Tes vrais élèves remplaceront ce tableau.',
  exampleScroll: 'Exemple de suivi des élèves, défilable horizontalement',
  exampleCaption: 'Exemple fictif : leçons réussies, dernière activité et prochaine leçon de trois élèves.',
  colStudent: 'Élève',
  colLessons: 'Leçons réussies',
  colActivity: 'Dernière activité',
  colNext: 'Prochaine leçon',
  exampleRows: [
    { name: 'Alex', done: 18, activity: 'Aujourd’hui', next: 'Permissions : chmod', stalled: false },
    { name: 'Sam', done: 7, activity: 'Il y a 3 jours', next: 'Lecture de fichiers : grep', stalled: false },
    { name: 'Noa', done: 2, activity: 'Il y a 16 jours', next: 'Fichiers & Dossiers : cp', stalled: true },
  ],
  stalled: 'À relancer',
};

export type TeacherGuideCopy = typeof fr;

const en: TeacherGuideCopy = {
  shortcutLabel: 'My classes',
  shortcutLoading: 'Loading your classes…',
  shortcutNone: 'Create your first class: two minutes and a code to share.',
  shortcutAllClosed: 'All your classes are closed. Reopen one or create the next.',
  shortcutError: 'Your classes cannot be loaded right now. Open the page to try again.',
  shortcutSummary: (classes: number, students: number) =>
    `${classes} open class${classes > 1 ? 'es' : ''} · ${students} enrolled student${students > 1 ? 's' : ''}`,

  manageHeading: 'Manage the class',
  studentsHeading: 'Students',
  manageIntro:
    'Rename the class, share or change its invitation code, close it at the end of the year. Student tracking is further down.',

  guideHeading: 'Getting started with your class',
  guideIntro: 'Four steps, from invitation to assessment. This page fills up as you go.',
  guideIntroArchived: 'This class is closed: reopen it to invite students and follow these four steps.',
  soon: 'Coming soon',
  stepActions: ['Copy the invitation link', 'Go to assignments', 'See student tracking'],
  linkCopied: 'Link copied',
  linkCopiedStatus: 'Invitation link copied, ready to share',
  copyFailed: 'Copy failed: the invitation code is shown in “Manage the class”.',
  steps: [
    {
      title: 'Invite your students',
      text: 'Copy the invitation link and share it. Each student creates a free account, then joins the class in one click.',
    },
    {
      title: 'Set a path as an assignment',
      text: 'In “Assignments”, pick a career path and a due date. Your students find it on their profile, with its key lessons.',
    },
    {
      title: 'Follow their progress',
      text: 'As soon as a student passes an exercise, you see here their passed lessons, their last visit and their next lesson. The CSV export keeps a record.',
    },
    {
      title: 'Assess',
      text: 'Assessment mode is on its way: the server will replay every exercise so that a pass counts as proof, with a mark and a certificate.',
    },
  ],

  exampleHeading: 'Preview: what you will see here',
  exampleBadge: 'Example',
  exampleIntro: 'Made-up students, to show the tracking. Your real students will replace this table.',
  exampleScroll: 'Example of student tracking, scrolls horizontally',
  exampleCaption: 'Made-up example: passed lessons, last activity and next lesson of three students.',
  colStudent: 'Student',
  colLessons: 'Passed lessons',
  colActivity: 'Last activity',
  colNext: 'Next lesson',
  exampleRows: [
    { name: 'Alex', done: 18, activity: 'Today', next: 'Permissions: chmod', stalled: false },
    { name: 'Sam', done: 7, activity: '3 days ago', next: 'Reading files: grep', stalled: false },
    { name: 'Noa', done: 2, activity: '16 days ago', next: 'Files & Folders: cp', stalled: true },
  ],
  stalled: 'Needs a nudge',
};

export const TEACHER_GUIDE_COPY: Record<Locale, TeacherGuideCopy> = { fr, en };
