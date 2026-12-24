/**
 * The questions of `ssh-keygen`, asked one at a time as the real program does.
 * The engine runs a line in one go, pressing Enter at every question: this walks
 * the learner through those questions, then runs the line with their answers.
 * A passphrase is only compared here: it is never written, recorded or sent.
 */
import { stripComment } from './commands/shellSyntax';
import { processCommand, type CommandOutput, type OutputLine, type TerminalEnv, type TerminalState } from './terminalEngine';

export interface Question {
  text: string;
  /** Typed characters are hidden. */
  secret: boolean;
  reply: (typed: string) => Turn;
}

/** What to print, then either the next question or the finished command. */
export type Turn = { said: OutputLine[] } & ({ ask: Question; done?: undefined } | {
  done: CommandOutput;
  ask?: undefined;
  /** The line with the answers in it, for what replays it; the line as typed when absent. */
  typed?: string;
});

const out = (text: string): OutputLine => ({ text, type: 'output' });
/** `ssh-keygen` alone: in a longer line the questions are not asked. */
const LONE = /^\s*ssh-keygen(\s[^;&|<>`]*)?$/;
const FILE_QUESTION = 'Enter file in which to save the key';
const PASSPHRASE = 'Enter passphrase';
const PREAMBLE = /^(?:Generating |Enter |Overwrite |Created directory)|already exists\.$/;

export function keygenDialog(state: TerminalState, line: string, env: TerminalEnv): Turn | null {
  // A comment would swallow the `-f` added below.
  const typedCommand = stripComment(line, env).trimEnd();
  if (!LONE.test(typedCommand)) return null;
  // A dry run: the engine is pure, and its lines say which questions come.
  const dryRun = (command: string) => processCommand({ ...state, keygenOverwrite: true }, command, env);
  const first = dryRun(typedCommand);
  const texts = first.lines.map((l) => l.text);
  const startsAt = texts.findIndex((t) => t.startsWith(FILE_QUESTION) || t.startsWith(PASSPHRASE) || t.startsWith('Overwrite '));
  if (startsAt < 0) return null;
  const intro = first.lines.slice(0, startsAt).filter((l) => !l.text.endsWith('already exists.'));

  const created = (lines: OutputLine[]) => lines.filter((l) => l.text.startsWith('Created directory'));

  /** The command run with every answer in. */
  const finish = (command: string, said: OutputLine[], overwrite: boolean): Turn => {
    const result = processCommand(overwrite ? { ...state, keygenOverwrite: true } : state, command, env);
    const asked = result.lines.reduce((last, l, i) => (PREAMBLE.test(l.text) ? i : last), -1);
    const newState = { ...result.newState };
    delete newState.keygenOverwrite;
    // The history keeps what was typed, not the answers folded into it.
    newState.commandHistory = processCommand(state, line, env).newState.commandHistory;
    return { said, done: { ...result, lines: result.lines.slice(asked + 1), newState } };
  };

  const passphrase = (command: string, said: OutputLine[], overwrite: boolean, question: string): Turn => ({
    said,
    ask: {
      text: question,
      secret: true,
      reply: (chosen) => ({
        said: [],
        ask: {
          text: 'Enter same passphrase again: ',
          secret: true,
          reply: (again) => (again === chosen
            ? finish(command, [], overwrite)
            : passphrase(command, [out('Passphrases do not match.  Try again.')], overwrite, question)),
        },
      }),
    },
  });

  /** Once the file is known: overwrite it or not, then the passphrase. */
  const onFile = (command: string, said: OutputLine[]): Turn => {
    const dry = dryRun(command).lines.map((l) => l.text);
    const question = dry.find((t) => t.startsWith(PASSPHRASE));
    const next = (printed: OutputLine[], overwrite: boolean): Turn => (question
      ? passphrase(command, printed, overwrite, question)
      : finish(command, printed, overwrite));
    const exists = dry.find((t) => t.endsWith('already exists.'));
    if (!exists) return next(said, false);
    return {
      said: [...said, out(exists)],
      ask: {
        text: 'Overwrite (y/n)? ',
        secret: false,
        reply: (typed) => (/^\s*y/i.test(typed) ? next([], true) : finish(command, [], false)),
      },
    };
  };

  const fileQuestion = texts.find((t) => t.startsWith(FILE_QUESTION));
  if (!fileQuestion) return onFile(typedCommand, intro);
  return {
    said: intro,
    ask: {
      text: fileQuestion,
      secret: false,
      reply: (typed) => {
        // Quoted: the real question takes the path as typed, no variable or wildcard.
        const path = typed.trim().replace(/'/g, '');
        const withPath = path ? `${typedCommand} -f '${path}'` : typedCommand;
        return onFile(withPath, created(path ? dryRun(withPath).lines : first.lines));
      },
    },
  };
}
