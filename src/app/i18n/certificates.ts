/**
 * Certificates (Espace enseignement, phase 3, brique 4), in each language:
 * the public page /attestation/:id and the « Mes attestations » section of
 * the profile. Same components in both languages; guarded by
 * src/test/i18n/certificates.test.tsx.
 */
import type { IssueError } from '@/lib/hooks/useMyCertificates';
import type { VerifiedEnv } from '@/lib/certificates';
import type { Locale } from './locale';

export interface CertificatesCopy {
  dateLocale: string;
  envs: Record<VerifiedEnv, string>;
  page: {
    metaTitle: string;
    navAria: string;
    home: string;
    kicker: string;
    loading: string;
    notFoundTitle: string;
    notFound: string;
    errorTitle: string;
    error: string;
    statement: (name: string, n: number) => string;
    issued: (date: string) => string;
    modulesHeading: string;
    moduleCount: (done: number, total: number) => string;
    unknownEnv: string;
    proofHeading: string;
    proof: string;
    limitHeading: string;
    limit: string;
    checkHeading: string;
    check: string;
    print: string;
  };
  mine: {
    heading: string;
    intro: string;
    nameLabel: string;
    nameHint: string;
    issue: string;
    issuing: string;
    errors: Record<IssueError, string>;
    loadError: string;
    item: (date: string, n: number) => string;
    open: string;
    copy: string;
    copied: string;
    remove: string;
    removeAria: (date: string) => string;
    confirmRemove: string;
    cancel: string;
    removeFailed: string;
  };
}

