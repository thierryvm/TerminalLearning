/**
 * What the « sort, count, cut, compare » exercises look at: the lines on the
 * screen, whatever the command that printed them.
 */
import type { ExerciseCheckContext } from '../curriculum';
import { homeFileContent, printed, printedError } from '../exerciseSteps';
import { TEXT_FILES, type TextFile } from '../textSetup';

/** The lines printed, without the blank lines around a PowerShell table. */
export const screenLines = ({ lines }: ExerciseCheckContext): string[] =>
  printed(lines.filter((l) => l.type === 'output')).split('\n').map((l) => l.trim()).filter(Boolean);

/** `echo` and `Write-Output` print what was typed, not what a file holds. */
const typedItself = (command: string): boolean => /(?:^|[|;&]\s*)(?:echo|printf|write-output|write-host)\b/i.test(command.trim());

/** The screen shows exactly these lines, in this order, and the command read a file to get them. */
export const showsLines = (...wanted: string[]) => (ctx: ExerciseCheckContext): boolean =>
  !typedItself(ctx.command) && !printedError(ctx.lines) && screenLines(ctx).join('\n') === wanted.join('\n');

/** The same lines, whatever their order. */
export const showsAnyOrder = (...wanted: string[]) => (ctx: ExerciseCheckContext): boolean =>
  showsLines(...screenLines(ctx))(ctx) && screenLines(ctx).sort().join('\n') === [...wanted].sort().join('\n');

/** `      4 Namur` (uniq -c) or `    4 Namur   {Namur, …}` (Group-Object): the count and the word of each row. */
export const countedRows = (ctx: ExerciseCheckContext): string[] =>
  (typedItself(ctx.command) || printedError(ctx.lines) ? [] : screenLines(ctx)).flatMap((l) => { const m = /^(\d+)\s+(\S+)/.exec(l); return m ? [`${m[1]} ${m[2]}`] : []; });

/** The learner changed or deleted the file of the exercise: no command can reach the result any more. */
export function fileLost(ctx: ExerciseCheckContext, ...names: TextFile[]): string | undefined {
  const lost = names.find((n) => homeFileContent(ctx.state, 'Documents', n)?.trimEnd() !== TEXT_FILES[n].join('\n'));
  return lost && `Le fichier \`Documents/${lost}\` n'est plus celui du départ. Cliquez sur « Réinitialiser » pour le retrouver.`;
}

const byText = (a: string, b: string): number => (a < b ? 1 : a > b ? -1 : 0);
export const SORTED_AS_TEXT = 'Ici, 60 passe avant 230 : le tri compare les caractères un à un, et 6 vient après 2. Demandez un tri par nombre.';
/** These numbers came out largest first, but compared as text (`60`, `45`, `230`…). */
export const sortedAsText = (ctx: ExerciseCheckContext, numbers: readonly string[]): boolean => {
  const got = screenLines(ctx);
  return got.length > 1 && got.join() === [...numbers].sort(byText).slice(0, got.length).join();
};
