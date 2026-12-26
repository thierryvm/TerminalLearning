import type { OutputLine, TerminalState } from './types';
import { activityOf } from './activity';
import { cleanName } from './dns';
import { publicAddress } from './publicNames';
import { fingerprintLine, hostKey } from './sshKeygen';
import type { TextToolResult } from './textTools';
import { keyscanTrouble } from './unreachable';

/**
 * The key a server shows before anyone logs in: `ssh-keyscan` copies it, and
 * the first `ssh` asks whether its fingerprint is the right one. Captured from
 * OpenSSH 9.6 on 22 December 2026. A made-up server has one key, ed25519.
 */
const BANNER = 'SSH-2.0-OpenSSH_9.6p1 Ubuntu-3ubuntu13.20';
const errors = (status: number, ...texts: string[]): TextToolResult => ({ lines: texts.map((text) => ({ text, type: 'error' as const })), status });
const USAGE = ['usage: ssh-keyscan [-46cDHv] [-f file] [-O option] [-p port] [-T timeout]', '                   [-t type] [host | addrlist namelist]'];

/** The key of `host`; undefined when the lesson does not know this machine. */
function keyOf(state: TerminalState, typed: string): string | undefined {
  const host = cleanName(typed);
  const { hosts, dns } = activityOf(state);
  const known = hosts && (Object.prototype.hasOwnProperty.call(hosts, host) ? hosts[host] : Object.values(hosts).find((h) => h.address === host));
  if (known) return hostKey(known.key);
  return hosts || dns || publicAddress(host, state.hostname) === undefined ? undefined : hostKey(host);
}

export function runSshKeyscan(state: TerminalState, args: string[]): TextToolResult {
  const names: string[] = [];
  let types: string[] | undefined;
  let port = '22';
  for (let i = 0; i < args.length; i++) {
    const m = /^-([tpT])(.*)$/.exec(args[i]);
    if (m) {
      const value = m[2] || args[++i];
      if (value === undefined) return errors(1, `ssh-keyscan: option requires an argument -- ${m[1]}`, ...USAGE);
      if (m[1] === 't') types = value.split(',');
      else if (m[1] === 'p') port = value;
    } else if (/^-[46]$/.test(args[i])) continue;
    else if (args[i].startsWith('-')) return { lines: [{ text: `ssh-keyscan ${args[i]} n'est pas simulé ici. Essayez : ssh-keyscan -t ed25519 serveur`, type: 'info' }], status: 0 };
    else names.push(...args[i].split(',').filter(Boolean));
  }
  if (!names.length) return errors(1, ...USAGE);
  const wrong = types?.find((t) => !['rsa', 'ecdsa', 'ed25519', 'ecdsa-sk', 'ed25519-sk'].includes(t));
  if (wrong) return errors(1, `Unknown key type "${wrong}"`);
  const lines: OutputLine[] = [];
  let status = 0;
  for (const host of names) {
    const trouble = keyscanTrouble(state, host);
    if (trouble) {
      lines.push({ text: trouble, type: 'error' });
      status = 1;
      continue;
    }
    const key = keyOf(state, host);
    if (!key) {
      lines.push({ text: `getaddrinfo ${host}: Name or service not known`, type: 'error' });
      status = 1;
      continue;
    }
    // One greeting per type of key asked for, on the error channel: a redirection keeps only the key.
    for (let n = types?.length ?? 5; n > 0; n--) lines.push({ text: `# ${host}:${port} ${BANNER}`, type: 'output', stderr: true });
    if (!types || types.includes('ed25519')) lines.push({ text: `${port === '22' ? host : `[${host}]:${port}`} ${key}`, type: 'output' });
  }
  return { lines, status };
}

/** The first `ssh` to a server of the lesson: its fingerprint and the question; undefined for any other machine. */
export function firstContact(state: TerminalState, target: string): TextToolResult | undefined {
  const { hosts } = activityOf(state);
  if (!hosts) return undefined;
  const host = cleanName(target.slice(target.indexOf('@') + 1));
  const key = keyOf(state, host);
  if (!key) return errors(255, `ssh: Could not resolve hostname ${host}: Name or service not known`);
  const address = Object.prototype.hasOwnProperty.call(hosts, host) ? hosts[host].address : host;
  return {
    lines: [
      { text: `The authenticity of host '${host} (${address})' can't be established.`, type: 'output', stderr: true },
      { text: `ED25519 key fingerprint is ${(fingerprintLine(key) ?? '').split(' ')[1]}.`, type: 'output', stderr: true },
      { text: 'This key is not known by any other names.', type: 'output', stderr: true },
      { text: 'Are you sure you want to continue connecting (yes/no/[fingerprint])? no', type: 'output', stderr: true },
      { text: 'Host key verification failed.', type: 'error' },
      { text: 'Ici, le terminal répond « no » : comparez d\'abord l\'empreinte avec celle que l\'administrateur vous a donnée.', type: 'info' },
    ],
    status: 255,
  };
}
