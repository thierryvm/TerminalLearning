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
      text: 'Dans « Devoirs », choisis un parcours métier et une échéance. Tes élèves le retrouvent sur leur tableau de bord, avec ses leçons clés.',
    },
    {
      title: 'Suis leur avancement',
      text: 'Dès qu’un élève réussit un exercice, tu vois ici ses leçons réussies, son dernier passage et sa prochaine leçon. L’export CSV garde une trace.',
    },
    {
      title: 'Évalue',
      text: 'Le serveur rejoue les exercices réussis : tu vois combien de leçons il a vérifiées. Donne à chaque élève un niveau et un commentaire dans la colonne « Évaluation » ; l’élève peut aussi créer une attestation de ses leçons vérifiées et de ses niveaux validés depuis son profil.',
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
  // « Mes classes » page and its class cards
  statOpen: 'Classes ouvertes',
  statStudents: 'Élèves inscrits',
  statClosed: 'Classes fermées',
  openSection: 'Classes ouvertes',
  closedSection: 'Classes fermées',
  closedIntro: 'Plus personne ne peut les rejoindre. Leur suivi et leur export restent disponibles.',
  howHeading: 'Dans chaque classe',
  how: [
    { title: 'Inviter', text: 'Un lien à partager, les élèves rejoignent en un clic.' },
    { title: 'Donner un devoir', text: 'Un parcours métier, avec une échéance.' },
    { title: 'Suivre', text: 'Leçons réussies, élèves à relancer, export CSV.' },
  ],
  cardStatusOpen: 'Ouverte',
  cardStatusClosed: 'Fermée',
  cardCreated: (day: string) => `Créée le ${day}`,
  cardStudents: (n: number) => `${n} élève${n > 1 ? 's' : ''} inscrit${n > 1 ? 's' : ''}`,
  cardNobody: 'Personne pour l’instant : copie le lien d’invitation et partage-le.',
  cardClosedNote: 'Classe fermée : son code ne permet plus de la rejoindre. Le suivi reste consultable.',
  cardCode: 'Code d’invitation',
  cardOpen: 'Ouvrir la classe',
  cardOpenAria: (name: string) => `Ouvrir la classe ${name} : suivi, devoirs et gestion`,
  cardOpenHint: 'Suivi des élèves, devoirs, gestion',
  cardCopy: 'Copier le lien d’invitation',
  cardCopied: 'Copié',
  cardCopyFailed: 'Copie impossible',
  dateLocale: 'fr-FR',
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
      text: 'In “Assignments”, pick a career path and a due date. Your students find it on their dashboard, with its key lessons.',
    },
    {
      title: 'Follow their progress',
      text: 'As soon as a student passes an exercise, you see here their passed lessons, their last visit and their next lesson. The CSV export keeps a record.',
    },
    {
      title: 'Assess',
      text: 'The server replays the exercises that were passed: you see how many lessons it verified. Give each student a level and a comment in the “Assessment” column; students can also create a certificate of their verified lessons and validated levels from their profile.',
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
  statOpen: 'Open classes',
  statStudents: 'Enrolled students',
  statClosed: 'Closed classes',
  openSection: 'Open classes',
  closedSection: 'Closed classes',
  closedIntro: 'Nobody can join them any more. Their tracking and export remain available.',
  howHeading: 'In each class',
  how: [
    { title: 'Invite', text: 'A link to share, students join in one click.' },
    { title: 'Set an assignment', text: 'A career path, with a due date.' },
    { title: 'Follow', text: 'Passed lessons, students who need a nudge, CSV export.' },
  ],
  cardStatusOpen: 'Open',
  cardStatusClosed: 'Closed',
  cardCreated: (day: string) => `Created on ${day}`,
  cardStudents: (n: number) => `${n} enrolled student${n > 1 ? 's' : ''}`,
  cardNobody: 'Nobody yet: copy the invitation link and share it.',
  cardClosedNote: 'Closed class: its code no longer lets anyone join. Tracking remains available.',
  cardCode: 'Invitation code',
  cardOpen: 'Open the class',
  cardOpenAria: (name: string) => `Open the class ${name}: tracking, assignments and management`,
  cardOpenHint: 'Student tracking, assignments, management',
  cardCopy: 'Copy the invitation link',
  cardCopied: 'Copied',
  cardCopyFailed: 'Copy failed',
  dateLocale: 'en-GB',
};

export const TEACHER_GUIDE_COPY: Record<Locale, TeacherGuideCopy> = { fr, en };
