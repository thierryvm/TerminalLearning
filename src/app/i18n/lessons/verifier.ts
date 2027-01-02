/** Module « Vérifier avant de lancer » in English. Guarded by src/test/i18n/lessons.test.ts. */
import type { ModuleBody } from './types';
import { VERIFIER_COLLER_EN } from './verifier-coller';
import { VERIFIER_GESTES_EN } from './verifier-gestes';
import { VERIFIER_IA_EN } from './verifier-ia';

export const VERIFIER_EN: ModuleBody = {
  description: 'Read a command found on the web or suggested by an AI, then accept it, correct it or refuse it',
  lessons: {
    ...VERIFIER_GESTES_EN,
    ...VERIFIER_COLLER_EN,
    ...VERIFIER_IA_EN,
  },
};
