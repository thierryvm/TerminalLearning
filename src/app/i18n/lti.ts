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
  toDashboard: string;
  errors: Record<LtiLinkErrorCode, string>;
}

export const LTI_COPY: Record<Locale, LtiLinkCopy> = {
  fr: {
    metaTitle: 'Relier ton compte Moodle — Terminal Learning',
    title: 'Relier ton compte Moodle',
    intro:
      'Tu arrives depuis une activité Moodle de ton école. Relie ton compte Moodle à ton compte Terminal Learning : la prochaine fois, ton école saura que c’est toi.',
    signedInAs: 'Compte Terminal Learning utilisé :',
    whatWeKeep:
      'Nous gardons seulement l’identifiant technique que Moodle donne à ton compte et l’école d’où il vient, jamais ton nom ni ton adresse Moodle. Pour défaire ce lien, écris-nous depuis la page d’aide.',
    link: 'Relier mon compte Moodle',
    linking: 'Liaison…',
    cancel: 'Pas maintenant',
    notYou: 'Ce n’est pas mon compte : me déconnecter',
    linkedTitle: 'C’est relié !',
    linkedText: 'Ton compte Moodle de « {platform} » est maintenant relié à ce compte.',
    againTitle: 'Déjà relié',
    againText: 'Ton compte Moodle de « {platform} » était déjà relié à ce compte. Bon travail !',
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
        'Ce compte Moodle est déjà relié à un autre compte Terminal Learning. Connecte-toi avec cet autre compte puis relance l’activité depuis Moodle, ou demande à ton enseignant.',
      account_has_other_link:
        'Ce compte Terminal Learning est déjà relié à un autre compte Moodle de la même école. Écris-nous depuis la page d’aide pour défaire l’ancien lien.',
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
      'We only keep the technical identifier Moodle gives your account and the school it comes from, never your Moodle name or address. To undo this link, write to us from the help page.',
    link: 'Link my Moodle account',
    linking: 'Linking…',
    cancel: 'Not now',
    notYou: 'Not my account: sign out',
    linkedTitle: 'Linked!',
    linkedText: 'Your Moodle account from “{platform}” is now linked to this account.',
    againTitle: 'Already linked',
    againText: 'Your Moodle account from “{platform}” was already linked to this account. Good work!',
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
        'This Moodle account is already linked to another Terminal Learning account. Sign in with that account, then launch the activity again from Moodle, or ask your teacher.',
      account_has_other_link:
        'This Terminal Learning account is already linked to another Moodle account of the same school. Write to us from the help page to undo the old link.',
      platform_unavailable: 'Your school’s Moodle is not (or no longer) connected to Terminal Learning. Tell your teacher.',
      unavailable: 'The service is unavailable right now. Try again in a few minutes.',
    },
  },
};

const CODES = new Set<string>(Object.keys(LTI_COPY.fr.errors));

export function isLtiLinkErrorCode(v: unknown): v is LtiLinkErrorCode {
  return typeof v === 'string' && CODES.has(v);
}
