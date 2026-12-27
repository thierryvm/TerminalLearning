import { curriculumOutline as curriculum } from '../data/curriculumOutline';
import type { ModuleOutline } from '../data/outline';
import type { CsvLabels } from '@/lib/teacher/classProgress';
import type { EvaluationLevel } from '@/lib/teacher/evaluations';
import { lessonTitle, moduleTitle } from './curriculum';
import type { Locale } from './locale';

/**
 * The words of the teacher space that teacherGuide.ts does not hold yet, in
 * each language: the « Mes classes » page (/app/teacher), the form that
 * creates a class, the page of one class (/app/teacher/classes/:id) and its
 * « Gérer la classe » panel.
 *
 * The French messages of the hooks (useTeacherClasses, useClassManagement)
 * are not touched: `TEACHER_ERRORS_EN` gives their English, and a test reads
 * the hooks to check that none is missing.
 */
export interface TeacherCopy {
  dateLocale: string;
  classes: {
    metaTitle: string;
    metaDescription: string;
    heading: string;
    intro: string;
    create: string;
    loading: string;
    emptyHeading: string;
    emptyText: string;
    createFirst: string;
  };
  form: {
    heading: string;
    closeAria: string;
    nameLabel: string;
    namePlaceholder: string;
    creating: string;
    submit: string;
    cancel: string;
    hint: string;
  };
  classPage: {
    metaTitle: (className: string | null) => string;
    loading: string;
    notFoundHeading: string;
    notFoundText: string;
    errorHeading: string;
    errorText: string;
    retry: string;
    closedBadge: string;
    studentCount: (n: number) => string;
    inactive: (n: number, days: number) => string;
    refresh: string;
    exportCsv: string;
    info: string;
    nobodyClosed: string;
    nobodyOpen: string;
    studentsScroll: string;
    studentsCaption: string;
    colStudent: string;
    colLessons: string;
    colModules: string;
    colActivity: string;
    colNext: string;
    colActions: string;
    lessonsAria: (done: number, total: number) => string;
    verified: (n: number) => string;
    noActivity: string;
    today: string;
    yesterday: string;
    daysAgo: (n: number) => string;
    stalled: string;
    /** Between the title of a module and the title of a lesson. */
    titleSeparator: string;
    allDone: string;
    confirmRemoveAria: (name: string) => string;
    confirmRemove: string;
    cancelRemoveAria: (name: string) => string;
    cancel: string;
    removeAria: (name: string) => string;
    remove: string;
    modulesHeading: string;
    modulesScroll: string;
    modulesCaption: string;
    colModule: string;
    colLessonCount: string;
    colCompletedBy: string;
    colInProgress: string;
  };
  manage: {
    nameLabel: string;
    save: string;
    cancel: string;
    rename: string;
    codeLabel: string;
    linkCopied: string;
    copyLink: string;
    linkCopiedStatus: string;
    confirmNewCode: string;
    newCode: string;
    newCodeHelp: string;
    confirmClose: string;
    reopen: string;
    close: string;
    closedNote: string;
    closeNote: string;
  };
  evaluation: {
    column: string;
    none: string;
    levels: Record<EvaluationLevel, string>;
    legend: (name: string) => string;
    commentLabel: string;
    commentHint: (max: number) => string;
    evaluate: string;
    edit: string;
    editAria: (name: string) => string;
    save: string;
    clear: string;
    cancel: string;
    updated: (date: string) => string;
    failed: string;
    loadFailed: string;
    closedNote: string;
  };
  csv: CsvLabels;
}

