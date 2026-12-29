import { answer, type ManualAnswer } from './programHelp';
import { readFailure, textLines, type ReadText } from './textTools';
import type { ManualPage } from '../manual/types';
import type { OutputLine, TerminalEnv } from './types';

/**
 * `less` and `more`: a text read one screen at a time, in the reader of the
 * manuals. Captured on Ubuntu 24.04 (less 590, util-linux 2.39) on 28 December
 * 2026. The page lists nothing in the terminal once closed, yet the learner
 * read it: its lines are kept for the exercise, marked `paged`.
 *
 * On a Mac, `more` is less, which leaves at the end of the text. On Windows it
 * is more.com: Space, Enter and q, no search and no way back up.
 */
export type PagerName = 'less' | 'more';

/** A screen of 24 lines, the last one for the pager. `more` and `less -F` do not stop for a text that fits. */
const SCREEN = 23;
/** Beyond, drawing every line would hold the page. */
const MAX_SHOWN = 5000;

const out = (text: string): OutputLine => ({ text, type: 'output' });
const error = (text: string): OutputLine => ({ text, type: 'error' });
const note = (text: string): ManualAnswer => ({ lines: [{ text, type: 'info' }], status: 1 });
const fail = (...texts: string[]): ManualAnswer => ({ lines: texts.map(error), status: 1 });

interface Wanted { files: string[]; letters: Set<string>; word?: string; bottom: boolean }

/** What less understands here. `-S`, `-R` and the prompts change nothing for a plain text. */
const LONG: Record<string, string> = {
  'LINE-NUMBERS': 'N', 'line-numbers': 'n', 'ignore-case': 'i', 'IGNORE-CASE': 'I', 'quit-if-one-screen': 'F', 'no-init': 'X', 'RAW-CONTROL-CHARS': 'R', 'quit-at-eof': 'e', 'QUIT-AT-EOF': 'E',
};
const PLAYED = 'NnIiFXReEmM';
const REAL = '0123456789aAbBcCdDfgGhHjJkKLoOpPqQrsStTuUvVwWxyz~#"';

function options(cmd: PagerName, args: string[], env: TerminalEnv): Wanted | ManualAnswer {
  const wanted: Wanted = { files: [], letters: new Set(), bottom: false };
  // more.com: its options start with `/` or `+`. A `-N` is a name to it.
  if (env === 'windows') {
    const option = args.find((a) => /^(?:\/|\+\d)/.test(a));
    return option ? note(`L'option ${option} de more n'est pas simulée dans ce terminal d'entraînement. Son aide : more /?`) : { ...wanted, files: args };
  }
  const end = args.indexOf('--');
  for (const [i, arg] of args.entries()) {
    if (i === end) continue;
    const isOption = (end < 0 || i < end) && arg.length > 1;
    if (isOption && arg.startsWith('+')) {
      if (arg === '+G') wanted.bottom = true;
      else if (arg.startsWith('+/') && arg.length > 2) wanted.word = arg.slice(2);
      else if (cmd === 'more') return note(`more ${arg} n'est pas simulé dans ce terminal d'entraînement.`);
      else return note(`${cmd} ${arg} n'est pas simulé dans ce terminal d'entraînement. Essayez +G (la fin) ou +/mot (chercher).`);
    } else if (isOption && arg.startsWith('--')) {
      const letter = Object.prototype.hasOwnProperty.call(LONG, arg.slice(2)) ? LONG[arg.slice(2)] : undefined;
      if (cmd === 'more' || !letter) return cmd === 'more' ? fail(`more: unrecognized option '${arg}'`, "Try 'more --help' for more information.") : note(`L'option ${arg} de less n'est pas simulée dans ce terminal d'entraînement.`);
      wanted.letters.add(letter);
    } else if (isOption && arg.startsWith('-')) {
      for (const c of arg.slice(1)) {
        if (cmd === 'more') return 'dlfpcsun0123456789eV'.includes(c) ? note(`L'option -${c} de more n'est pas simulée dans ce terminal d'entraînement.`) : fail(`more: invalid option -- '${c}'`, "Try 'more --help' for more information.");
        if (REAL.includes(c)) return note(`L'option -${c} de less n'est pas simulée dans ce terminal d'entraînement.`);
        if (!PLAYED.includes(c)) return fail(`There is no -${c} option ("less --help" for help)`);
        wanted.letters.add(c);
      }
    } else wanted.files.push(arg);
  }
  return wanted;
}

