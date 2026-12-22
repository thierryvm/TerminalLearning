/** What the step checks of « Sécurité réseau » read: a note the learner writes, and the firewall of each system. */
import type { EnvId, ExerciseCheckContext } from '../curriculum';
import { macFirewall } from '../commands/macFirewall';
import type { TerminalState } from '../commands/types';
import { ufwLetsIn, ufwOf } from '../commands/ufw';
import { windowsLetsIn } from '../commands/firewallRules';
import { homeFileContent } from '../exerciseSteps';

/** An address, a port or a name on its own: `192.168.1.1` is not found in `192.168.1.10`, nor `22` in `220`. */
export const mentions = (text: string, word: string): boolean =>
  new RegExp(`(?<![\\w-]|\\w\\.)${word.replace(/\./g, '\\.')}(?![\\w-]|\\.\\w)`, 'i').test(text);
export const noteOf = (state: TerminalState, file: string): string => homeFileContent(state, file) ?? '';

/** The learner lost an earlier fact of the note: `>` replaced the file. */
export const WIPED = 'Un constat déjà écrit n\'est plus dans le fichier : `>` remplace tout. Réécrivez ce qui manque, puis ajoutez la suite avec `>>`.';
/** The whole output of a command in the note is not a finding. */
export const pasted = (text: string): boolean => text.split('\n').filter((l) => l.trim()).length > 8;
export const PASTED = 'Le fichier contient tout le résultat d\'une commande. Un constat tient en une ligne : recommencez avec la réponse seulement.';

/** Written in another folder than the home one. */
export function misplaced(ctx: ExerciseCheckContext, file: string): string | undefined {
  if (homeFileContent(ctx.state, file) !== undefined || !ctx.command.includes(file) || !/>|tee|out-file|set-content|add-content/i.test(ctx.command)) return undefined;
  const home = ctx.state.cwd.length === 2 && ctx.state.cwd[0] === 'home';
  return home ? undefined : `Ce fichier n'est pas dans votre dossier personnel. Revenez-y, puis écrivez \`${file}\` là.`;
}

const ufwAllows = (state: TerminalState, port: number): boolean => ufwLetsIn({ ...state, ufw: { ...ufwOf(state), active: true } }, port);
/** SSH and the site have their rule, whether the firewall is on or not. */
export const doorsReady = (state: TerminalState): boolean => ufwAllows(state, 22) && ufwAllows(state, 443);

/** The machine is protected: `port` closed to the outside, and nothing useful cut off. */
export function closed(state: TerminalState, env: EnvId, port: number): boolean {
  if (env === 'macos') return macFirewall(state).enabled && macFirewall(state).stealth;
  if (env === 'windows') return blocked(state, port);
  return ufwOf(state).active && doorsReady(state) && !ufwLetsIn(state, port);
}
/** Windows: an active rule blocks the port. */
export const blocked = (state: TerminalState, port: number): boolean =>
  !windowsLetsIn(state, port) && (state.firewallRules ?? []).some((r) => r.enabled && r.action === 'Block' && r.direction === 'Inbound' && r.protocol === 'TCP' && r.localPort.split(',').includes(String(port)));