export const TEACHER_COPY: Record<Locale, TeacherCopy> = {
  fr: {
    dateLocale: 'fr-FR',
    classes: {
      metaTitle: 'Mes classes — Terminal Learning',
      metaDescription:
        "Gérez vos classes Terminal Learning : créez une classe, récupérez le code d'invitation, partagez l'URL avec vos élèves.",
      heading: 'Mes classes',
      intro: "Crée une classe, partage le code d'invitation avec tes élèves, suis leurs progressions.",
      create: 'Créer une classe',
      loading: 'Chargement de tes classes…',
      emptyHeading: 'Aucune classe pour le moment',
      emptyText:
        "Crée ta première classe pour générer un code d'invitation à partager avec tes élèves. Ils pourront rejoindre en un clic via l'URL générée.",
      createFirst: 'Créer ma première classe',
    },
    form: {
      heading: 'Nouvelle classe',
      closeAria: 'Fermer le formulaire',
      nameLabel: 'Nom de la classe',
      namePlaceholder: 'Ex : Bash 101 — Promotion 2026',
      creating: 'Création…',
      submit: 'Créer la classe',
      cancel: 'Annuler',
      hint: "Un code d'invitation 12 caractères sera généré automatiquement. Tu pourras le partager via une URL.",
    },
    classPage: {
      metaTitle: (className) =>
        `${className ? `${className} — Suivi de classe` : 'Suivi de classe'} — Terminal Learning`,
      loading: 'Chargement de la classe…',
      notFoundHeading: 'Classe introuvable',
      notFoundText: "Cette classe n'existe pas, ou tu n'en es pas l'enseignant.",
      errorHeading: 'Chargement impossible',
      errorText: 'Vérifie ta connexion, puis réessaie.',
      retry: 'Réessayer',
      closedBadge: 'Classe fermée',
      studentCount: (n) => `${n} élève${n > 1 ? 's' : ''}`,
      inactive: (n, days) => `${n} sans activité depuis ${days} jours ou plus`,
      refresh: 'Actualiser',
      exportCsv: 'Exporter en CSV',
      info: "Une leçon est comptée quand l'élève a réussi son exercice dans le terminal, connecté à son compte. « Vérifiée » veut dire que le serveur a rejoué ses commandes et obtenu la même réussite : la réponse n'a pas été inventée par le navigateur. Ce n'est pas la preuve qu'il l'a trouvée seul, car les solutions sont publiques. Tu ne vois que les noms et les leçons réussies, jamais les adresses e-mail.",
      nobodyClosed:
        'Personne n’a encore rejoint cette classe. Rouvre la classe pour que des élèves puissent la rejoindre.',
      nobodyOpen:
        'Personne n’a encore rejoint cette classe. Les élèves apparaîtront ici dès qu’ils auront utilisé le lien d’invitation.',
      studentsScroll: 'Tableau des élèves, défilable horizontalement',
      studentsCaption:
        'Progression de chaque élève : leçons réussies (dont vérifiées par le serveur), modules terminés, dernière activité et prochaine leçon.',
      colStudent: 'Élève',
      colLessons: 'Leçons réussies',
      colModules: 'Modules terminés',
      colActivity: 'Dernière activité',
      colNext: 'Prochaine leçon',
      colActions: 'Actions',
      lessonsAria: (done, total) => `${done} leçons réussies sur ${total}`,
      verified: (n) => `dont ${n} vérifiée${n > 1 ? 's' : ''} par le serveur`,
      noActivity: 'Aucune leçon réussie',
      today: "Aujourd'hui",
      yesterday: 'Hier',
      daysAgo: (n) => `Il y a ${n} jours`,
      stalled: 'À relancer',
      titleSeparator: ' : ',
      allDone: 'Tout est terminé',
      confirmRemoveAria: (name) => `Confirmer le retrait de ${name}`,
      confirmRemove: 'Confirmer le retrait',
      cancelRemoveAria: (name) => `Annuler le retrait de ${name}`,
      cancel: 'Annuler',
      removeAria: (name) => `Retirer ${name} de la classe`,
      remove: 'Retirer',
      modulesHeading: 'Par module',
      modulesScroll: 'Tableau par module, défilable horizontalement',
      modulesCaption:
        "Pour chaque module, nombre d'élèves qui l'ont terminé et nombre d'élèves qui l'ont commencé.",
      colModule: 'Module',
      colLessonCount: 'Leçons',
      colCompletedBy: 'Terminé par',
      colInProgress: 'En cours',
    },
    manage: {
      nameLabel: 'Nom de la classe',
      save: 'Enregistrer',
      cancel: 'Annuler',
      rename: 'Renommer',
      codeLabel: "Code d'invitation",
      linkCopied: 'Lien copié',
      copyLink: 'Copier le lien d’invitation',
      linkCopiedStatus: 'Lien d’invitation copié',
      confirmNewCode: "Confirmer : l'ancien code ne marchera plus",
      newCode: 'Nouveau code',
      newCodeHelp:
        "Un nouveau code est utile si l'ancien a circulé hors de la classe, ou après avoir retiré un élève qui le connaît. Les élèves déjà inscrits restent, et ne voient pas le nouveau code.",
      confirmClose: 'Confirmer la fermeture',
      reopen: 'Rouvrir la classe',
      close: 'Fermer la classe',
      closedNote: 'Classe fermée : personne ne peut plus la rejoindre. Tu gardes l’accès au suivi et à l’export.',
      closeNote:
        'Fermer la classe en fin d’année : plus personne ne peut la rejoindre, le suivi reste consultable.',
    },
    evaluation: {
      column: 'Évaluation',
      none: 'Pas encore évalué',
      levels: { acquired: 'Acquis', in_progress: 'En cours', not_acquired: 'Non acquis' },
      legend: (name) => `Niveau de ${name}`,
      commentLabel: 'Commentaire (facultatif, visible par l’élève)',
      commentHint: (max) => `${max} caractères au plus.`,
      evaluate: 'Évaluer',
      edit: 'Modifier',
      editAria: (name) => `Évaluer ${name}`,
      save: 'Enregistrer',
      clear: 'Effacer',
      cancel: 'Annuler',
      updated: (date) => `le ${date}`,
      failed: 'L’évaluation n’a pas pu être enregistrée. Réessaie.',
      loadFailed: 'Les évaluations n’ont pas pu être chargées : recharge la page avant d’en modifier une.',
      closedNote: 'Classe fermée : évaluation figée.',
    },
    csv: {
      student: 'Élève',
      enrolledOn: 'Inscrit le',
      lessons: 'Leçons réussies',
      verified: 'Dont vérifiées par le serveur',
      totalLessons: 'Leçons au total',
      modules: 'Modules terminés',
      lastActivity: 'Dernière activité',
      nextLesson: 'Prochaine leçon',
      titleSeparator: ' : ',
      allDone: 'Tout est terminé',
      filePrefix: 'progression',
      fileFallback: 'classe',
    },
  },
  en: {
    dateLocale: 'en-GB',
    classes: {
      metaTitle: 'My classes — Terminal Learning',
      metaDescription:
        'Manage your Terminal Learning classes: create a class, get its invitation code, share the link with your students.',
      heading: 'My classes',
      intro: 'Create a class, share the invitation code with your students, follow their progress.',
      create: 'Create a class',
      loading: 'Loading your classes…',
      emptyHeading: 'No classes yet',
      emptyText:
        'Create your first class to get an invitation code to share with your students. They can join in one click with the generated link.',
      createFirst: 'Create my first class',
    },
    form: {
      heading: 'New class',
      closeAria: 'Close the form',
      nameLabel: 'Class name',
      namePlaceholder: 'E.g. Bash 101 — Class of 2026',
      creating: 'Creating…',
      submit: 'Create the class',
      cancel: 'Cancel',
      hint: 'A 12-character invitation code will be generated automatically. You can share it as a link.',
    },
    classPage: {
      metaTitle: (className) =>
        `${className ? `${className} — Class tracking` : 'Class tracking'} — Terminal Learning`,
      loading: 'Loading the class…',
      notFoundHeading: 'Class not found',
      notFoundText: 'This class does not exist, or you are not its teacher.',
      errorHeading: 'Loading failed',
      errorText: 'Check your connection, then try again.',
      retry: 'Try again',
      closedBadge: 'Closed class',
      studentCount: (n) => `${n} student${n === 1 ? '' : 's'}`,
      inactive: (n, days) => `${n} with no activity for ${days} days or more`,
      refresh: 'Refresh',
      exportCsv: 'Export as CSV',
      info: 'A lesson is counted when the student has passed its exercise in the terminal, signed in to their account. “Verified” means that the server replayed their commands and got the same result: the answer was not made up by the browser. It is not proof that they found it on their own, because the solutions are public. You only see names and passed lessons, never email addresses.',
      nobodyClosed: 'Nobody has joined this class yet. Reopen the class so that students can join it.',
      nobodyOpen:
        'Nobody has joined this class yet. Students will appear here as soon as they have used the invitation link.',
      studentsScroll: 'Table of students, scrolls horizontally',
      studentsCaption:
        'Progress of each student: passed lessons (including those verified by the server), completed modules, last activity and next lesson.',
      colStudent: 'Student',
      colLessons: 'Passed lessons',
      colModules: 'Completed modules',
      colActivity: 'Last activity',
      colNext: 'Next lesson',
      colActions: 'Actions',
      lessonsAria: (done, total) => `${done} lesson${done === 1 ? '' : 's'} passed out of ${total}`,
      verified: (n) => `${n} of them verified by the server`,
      noActivity: 'No lesson passed yet',
      today: 'Today',
      yesterday: 'Yesterday',
      daysAgo: (n) => `${n} days ago`,
      stalled: 'Needs a nudge',
      titleSeparator: ': ',
      allDone: 'Everything completed',
      confirmRemoveAria: (name) => `Confirm removing ${name}`,
      confirmRemove: 'Confirm removal',
      cancelRemoveAria: (name) => `Cancel removing ${name}`,
      cancel: 'Cancel',
      removeAria: (name) => `Remove ${name} from the class`,
      remove: 'Remove',
      modulesHeading: 'By module',
      modulesScroll: 'Table by module, scrolls horizontally',
      modulesCaption:
        'For each module, the number of students who have completed it and the number who have started it.',
      colModule: 'Module',
      colLessonCount: 'Lessons',
      colCompletedBy: 'Completed by',
      colInProgress: 'In progress',
    },
    manage: {
      nameLabel: 'Class name',
      save: 'Save',
      cancel: 'Cancel',
      rename: 'Rename',
      codeLabel: 'Invitation code',
      linkCopied: 'Link copied',
      copyLink: 'Copy the invitation link',
      linkCopiedStatus: 'Invitation link copied',
      confirmNewCode: 'Confirm: the old code will stop working',
      newCode: 'New code',
      newCodeHelp:
        'A new code is useful if the old one has spread outside the class, or after removing a student who knows it. Students already enrolled stay, and do not see the new code.',
      confirmClose: 'Confirm closing',
      reopen: 'Reopen the class',
      close: 'Close the class',
      closedNote: 'Closed class: nobody can join it any more. You keep access to tracking and the export.',
      closeNote:
        'Close the class at the end of the year: nobody can join it any more, tracking remains available.',
    },
    evaluation: {
      column: 'Assessment',
      none: 'Not assessed yet',
      levels: { acquired: 'Achieved', in_progress: 'In progress', not_acquired: 'Not achieved' },
      legend: (name) => `Level of ${name}`,
      commentLabel: 'Comment (optional, visible to the student)',
      commentHint: (max) => `${max} characters at most.`,
      evaluate: 'Assess',
      edit: 'Edit',
      editAria: (name) => `Assess ${name}`,
      save: 'Save',
      clear: 'Clear',
      cancel: 'Cancel',
      updated: (date) => `on ${date}`,
      failed: 'The assessment could not be saved. Please try again.',
      loadFailed: 'The assessments could not be loaded: reload the page before changing one.',
      closedNote: 'Closed class: assessment is frozen.',
    },
    csv: {
      student: 'Student',
      enrolledOn: 'Enrolled on',
      lessons: 'Passed lessons',
      verified: 'Of which verified by the server',
      totalLessons: 'Total lessons',
      modules: 'Completed modules',
      lastActivity: 'Last activity',
      nextLesson: 'Next lesson',
      titleSeparator: ': ',
      allDone: 'Everything completed',
      filePrefix: 'progress',
      fileFallback: 'class',
    },
  },
};

