import type { Locale } from './locale';

/** Shown in place of a secret field while the Linux machine runs (CloseMachineFirst.tsx). */
export const CLOSE_MACHINE_COPY: Record<Locale, { why: string; lost: string; close: string }> = {
  fr: {
    why: 'Ta machine Linux est encore ouverte. Par sécurité, ferme-la avant de taper ta clé ou ta phrase de passe : personne ne doit pouvoir les lire, même en cas de faille dans la machine.',
    lost: 'Ce que tu as fait dans la machine sera effacé. Tu pourras la relancer ensuite.',
    close: 'Fermer la machine pour continuer',
  },
  en: {
    why: 'Your Linux machine is still open. To be safe, close it before you type your key or your passphrase: nobody must be able to read them, even if the machine had a flaw.',
    lost: 'What you did in the machine will be erased. You can start it again afterwards.',
    close: 'Close the machine to continue',
  },
};
