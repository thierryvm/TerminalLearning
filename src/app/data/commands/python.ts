/**
 * `python3 total.py`: the terminal does not imitate Python, it asks the real one
 * (Pyodide, in a worker: src/lib/python/). The line runs a first time and stops
 * at the program (CommandOutput.python), the page runs that program, and the
 * line runs again with what it gave. So pipes, `>` and `&&` work as for any other
 * command. The server has no Python: it cannot replay these lines.
 */
import { PYTHON_LIMITS, PYTHON_VERSION, type PythonRequest, type PythonResult, type PythonRun } from '@/lib/python/types';
import type { DirectoryNode, FSNode, OutputLine, TerminalEnv } from './types';

/** `python3` on Linux and macOS, `python` or `py` on Windows. */
export const isPython = (cmd: string, env: TerminalEnv): boolean => (env === 'windows' ? /^(?:python|py)(?:\.exe)?$/ : /^(?:\/usr\/bin\/)?python3(?:\.14)?$/).test(cmd);
/** The name of another system: worth a word. */
export const otherPython = (cmd: string, env: TerminalEnv): string | undefined =>
  env === 'windows' ? (cmd === 'python3' ? 'Sous Windows, la commande s\'appelle python, sans le 3.' : undefined)
    : cmd === 'python' || cmd === 'py' ? 'Sous Linux et macOS, la commande s\'appelle python3.' : undefined;

const info = (text: string): OutputLine => ({ text, type: 'info' });
const failed = (text: string): OutputLine => ({ text, type: 'error' });

export type PythonLine =
  | { print: OutputLine[]; status: number }
  | { code: string; argv: string[] }
  | { file: string; argv: string[] };

/** What the words after `python3` ask for. */
export function pythonArguments(name: string, args: string[], stdin: string | undefined): PythonLine {
  let i = 0;
  while (/^-[uBIsE]+$/.test(args[i] ?? '') || (name === 'py' && /^-3(?:\.14)?$/.test(args[i] ?? ''))) i++;
  const first = args[i];
  if (first === '--version' || first === '-V') return { print: [{ text: `Python ${PYTHON_VERSION}`, type: 'output' }], status: 0 };
  if (first === '-c') {
    if (args[i + 1] === undefined) return { print: [failed('Argument expected for the -c option')], status: 2 };
    return { code: args[i + 1], argv: ['-c', ...args.slice(i + 2)] };
  }
  if (first === undefined || first === '-') {
    if (stdin !== undefined) return { code: stdin, argv: [first ?? ''] };
    return { print: [info(`Sans fichier, ${name} ouvre un mode où l'on tape du Python ligne par ligne. Il n'est pas simulé ici : écrivez votre programme dans un fichier, puis donnez son nom.`)], status: 0 };
  }
  if (first.startsWith('-')) return { print: [info(`L'option ${first} de ${name} n'est pas simulée dans ce terminal d'entraînement. Il connaît : ${name} fichier.py, -c et --version.`)], status: 2 };
  return { file: first, argv: args.slice(i) };
}

const posix = (path: string[]): string => '/' + path.join('/');
/** The terminal keeps a file without its last line break; Python must find it. */
const ended = (text: string): string => (text === '' || text.endsWith('\n') ? text : text + '\n');
const kept = (text: string): string => text.replace(/\n$/, '');

/** The learner's files under `tops`, as Python will see them. What cannot be read or is too big stays out. */
export function pythonFiles(root: DirectoryNode, tops: string[][], readable: (node: FSNode) => boolean): Pick<PythonRequest, 'files' | 'folders'> {
  const files: Record<string, string> = {};
  const folders: string[] = [];
  let room: number = PYTHON_LIMITS.files;
  const walk = (node: FSNode, path: string[]): void => {
    if (!readable(node)) return;
    if (node.type === 'file') {
      room -= node.content.length;
      if (room >= 0) files[posix(path)] = ended(node.content);
      return;
    }
    folders.push(posix(path));
    for (const [name, child] of Object.entries(node.children)) walk(child, [...path, name]);
  };
  for (const top of tops) {
    const inside = tops.some((o) => o !== top && o.length < top.length && o.every((p, i) => p === top[i]));
    const node = inside ? undefined : top.reduce<FSNode | undefined>((n, name) => (n?.type === 'directory' ? n.children[name] : undefined), root);
    if (node) walk(node, top);
  }
  return { files, folders };
}

/** What the program printed, line by line, and whether its last line is still open. */
export function pythonLines(run: PythonRun, request: PythonRequest): { lines: OutputLine[]; openEnded: boolean } {
  const lines: OutputLine[] = [];
  for (const { fd, text } of run.chunks) for (const line of kept(text).split('\n')) lines.push({ text: line, type: fd === 2 ? 'error' : 'output' });
  const last = run.chunks[run.chunks.length - 1];
  if (request.stdin === undefined && last?.fd === 2 && last.text.includes('EOFError: EOF when reading a line')) {
    lines.push(info('Ce terminal d\'entraînement ne répond pas à input(). Donnez la réponse par un pipe, ou la valeur en argument : sys.argv la contient.'));
  } else if (last?.fd === 2 && /ModuleNotFoundError: No module named '(?:pandas|numpy|matplotlib|requests|polars|scipy|openpyxl)'/.test(last.text)) {
    lines.push(info('Ici, Python vient avec sa bibliothèque standard seulement (csv, json, math…). Les autres modules s\'installent sur votre machine, avec pip.'));
  }
  if (run.cut) lines.push(info('Ce programme a trop écrit : la fin n\'est pas affichée.'));
  return { lines, openEnded: last?.fd === 1 && !last.text.endsWith('\n') };
}

const FAILURE = {
  load: 'Python n\'a pas pu se charger. Vérifiez votre connexion, puis relancez la commande.',
  slow: `Ce programme tournait encore après ${PYTHON_LIMITS.runMs / 1000} secondes : il a été arrêté. Une boucle sans fin ?`,
  stopped: 'KeyboardInterrupt',
} as const;
export const pythonFailure = (result: PythonResult): { lines: OutputLine[]; status: number } | null =>
  'failed' in result ? { lines: [result.failed === 'stopped' ? failed(FAILURE.stopped) : info(FAILURE[result.failed])], status: result.failed === 'stopped' ? 130 : 1 } : null;

/** The text of a file Python wrote, as the terminal keeps it. */
export const keptText = kept;
