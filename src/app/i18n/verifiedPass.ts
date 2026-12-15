/**
 * The « réussite vérifiée » line under a passed exercise (ADR-010, brique 2b),
 * in each language. Guarded by src/test/i18n/verifiedPass.test.ts.
 */
import type { Locale } from './locale';
import type { VerifiedPassOutcome } from '@/lib/verify/requestVerifiedPass';

export type VerifiedPassStatus = 'pending' | VerifiedPassOutcome;

export const VERIFIED_PASS_COPY: Record<Locale, Record<VerifiedPassStatus, string>> = {
  fr: {
    pending: 'Vérification de ta réussite par le serveur…',
    verified: 'Réussite vérifiée par le serveur : il a rejoué tes commandes et obtenu le même résultat.',
    'not-verified': 'Le serveur n’a pas retrouvé ta réussite en rejouant tes commandes. La leçon reste validée.',
    unavailable: 'Le serveur n’a pas pu vérifier ta réussite pour l’instant. La leçon reste validée.',
    skipped: 'Session trop longue pour être vérifiée par le serveur. La leçon reste validée.',
  },
  en: {
    pending: 'The server is checking your pass…',
    verified: 'Pass verified by the server: it replayed your commands and got the same result.',
    'not-verified': 'The server could not reproduce your pass by replaying your commands. The lesson stays completed.',
    unavailable: 'The server could not check your pass for now. The lesson stays completed.',
    skipped: 'Session too long for the server to check. The lesson stays completed.',
  },
};
