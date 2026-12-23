import { describe, expect, it } from 'vitest';
import { keygenDialog, type Turn } from '@/app/data/keygenDialog';
import { createInitialState, processCommand, type TerminalEnv } from '@/app/data/terminalEngine';

/** Types the answers in order; returns everything shown and the finished command. */
function play(turn: Turn | null, answers: string[]) {
  const shown: string[] = [];
  let current = turn;
  for (const answer of [...answers, null]) {
    if (!current) break;
    shown.push(...current.said.map((l) => l.text));
    if (current.done) return { shown, done: current.done };
    if (answer === null) break;
    shown.push(current.ask.text + (current.ask.secret ? '' : answer));
    current = current.ask.reply(answer);
  }
  return { shown, done: undefined };
}

const KEY = ['.ssh', 'id_ed25519.pub'];
const publicKey = (state: ReturnType<typeof createInitialState>) => processCommand(state, `cat ~/${KEY.join('/')}`, 'linux').lines[0]?.text;
const made = () => processCommand(createInitialState(), 'ssh-keygen -t ed25519', 'linux').newState;

// Order and wording observed with OpenSSH 9.6 in a real terminal (22 December 2026).
describe('ssh-keygen asks its questions one at a time', () => {
  it('waits at each question and writes nothing before the last one', () => {
    const first = keygenDialog(createInitialState(), 'ssh-keygen -t ed25519', 'linux');
    expect(first?.ask?.text).toBe('Enter file in which to save the key (/home/user/.ssh/id_ed25519): ');
    const second = first?.ask?.reply('');
    expect(second?.ask?.secret).toBe(true);
    expect(second?.done).toBeUndefined();
  });

  it('creates the key once the two passphrases match, without ever printing them', () => {
    const { shown, done } = play(keygenDialog(createInitialState(), 'ssh-keygen -t ed25519', 'linux'), ['', 'motdepasse1', 'motdepasse1']);
    expect(done?.lines[0].text).toBe('Your identification has been saved in /home/user/.ssh/id_ed25519');
    expect([...shown, ...done!.lines.map((l) => l.text)].join('\n')).not.toContain('motdepasse1');
    expect(JSON.stringify(done?.newState)).not.toContain('motdepasse1');
    expect(done?.newState.commandHistory).toEqual(['ssh-keygen -t ed25519']);
  });

  it('asks again when the passphrases differ', () => {
    const { shown, done } = play(keygenDialog(createInitialState(), 'ssh-keygen', 'linux'), ['', 'abcde', 'abcdf']);
    expect(done).toBeUndefined();
    expect(shown).toContain('Passphrases do not match.  Try again.');
  });

  it.each(['', 'n', 'non'])('keeps the old key when the answer to the overwrite is %j', (answer) => {
    const state = made();
    const { done } = play(keygenDialog(state, 'ssh-keygen -t ed25519', 'linux'), ['', answer]);
    expect(done?.status).toBe(1);
    expect(publicKey(done!.newState)).toBe(publicKey(state));
  });

  it('writes a different key over the old one after « y »', () => {
    const state = made();
    const { done } = play(keygenDialog(state, 'ssh-keygen -t ed25519', 'linux'), ['', 'y', '', '']);
    expect(done?.lines[0].text).toContain('Your identification has been saved');
    expect(publicKey(done!.newState)).not.toBe(publicKey(state));
    expect(done?.newState.keygenOverwrite).toBeUndefined();
  });

  it('saves under the name typed at the first question', () => {
    const { done } = play(keygenDialog(createInitialState(), 'ssh-keygen', 'linux'), ['travail', '', '']);
    expect(done?.lines[0].text).toBe('Your identification has been saved in travail');
    expect(processCommand(done!.newState, 'cat travail.pub', 'linux').lines[0].text).toContain('ssh-ed25519 ');
  });

  it.each(['linux', 'macos', 'windows'] as TerminalEnv[])('asks in %s', (env) => {
    expect(keygenDialog(createInitialState(env), 'ssh-keygen -t ed25519', env)?.ask?.text).toContain('Enter file in which to save the key');
  });

  it.each(['ssh-keygen -lf cle.pub', 'ssh-keygen -t foo', 'ssh-keygen -f cle -N ""', 'ssh-keygen; ls', 'ls'])('asks nothing for %s', (line) => {
    expect(keygenDialog(createInitialState(), line, 'linux')).toBeNull();
  });

  it('does not overwrite when the line runs without its questions', () => {
    const state = made();
    const again = processCommand(state, 'ssh-keygen -t ed25519', 'linux');
    expect(again.status).toBe(1);
    expect(publicKey(again.newState)).toBe(publicKey(state));
  });
});

describe('ssh-keygen questions with a trailing comment', () => {
  it('writes the key where the learner said, not at the default place', () => {
    const state = createInitialState();
    const first = keygenDialog(state, 'ssh-keygen -t ed25519 # ma cle', 'linux');
    const asked = first?.ask?.reply('/home/user/.ssh/perso');
    expect(asked?.ask?.text).toContain('"/home/user/.ssh/perso"');
    const done = asked?.ask?.reply('').ask?.reply('').done;
    expect(done?.lines.map((l) => l.text)).toContain('Your identification has been saved in /home/user/.ssh/perso');
    expect(done?.newState.commandHistory.slice(-1)[0]).toBe('ssh-keygen -t ed25519 # ma cle');
  });
});
