/**
 * The « réussite vérifiée » line under a passed exercise (ADR-010, brique 2b),
 * in each language. Guarded by src/test/i18n/verifiedPass.test.ts.
 */
import type { Locale } from './locale';
import type { VerifiedPassOutcome } from '@/lib/verify/requestVerifiedPass';

/** `browser`: the exercise runs Python, which the server does not have (Exercise.browserOnly). */
export type VerifiedPassStatus = 'pending' | 'browser' | VerifiedPassOutcome;

export const VERIFIED_PASS_COPY: Record<Locale, Record<VerifiedPassStatus, string>> = {
  fr: {
    pending: 'Vérification de ta réussite par le serveur…',
    verified: 'Réussite vérifiée par le serveur : il a rejoué tes commandes et obtenu le même résultat.',
    'not-verified': 'Le serveur n’a pas retrouvé ta réussite en rejouant tes commandes. La leçon reste validée.',
    unavailable: 'Le serveur n’a pas pu vérifier ta réussite pour l’instant. La leçon reste validée.',
    browser: 'Python tourne dans ton navigateur : le serveur ne rejoue pas cette leçon. Elle est bien validée.',
    skipped: 'Session trop longue pour être vérifiée par le serveur. La leçon reste validée.',
  },
  en: {
    pending: 'The server is checking your pass…',
    verified: 'Pass verified by the server: it replayed your commands and got the same result.',
    'not-verified': 'The server could not reproduce your pass by replaying your commands. The lesson stays completed.',
    unavailable: 'The server could not check your pass for now. The lesson stays completed.',
    browser: 'Python runs in your browser: the server does not replay this lesson. It is completed all the same.',
    skipped: 'Session too long for the server to check. The lesson stays completed.',
  },
};
