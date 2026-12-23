/** What the step checks of « Scripts et automatisation » read: the files of ~/atelier, and what a script answered. */
import type { ExerciseCheckContext } from '../curriculum';
import type { TerminalState } from '../commands/types';
import { nodeAt } from '../commands/gitTree';
import { homeFileContent, inHomeDir } from '../exerciseSteps';
import { WORKSHOP } from '../scriptsSetup';
import { shownLines } from './journauxChecks';

/** The text of `~/atelier/<path>`, or undefined without such a file. */
export const fileOf = (state: TerminalState, ...path: string[]): string | undefined => homeFileContent(state, WORKSHOP, ...path);
/** Names in `~/atelier/<path>`. */
export const namesIn = (state: TerminalState, ...path: string[]): string[] => {
  const node = nodeAt(state.root, ['home', 'user', WORKSHOP, ...path]);
  return node?.type === 'directory' ? Object.keys(node.children) : [];
};
export const isFolder = (state: TerminalState, ...path: string[]): boolean =>
  nodeAt(state.root, ['home', 'user', WORKSHOP, ...path])?.type === 'directory';

/** The name of the learner's script: `verifier.sh`, or `verifier.ps1` on Windows. */
export const scriptName = (base: string, { env }: Pick<ExerciseCheckContext, 'env'>): string => `${base}${env === 'windows' ? '.ps1' : '.sh'}`;
/** The script's code, comments left out. */
export const scriptCode = (base: string, ctx: ExerciseCheckContext): string =>
  (fileOf(ctx.state, scriptName(base, ctx)) ?? '').split('\n').filter((l) => !l.trim().startsWith('#')).join('\n');

/** `[-f a.txt]`: the spaces inside the brackets of bash and zsh are missing. */
export const badBrackets = (code: string, { env }: Pick<ExerciseCheckContext, 'env'>): boolean => {
  if (env === 'windows') return false;
  // What a text holds is not a question: `echo "[OK]"`.
  const bare = code.replace(/'[^']*'|"[^"]*"/g, '""');
  return [...bare.matchAll(/(?:^|[;&|\n]|\b(?:if|elif|while|until)\b)\s*(?:!\s+)?(\[[^;&|\n]*)/g)].some(([, test]) => !/^(\[\[?)\s.*\s\]{1,2}(?=\s|$)/.test(test));
};
export const SPACES = 'Il manque une espace dans la question : une après `[`, une autre avant `]`.';

/** The command starts the script (it does not write it, nor show it). */
export const runs = (base: string, command: string): boolean =>
  new RegExp(`(?:^|[;&|({]\\s*)(?:(?:sudo\\s+)?(?:bash|sh|zsh|source|\\.|&|pwsh)\\s+(?:-\\w+\\s+)*)?['"]?(?:\\.?[\\\\/~\\w-]*[\\\\/])?${base}\\.(?:sh|ps1)\\b`, 'i').test(command.trim());

/** The exit code on screen, and the command it speaks of: the same line, or the one before. */
export function shownCode(ctx: ExerciseCheckContext): { code: string; about: string } | undefined {
  if (!/\$\?|\$LASTEXITCODE/i.test(ctx.command)) return undefined;
  const lines = shownLines({ ...ctx, command: '' });
  const last = lines[lines.length - 1]?.trim() ?? '';
  // `echo "Code : $?"`: the number at the end is the code.
  const code = /(?:^|[\s:=])(\d+)$/.exec(last)?.[1] ?? last;
  const [first] = ctx.command.split(/;|&&|\|\|/);
  const before = ctx.prevState.commandHistory;
  const about = /\$\?|\$LASTEXITCODE/i.test(first) ? before[before.length - 1] ?? '' : ctx.command;
  return { code, about };
}

/** Out of ~/atelier, a right command does nothing. */
export const elsewhere = (ctx: ExerciseCheckContext): string | undefined =>
  inHomeDir(ctx.state, WORKSHOP) ? undefined : 'Vous avez quitté le dossier de l\'exercice : revenez-y avec `cd ~/atelier`.';
