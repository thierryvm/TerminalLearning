/**
 * Options that the real programs have and this terminal does not play. The
 * manuals (data/manual) list them: refusing them as unknown would be a lie, and
 * doing the rest of the command as if they were not there another one. The
 * line stops and says so. manualOptions.test.ts keeps this table complete.
 */
import type { OutputLine, TerminalEnv } from './types';
import { psCmdlet } from './psAliases';

interface Unplayed { letters?: string; long?: string; /** Letters whose value comes next: it is not an option. */ valued?: string }

const LINUX: Record<string, Unplayed> = {
  cd: { letters: '@e' },
  cp: {
    letters: 'bdHlLPsStTuxZ',
    long: 'attributes-only backup copy-contents debug link dereference preserve no-preserve parents no-dereference reflink remove-destination sparse strip-trailing-slashes symbolic-link suffix target-directory no-target-directory update one-file-system context version',
  },
  grep: { letters: 'DVT', long: 'no-ignore-case exclude-from', valued: 'efmABCdD' },
  ls: { long: 'ignore-backups dired dereference-command-line dereference-command-line-symlink-to-dir kibibytes hide-control-chars show-control-chars quoting-style tabsize' },
  mv: { letters: 'bStTuZ', long: 'backup debug no-copy strip-trailing-slashes suffix target-directory no-target-directory update context version' },
  tee: { letters: 'ip', long: 'ignore-interrupts output-error' },
  touch: { letters: 'dtr', long: 'time date reference' },
};
const MACOS: Record<string, Unplayed> = {
  cat: { letters: 'l' },
  cd: { letters: 'qs' },
  cp: { letters: 'cHlLNPSsxX' },
  grep: { letters: 'DOpSJMXV', long: 'include-dir mmap bz2decompress lzma xz decompress', valued: 'efmABCdD' },
  ls: { letters: 'eOPWy@%,D', valued: 'D' },
  mv: { letters: 'h' },
  rm: { letters: 'xPW' },
  touch: { letters: 'Adtr' },
};
/** By their full name; the first letters are enough, as in PowerShell. */
const POWERSHELL: Record<string, string> = {
  'Get-Content': 'readcount filter include exclude force credential delimiter wait asbytestream stream',
  'Set-Content': 'passthru filter include exclude credential whatif confirm asbytestream stream',
  'New-Item': 'credential whatif confirm',
  'Select-String': 'inputobject raw include exclude context culture',
  'Set-Location': 'passthru stackname',
  'Get-Location': 'stack stackname',
  'Get-Help': 'path category component functionality role',
};

/**
 * nano and vim: every option but these. Opening the file as if the option were
 * not there would be worse than a lie: `vim -R` promises that nothing is saved.
 */
const EDITORS: Record<string, RegExp> = {
  nano: /^(?:-h|--help|-V|--version|--)$/, pico: /^(?:-h|--help|-V|--version|--)$/, vim: /^(?:-h|--help|-c|--version|--)$/, vi: /^(?:-h|--help|-c|--version|--)$/,
};

const note = (option: string, cmd: string): OutputLine[] => [{ text: `L'option ${option} de ${cmd} n'est pas simulée dans ce terminal d'entraînement.`, type: 'info' }];

/** Null: nothing here that this terminal knows it cannot play. */
export function unplayedOption(cmd: string, args: readonly string[], env: TerminalEnv): OutputLine[] | null {
  if (env === 'windows') return unplayedParameter(cmd, args);
  const editor = Object.prototype.hasOwnProperty.call(EDITORS, cmd) ? EDITORS[cmd] : null;
  if (editor) {
    const end = args.indexOf('--');
    // `vim -c '-1d'`: the word after -c is an order.
    const option = (end < 0 ? args : args.slice(0, end)).find((a, i) => /^-./.test(a) && !editor.test(a) && args[i - 1] !== '-c');
    return option ? note(option, cmd) : null;
  }
  const table = env === 'macos' ? MACOS : LINUX;
  if (!Object.prototype.hasOwnProperty.call(table, cmd)) return null;
  const { letters = '', long = '', valued = '' } = table[cmd];
  for (let i = 0; i < args.length && args[i] !== '--'; i++) {
    const arg = args[i];
    if (/^--./.test(arg)) {
      const name = arg.slice(2).split('=')[0];
      if (long.split(' ').includes(name)) return note(`--${name}`, cmd);
      continue;
    }
    if (!/^-./.test(arg)) continue;
    // `grep -2 word`: two lines around, as -C 2.
    if (cmd === 'grep' && /^-\d+$/.test(arg)) return note(arg, cmd);
    for (let at = 1; at < arg.length; at++) {
      if (letters.includes(arg[at])) return note(`-${arg[at]}`, cmd);
      if (valued.includes(arg[at])) { if (at === arg.length - 1) i++; break; }
    }
  }
  return null;
}

function unplayedParameter(cmd: string, args: readonly string[]): OutputLine[] | null {
  const typedAs = psCmdlet(cmd).toLowerCase();
  const cmdlet = Object.keys(POWERSHELL).find((name) => name.toLowerCase() === typedAs);
  if (!cmdlet) return null;
  const names = POWERSHELL[cmdlet].split(' ');
  for (const arg of args) {
    const typed = /^-([a-z]{3,})(?::|$)/i.exec(arg)?.[1].toLowerCase();
    // `-stack` is a parameter, and the start of `-stackname`.
    const name = typed && (names.includes(typed) ? typed : names.find((n) => n.startsWith(typed)));
    if (name) return [{ text: `Le paramètre -${arg.slice(1).split(':')[0]} de ${cmdlet} n'est pas simulé dans ce terminal d'entraînement.`, type: 'info' }];
  }
  return null;
}
