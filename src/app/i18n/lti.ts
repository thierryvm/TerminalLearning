import type { Locale } from './locale';

/**
 * The words of the Moodle linking page (/app/lti, phase 4 lot 2a), in each
 * language. Every server code of api/lti/link has its sentence.
 */
export type LtiLinkErrorCode =
  | 'no_ticket'
  | 'bad_request'
  | 'signed_out'
  | 'browser_mismatch'
  | 'invalid_ticket'
  | 'expired'
  | 'ticket_used'
  | 'linked_elsewhere'
  | 'account_has_other_link'
  | 'platform_unavailable'
  | 'unavailable';

export interface LtiLinkCopy {
  metaTitle: string;
  title: string;
  intro: string;
  signedInAs: string;
  whatWeKeep: string;
  link: string;
  linking: string;
  cancel: string;
  /** Signs out so another account can sign in; the pending launch stays in the tab. */
  notYou: string;
  linkedTitle: string;
  linkedText: string;
  againTitle: string;
  againText: string;
  takenOverTitle: string;
  takenOverText: string;
  /** Shown with linked_elsewhere: the launch proves this Moodle account is the user's. {email} = the signed-in account. */
  takeOver: string;
  toDashboard: string;
  errors: Record<LtiLinkErrorCode, string>;
}

/** The course part of /app/lti (lot 2b): a Moodle course linked to a class. */
export interface LtiCourseCopy {
  heading: string;
  learnerLinked: string;
  learnerNotYet: string;
  learnerNotMember: string;
  notATeacher: string;
  classesFailed: string;
  teacherLinked: string;
  teacherUnlinked: string;
  teacherChange: string;
  teacherElsewhere: string;
  noClass: string;
  createClass: string;
  linkTo: string;
  errors: Record<'no_course_launch' | 'not_a_teacher' | 'not_your_class' | 'course_linked_elsewhere' | 'course_of_another_school' | 'other', string>;
}

export const LTI_COURSE_COPY: Record<Locale, LtiCourseCopy> = {
  fr: {
    heading: 'Ton cours Moodle',
    learnerLinked: 'Tu fais partie de la classe « {class} ». Ton enseignant suit ta progression.',
    learnerNotYet:
      'Ton enseignant n’a pas encore relié ce cours à une classe. Plus tard, relance l’activité depuis Moodle et relie de nouveau ton compte : tu entreras dans la classe.',
    learnerNotMember:
      'Ce cours est relié à une classe dont tu ne fais pas partie (ou plus). Pour la rejoindre, demande le code d’invitation à ton enseignant.',
    notATeacher:
      'Pour relier ce cours à une classe, il faut un compte enseignant validé. Tu peux en faire la demande depuis ton profil.',
    classesFailed: 'Tes classes n’ont pas pu être chargées. Recharge la page dans un instant.',
    teacherLinked:
      'Ce cours Moodle est relié à ta classe « {class} ». Les élèves qui lancent l’activité depuis ce cours et relient leur compte y entrent sans code.',
    teacherUnlinked:
      'Relie ce cours Moodle à une de tes classes : les élèves qui lancent l’activité depuis ce cours et relient leur compte y entreront sans code.',
    teacherChange: 'Le relier plutôt à une autre de tes classes :',
    teacherElsewhere:
      'Ce cours Moodle est déjà relié à la classe d’un autre enseignant. Demande-lui de l’archiver ou écris-nous depuis la page d’aide.',
    noClass: 'Tu n’as encore aucune classe ouverte.',
    createClass: 'Créer une classe',
    linkTo: 'Relier à « {class} »',
    errors: {
      no_course_launch: 'Ce lancement a expiré (30 minutes). Relance l’activité depuis ton cours Moodle.',
      not_a_teacher: 'Seul un compte enseignant validé peut relier un cours à une classe.',
      not_your_class: 'Cette classe n’est pas une de tes classes ouvertes.',
      course_linked_elsewhere: 'Ce cours vient d’être relié à la classe d’un autre enseignant.',
      course_of_another_school: 'Ce cours appartient à un établissement dont cette classe ne fait pas partie. Choisis une classe de cet établissement.',
      other: 'Le lien n’a pas pu être fait. Réessaie dans un instant.',
    },
  },
  en: {
    heading: 'Your Moodle course',
    learnerLinked: 'You are in the class “{class}”. Your teacher follows your progress.',
    learnerNotYet:
      'Your teacher has not linked this course to a class yet. Later, launch the activity from Moodle again and link your account once more: you will join the class.',
    learnerNotMember:
      'This course is linked to a class you are not (or no longer) in. To join it, ask your teacher for the invitation code.',
    notATeacher: 'Linking this course to a class takes an approved teacher account. You can ask for one from your profile.',
    classesFailed: 'Your classes could not be loaded. Reload the page in a moment.',
    teacherLinked:
      'This Moodle course is linked to your class “{class}”. Students who launch the activity from this course and link their account join it without a code.',
    teacherUnlinked:
      'Link this Moodle course to one of your classes: students who launch the activity from this course and link their account will join it without a code.',
    teacherChange: 'Link it to another of your classes instead:',
    teacherElsewhere:
      'This Moodle course is already linked to another teacher’s class. Ask them to archive it, or write to us from the help page.',
    noClass: 'You have no open class yet.',
    createClass: 'Create a class',
    linkTo: 'Link to “{class}”',
    errors: {
      no_course_launch: 'This launch has expired (30 minutes). Launch the activity again from your Moodle course.',
      not_a_teacher: 'Only an approved teacher account can link a course to a class.',
      not_your_class: 'This class is not one of your open classes.',
      course_linked_elsewhere: 'This course has just been linked to another teacher’s class.',
      course_of_another_school: 'This course belongs to a school that this class is not part of. Choose a class of that school.',
      other: 'The link could not be made. Try again in a moment.',
    },
  },
};