function refused(cmd: PagerName, name: string, why: 'missing' | 'directory' | 'denied', env: TerminalEnv): ManualAnswer {
  if (env === 'windows') return fail(`Cannot access file ${name}`);
  if (cmd === 'less' || env === 'macos') return fail(why === 'directory' ? `${name} is a directory` : `${name}: ${readFailure(why)}`);
  // util-linux says it and goes on: status 0.
  return why === 'directory' ? { lines: ['', `*** ${name}: directory ***`, ''].map(out), status: 0 } : { lines: [error(`more: cannot open ${name}: ${readFailure(why)}`)], status: 0 };
}

/** `less file`, `… | less`, `more file`. Behind a pipe or a `>`, both give the text as it is, like `cat`. */
export function runPager(cmd: PagerName, args: string[], stdin: string | undefined, read: ReadText, env: TerminalEnv, onScreen: boolean): ManualAnswer {
  const wanted = options(cmd === 'more' && env === 'macos' ? 'less' : cmd, args, env);
  if ('status' in wanted) return wanted;
  const { files, letters, word, bottom } = wanted;
  if (!files.length && stdin === undefined) {
    if (env === 'windows') return note('more attend un texte : donnez-lui un fichier (more Documents\\notes.txt) ou la sortie d\'une autre commande (Get-Process | more).');
    return cmd === 'less' || env === 'macos' ? fail('Missing filename ("less --help" for help)') : fail('more: bad usage', "Try 'more --help' for more information.");
  }
  if (files.length > 1 && onScreen) return note(`Ce terminal d'entraînement ouvre un seul fichier à la fois avec ${cmd}. Ouvrez-les l'un après l'autre.`);
  let texts: string[] = [];
  for (const name of files) {
    const file = name === '-' ? { content: stdin ?? '' } : read(name);
    if ('error' in file) return refused(cmd, name, file.error, env);
    texts = texts.concat(textLines(file.content));
  }
  if (!files.length) texts = textLines(stdin ?? '').slice();
  // An empty last line is the end of the line before it (textLines).
  if (texts.length > 1 && texts[texts.length - 1] === '') texts.pop();
  if (!onScreen) return { lines: texts.map(out), status: 0 };
  if (texts.length > MAX_SHOWN) return note(`Ce texte est trop long pour s'ouvrir dans ce terminal d'entraînement (${MAX_SHOWN} lignes au plus). Un vrai ${cmd} n'a pas cette limite.`);
  // What came on the screen by another way (`ls --help | less`) is not hidden by an empty page.
  if (!files.length && !texts.join('')) return { lines: [], status: 0 };
  const shown = letters.has('N') ? texts.map((t, i) => `${String(i + 1).padStart(7)} ${t}`) : texts;
  if (texts.length <= SCREEN && (cmd === 'more' || letters.has('F'))) return { lines: shown.map(out), status: 0 };
  const page: ManualPage = {
    title: files[0] && files[0] !== '-' ? files[0] : cmd,
    blocks: shown.map((text) => ({ kind: 'line', text })),
    file: {
      reader: env === 'windows' ? 'more' : 'less',
      leavesAtEnd: cmd === 'more' || letters.has('e') || letters.has('E'),
      anyCase: letters.has('i') || letters.has('I'),
      ...(word !== undefined && { word }), ...(bottom && { bottom }),
    },
  };
  return { ...answer(page, true), lines: shown.map((text) => ({ ...out(text), paged: true })) };
}
