/**
 * Progressive help of a lesson exercise (request @thierry, 21/12/2026: copying
 * the command out of the instruction teaches nothing). The instruction says the
 * result to reach; the hint, a lead, can be opened at any time; the answer is
 * unlocked by failed tries, so nobody stays stuck.
 *
 * The exams have their own, stricter help: exams/fondationsHelp.ts.
 */
export const HELP_AFTER = {
  /** Failed tries at a step before the terminal prints its hint. */
  hint: 2,
  /** Failed tries at a step before its answer can be opened. */
  answer: 3,
} as const;

/** Looking for help or tidying the screen is not a try. */
const NOT_A_TRY = /^(?:help|man|get-help|clear|cls|clear-host|history|get-history)(?:\s|$)/i;

export const isTry = (command: string): boolean => command.trim() !== '' && !NOT_A_TRY.test(command.trim());

/** What this failed try unlocks, if anything. */
export function unlockedBy(tries: number): 'hint' | 'answer' | null {
  if (tries === HELP_AFTER.hint) return 'hint';
  return tries === HELP_AFTER.answer ? 'answer' : null;
}
