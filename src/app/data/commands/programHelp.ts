/**
 * The help of git, tar, curl, ssh, ssh-keygen and scp, which each answer in their own way,
 * the same on the three systems: `git commit -h`, `git help commit`,
 * `curl --help all`, `ssh` alone. Null: nobody asked for help, or the page did
 * not come, and the command answers by itself.
 */
import { HEADINGS } from '../manual/headings';
import { manualId } from '../manual/index';
import { manualCommand, onSystem, toLines, unixHelp, unixPage } from '../manual/layout';
import { manualLanguage, manualOf } from '../manual/store';
import type { ManualPage, UnixManual } from '../manual/types';
import { gitHelpAsked } from './gitHelp';
import type { OutputLine, TerminalEnv } from './types';

export interface ManualAnswer { lines: OutputLine[]; status: number; page?: ManualPage }

export const said = (texts: string[], type: OutputLine['type'] = 'output'): OutputLine[] => texts.map((text) => ({ text, type }));
/** The reader on screen, lines anywhere else. */
export const answer = (page: ManualPage, onScreen: boolean): ManualAnswer =>
  onScreen ? { lines: [], status: 0, page } : { lines: said(toLines(page.blocks, false)), status: 0 };

const PROGRAMS = new Set(['curl', 'git', 'scp', 'ssh', 'ssh-keygen', 'tar']);
export const isProgram = (cmd: string): boolean => PROGRAMS.has(cmd);

const pageOf = (name: string, env: TerminalEnv): UnixManual | null => {
  const page = manualOf(manualId(name, env) ?? '');
  return page?.kind === 'unix' ? page : null;
};
/** The syntax as the program writes it, then where every option is explained. */
const usage = (page: UnixManual, env: TerminalEnv, type: OutputLine['type']): OutputLine[] => [
  ...said(onSystem(page.usage, env).map((line, i) => `${i ? '       ' : 'usage: '}${line}`), type),
  ...said([HEADINGS[manualLanguage()].usageOnly(page.name, manualCommand(page.name, env))], 'info'),
];

export function programHelp(cmd: string, args: string[], env: TerminalEnv, onScreen: boolean): ManualAnswer | null {
  if (cmd === 'git') return gitHelp(args, env, onScreen);
  if (cmd === 'curl') return curlHelp(args, env, onScreen);
  if (cmd === 'tar') return tarHelp(args, env, onScreen);
  // ssh and scp have no option for help: any wrong one prints the syntax.
  // `ssh-keygen` alone makes a key, and its `-h` is a real option.
  const keygen = cmd === 'ssh-keygen';
  const asked = (keygen ? /^--help$/ : /^(?:--help|-h)$/).exec(args[0] ?? '')?.[0];
  if ((args.length || keygen) && !asked) return null;
  const page = pageOf(cmd, env);
  if (!page) return null;
  return { lines: [...(asked ? said([`unknown option -- ${asked[1]}`], 'error') : []), ...usage(page, env, 'error')], status: cmd === 'ssh' ? 255 : 1 };
}

function gitHelp(args: string[], env: TerminalEnv, onScreen: boolean): ManualAnswer | null {
  const asked = gitHelpAsked(args);
  const page = asked && pageOf(asked.command === 'git' ? 'git' : `git-${asked.command}`, env);
  if (!page) return null;
  const language = manualLanguage();
  // `-h` is the list of options, printed as for a wrong command: git ends with 129.
  return asked.short ? { lines: said(toLines(unixHelp(page, env, language), onScreen)), status: 129 } : answer(unixPage(page, env, language), onScreen);
}

function tarHelp(args: string[], env: TerminalEnv, onScreen: boolean): ManualAnswer | null {
  const end = args.indexOf('--');
  if (!(end < 0 ? args : args.slice(0, end)).includes('--help')) return null;
  const page = pageOf('tar', env);
  if (!page) return null;
  return env === 'linux' ? { lines: said(toLines(unixHelp(page, env, manualLanguage()), onScreen)), status: 0 } : { lines: usage(page, env, 'output'), status: 0 };
}

/** What `curl --help` lists: about fifteen options out of 250. The one of Windows is more recent. */
const CURL_SHORT = ['-d', '-f', '-h', '-i', '-o', '-O', '-s', '-T', '-u', '-A', '-v', '-V'];
const CURL_SHORT_WINDOWS = [...CURL_SHORT, '-H', '-I'];

function curlHelp(args: string[], env: TerminalEnv, onScreen: boolean): ManualAnswer | null {
  const at = args.findIndex((a) => /^(?:--help|-h|--manual|-M)$/.test(a));
  if (at < 0) return null;
  const page = pageOf('curl', env);
  const language = manualLanguage();
  // Help was asked for: without the page (offline, server), the rest of the line must not run all the same.
  if (!page) return { lines: said([HEADINGS[language].usageOnly('curl', manualCommand('curl', env))], 'info'), status: 0 };
  if (/^(?:--manual|-M)$/.test(args[at])) return answer(unixPage(page, env, language), onScreen);
  const about = args[at + 1];
  const h = HEADINGS[language];
  const list = (only?: (names: string[]) => boolean, more: OutputLine[] = []): ManualAnswer => ({ lines: [...said(toLines(unixHelp(page, env, language, only), onScreen)), ...more], status: 0 });
  if (about === undefined) return list((names) => (env === 'windows' ? CURL_SHORT_WINDOWS : CURL_SHORT).some((n) => names.includes(n)), said([h.curlShort], 'info'));
  if (about === 'all') return list();
  // `curl --help -o`: one option, since curl 8.10. An older one takes the word for a category.
  if (env === 'windows' && about.startsWith('-')) {
    const known = list((names) => names.includes(about));
    return page.options.some((o) => (o[4] ?? o[1]).split(', ').some((t) => t.split(/[ =<]/)[0] === about)) ? known : { lines: said([h.curlNoOption(about)], 'error'), status: 2 };
  }
  return { lines: said([h.curlCategory], 'info'), status: 1 };
}
