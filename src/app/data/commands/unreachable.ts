import type { TerminalEnv, TerminalState } from './types';
import { isOffline } from './activity';
import { addressOf, namesAreCut } from './dns';
import { hostOfUrl, isIPv4, publicAddress, schemeOfUrl } from './publicNames';
import { answers } from './reach';

/**
 * What ssh, scp, ssh-keyscan and git say when the other end cannot be reached.
 * Offline lines captured on Ubuntu 24.04 (OpenSSH 9.6, git 2.43) in a network
 * namespace without a card, on 26 December 2026.
 */

/** A lesson's own DNS does not cut the learner off: only a name that can never exist fails to connect. */
export const noSuchHost = (state: TerminalState, host: string): boolean =>
  host !== '' && addressOf(state, host) === undefined && (namesAreCut(state) || publicAddress(host, state.hostname) === undefined);

/** Every card is off and the learner asks for an address outside: the request cannot leave the machine. */
export const cannotLeave = (state: TerminalState, host: string): boolean => {
  const address = isOffline(state) ? addressOf(state, host) : undefined;
  return address !== undefined && !answers(state, address);
};

export const portOf = (url: string): string => /^[^/]*:(\d+)/.exec(url.replace(/^[a-z]+:\/\//i, ''))?.[1] ?? (schemeOfUrl(url) === 'https' ? '443' : '80');

/** What `ssh` says of a name that does not exist, as each system words it; undefined when the server answers. */
export function sshTrouble(state: TerminalState, host: string, env: TerminalEnv): string | undefined {
  if (noSuchHost(state, host)) {
    const why = env === 'windows' ? 'No such host is known. ' : env === 'macos' ? 'nodename nor servname provided, or not known'
      : isOffline(state) ? 'Temporary failure in name resolution' : 'Name or service not known';
    return `ssh: Could not resolve hostname ${host}: ${why}`;
  }
  return cannotLeave(state, host) ? `ssh: connect to host ${host} port 22: Network is unreachable` : undefined;
}

/** What `ssh-keyscan` says of a server once every card is off. */
export const keyscanTrouble = (state: TerminalState, host: string): string | undefined =>
  !isOffline(state) ? undefined : isIPv4(host) ? (cannotLeave(state, host) ? `connect (\`${host}'): Network is unreachable` : undefined)
    : addressOf(state, host) === undefined ? `getaddrinfo ${host}: Temporary failure in name resolution` : undefined;

/** What `git push`, `pull`, `fetch` and `clone` say once every card is off; undefined online, and for a repository on this disk. */
export function gitTrouble(state: TerminalState, url: string, env: TerminalEnv): string[] | undefined {
  if (!isOffline(state)) return undefined;
  if (/^https?:\/\//i.test(url)) {
    const host = hostOfUrl(url);
    const why = isIPv4(host) ? `Failed to connect to ${host} port ${portOf(url)} after 0 ms: Couldn't connect to server` : `Could not resolve host: ${host}`;
    return [`fatal: unable to access '${url.replace(/\/*$/, '/')}': ${why}`];
  }
  // `git@github.com:lea/site.git`, `ssh://git@github.com/lea/site.git`; not `C:\depots`, nor `/srv/git`.
  const host = /^ssh:\/\/(?:[^@/]+@)?([^/:]+)/i.exec(url)?.[1] ?? /^(?:[^@/\\:]+@)?([^/\\:]{2,}):/.exec(url)?.[1];
  const trouble = host && sshTrouble(state, host, env);
  return trouble ? [trouble, 'fatal: Could not read from remote repository.', '', 'Please make sure you have the correct access rights', 'and the repository exists.'] : undefined;
}