/**
 * English of each French message of useTeacherClasses.ts and
 * useClassManagement.ts. `$1` stands for the number the hook wrote.
 */
export const TEACHER_ERRORS_EN: readonly (readonly [RegExp, string])[] = [
  [/^Authentification requise$/, 'You must be signed in'],
  [/^Le nom de la classe est requis$/, 'The class name is required'],
  [/^Le nom doit faire au maximum (\d+) caractères$/, 'The name must be at most $1 characters long'],
  [/^La création de la classe a échoué silencieusement$/, 'The class could not be created'],
  [/^Création de la classe impossible$/, 'The class could not be created'],
  [
    /^L’action n’a pas abouti\. Vérifie ta connexion, puis réessaie\.$/,
    'That did not work. Check your connection, then try again.',
  ],
  [/^Le nom doit faire entre 1 et (\d+) caractères\.$/, 'The name must be between 1 and $1 characters long.'],
];

/**
 * The message for a reader of `locale`. A message the table does not know (a
 * raw one from the database client) is shown as received, as in French.
 */
export function localizeTeacherError(message: string, locale: Locale): string {
  if (locale === 'fr') return message;
  const rule = TEACHER_ERRORS_EN.find(([re]) => re.test(message));
  return rule ? message.replace(rule[0], rule[1]) : message;
}

/**
 * The curriculum with the titles a reader of `locale` knows: the class page
 * names modules and next lessons with them, on screen and in the CSV export.
 */
export function curriculumFor(locale: Locale): ModuleOutline[] {
  if (locale === 'fr') return curriculum;
  return curriculum.map((mod) => ({
    ...mod,
    title: moduleTitle(mod, locale),
    lessons: mod.lessons.map((lesson) => ({ ...lesson, title: lessonTitle(mod.id, lesson, locale) })),
  }));
}
