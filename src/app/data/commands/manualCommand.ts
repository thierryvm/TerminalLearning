/**
 * `man ls`, `ls --help`, `Get-Help Get-ChildItem`: the full manuals
 * (data/manual). On screen, `man` opens the reader, as `less` does; in a pipe
 * it gives plain lines. Null: this name has no full manual, or its page did not
 * come (offline, server): the caller prints the short help it always had.
 */
import { HEADINGS } from '../manual/headings';
import { manualId } from '../manual/index';
import { cmdletPage, toLines, unixHelp, unixPage, type HelpView } from '../manual/layout';
import { manualLanguage, manualOf } from '../manual/store';
import type { ManualLanguage, ManualPage } from '../manual/types';
import { isLike } from './psAliases';
import { parsePsArgs, type PsCmdlet } from './psParams';
import type { OutputLine, TerminalEnv } from './types';

export interface ManualAnswer { lines: OutputLine[]; status: number; page?: ManualPage }

const out = (texts: string[], type: OutputLine['type'] = 'output'): OutputLine[] => texts.map((text) => ({ text, type }));
/** The reader on screen, lines anywhere else. */
const answer = (page: ManualPage, onScreen: boolean): ManualAnswer =>
  onScreen ? { lines: [], status: 0, page } : { lines: out(toLines(page.blocks, false)), status: 0 };

/** The page `man` was asked for: `man ls`, `man 1 ls`, `man -- ls`. The section, when it is not one for commands. */
export function manTarget(args: string[], env: TerminalEnv): { name?: string; section?: string; language?: ManualLanguage } {
  const { rest, language } = env === 'linux' ? manLocale(args) : { rest: args, language: undefined };
  const words = rest[0] === '--' ? rest.slice(1) : rest;
  const chosen = language ? { language } : {};
  if (!/^[1-9]$/.test(words[0] ?? '') || words.length < 2) return { name: words[0], ...chosen };
  return { name: words[1], ...chosen, ...(/^[18]$/.test(words[0]) ? {} : { section: words[0] }) };
}

/** `man -L fr ls`, which a Mac does not have. A language without translation gives English, as man-db does. */
function manLocale(args: string[]): { rest: string[]; language?: ManualLanguage } {
  const end = args.indexOf('--');
  const at = args.findIndex((a, i) => (end < 0 || i < end) && /^(?:-L|--locale(?:=|$))/.test(a));
  if (at < 0) return { rest: args };
  const joined = args[at].replace(/^(?:-L|--locale=?)/, '');
  const locale = joined || args[at + 1];
  if (!locale) return { rest: args };
  return { rest: args.filter((_, i) => i !== at && (joined || i !== at + 1)), language: /^fr(?:$|[_.@])/.test(locale) ? 'fr' : 'en' };
}

export function openManual(name: string, env: TerminalEnv, onScreen: boolean, language = manualLanguage()): ManualAnswer | null {
  const page = env === 'windows' ? undefined : manualOf(manualId(name, env) ?? '');
  return page?.kind === 'unix' && env !== 'windows' ? answer(unixPage(page, env, language), onScreen) : null;
}

/** bash answers `cd --help` itself, with the status of a wrong call; its echo prints the word. */
const BASH_BUILTINS = new Set(['cd', 'pwd', 'kill']);
const ZSH_BUILTINS = new Set(['cd', 'pwd', 'echo', 'kill']);
/** Commands of a Mac that do have a help: they come from the same source as those of Linux. */
const MAC_HELP = new Set(['vim', 'nano']);
/** What the programs of a Mac end with after their syntax; 64 for the others. */
const MAC_STATUS: Record<string, number> = { cat: 1, ls: 1, touch: 1, man: 1, grep: 2, uniq: 1, cut: 1, wc: 1, head: 1, tail: 1, tee: 1, find: 1, chmod: 1, sort: 0, sed: 1, awk: 2, ps: 1 };

/** GNU sed and mawk print their whole help when nothing is typed after their name; with this status. */
const BARE: Record<string, number> = { sed: 1, awk: 0 };

