import type { OutputLine, TerminalState } from './types';
import { nodeAt } from './gitTree';

/**
 * `sshd -t` (is the configuration valid?) and `sshd -T` (the settings really in
 * force). Behaviour and messages of OpenSSH 9.6p1 on Ubuntu 24.04, captured on
 * 21 December 2026: the drop-in folder is read first, and the FIRST value of a
 * setting wins. `-T` lists about 100 settings; the ones that matter here are shown.
 */
const CONFIG = ['etc', 'ssh', 'sshd_config'];
const DROP_IN = ['etc', 'ssh', 'sshd_config.d'];

/** Settings printed by `-T`, in its order, with OpenSSH's default. */
const SETTINGS: Array<[name: string, fallback: string, values?: string[]]> = [
  ['port', '22'],
  ['usepam', 'no', ['yes', 'no']],
  ['logingracetime', '120'],
  ['maxauthtries', '6'],
  ['permitrootlogin', 'without-password', ['yes', 'no', 'without-password', 'prohibit-password', 'forced-commands-only']],
  ['pubkeyauthentication', 'yes', ['yes', 'no', 'unbound', 'host-bound']],
  ['passwordauthentication', 'yes', ['yes', 'no']],
  ['kbdinteractiveauthentication', 'yes', ['yes', 'no']],
  ['x11forwarding', 'no', ['yes', 'no']],
  ['permitemptypasswords', 'no', ['yes', 'no']],
];
/** Other settings `sshd` accepts: read, not listed. */
const ALSO_KNOWN = new Set(
  ('include match addressfamily listenaddress maxsessions clientaliveinterval clientalivecountmax ignorerhosts hostbasedauthentication gssapiauthentication ' +
    'challengeresponseauthentication kerberosauthentication printmotd printlastlog x11displayoffset x11uselocalhost permittty permituserrc strictmodes tcpkeepalive ' +
    'compression gatewayports usedns allowtcpforwarding allowagentforwarding disableforwarding allowstreamlocalforwarding debianbanner pidfile ciphers macs banner ' +
    'forcecommand chrootdirectory trustedusercakeys authorizedprincipalsfile authorizedkeyscommand authorizedkeyscommanduser kexalgorithms hostkeyalgorithms ' +
    'pubkeyacceptedalgorithms loglevel syslogfacility authorizedkeysfile hostkey hostcertificate acceptenv setenv authenticationmethods subsystem maxstartups ' +
    'persourcemaxstartups permittunnel ipqos rekeylimit permitopen permitlisten permituserenvironment allowusers allowgroups denyusers denygroups').split(' '),
);
/** OpenSSH stops there too: a file that includes its own folder never ends. */
const MAX_DEPTH = 16;
/** Characters read in one go: far above a real configuration, and a bound for the server that replays the exercises. */
const MAX_CHARS = 20_000;

const error = (text: string): OutputLine => ({ text, type: 'error' });

