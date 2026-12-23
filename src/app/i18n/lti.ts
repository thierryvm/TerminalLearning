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
        'Ce compte Moodle est relié à un autre compte Terminal Learning. Si le compte affiché ci-dessus n’est pas le tien (une session restée ouverte sur un PC de l’école, par exemple), déconnecte-toi et connecte-toi avec ton compte. Si c’est bien le tien et que l’ancien lien était une erreur, tu peux relier ton compte Moodle ici : ton lancement depuis Moodle prouve qu’il est à toi.',
      account_has_other_link:
        'Ce compte Terminal Learning est déjà relié à un autre compte Moodle de la même école. Défais d’abord l’ancien lien depuis ton profil.',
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
        'This Moodle account is linked to another Terminal Learning account. If the account shown above is not yours (a session left open on a school PC, for example), sign out and sign in with your own account. If it is yours and the old link was a mistake, you can link your Moodle account here: your launch from Moodle proves it is yours.',
      account_has_other_link:
        'This Terminal Learning account is already linked to another Moodle account of the same school. Undo the old link from your profile first.',
      platform_unavailable: 'Your school’s Moodle is not (or no longer) connected to Terminal Learning. Tell your teacher.',
      unavailable: 'The service is unavailable right now. Try again in a few minutes.',
    },
  },
};

const CODES = new Set<string>(Object.keys(LTI_COPY.fr.errors));

export function isLtiLinkErrorCode(v: unknown): v is LtiLinkErrorCode {
  return typeof v === 'string' && CODES.has(v);
}
