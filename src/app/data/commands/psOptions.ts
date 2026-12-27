/**
 * The options of `ps`: those this terminal plays, the real ones it does not, and
 * the rest, which the real programs refuse (procps-ng 4.0.4, read on Ubuntu
 * 24.04 on 27 December 2026; Apple's adv_cmds-237).
 */
import type { OutputLine } from './types';

const note = (option: string): OutputLine[] => [{ text: `L'option ${option} de ps n'est pas simulée dans ce terminal d'entraînement.`, type: 'info' }];
const refuse = (texts: string[]): OutputLine[] => texts.map((text) => ({ text, type: 'error' }));
const LINUX_USAGE = ['', 'Usage:', ' ps [options]', '', " Try 'ps --help <simple|list|output|threads|misc|all>'", "  or 'ps --help <s|l|o|t|m|a>'", ' for additional help text.', '', 'For more details see ps(1).'];
const MAC_USAGE = ['usage: ps [-AaCcEefhjlMmrSTvwXx] [-O fmt | -o fmt] [-G gid[,gid...]]', '          [-g grp[,grp...]] [-u [uid,uid...]]', '          [-p pid[,pid...]] [-t tty[,tty...]] [-U user[,user...]]', '       ps [-L]'];

interface Letters { played: string; real: string; /** Their value comes next. */ valued: string }
/** With a dash (Unix System V), then without one (BSD): the same letter may mean something else. */
const LINUX: { dash: Letters; bare: Letters } = {
  dash: { played: 'AefuUpCow', real: 'adNGgqstDFHjlMOPycLmTV', valued: 'uUpCoGgqstDO' },
  bare: { played: 'auxopUwk', real: 'rTqtfjlZOsvXHmceLnSV', valued: 'opqtUOk' },
};
const MAC: Letters = { played: 'AaexufrpomwU', real: 'CcdEGghjlLMOSTtvX', valued: 'GgOoptUu' };
const LINUX_WORDS = {
  played: ['sort', 'no-headers', 'no-heading', 'pid', 'user', 'User', 'format', 'help', 'version'],
  real: ['deselect', 'Group', 'group', 'ppid', 'quick-pid', 'sid', 'tty', 'forest', 'context', 'headers', 'heading', 'cols', 'columns', 'width', 'rows', 'lines', 'signames', 'cumulative', 'info'],
};

/** The short form of what procps writes in several ways: `--pid 5`, `p 5` and `-p 5`. */
const SAME: Record<string, string> = { '--pid': '-p', p: '-p', '--user': '-u', U: '-u', '--User': '-U', '--format': '-o', o: '-o', k: '--sort' };
export const psShort = (args: readonly string[]): string[] => args.flatMap((arg) => {
  const [word, value] = arg.split(/=(.*)/s, 2);
  if (!Object.prototype.hasOwnProperty.call(SAME, word)) return [arg];
  return value === undefined ? [SAME[word]] : [SAME[word], value];
});

/** Null: every option is one this terminal plays. */
export function psOption(args: readonly string[], env: 'linux' | 'macos'): OutputLine[] | null {
  const mac = env === 'macos';
  for (let i = 0; i < args.length; i++) {
    const arg = args[i];
    if (arg.startsWith('--')) {
      const word = arg.slice(2).split('=')[0];
      if (mac) return refuse(['ps: illegal option -- -', ...MAC_USAGE]);
      if (LINUX_WORDS.real.includes(word)) return note(`--${word}`);
      if (!LINUX_WORDS.played.includes(word)) return refuse(['error: unknown gnu long option', ...LINUX_USAGE]);
      if (['sort', 'pid', 'user', 'User', 'format'].includes(word) && !arg.includes('=')) i++;
      continue;
    }
    const dash = arg.startsWith('-');
    // `ps 2048`: a process by its number. `ps -aux`: the letters of BSD, with a dash too many.
    if (/^[\d,]+$/.test(arg) || (mac ? /^-?(?=[auxrw]*x)[auxrw]+$/ : /^-?(?=[auxw]*x)[auxw]+$/).test(arg)) continue;
    const { played, real, valued } = mac ? MAC : dash ? LINUX.dash : LINUX.bare;
    for (let at = dash ? 1 : 0; at < arg.length; at++) {
      const letter = arg[at];
      if (real.includes(letter)) return note(`${dash ? '-' : ''}${letter}`);
      if (!played.includes(letter)) return mac ? refuse([`ps: illegal option -- ${letter}`, ...MAC_USAGE]) : refuse([dash ? 'error: unsupported SysV option' : 'error: unsupported option (BSD syntax)', ...LINUX_USAGE]);
      if (valued.includes(letter)) { if (at === arg.length - 1) i++; break; }
    }
  }
  return null;
}
