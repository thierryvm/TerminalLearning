/**
 * Options that the real programs have and this terminal does not play. The
 * manuals (data/manual) list them: refusing them as unknown would be a lie, and
 * doing the rest of the command as if they were not there another one. The
 * line stops and says so. manualOptions.test.ts keeps this table complete.
 */
import type { OutputLine, TerminalEnv } from './types';
import { psCmdlet } from './psAliases';
import { SED_MAC_USAGE } from './sed';
import { psOption } from './psOptions';

interface Unplayed { letters?: string; long?: string; /** Letters whose value comes next: it is not an option. */ valued?: string }

const LINUX: Record<string, Unplayed> = {
  cd: { letters: '@e' },
  chmod: { long: 'reference preserve-root no-preserve-root version' },
  cp: {
    letters: 'bdHlLPsStTuxZ',
    long: 'attributes-only backup copy-contents debug link dereference preserve no-preserve parents no-dereference reflink remove-destination sparse strip-trailing-slashes symbolic-link suffix target-directory no-target-directory update one-file-system context version',
  },
  grep: { letters: 'DVT', long: 'no-ignore-case exclude-from', valued: 'efmABCdD' },
  ls: { long: 'ignore-backups dired dereference-command-line dereference-command-line-symlink-to-dir kibibytes hide-control-chars show-control-chars quoting-style tabsize' },
  mv: { letters: 'bStTuZ', long: 'backup debug no-copy strip-trailing-slashes suffix target-directory no-target-directory update context version' },
  sort: { long: 'batch-size' },
  tee: { letters: 'ip', long: 'ignore-interrupts output-error version' },
  touch: { letters: 'dtr', long: 'time date reference' },
};
const MACOS: Record<string, Unplayed> = {
  cat: { letters: 'l' },
  cd: { letters: 'qs' },
  chmod: { letters: 'hHLPaECN' },
  cp: { letters: 'cHlLNPSsxX' },
  cut: { letters: 'w', valued: 'bcdf' },
  grep: { letters: 'DOpSJMXV', long: 'include-dir mmap bz2decompress lzma xz decompress', valued: 'efmABCdD' },
  ls: { letters: 'eOPWy@%,D', valued: 'D' },
  mv: { letters: 'h' },
  rm: { letters: 'xPW' },
  sed: { letters: 'aHlI', valued: 'efi' },
  sort: { long: 'batch-size radixsort mergesort qsort heapsort mmap' },
  tail: { letters: 'b', long: 'blocks', valued: 'cn' },
  tee: { letters: 'i' },
  touch: { letters: 'Adtr' },
  wc: { long: 'libxo' },
};
/**
 * What the Unix tools of a Mac do not have, though Linux does: they answer with
 * their syntax (Apple's text_cmds-199, shell_cmds-329, file_cmds-479). No
 * `words`: the program takes no long option at all.
 */
const NOT_ON_MAC: Record<string, { letters: string; words?: string; valued?: string; usage: string[] }> = {
  chmod: { letters: 'c', usage: ['usage: chmod [-fhv] [-R [-H | -L | -P]] mode file ...'] },
  cut: { letters: 'z', valued: 'bcdf', usage: ['usage: cut -b list [-n] [file ...]', '       cut -c list [file ...]', '       cut -f list [-s] [-w | -d delim] [file ...]'] },
  head: { letters: 'qvz', words: 'bytes lines', valued: 'nc', usage: ['usage: head [-n lines | -c bytes] [file ...]'] },
  sed: { letters: 'sz', valued: 'efiI', usage: SED_MAC_USAGE },
  tail: { letters: 'sz', words: 'blocks bytes lines quiet silent verbose', valued: 'bcn', usage: ['usage: tail [-F | -f | -r] [-q] [-b # | -c # | -n #] [file ...]'] },
  tee: { letters: 'p', usage: ['usage: tee [-ai] [file ...]'] },
  uniq: { letters: 'wz', words: 'all-repeated count repeated skip-fields ignore-case skip-chars unique', valued: 'fs', usage: ['usage: uniq [-cdiu] [-D[septype]] [-f fields] [-s chars] [input [output]]'] },
  wc: { letters: '', words: 'libxo', usage: ['usage: wc [-Lclmw] [file ...]'] },
};

function refusedOnMac(cmd: string, args: readonly string[]): OutputLine[] | null {
  if (!Object.prototype.hasOwnProperty.call(NOT_ON_MAC, cmd)) return null;
  const { letters, words, valued = '', usage } = NOT_ON_MAC[cmd];
  const refuse = (why: string): OutputLine[] => [`${cmd}: ${why}`, ...usage].map((text) => ({ text, type: 'error' }));
  for (let i = 0; i < args.length && args[i] !== '--'; i++) {
    const word = /^--([^=]+)/.exec(args[i])?.[1];
    if (word) {
      if (!words) return refuse('illegal option -- -');
      if (!words.split(' ').includes(word)) return refuse(`unrecognized option \`${args[i]}'`);
      continue;
    }
    if (!/^-./.test(args[i])) continue;
    for (let at = 1; at < args[i].length; at++) {
      if (letters.includes(args[i][at])) return refuse(`illegal option -- ${args[i][at]}`);
      if (valued.includes(args[i][at])) { if (at === args[i].length - 1) i++; break; }
    }
  }
  return null;
}

/** What find takes before the folders. Its other options are words, read in find.ts. */
const FIND: Record<'linux' | 'macos', RegExp> = { linux: /^-(?:[HL]|O\d*|D)$/, macos: /^-[HLEXdsxf]+$/ };
/** By their full name; the first letters are enough, as in PowerShell. */
const POWERSHELL: Record<string, string> = {
  'Get-Content': 'readcount filter include exclude force credential delimiter wait asbytestream stream',
  'Set-Content': 'filter include exclude credential confirm asbytestream stream',
  'Add-Content': 'filter include exclude credential confirm asbytestream stream',
  'New-Item': 'credential confirm',
  'Get-Process': 'inputobject includeusername module fileversioninfo',
  'Stop-Process': 'inputobject passthru confirm',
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
  if (cmd === 'ps') return psOption(args, env);
  if (cmd === 'find') return args[0] && FIND[env].test(args[0]) ? note(args[0], cmd) : null;
  const refused = env === 'macos' ? refusedOnMac(cmd, args) : null;
  if (refused) return refused;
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
    // `-Confirm:$false` asks for nothing.
    if (/:\$?false$/i.test(arg)) continue;
    const typed = /^-([a-z]{3,})(?::|$)/i.exec(arg)?.[1].toLowerCase();
    // `-stack` is a parameter, and the start of `-stackname`.
    const name = typed && (names.includes(typed) ? typed : names.find((n) => n.startsWith(typed)));
    if (name) return [{ text: `Le paramètre -${arg.slice(1).split(':')[0]} de ${cmdlet} n'est pas simulé dans ce terminal d'entraînement.`, type: 'info' }];
  }
  return null;
}
