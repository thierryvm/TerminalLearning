import type { TerminalState } from './types';
import type { TextToolResult } from './textTools';

/**
 * The application firewall of macOS, driven by `socketfilterfw`: on or off, and
 * the stealth mode, which leaves probes unanswered. Wording from Apple's tool on
 * recent versions of macOS, not captured on a Mac.
 */
export interface MacFirewall { enabled: boolean; stealth: boolean }
export const SOCKET_FILTER = '/usr/libexec/ApplicationFirewall/socketfilterfw';
export const macFirewall = (state: TerminalState): MacFirewall => state.macFirewall ?? { enabled: false, stealth: false };

const globalText = ({ enabled }: MacFirewall) => `Firewall is ${enabled ? 'enabled' : 'disabled'}. (State = ${enabled ? 1 : 0})`;
const stealthText = ({ stealth }: MacFirewall) => `Firewall stealth mode is ${stealth ? 'on' : 'off'}`;

export function runMacFirewall(state: TerminalState, args: string[], asRoot: boolean): TextToolResult & { state: TerminalState } {
  const now = macFirewall(state);
  const say = (text: string, type: 'output' | 'error' | 'info' = 'output', status = 0, next = state) => ({ lines: [{ text, type }], status, state: next });
  const [option, value] = args;
  if (option === '--getglobalstate') return say(globalText(now));
  if (option === '--getstealthmode') return say(stealthText(now));
  if (option !== '--setglobalstate' && option !== '--setstealthmode') return say('Ici, socketfilterfw connaît --getglobalstate, --setglobalstate on, --getstealthmode et --setstealthmode on.', 'info');
  if (!asRoot) return say('Must be root to change settings.', 'error', 1);
  if (value !== 'on' && value !== 'off') return say(`usage: socketfilterfw ${option} on | off`, 'error', 1);
  const next = option === '--setglobalstate' ? { ...now, enabled: value === 'on' } : { ...now, stealth: value === 'on' };
  return say(option === '--setglobalstate' ? globalText(next) : stealthText(next), 'output', 0, { ...state, macFirewall: next });
}
