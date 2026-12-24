/** What the step checks of « Dépanner un poste » read about the print service, on the three systems. */
import type { EnvId, ExerciseCheckContext } from '../curriculum';
import type { SimService } from '../commands/services';
import type { TerminalState } from '../commands/types';
import { PRINTING } from '../depannageSetup';
import { printed } from '../exerciseSteps';
import { shownLines } from './journauxChecks';

export const printService = (state: TerminalState, env: EnvId): SimService | undefined => state.services?.find((s) => s.name === PRINTING[env]);
export const printsAgain = (state: TerminalState, env: EnvId): boolean => printService(state, env)?.status === 'Running';

/** What the screen says of the print service: running, stopped, or nothing. */
export function stateShown(ctx: ExerciseCheckContext): 'on' | 'off' | undefined {
  const lines = shownLines(ctx);
  const text = lines.join('\n');
  const own = (l: string) => l.toLowerCase().includes(PRINTING[ctx.env].toLowerCase());
  const said = (on: RegExp, off: RegExp) => {
    // Two answers on one line of commands: the last one counts.
    const line = lines.filter((l) => own(l) && (on.test(l) || off.test(l))).pop();
    return line === undefined ? undefined : off.test(line) ? 'off' : 'on';
  };
  if (ctx.env === 'macos') return said(/^\d+\t/, /^-\t/);
  if (ctx.env === 'windows') {
    // `(Get-Service Spooler).Status`, or a list that names no other service.
    const alone = /spooler/i.test(ctx.command) ? /^(?:Status +: )?(Running|Stopped)$/m.exec(text)?.[1] : undefined;
    return said(/\bRunning\b/, /\bStopped\b/) ?? (alone === 'Running' ? 'on' : alone ? 'off' : undefined);
  }
  if (/\bcups\b/.test(ctx.command)) {
    const active = [...text.matchAll(/^ +Active: (\w+)/gm)].pop()?.[1] ?? /^(active|failed|inactive)$/m.exec(text)?.[1];
    if (active) return active === 'active' ? 'on' : 'off';
  }
  return said(/ active +running /, / (?:failed +failed|inactive +dead) /);
}

/** The usual slips when a service is started: no rights, or another name. */
export function startTrouble(ctx: ExerciseCheckContext): string | undefined {
  const text = printed(ctx.lines);
  if (/Interactive authentication required|Operation not permitted/.test(text)) return 'Le système refuse : seul un administrateur relance un service. Recommencez avec `sudo` devant.';
  if (ctx.env === 'windows' && /cannot be started/.test(text)) return 'Windows refuse de démarrer un service **désactivé**. Changez d\'abord son type de démarrage, puis démarrez-le.';
  if (/Unrecognized target/.test(text)) return 'Il manque le début : le nom du service s\'écrit après `system/`.';
  if (/could not be found|not found|does not exist|Cannot find any service|Could not find service/i.test(text)) return 'Ce nom n\'est pas celui du service. Retrouvez le nom exact dans la liste ou dans la théorie.';
  return undefined;
}