export const CERTIFICATES_COPY: Record<Locale, CertificatesCopy> = {
  fr: {
    dateLocale: 'fr-FR',
    envs: { linux: 'Linux', macos: 'macOS', windows: 'Windows (PowerShell)' },
    page: {
      metaTitle: 'Attestation de réussite — Terminal Learning',
      navAria: 'Navigation de l’attestation',
      home: 'Terminal Learning',
      kicker: 'Attestation de réussite',
      loading: 'Vérification de l’attestation…',
      notFoundTitle: 'Attestation introuvable',
      notFound: 'Ce lien ne correspond à aucune attestation : il est incomplet, ou son titulaire l’a supprimée.',
      errorTitle: 'Vérification impossible pour l’instant',
      error: 'Le serveur n’a pas répondu. Réessaie dans quelques minutes.',
      statement: (name, n) =>
        `${name} a réussi ${n === 1 ? '1 leçon' : `${n} leçons`} de Terminal Learning, ${n === 1 ? 'vérifiée' : 'chacune vérifiée'} par le serveur.`,
      issued: (date) => `Attestation délivrée le ${date}.`,
      modulesHeading: 'Leçons vérifiées, par module',
      moduleCount: (done, total) => `${done}/${total} leçons`,
      unknownEnv: 'environnement non précisé',
      proofHeading: 'Ce qu’elle prouve',
      proof:
        'Pour chaque leçon, le serveur de Terminal Learning a rejoué dans le simulateur les commandes envoyées depuis ce compte, et l’exercice était réussi. Une leçon simplement cochée dans le navigateur n’apparaît pas ici.',
      limitHeading: 'Ce qu’elle ne prouve pas',
      limit:
        'Elle ne prouve pas que la personne a tapé ces commandes seule, ni une maîtrise en dehors du simulateur. Elle atteste un travail accompli sur Terminal Learning, pas un diplôme. Le nom est celui que le titulaire du compte a choisi : Terminal Learning ne vérifie pas l’identité.',
      checkHeading: 'Vérifier',
      check:
        'Cette page est la preuve : son contenu vient des serveurs de Terminal Learning, pas de la personne qui la montre. Vérifie que le nom de domaine de l’adresse ci-dessous est exactement terminallearning.dev.',
      print: 'Imprimer ou enregistrer en PDF',
    },
    mine: {
      heading: 'Mes attestations',
      intro:
        'Une attestation fige les leçons que le serveur a vérifiées jusqu’à aujourd’hui. Son lien est public : toute personne qui l’a voit le nom ci-dessous et ces leçons. Tu peux la supprimer à tout moment.',
      nameLabel: 'Nom sur l’attestation (public)',
      nameHint: 'Ton prénom, ton nom ou un pseudo : c’est toi qui choisis ce que les autres verront. 80 caractères au plus.',
      issue: 'Créer une attestation',
      issuing: 'Création…',
      errors: {
        'no-verified':
          'Aucune leçon vérifiée par le serveur pour l’instant. Réussis un exercice en étant connecté : la vérification se fait toute seule.',
        'no-name': 'Écris le nom à afficher (de 1 à 80 caractères).',
        limit: 'Limite atteinte (3 par jour, 10 au total). Supprime une ancienne attestation ou réessaie demain.',
        other: 'L’attestation n’a pas pu être créée. Réessaie.',
      },
      loadError: 'Tes attestations n’ont pas pu être chargées. Recharge la page.',
      item: (date, n) => `Du ${date} · ${n === 1 ? '1 leçon vérifiée' : `${n} leçons vérifiées`}`,
      open: 'Ouvrir',
      copy: 'Copier le lien',
      copied: 'Lien copié',
      remove: 'Supprimer',
      removeAria: (date) => `Supprimer l’attestation du ${date}`,
      confirmRemove: 'Supprimer définitivement',
      cancel: 'Annuler',
      removeFailed: 'La suppression a échoué. Réessaie.',
    },
  },
  en: {
    dateLocale: 'en-GB',
    envs: { linux: 'Linux', macos: 'macOS', windows: 'Windows (PowerShell)' },
    page: {
      metaTitle: 'Certificate of achievement — Terminal Learning',
      navAria: 'Certificate navigation',
      home: 'Terminal Learning',
      kicker: 'Certificate of achievement',
      loading: 'Checking the certificate…',
      notFoundTitle: 'Certificate not found',
      notFound: 'This link matches no certificate: it is incomplete, or its holder deleted it.',
      errorTitle: 'Cannot check it right now',
      error: 'The server did not answer. Try again in a few minutes.',
      statement: (name, n) =>
        `${name} passed ${n === 1 ? '1 lesson' : `${n} lessons`} of Terminal Learning, ${n === 1 ? 'verified' : 'each one verified'} by the server.`,
      issued: (date) => `Certificate issued on ${date}.`,
      modulesHeading: 'Verified lessons, by module',
      moduleCount: (done, total) => `${done}/${total} lessons`,
      unknownEnv: 'environment not recorded',
      proofHeading: 'What it proves',
      proof:
        'For each lesson, the Terminal Learning server replayed in the simulator the commands sent from this account, and the exercise was passed. A lesson merely ticked in the browser does not appear here.',
      limitHeading: 'What it does not prove',
      limit:
        'It does not prove that the person typed these commands alone, nor any mastery outside the simulator. It certifies work done on Terminal Learning, not a diploma. The name is the one the account holder chose: Terminal Learning does not check identities.',
      checkHeading: 'Check it',
      check:
        'This page is the proof: its content comes from the Terminal Learning servers, not from the person showing it. Check that the domain name of the address below is exactly terminallearning.dev.',
      print: 'Print or save as PDF',
    },
    mine: {
      heading: 'My certificates',
      intro:
        'A certificate freezes the lessons the server has verified up to today. Its link is public: anyone who has it sees the name below and those lessons. You can delete it at any time.',
      nameLabel: 'Name on the certificate (public)',
      nameHint: 'Your first name, full name or a nickname: you choose what others will see. 80 characters at most.',
      issue: 'Create a certificate',
      issuing: 'Creating…',
      errors: {
        'no-verified':
          'No lesson verified by the server yet. Pass an exercise while signed in: the check happens on its own.',
        'no-name': 'Write the name to show (1 to 80 characters).',
        limit: 'Limit reached (3 a day, 10 in all). Delete an old certificate or try again tomorrow.',
        other: 'The certificate could not be created. Please try again.',
      },
      loadError: 'Your certificates could not be loaded. Reload the page.',
      item: (date, n) => `Of ${date} · ${n === 1 ? '1 verified lesson' : `${n} verified lessons`}`,
      open: 'Open',
      copy: 'Copy the link',
      copied: 'Link copied',
      remove: 'Delete',
      removeAria: (date) => `Delete the certificate of ${date}`,
      confirmRemove: 'Delete for good',
      cancel: 'Cancel',
      removeFailed: 'The deletion failed. Please try again.',
    },
  },
};
