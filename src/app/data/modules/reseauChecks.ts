/** What the step checks of « Sécurité réseau » read: a note the learner writes, and the firewall of each system. */
import type { EnvId, ExerciseCheckContext } from '../curriculum';
import { macFirewall } from '../commands/macFirewall';
import type { TerminalState } from '../commands/types';
import { ufwLetsIn, ufwOf } from '../commands/ufw';
import { windowsAllows, windowsBlocks } from '../commands/firewallRules';
import { nodeAt } from '../commands/gitTree';
import { homeFileContent } from '../exerciseSteps';

/** `22/12/2026`, `2026-12-22`, `22 décembre` or `14:22`: a dated finding does not name port 22. */
const DATES = /(?<![\d.])(?:\d{1,4}[/-]\d{1,2}[/-]\d{1,4}|\d{1,2}(?:er)? (?:jan|f[ée]v|feb|mar|avr|apr|mai|may|jui|jun|jul|ao[uû]|aug|sep|oct|nov|d[ée]c)\p{L}*|\d{1,2}[:h]\d{2})(?![\d.])/giu;
/** An address, a port or a name on its own: `192.168.1.1` is not found in `192.168.1.10`, nor `22` in `220`. */
export const mentions = (text: string, word: string): boolean =>
  new RegExp(`(?<![\\w-]|\\w\\.)${word.replace(/\./g, '\\.')}(?![\\w-]|\\.\\w)`, 'i').test(text.replace(DATES, ' '));
export const noteOf = (state: TerminalState, file: string): string => homeFileContent(state, file) ?? '';

/** The learner lost an earlier fact of the note: `>` replaced the file. */
export const WIPED = 'Un constat déjà écrit n\'est plus dans le fichier : `>` remplace tout. Réécrivez ce qui manque, puis ajoutez la suite avec `>>`.';
const PRINTED = /\bLISTEN(?:ING)?\b|\bState\b.*\b(?:Recv-Q|OwningProcess)\b|^COMMAND\s+PID|\b(?:UP|UNKNOWN)\s+\d|<[A-Z]+[,>]|^\s+(?:inet|link|ether|valid_lft)\b|IPv4 Address|Subnet Mask|^default via|\bproto kernel\b|^\d+ SHA256:|\bssh-ed25519 AAAA|v=spf1|^(?:Received|From|Subject): /m;
/** The output of a command (two lines of it at least) is not a finding; a report of ten lines is one. */
export const pasted = (text: string): boolean => text.split('\n').filter((l) => PRINTED.test(l)).length > 1;
export const PASTED = 'Le fichier contient tout le résultat d\'une commande. Un constat tient en une ligne : recommencez avec la réponse seulement.';

/** Written elsewhere than in the home folder, or under a name with other capitals. */
export function misplaced(ctx: ExerciseCheckContext, file: string): string | undefined {
  if (homeFileContent(ctx.state, file) !== undefined || !ctx.command.toLowerCase().includes(file) || !/>|tee|out-file|set-content|add-content/i.test(ctx.command)) return undefined;
  const home = nodeAt(ctx.state.root, ['home', 'user']);
  const close = home?.type === 'directory' && Object.keys(home.children).some((name) => name.toLowerCase() === file);
  if (close) return `Pour le système, une majuscule change le nom. Le fichier attendu s'appelle \`${file}\`, tout en minuscules.`;
  const atHome = ctx.state.cwd.length === 2 && ctx.state.cwd[0] === 'home';
  return atHome && !new RegExp(`[/\\\\]${file.replace('.', '\\.')}`, 'i').test(ctx.command) ? undefined : `Ce fichier n'est pas dans votre dossier personnel. Revenez-y, puis écrivez \`${file}\` là.`;
}

const ufwAllows = (state: TerminalState, port: number): boolean => ufwLetsIn({ ...state, ufw: { ...ufwOf(state), active: true } }, port);
/** SSH and the site have their rule, whether the firewall is on or not. */
export const doorsReady = (state: TerminalState): boolean => ufwAllows(state, 22) && ufwAllows(state, 443);

/** The machine is protected: `port` closed to the outside, and nothing useful cut off. */
export function closed(state: TerminalState, env: EnvId, port: number): boolean {
  if (env === 'macos') return macFirewall(state).enabled && macFirewall(state).stealth;
  if (env === 'windows') return blocked(state, port) && !doorsBlocked(state);
  return ufwOf(state).active && doorsReady(state) && !ufwLetsIn(state, port);
}
/** Windows: an active rule blocks the port. */
export const blocked = windowsBlocks;
export const opened = windowsAllows;
/** Windows: the learner's rule also cuts SSH or the site. */
export const doorsBlocked = (state: TerminalState): boolean => [22, 443].some((port) => blocked(state, port));
export const DOORS_BLOCKED = 'Votre règle bloque aussi SSH ou le site. Retirez-la avec `Remove-NetFirewallRule`, puis bloquez un seul port.';