/** The profile section « Mes comptes Moodle ». */
export interface LtiProfileCopy {
  heading: string;
  intro: string;
  linkedOn: string;
  unlink: string;
  /** Accessible names, with the school's name: several links can be listed. */
  unlinkAria: string;
  confirmAria: string;
  confirm: string;
  cancel: string;
  failed: string;
}

export const LTI_PROFILE_COPY: Record<Locale, LtiProfileCopy> = {
  fr: {
    heading: 'Mes comptes Moodle',
    intro: 'Les comptes Moodle d’école reliés à ce compte. Défais un lien s’il n’est pas à toi : le vrai titulaire pourra le relier au sien.',
    linkedOn: 'relié le',
    unlink: 'Défaire le lien',
    unlinkAria: 'Défaire le lien avec {platform}',
    confirmAria: 'Oui, défaire le lien avec {platform}',
    confirm: 'Oui, défaire',
    cancel: 'Annuler',
    failed: 'Le lien n’a pas pu être défait. Réessaie dans un instant.',
  },
  en: {
    heading: 'My Moodle accounts',
    intro: 'The school Moodle accounts linked to this account. Undo a link that is not yours: its real owner can then link it to theirs.',
    linkedOn: 'linked on',
    unlink: 'Undo the link',
    unlinkAria: 'Undo the link with {platform}',
    confirmAria: 'Yes, undo the link with {platform}',
    confirm: 'Yes, undo',
    cancel: 'Cancel',
    failed: 'The link could not be undone. Try again in a moment.',
  },
};

