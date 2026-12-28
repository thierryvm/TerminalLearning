import type { OutputLine } from './types';
import { AwkRun } from './awkRun';
import { AwkProblem, readAwk } from './awkSyntax';
import { helpNote, textLines, waitsForKeyboard, type ReadText, type TextToolResult } from './textTools';

/** `awk`: a practical part of the language. The messages are those of mawk on Ubuntu, and of macOS's own awk. */

const NOTE = 'Cette écriture de awk n\'est pas simulée dans ce terminal d\'entraînement. Vérifiez-la, ou reprenez celle de la leçon.';
const EQUAL = 'Dans awk, `=` range une valeur et `==` compare deux valeurs. Pour une condition, écrivez `==`.';
const LONG = 'Ce programme awk travaille trop longtemps pour ce terminal d\'entraînement : il s\'arrête ici. Une boucle ne se termine peut-être jamais.';

const error = (text: string): OutputLine => ({ text, type: 'error' });
const escapes = (text: string): string => text.replace(/\\([nt\\])/g, (_, c: string) => (c === 'n' ? '\n' : c === 't' ? '\t' : '\\'));
const ASSIGNS = /^([A-Za-z_]\w*)=([\s\S]*)$/;

/** `warnings`: the awk of a Mac ignores an option it does not know, and says so. */
interface Call { warnings: OutputLine[]; program: string; files: string[]; variables: [string, string][] }

function readArgs(args: string[], mac: boolean): Call | TextToolResult {
  const variables: Call['variables'] = [];
  const warnings: OutputLine[] = [];
  let i = 0;
  for (; i < args.length; i++) {
    const arg = args[i];
    if (arg === '--') { i++; break; }
    if (arg === '-' || !arg.startsWith('-')) break;
    if (mac && /^--?version$/.test(arg)) return { lines: [{ text: 'awk version 20200816', type: 'output' }], status: 0 };
    if (arg === '--help' || arg === '--version') return helpNote('awk', arg === '--help' ? 'help' : 'version');
    if (mac && /^-(?:safe|d)/.test(arg)) return { lines: [{ text: `L'option ${arg} de awk n'est pas simulée dans ce terminal d'entraînement.`, type: 'info' }], status: 0 };
    const m = /^-([Fv])([\s\S]*)$/.exec(arg);
    if (!m && mac && !/^-f/.test(arg)) { warnings.push(error(`awk: unknown option ${arg} ignored`)); continue; }
    if (!m && !/^-[fW]/.test(arg)) return { lines: [error(`awk: not an option: ${arg}`)], status: 2 };
    if (!m) return { lines: [{ text: `L'option ${arg} de awk n'est pas simulée dans ce terminal d'entraînement.`, type: 'info' }], status: 0 };
    const value = m[2] || args[++i];
    if (value === undefined) return { lines: [error(`awk: option requires an argument -- '${m[1]}'`)], status: 2 };
    if (m[1] === 'F') { variables.push(['FS', escapes(value)]); continue; }
    const given = ASSIGNS.exec(value);
    if (!given) return { lines: [error(`awk: improper assignment: -v ${value}`)], status: 2 };
    variables.push([given[1], escapes(given[2])]);
  }
  if (i >= args.length && mac) return args.length ? { lines: [...warnings, error('awk: no program given')], status: 2 } : { lines: [error("usage: awk [-F fs] [-v var=value] [-f progfile | 'prog'] [file ...]")], status: 1 };
  if (i >= args.length) return { lines: [error('Usage: awk [-F value] [-v var=value] \'program\' [file ...]')], status: 2 };
  return { warnings, program: args[i], files: args.slice(i + 1), variables };
}

function shown(text: string): { lines: OutputLine[]; openEnded?: boolean } {
  if (text === '') return { lines: [] };
  const whole = text.endsWith('\n');
  return { lines: (whole ? text.slice(0, -1) : text).split('\n').map((t) => ({ text: t, type: 'output' })), ...(whole ? {} : { openEnded: true }) };
}

function syntaxMessage(e: AwkProblem, mac: boolean): OutputLine[] {
  if (mac) return [error(`awk: syntax error at source line ${e.line}`), error(`awk: bailing out at source line ${e.line}`)];
  return [error(`awk: line ${e.line}: ${e.message}`)];
}

export function runAwk(args: string[], stdin: string | undefined, read: ReadText, mac: boolean): TextToolResult {
  const call = readArgs(args, mac);
  if ('status' in call) return call;
  let run: AwkRun | null = null;
  const errors: OutputLine[] = [...call.warnings];
  let status = 0;
  const done = (more: OutputLine[] = []): TextToolResult => { const { lines, openEnded } = shown(run?.text ?? ''); return { lines: [...lines, ...errors, ...more], status, ...(openEnded && !more.length ? { openEnded } : {}) }; };
  try {
    run = new AwkRun(readAwk(call.program, mac), mac);
    for (const [name, value] of call.variables) run.setVariable(name, name === 'FS' ? value : { typed: value });
    const files = call.files.filter((f) => !ASSIGNS.test(f));
    if (run.reads()) {
      const waiting = waitsForKeyboard('awk', files, stdin);
      if (waiting) return waiting;
    }
    run.begin();
    if (run.reads()) {
      for (const name of [...call.files, ...(files.length ? [] : ['-'])]) {
        if (run.ended) break;
        const given = ASSIGNS.exec(name);
        if (given) { run.setVariable(given[1], { typed: escapes(given[2]) }); continue; }
        const file = name === '-' ? { content: stdin ?? '' } : read(name);
        if ('error' in file) {
          const why = file.error === 'missing' ? 'No such file or directory' : file.error === 'directory' ? 'Is a directory' : 'Permission denied';
          status = 2;
          return done(mac ? [error(`awk: can't open file ${name}`), error(' source line number 1')] : [error(file.error === 'directory' ? 'awk: read error (Is a directory)' : `awk: cannot open "${name}" (${why})`)]);
        }
        run.startFile(name === '-' ? '' : name);
        for (const line of textLines(file.content)) { run.record(line); if (run.ended) break; }
      }
      run.end();
    }
    status = run.status;
    return done();
  } catch (e) {
    if (!(e instanceof AwkProblem)) throw e;
    status = e.kind === 'unsupported' ? 1 : 2;
    if (e.kind === 'syntax') return done(syntaxMessage(e, mac));
    return done(e.kind === 'error' ? (mac ? `awk: ${e.message}\n source line number 1` : `awk: run time error: ${e.message}\n${run?.place() ?? ''}`).split('\n').map(error) : [{ text: e.message === 'long' ? LONG : e.message === 'equal' ? EQUAL : NOTE, type: 'info' }]);
  }
}
