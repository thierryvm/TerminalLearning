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

/** The learner wrote the file somewhere else (`Documents`, `projets`…), or the text went to the screen only. */
export const notWritten = (state: TerminalState, name: string): string | undefined =>
  written(state, name) === undefined ? `Le fichier \`${name}\` n'existe pas encore dans \`ia\` : le chevron \`>\` envoie un résultat dans un fichier.` : undefined;

/** `git commit` with nothing prepared: Git says so in its output, not as an error. */
export const NOTHING_RECORDED = /no changes added|nothing added to commit|nothing to commit/;

/** The search put its own prefix (file name, line number) in the copy, in front of `line`. */
export const prefixed = (text: string, line: string): string | undefined =>
  text.split('\n').some((l) => l.trim() !== line && l.trimEnd().endsWith(line))
    ? 'Le nom du fichier ou le numéro de ligne est entré dans la copie, devant chaque ligne. Il ne faut que le texte : la théorie montre comment.'
    : undefined;