/** The words of a line: quotes and the comment at the end removed, `Key=value` accepted. */
function words(line: string): string[] {
  const found = line.trim().replace(/^([A-Za-z0-9]+)\s*=\s*/, '$1 ').match(/"[^"]*"|[^\s"]+/g) ?? [];
  const comment = found.findIndex((w) => w.startsWith('#'));
  return (comment >= 0 ? found.slice(0, comment) : found).map((w) => w.replace(/"/g, ''));
}

/** What is wrong with the values of a setting, in the words of OpenSSH. */
function valueError(key: string, args: string[], allowed: string[]): string | undefined {
  if (!args[0]) return `no argument after keyword "${key}"`;
  if (!allowed.includes(args[0].toLowerCase())) return `unsupported option "${args[0]}".`;
  return args.length > 1 ? `keyword ${key} extra arguments at end of line` : undefined;
}

function readConfig(state: TerminalState): { values: Map<string, string>; errors: OutputLine[] } {
  const values = new Map<string, string>();
  const errors: OutputLine[] = [];
  let read = 0;
  const readFile = (path: string[], depth: number) => {
    const node = nodeAt(state.root, path);
    if (node?.type !== 'file' || errors.length) return;
    read += node.content.length + 1;
    if (depth > MAX_DEPTH || read > MAX_CHARS) {
      errors.push(error('Too many recursive configuration includes'));
      return;
    }
    const shown = `/${path.join('/')}`;
    let bad = 0;
    let general = true;
    for (const [i, line] of node.content.split('\n').entries()) {
      const [key, ...args] = words(line);
      if (!key) continue;
      const name = key.toLowerCase();
      const allowed = SETTINGS.find(([n]) => n === name)?.[2];
      const wrong = allowed && valueError(key, args, allowed);
      if (name === 'include') {
        const folder = nodeAt(state.root, DROP_IN);
        if (!general || folder?.type !== 'directory') continue;
        const only = args[0]?.endsWith('.conf') ? '.conf' : '';
        for (const file of Object.keys(folder.children).filter((n) => !n.startsWith('.') && n.endsWith(only)).sort()) readFile([...DROP_IN, file], depth + 1);
        if (errors.length) return;
      } else if (name === 'match') {
        // What follows is for some accounts only: `-T` shows the general settings.
        general = false;
      } else if (!ALSO_KNOWN.has(name) && !SETTINGS.some(([n]) => n === name)) {
        errors.push(error(`${shown}: line ${i + 1}: Bad configuration option: ${key}`));
        bad++;
      } else if (wrong) {
        errors.push(error(`${shown} line ${i + 1}: ${wrong}`));
        // A value it does not know stops sshd at once; the other mistakes are counted.
        if (wrong.startsWith('unsupported')) return;
        bad++;
      } else if (general && !values.has(name)) {
        const value = args.join(' ');
        values.set(name, !allowed ? value : /^prohibit-password$/i.test(value) ? 'without-password' : value.toLowerCase());
      }
    }
    if (bad) errors.push(error(`${shown}: terminating, ${bad} bad configuration options`));
  };
  readFile(CONFIG, 0);
  return { values, errors };
}

/** Why `sshd` refuses the configuration (first line), or undefined when it accepts it. */
export const sshdRefusal = (state: TerminalState): string | undefined => readConfig(state).errors[0]?.text;

/** The main file still reads the drop-in folder. */
export function sshdReadsFolder(state: TerminalState): boolean {
  const node = nodeAt(state.root, CONFIG);
  return node?.type === 'file' && /^\s*include\s+\/etc\/ssh\/sshd_config\.d\//im.test(node.content);
}

/** The value of a setting in force, or undefined when the configuration is refused. */
export function sshdSetting(state: TerminalState, name: string): string | undefined {
  const { values, errors } = readConfig(state);
  return errors.length ? undefined : values.get(name) ?? SETTINGS.find(([n]) => n === name)?.[1];
}

export function runSshd(state: TerminalState, args: string[], asRoot: boolean): { lines: OutputLine[]; status: number } {
  if (args.length !== 1 || !['-t', '-T'].includes(args[0])) {
    return { lines: [{ text: 'Ce terminal d\'entraînement simule sudo sshd -t (vérifier la configuration) et sudo sshd -T (afficher les réglages en vigueur).', type: 'info' }], status: 0 };
  }
  if (nodeAt(state.root, CONFIG)?.type !== 'file') return { lines: [error('/etc/ssh/sshd_config: No such file or directory')], status: 1 };
  const { values, errors } = readConfig(state);
  if (errors.length) return { lines: errors, status: 255 };
  // The host keys are readable by root only.
  if (!asRoot) return { lines: [error('sshd: no hostkeys available -- exiting.')], status: 1 };
  if (args[0] === '-t') return { lines: [], status: 0 };
  return { lines: SETTINGS.map(([name, fallback]) => ({ text: `${name} ${values.get(name) ?? fallback}`, type: 'output' as const })), status: 0 };
}
