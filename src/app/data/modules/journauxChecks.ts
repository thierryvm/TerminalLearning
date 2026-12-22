/** What the step checks of « Journaux et détection » read: which lines of a log the terminal shows, whatever tool showed them. */
import type { ExerciseCheckContext } from '../curriculum';
import { output, typedByHand } from './offensiveChecks';

/** The lines the command printed, blank ones left out; none when the learner typed them with `echo`. */
export const shownLines = ({ command, lines }: ExerciseCheckContext): string[] =>
  typedByHand(command) ? [] : output(lines).split('\n').map((l) => l.trimEnd()).filter(Boolean);

/** The lines of `log` now on screen. `grep -n` and Select-String put the file and a number before them. */
export function shownFrom(log: string, ctx: ExerciseCheckContext): string[] {
  const screen = shownLines(ctx);
  // `journalctl -o short-iso` writes the date its own way: the rest of the line is enough.
  const said = (line: string) => line.replace(/^[A-Z][a-z]{2} +\d+ [\d:]{8}(?= )/, '');
  return log.split('\n').filter((line) => screen.some((s) => s.endsWith(line) || (/^\d{4}-\d\d-\d\dT\S+ /.test(s) && s.endsWith(said(line)))));
}

/** The screen shows every line of `log` that `wanted` accepts, and no other. */
export function showsExactly(log: string, wanted: (line: string) => boolean, ctx: ExerciseCheckContext): boolean {
  const shown = shownFrom(log, ctx);
  const right = log.split('\n').filter(wanted);
  return shown.length === right.length && shown.every(wanted);
}

/** Numbers of the Windows events on screen, from the table or from Format-List. */
export const shownEvents = (ctx: ExerciseCheckContext): number[] =>
  shownLines(ctx).flatMap((l) => {
    const m = /^\d+\/\d+\/\d{4} [\d:]+ [AP]M\s+(\d+) /.exec(l) ?? /^Id\s+: (\d+)$/.exec(l);
    return m ? [Number(m[1])] : [];
  });
