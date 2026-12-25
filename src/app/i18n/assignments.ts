/**
 * Assignments (Espace enseignement, phase 2) in each language: the teacher's
 * « Devoirs » section and the student's « Mes devoirs » on the profile.
 * Same components in both languages; guarded by src/test/i18n/assignments.test.tsx.
 */
import type { Locale } from './locale';

const fr = {
  // Teacher
  heading: 'Devoirs',
  give: 'Donner un parcours',
  formAria: 'Donner un parcours à la classe',
  formIntro:
    'Tes élèves verront le parcours sur leur tableau de bord, avec ses leçons clés et leur avancement. Toi, tu vois ici qui les a réussies.',
  closeForm: 'Fermer le formulaire',
  pathLabel: 'Parcours',
  pathPlaceholder: 'Choisis un parcours',
  dueLabel: 'Échéance (facultative)',
  noteLabel: 'Consigne pour la classe (facultative)',
  noteHelp: (n: number, max: number) => `Visible par tes élèves. ${n}/${max} caractères.`,
  submit: 'Donner ce parcours',
  emptyArchived: 'Aucun devoir ouvert. Rouvre la classe pour en donner un.',
  empty:
    'Aucun devoir pour l’instant. Donne un parcours métier à ta classe : chaque élève suit ses leçons clés, et tu vois ici qui avance.',
  noStudents: 'aucun élève pour l’instant',
  finished: (done: number, total: number) =>
    done === 0
      ? 'personne n’a encore tout réussi'
      : done === 1
        ? `1 élève sur ${total} a tout réussi`
        : `${done} élèves sur ${total} ont tout réussi`,
  closeAsk: (title: string) => `Clore le devoir ${title}`,
  close: 'Clore',
  closeConfirmAria: (title: string) => `Confirmer : clore le devoir ${title}`,
  closeConfirm: 'Confirmer : clore',
  keepOpenAria: (title: string) => `Garder le devoir ${title} ouvert`,
  cancel: 'Annuler',
  tableScroll: (title: string) => `Avancement de la classe sur ${title}, défilable horizontalement`,
  tableCaption: (title: string) => `Leçons clés du parcours ${title} réussies par chaque élève, et la prochaine à faire.`,
  colStudent: 'Élève',
  colDone: 'Leçons clés réussies',
  colNext: 'Prochaine leçon clé',
  studentProgressAria: (name: string, done: number, total: number) =>
    `${name} : ${done} leçons clés réussies sur ${total}`,
  allDone: 'Tout réussi',
  // Student
  myHeading: 'Mes devoirs',
  myLoadError: 'Impossible de charger tes devoirs. Recharge la page pour réessayer.',
  late: 'En retard',
  myProgressAria: (done: number, total: number) => `${done} leçons clés réussies sur ${total}`,
  keyLessons: (done: number, total: number) => `${done}/${total} leçons clés`,
  nextLesson: (module: string, lesson: string) => `Prochaine leçon : ${module}, ${lesson}`,
  myAllDone: 'Tu as réussi toutes les leçons clés de ce parcours.',
  // Due dates
  noDue: 'Sans échéance',
  overdue: (days: number) => `Échéance dépassée de ${days} jour${days > 1 ? 's' : ''}`,
  dueToday: "À rendre aujourd'hui",
  dueTomorrow: 'À rendre demain',
  dueIn: (days: number) => `À rendre dans ${days} jours`,
  dateLocale: 'fr-FR',
  errors: {
    generic: 'L’action n’a pas abouti. Vérifie ta connexion, puis réessaie.',
    load: 'Impossible de charger les devoirs de la classe.',
    duplicate: 'Ce parcours est déjà donné à cette classe.',
    limits: (open: number, total: number) =>
      `Vérifie l’échéance (d’aujourd’hui à un an). Une classe a au plus ${open} devoirs ouverts, et ${total} en tout.`,
    denied: 'Seul l’enseignant de cette classe, ouverte, peut donner ou clore un devoir.',
    noteTooLong: (max: number) => `La consigne fait au plus ${max} caractères.`,
  },
};

export type AssignmentsCopy = typeof fr;

const en: AssignmentsCopy = {
  heading: 'Assignments',
  give: 'Assign a path',
  formAria: 'Assign a path to the class',
  formIntro:
    'Your students will see the path on their dashboard, with its key lessons and their progress. You see here who has passed them.',
  closeForm: 'Close the form',
  pathLabel: 'Path',
  pathPlaceholder: 'Choose a path',
  dueLabel: 'Due date (optional)',
  noteLabel: 'Instructions for the class (optional)',
  noteHelp: (n, max) => `Visible to your students. ${n}/${max} characters.`,
  submit: 'Assign this path',
  emptyArchived: 'No open assignment. Reopen the class to assign one.',
  empty:
    'No assignment yet. Give your class a career path: each student works through its key lessons, and you see here who is moving forward.',
  noStudents: 'no students yet',
  finished: (done, total) =>
    done === 0
      ? 'nobody has passed everything yet'
      : done === 1
        ? `1 student out of ${total} has passed everything`
        : `${done} students out of ${total} have passed everything`,
  closeAsk: (title) => `Close the assignment ${title}`,
  close: 'Close',
  closeConfirmAria: (title) => `Confirm: close the assignment ${title}`,
  closeConfirm: 'Confirm: close',
  keepOpenAria: (title) => `Keep the assignment ${title} open`,
  cancel: 'Cancel',
  tableScroll: (title) => `Class progress on ${title}, scrolls horizontally`,
  tableCaption: (title) => `Key lessons of the ${title} path passed by each student, and the next one to do.`,
  colStudent: 'Student',
  colDone: 'Key lessons passed',
  colNext: 'Next key lesson',
  studentProgressAria: (name, done, total) => `${name}: ${done} key lessons passed out of ${total}`,
  allDone: 'All passed',
  myHeading: 'My assignments',
  myLoadError: 'Your assignments could not be loaded. Reload the page to try again.',
  late: 'Late',
  myProgressAria: (done, total) => `${done} key lessons passed out of ${total}`,
  keyLessons: (done, total) => `${done}/${total} key lessons`,
  nextLesson: (module, lesson) => `Next lesson: ${module}, ${lesson}`,
  myAllDone: 'You have passed every key lesson of this path.',
  noDue: 'No due date',
  overdue: (days) => `Overdue by ${days} day${days > 1 ? 's' : ''}`,
  dueToday: 'Due today',
  dueTomorrow: 'Due tomorrow',
  dueIn: (days) => `Due in ${days} days`,
  dateLocale: 'en-GB',
  errors: {
    generic: 'That did not work. Check your connection, then try again.',
    load: 'The class assignments could not be loaded.',
    duplicate: 'This path is already assigned to this class.',
    limits: (open, total) =>
      `Check the due date (from today to one year ahead). A class has at most ${open} open assignments, and ${total} in all.`,
    denied: "Only this class's teacher can assign or close an assignment, and only while the class is open.",
    noteTooLong: (max) => `Instructions can be at most ${max} characters long.`,
  },
};

export const ASSIGNMENTS_COPY: Record<Locale, AssignmentsCopy> = { fr, en };
