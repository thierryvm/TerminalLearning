/**
 * Comptes de test semés par les migrations 006 (École A) et 022b (École B).
 * Les vérifications automatiques (rbac-flow-tester, institution-rbac-auditor)
 * ont besoin qu'ils gardent leur rôle : l'interface les signale et bloque
 * les actions qui les modifieraient.
 */
export const TEST_ACCOUNT_IDS: ReadonlySet<string> = new Set([
  '11111111-1111-1111-1111-111111111101',
  '11111111-1111-1111-1111-111111111102',
  '11111111-1111-1111-1111-111111111103',
  '11111111-1111-1111-1111-111111111104',
  '11111111-1111-1111-1111-111111111105',
  '22222222-2222-2222-2222-222222222202',
  '22222222-2222-2222-2222-222222222203',
  '22222222-2222-2222-2222-222222222204',
]);

export function isTestAccount(id: string): boolean {
  return TEST_ACCOUNT_IDS.has(id);
}
