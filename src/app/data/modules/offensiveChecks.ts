/** What the step checks of « Sécurité offensive » read in a command's output. */
import type { ExerciseCheckContext } from '../curriculum';
import type { OutputLine } from '../commands/types';
import { printed } from '../exerciseSteps';

/** What the command printed as its output: error and info lines left out (a failed `cat x` repeats its argument). */
export const output = (lines: OutputLine[]): string => lines.filter((l) => l.type === 'output').map((l) => l.text).join('\n');

/** The learner typed the text instead of reading it (`echo S-1-5-18`): an observation step does not count it. */
export const typedByHand = (command: string): boolean => /^(echo|printf|write-output|write-host)\b/i.test(command.trim()) && !command.includes('|');

/** The command was refused for lack of rights: the advice is `sudo`. */
export const refused = ({ lines }: ExerciseCheckContext): boolean => /Permission denied|Operation not permitted/i.test(printed(lines));

/** `echo rapport.md | sha256sum`: a plausible fingerprint, but of the name. */
export const TEXT_HASHED = /^(echo|printf)\b.*\|\s*(sha256sum|shasum)\b/i;
export const HASHED_THE_TEXT =
  'C\'est l\'empreinte du texte que vous avez tapé, pas celle du fichier. Donnez le chemin du fichier à la commande, sans `echo`.';
