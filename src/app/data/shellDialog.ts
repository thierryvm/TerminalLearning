/**
 * The commands that ask before they act, beside `ssh-keygen`: `apt` (« Do you
 * want to continue? »), `adduser`, `passwd`, `New-LocalUser`, and `rm -i` or
 * `Remove-Item -Confirm` (removeDialog.ts). Each question
 * is asked on screen; then the line runs once, with the answers written as
 * options where the real program has some. A password is compared here, never
 * written, recorded or sent.
 */
import { APT_QUESTION } from './commands/apt';
import { stripComment } from './commands/shellSyntax';
import { keygenDialog, type Question, type Turn } from './keygenDialog';
import { removeDialog } from './removeDialog';
import { processCommand, type OutputLine, type TerminalEnv, type TerminalState } from './terminalEngine';

const out = (text: string): OutputLine => ({ text, type: 'output' });
const LONE = /^\s*[^;&|<>`$()]*$/;
const UPDATED = 'passwd: password updated successfully';

export function shellDialog(state: TerminalState, line: string, env: TerminalEnv): Turn | null {
  const removal = removeDialog(state, line, env);
  if (removal) return removal;
  const typed = stripComment(line, env).trimEnd();
  if (!LONE.test(typed)) return null;
  const words = typed.trim().split(/\s+/);
  if (words[0] === 'ssh-keygen') return keygenDialog(state, line, env);
  if (env === 'windows') return /^(?:new-localuser|nlu)$/i.test(words[0]) ? newLocalUser(state, typed, env) : null;
  if (env !== 'linux') return null;
  const program = words[0] === 'sudo' ? words[1] : words[0];
  if (program === 'apt' || program === 'apt-get') return aptDialog(state, typed, env);
  if (program === 'adduser') return adduserDialog(state, typed, env);
  if (program === 'passwd') return passwdDialog(state, typed, words[0] === 'sudo', env);
  return null;
}

/** The line as it ran, for the history and for what the exercise reads: the learner's own words. */
function finish(state: TerminalState, line: string, command: string, env: TerminalEnv, from: (lines: OutputLine[]) => number, said: OutputLine[] = []): Turn {
  const result = processCommand(state, command, env);
  const newState = { ...result.newState, commandHistory: processCommand(state, line, env).newState.commandHistory };
  return { said, done: { ...result, lines: result.lines.slice(from(result.lines)), newState }, typed: command };
}

function aptDialog(state: TerminalState, line: string, env: TerminalEnv): Turn | null {
  const { lines } = processCommand(state, line, env);
  const at = lines.findIndex((l) => l.text.startsWith(`${APT_QUESTION} Y`));
  if (at < 0) return null;
  const after = (all: OutputLine[]) => all.findIndex((l) => l.text.startsWith(APT_QUESTION)) + 1;
  return {
    said: lines.slice(0, at),
    ask: {
      text: `${APT_QUESTION} `,
      secret: false,
      // French Ubuntu asks [O/n]: both are a yes here, as is Enter.
      reply: (typed) => (/^\s*(?:[yo].*)?$/i.test(typed) ? finish(state, line, line, env, after) : finish(state, line, `${line} --assume-no`, env, after)),
    },
  };
}

/** A new password, twice; `next` gets whether one was set. */
function newPassword(said: OutputLine[], done: () => Turn, giveUp: () => Turn): Turn {
  return {
    said,
    ask: {
      text: 'New password: ',
      secret: true,
      reply: (first) => ({
        said: [],
        ask: {
          text: 'Retype new password: ',
          secret: true,
          reply: (second) => {
            if (first && first === second) return done();
            const why = first === second ? 'No password has been supplied.' : 'Sorry, passwords do not match.';
            return {
              said: [why, 'passwd: Authentication token manipulation error', 'passwd: password unchanged'].map((text): OutputLine => ({ text, type: 'error' })),
              ask: { text: 'Try again? [y/N] ', secret: false, reply: (again) => (/^\s*[yo]/i.test(again) ? newPassword([], done, giveUp) : giveUp()) },
            };
          },
        },
      }),
    },
  };
}

const FIELDS = ['Full Name', 'Room Number', 'Work Phone', 'Home Phone', 'Other'];

function adduserDialog(state: TerminalState, line: string, env: TerminalEnv): Turn | null {
  const { lines } = processCommand(state, line, env);
  const at = lines.findIndex((l) => l.text === UPDATED);
  if (at < 0) return null;
  const after = (all: OutputLine[]) => all.findIndex((l) => l.text.startsWith('info: Copying files')) + 1;
  const end = (extra: string) => finish(state, line, line.replace(/\badduser\b/, `adduser${extra}`), env, (all) => { const i = all.findIndex((l) => l.text === UPDATED); return i >= 0 ? i + 1 : after(all); });
  if (/--(?:gecos|comment)\b/.test(line)) return newPassword(lines.slice(0, at), () => { const turn = end(''); return { ...turn, said: [out(UPDATED)] }; }, () => end(' --disabled-password'));

  const field = (i: number, answers: string[], said: OutputLine[], extra: string): Turn => {
    if (i === FIELDS.length) {
      const gecos = answers.map((a) => a.replace(/[:,'"\\=]/g, ' ').trim()).join(',').replace(/,$/, '');
      return {
        said,
        ask: { text: 'Is the information correct? [Y/n] ', secret: false, reply: (typed) => (/^\s*n/i.test(typed) ? field(0, [], [], extra) : end(`${extra} --gecos '${gecos}'`)) },
      };
    }
    const ask: Question = { text: `        ${FIELDS[i]} []: `, secret: false, reply: (typed) => field(i + 1, [...answers, typed], [], extra) };
    return { said, ask };
  };
  const name = line.trim().split(/\s+/).pop() ?? '';
  const intro = [`Changing the user information for ${name}`, 'Enter the new value, or press ENTER for the default'].map(out);
  return newPassword(lines.slice(0, at), () => field(0, [], [out(UPDATED), ...intro], ''), () => field(0, [], intro, ' --disabled-password'));
}

function passwdDialog(state: TerminalState, line: string, asRoot: boolean, env: TerminalEnv): Turn | null {
  const { lines } = processCommand(state, line, env);
  const at = lines.findIndex((l) => l.text === UPDATED);
  if (at < 0) return null;
  const before = lines.slice(0, at);
  // Refused twice, or given up: nothing changes on the machine.
  const unchanged = (): Turn => ({ said: [], done: { lines: [], newState: { ...processCommand(state, line, env).newState, passwords: state.passwords, lastStatus: 10 }, status: 10 } });
  const fresh = (said: OutputLine[]) => newPassword(said, () => finish(state, line, line, env, (all) => all.findIndex((l) => l.text === UPDATED)), unchanged);
  if (asRoot) return fresh(before);
  return { said: [...before, out(`Changing password for ${state.account ?? state.user}.`)], ask: { text: 'Current password: ', secret: true, reply: () => fresh([]) } };
}

function newLocalUser(state: TerminalState, line: string, env: TerminalEnv): Turn | null {
  const { lines } = processCommand(state, line, env);
  const at = lines.findIndex((l) => l.text === 'Password: ****');
  if (at < 0) return null;
  return { said: lines.slice(0, at), ask: { text: 'Password: ', secret: true, reply: () => finish(state, line, line, env, () => at + 1) } };
}
