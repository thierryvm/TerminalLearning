/** What the step checks of « L'IA comme outil dev » read: files in `~/ia`, output, repository. */
import type { ExerciseCheckContext } from '../curriculum';
import type { TerminalState } from '../commands/types';
import { homeDirExists, homeFileContent } from '../exerciseSteps';
import { output, typedByHand } from './offensiveChecks';

/** The file the learner writes, in `~/ia` or at home: both are honest places. */
export const written = (state: TerminalState, name: string): string | undefined =>
  homeFileContent(state, 'ia', name) ?? homeFileContent(state, name);

/** The command showed `text` from a file, not from the keyboard. */
export const showed = ({ command, lines }: ExerciseCheckContext, text: string): boolean => !typedByHand(command) && output(lines).includes(text);

/** A file of the lesson is gone or was written over: only a reset brings it back. */
export function lost(state: TerminalState, name: string, holds: string): string | undefined {
  if (homeDirExists(state, 'ia') && homeFileContent(state, 'ia', ...name.split('/'))?.includes(holds)) return undefined;
  return `Le fichier \`${name}\` a disparu du dossier \`ia\`, ou son contenu a été remplacé. Cliquez sur « Réinitialiser » pour retrouver le dossier de départ.`;
}

/** The learner wrote the file somewhere else (`documents`, `projets`…), or the text went to the screen only. */
export const notWritten = (state: TerminalState, name: string): string | undefined =>
  written(state, name) === undefined ? `Le fichier \`${name}\` n'existe pas encore dans \`ia\` : le chevron \`>\` envoie un résultat dans un fichier.` : undefined;
