/**
 * The line that plays an editor session again, for the record of the exercise.
 * The server takes 500 characters a line: a longer session is written anew,
 * shorter, as the changes that lead from the text opened to the text saved,
 * spread over several openings of the file.
 */
import { linesOf } from './buffer';
import { encodeKeys, KEY_MARK } from './keys';
import type { Session } from './types';

/** `opened`: the editor as it opened; `closed`: as it was left. */
export function replayLines(command: string, sessions: string[][], opened: Session, closed: Session, limit: number): string[] {
  const whole = [command, ...sessions.map(encodeKeys)].join(KEY_MARK);
  if (whole.length <= limit) return [whole];
  // Several editors on one line, or another file written: nothing shorter says the same.
  if (sessions.length > 1 || !opened.name || closed.name !== opened.name || closed.saved === opened.saved) return [command.slice(0, limit)];
  const room = limit - command.length - KEY_MARK.length - 30;
  if (room < 100) return [command];
  const kind = opened.kind;
  const old = linesOf(kind, opened.saved);
  const lines = linesOf(kind, closed.saved);
  let start = 0;
  while (start < old.length && start < lines.length && old[start] === lines[start]) start++;
  let end = 0;
  while (end < old.length - start && end < lines.length - start && old[old.length - 1 - end] === lines[lines.length - 1 - end]) end++;
  const steps = kind === 'vim' ? vimSteps(old.length, start, old.length - end, lines.slice(start, lines.length - end), room) : pageSteps(start, old.length - end, lines.slice(start, lines.length - end), kind === 'edit', room);
  const leave = { nano: '<^O><CR><^X>', pico: '<^O><CR><^X>', edit: '<^S><^Q>', vim: ':wq<CR>' }[kind];
  const out: string[] = [];
  let keys = '';
  let row = 0;
  for (const step of steps) {
    let text = step(row);
    if (keys && keys.length + text.keys.length > room) {
      out.push(`${command}${KEY_MARK}${keys}${leave}`);
      keys = '';
      text = step(0);
    }
    keys += text.keys;
    row = text.row;
  }
  return [...out, `${command}${KEY_MARK}${keys}${leave}`];
}

type Step = (row: number) => { keys: string; row: number };
const go = (from: number, to: number) => (to === from ? '' : `<${to > from ? 'Down' : 'Up'}*${Math.abs(to - from)}>`);

/** A line of text cut in pieces that each fit in a line of the record. */
function pieces(text: string, room: number): string[] {
  const out: string[] = [];
  let part = '';
  for (const c of text) {
    if (encodeKeys([...part, c]).length > room - 40) { out.push(part); part = ''; }
    part += c;
  }
  return [...out, part];
}
/** Spaces at the ends are named: nothing trims them. */
const written = (text: string) => encodeKeys([...text].map((c) => (c === '\t' ? 'Tab' : c))).replace(/^ +| +$/g, (s) => '<sp>'.repeat(s.length));

/** nano, pico and Edit: the arrows, the key that cuts a line, the text. */
function pageSteps(from: number, to: number, lines: string[], edit: boolean, room: number): Step[] {
  const steps: Step[] = [];
  const cut = edit ? '^X' : '^K';
  lines.forEach((line, i) => pieces(line, room).forEach((part, n, all) => {
    const row = from + i;
    const last = n === all.length - 1;
    if (n === 0) steps.push((at) => ({ keys: `${go(at, row)}<Home>${written(part)}<CR>${last ? '' : '<Left>'}`, row: last ? row + 1 : row }));
    else steps.push((at) => ({ keys: `${go(at, row)}<End>${written(part)}`, row }));
  }));
  const gone = to - from;
  if (gone > 0) steps.push((at) => ({ keys: `${go(at, from + lines.length)}<${cut}*${gone}>`, row: from + lines.length }));
  return steps;
}

function vimSteps(total: number, from: number, to: number, lines: string[], room: number): Step[] {
  const steps: Step[] = [];
  // Written above the lines that go away, or after the last one.
  const after = from >= total;
  lines.forEach((line, i) => pieces(line, room).forEach((part, n) => {
    const row = from + i;
    if (n) steps.push(() => ({ keys: `:${row + 1}<CR>A${written(part)}<Esc>`, row }));
    else if (after) steps.push(() => ({ keys: `:${row}<CR>o${written(part)}<Esc>`, row }));
    else steps.push(() => ({ keys: `:${row + 1}<CR>O${written(part)}<Esc>`, row }));
  }));
  if (to > from) steps.push(() => ({ keys: `:${from + lines.length + 1},${to + lines.length}d<CR>`, row: 0 }));
  return steps;
}
