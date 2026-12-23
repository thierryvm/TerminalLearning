/** What the step checks of « Données & calculs » read: the files of ~/boutique, and the figures on screen. */
import type { ExerciseCheckContext } from '../curriculum';
import type { FSNode, TerminalState } from '../commands/types';
import { SHOP } from '../donneesSetup';
import { homeFileContent, inHomeDir } from '../exerciseSteps';
import { shownLines } from './journauxChecks';

export const fileOf = (state: TerminalState, name: string): string | undefined => homeFileContent(state, SHOP, name);
/** Another file of ~/boutique that still holds these lines: the old version, whatever its name. */
export function copyOf(state: TerminalState, lines: string[], not: string[]): string | undefined {
  const folder = ['home', 'user', SHOP].reduce<FSNode | undefined>((node, name) => (node?.type === 'directory' ? node.children[name] : undefined), state.root);
  return folder?.type === 'directory' ? Object.keys(folder.children).find((name) => !not.includes(name) && same(linesOf(state, name), lines)) : undefined;
}
/** Lines of a file of ~/boutique, blank ones left out; none without the file. */
export const linesOf = (state: TerminalState, name: string): string[] => (fileOf(state, name) ?? '').split('\n').map((l) => l.trimEnd()).filter(Boolean);
/** The same lines without the quotes Export-Csv puts around every value. */
export const rowsOf = (state: TerminalState, name: string): string[] => linesOf(state, name).map((l) => l.replace(/"/g, ''));
export const same = (a: string[], b: string[]): boolean => a.length === b.length && a.every((l, i) => l === b[i]);

export const onScreen = (ctx: ExerciseCheckContext): string[] => shownLines({ ...ctx, command: ctx.command.includes('.csv') ? '' : ctx.command });

/** The line holds this whole number: `500`, `500.00`, not `1500` nor the 03 of a date. */
export const holds = (line: string, n: number): boolean => new RegExp(`(?<![\\d.,-])${n}(?:[.,]0+)?(?![\\d-]|[.,]\\d)`).test(line);
/** The figure is on screen, and the learner did not type it. */
export const answers = (ctx: ExerciseCheckContext, n: number): boolean => !holds(ctx.command, n) && onScreen(ctx).some((l) => holds(l, n));
/** One line for each name, with its own figure, and no line that holds two names. */
export const pairs = (lines: string[], wanted: Record<string, number>): boolean => {
  const names = Object.keys(wanted);
  const held = names.map((name) => lines.filter((l) => l.includes(name)));
  return held.every((found, i) => found.length === 1 && holds(found[0], wanted[names[i]]) && names.filter((n) => found[0].includes(n)).length === 1);
};

/** The command reads the file without saying what separates its columns: « nine times out of ten ». */
export function noSeparator(ctx: ExerciseCheckContext): string | undefined {
  if (!/^\s*(?:awk|cut|import-csv|ipcsv)\b|=\s*import-csv\b/i.test(ctx.command) || !/\.csv/.test(ctx.command)) return undefined;
  return /[;]['"]|\\;|'[^']*;[^']*'/.test(ctx.command.replace(/'[^']*\{[^']*'/g, (program) => (/FS\s*=/.test(program) ? "';'" : "''"))) ? undefined : NO_SEPARATOR;
}
const NO_SEPARATOR = 'Le séparateur n\'est pas dit à la commande : regardez ce qui sépare les colonnes de ce fichier.';

/** Out of ~/boutique, or with the file of the exercise lost, a right command cannot work. */
export function trouble(ctx: ExerciseCheckContext, name: string, original: string[]): string | undefined {
  if (!inHomeDir(ctx.state, SHOP)) return 'Vous avez quitté le dossier de l\'exercice : revenez-y avec `cd ~/boutique`.';
  if (same(linesOf(ctx.state, name), original)) return undefined;
  return linesOf(ctx.state, name).length
    ? `\`${name}\` a changé, alors qu'il devait rester intact. Cliquez sur « Réinitialiser » pour le retrouver.`
    : `\`${name}\` est vide ou a disparu. Attention : \`>\` vers le fichier qu'on lit le vide avant la lecture. Cliquez sur « Réinitialiser » pour le retrouver.`;
}