/** `ls --help`, wherever it is among the options: every option on Linux, the syntax on a Mac. */
export function printHelp(cmd: string, args: string[], env: TerminalEnv, onScreen: boolean): ManualAnswer | null {
  if (env === 'windows') return null;
  const end = args.indexOf('--');
  // `find . -exec grep --help {} \;`: the help of grep, once per file.
  const run = cmd === 'find' ? args.findIndex((a) => /^-(?:exec|ok)/.test(a)) : -1;
  const stop = Math.min(...[end, run].filter((at) => at >= 0), args.length);
  const options = args.slice(0, stop);
  const short = cmd === 'vim' || cmd === 'vi' || cmd === 'nano' || cmd === 'pico' ? options.includes('-h') : false;
  // `grep -e --help file` looks for that word.
  const asked = short || (cmd === 'find' && env === 'linux' && options.includes('-help')) || options.some((a, i) => a === '--help' && !(cmd === 'grep' && /^-[ef]$/.test(options[i - 1] ?? '')));
  const bare = env === 'linux' && !args.length ? BARE[cmd] : undefined;
  if (bare === undefined && (!asked || (env === 'macos' ? ZSH_BUILTINS.has(cmd) : cmd === 'echo'))) return null;
  const id = manualId(cmd, env);
  const page = manualOf(id ?? '');
  if (!id || page?.kind !== 'unix') return null;
  const language = manualLanguage();
  if (env === 'macos' && !MAC_HELP.has(id)) {
    // It takes `--help` for an option it does not know.
    if (cmd === 'awk') return { lines: [...out(['awk: unknown option --help ignored', 'awk: no program given'], 'error'), ...out([HEADINGS[language].macHelp(cmd)], 'info')], status: 2 };
    const usage = page.usage.macos.map((line, i) => `${i ? '       ' : 'usage: '}${line}`);
    return { lines: [...out(usage), ...out([HEADINGS[language].macHelp(cmd)], 'info')], status: MAC_STATUS[cmd] ?? 64 };
  }
  return { lines: out(toLines(unixHelp(page, env, language), onScreen)), status: bare ?? (env === 'linux' && BASH_BUILTINS.has(cmd) ? 2 : 0) };
}

const GET_HELP: PsCmdlet = {
  name: 'Get-Help',
  own: [
    { name: 'Name', type: 'System.String' }, { name: 'Path', type: 'System.String' }, { name: 'Category', type: 'System.String[]' }, { name: 'Full' }, { name: 'Detailed' },
    { name: 'Examples' }, { name: 'Parameter', type: 'System.String[]' }, { name: 'Component', type: 'System.String[]' }, { name: 'Functionality', type: 'System.String[]' },
    { name: 'Role', type: 'System.String[]' }, { name: 'Online' }, { name: 'ShowWindow' },
  ],
  positions: ['Name'],
};

/** `paged`: `help` and `man`, which show the same help one screen at a time. */
export function getHelp(args: string[], onScreen: boolean, paged: boolean): ManualAnswer | null {
  const parsed = parsePsArgs(GET_HELP, args);
  if (!('switches' in parsed)) return { lines: [parsed], status: 1 };
  const page = manualOf(manualId(parsed.values.Name ?? '', 'windows') ?? '');
  if (page?.kind !== 'cmdlet') return null;
  const language = manualLanguage();
  const h = HEADINGS[language];
  if (parsed.switches.has('Online')) return { lines: out([h.online(page.url)], 'info'), status: 0 };
  const wanted = parsed.values.Parameter;
  const names = wanted?.split(',').map((n) => n.trim().replace(/^-/, ''));
  const only = names ? (name: string) => names.some((n) => isLike(name, n)) : undefined;
  if (names && !page.facts.parameters.some((p) => names.some((n) => isLike(p.name, n)))) return { lines: out([h.noParameter(page.name, wanted!)], 'error'), status: 1 };
  const view: HelpView = only ? 'parameters' : parsed.switches.has('Examples') ? 'examples' : parsed.switches.has('Full') || parsed.switches.has('ShowWindow') ? 'full' : parsed.switches.has('Detailed') ? 'detailed' : 'default';
  const shown = cmdletPage(page, view, language, only);
  return paged ? answer(shown, onScreen) : { lines: out(toLines(shown.blocks, onScreen)), status: 0 };
}