export const LTI_COPY: Record<Locale, LtiLinkCopy> = {
  fr: {
    metaTitle: 'Relier ton compte Moodle — Terminal Learning',
    title: 'Relier ton compte Moodle',
    intro:
      'Tu arrives depuis une activité Moodle de ton école. Relie ton compte Moodle à ton compte Terminal Learning : la prochaine fois, ton école saura que c’est toi.',
    signedInAs: 'Compte Terminal Learning utilisé :',
    whatWeKeep:
      'Nous gardons seulement l’identifiant technique que Moodle donne à ton compte et l’école d’où il vient, jamais ton nom ni ton adresse Moodle. Tu peux défaire ce lien depuis ton profil.',
    link: 'Relier mon compte Moodle',
    linking: 'Liaison…',
    cancel: 'Pas maintenant',
    notYou: 'Ce n’est pas mon compte : me déconnecter',
    linkedTitle: 'C’est relié !',
    linkedText: 'Ton compte Moodle de « {platform} » est maintenant relié à ce compte.',
    againTitle: 'Déjà relié',
    againText: 'Ton compte Moodle de « {platform} » était déjà relié à ce compte. Bon travail !',
    takenOverTitle: 'Lien réparé',
    takenOverText: 'Ton compte Moodle de « {platform} » était relié à un autre compte. Il est maintenant relié à celui-ci.',
    takeOver: 'Relier ce compte Moodle à {email}',
    toDashboard: 'Aller à mon tableau de bord',
    errors: {
      no_ticket:
        'Aucun lancement Moodle en attente sur cet onglet. Ouvre l’activité Terminal Learning depuis ton cours Moodle.',
      bad_request: 'La demande n’a pas pu être lue. Relance l’activité depuis Moodle.',
      signed_out: 'Ta session a expiré. Reconnecte-toi, puis réessaie.',
      browser_mismatch:
        'Ce lien ne marche que dans le navigateur où tu as ouvert l’activité Moodle. Relance-la depuis Moodle, dans ce navigateur.',
      invalid_ticket: 'Ce lancement n’est pas valable. Relance l’activité depuis Moodle.',
      expired: 'Ce lancement a expiré (10 minutes). Relance l’activité depuis Moodle.',
      ticket_used: 'Ce lancement a déjà servi. Relance l’activité depuis Moodle.',
      linked_elsewhere:
        'Ce compte Moodle est relié à un autre compte Terminal Learning. Si le compte affiché ci-dessus n’est pas le tien (une session restée ouverte sur un PC de l’école, par exemple), déconnecte-toi, relance l’activité depuis Moodle et connecte-toi avec ton compte. Si c’est bien le tien et que l’ancien lien était une erreur, tu peux relier ton compte Moodle ici : ton lancement depuis Moodle prouve qu’il est à toi.',
      account_has_other_link:
        'Ce compte Terminal Learning est déjà relié à un autre compte Moodle de la même école. Si le compte affiché ci-dessus n’est pas le tien, déconnecte-toi, relance l’activité depuis Moodle et connecte-toi avec ton compte. Si c’est bien le tien, défais d’abord l’ancien lien depuis ton profil.',
      platform_unavailable: 'Le Moodle de ton école n’est pas (ou plus) relié à Terminal Learning. Préviens ton enseignant.',
      unavailable: 'Le service est indisponible pour l’instant. Réessaie dans quelques minutes.',
    },
  },
  en: {
    metaTitle: 'Link your Moodle account — Terminal Learning',
    title: 'Link your Moodle account',
    intro:
      'You came from a Moodle activity of your school. Link your Moodle account to your Terminal Learning account: next time, your school will know it is you.',
    signedInAs: 'Terminal Learning account used:',
    whatWeKeep:
      'We only keep the technical identifier Moodle gives your account and the school it comes from, never your Moodle name or address. You can undo this link from your profile.',
    link: 'Link my Moodle account',
    linking: 'Linking…',
    cancel: 'Not now',
    notYou: 'Not my account: sign out',
    linkedTitle: 'Linked!',
    linkedText: 'Your Moodle account from “{platform}” is now linked to this account.',
    againTitle: 'Already linked',
    againText: 'Your Moodle account from “{platform}” was already linked to this account. Good work!',
    takenOverTitle: 'Link repaired',
    takenOverText: 'Your Moodle account from “{platform}” was linked to another account. It is now linked to this one.',
    takeOver: 'Link this Moodle account to {email}',
    toDashboard: 'Go to my dashboard',
    errors: {
      no_ticket: 'No Moodle launch is waiting in this tab. Open the Terminal Learning activity from your Moodle course.',
      bad_request: 'The request could not be read. Launch the activity again from Moodle.',
      signed_out: 'Your session has expired. Sign in again, then retry.',
      browser_mismatch:
        'This link only works in the browser where you opened the Moodle activity. Launch it again from Moodle, in this browser.',
      invalid_ticket: 'This launch is not valid. Launch the activity again from Moodle.',
      expired: 'This launch has expired (10 minutes). Launch the activity again from Moodle.',
      ticket_used: 'This launch was already used. Launch the activity again from Moodle.',
      linked_elsewhere:
        'This Moodle account is linked to another Terminal Learning account. If the account shown above is not yours (a session left open on a school PC, for example), sign out, launch the activity again from Moodle and sign in with your own account. If it is yours and the old link was a mistake, you can link your Moodle account here: your launch from Moodle proves it is yours.',
      account_has_other_link:
        'This Terminal Learning account is already linked to another Moodle account of the same school. If the account shown above is not yours, sign out, launch the activity again from Moodle and sign in with your own account. If it is yours, undo the old link from your profile first.',
      platform_unavailable: 'Your school’s Moodle is not (or no longer) connected to Terminal Learning. Tell your teacher.',
      unavailable: 'The service is unavailable right now. Try again in a few minutes.',
    },
  },
};

const CODES = new Set<string>(Object.keys(LTI_COPY.fr.errors));

export function isLtiLinkErrorCode(v: unknown): v is LtiLinkErrorCode {
  return typeof v === 'string' && CODES.has(v);
}
