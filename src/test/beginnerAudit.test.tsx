/**
 * What a learner who knows nothing tripped on (audit « élève débutant »,
 * 26/12/2026): the lessons advised these commands or gestures, and the
 * simulator refused them, stayed silent or acted without asking.
 */
import { describe, it, expect } from 'vitest';
import { fireEvent, render, screen } from '@testing-library/react';
import { TerminalEmulator } from '../app/components/TerminalEmulator';
import { attemptKind } from '../app/data/exerciseHelp';
import { shellDialog } from '../app/data/shellDialog';
import { createInitialState, processCommand, type TerminalEnv, type TerminalState } from '../app/data/terminalEngine';

const text = (command: string, env: TerminalEnv, state = createInitialState(env)) =>
  processCommand(state, command, env).lines.map((l) => l.text).join('\n');
const exists = (state: TerminalState, env: TerminalEnv, path: string) =>
  !processCommand(state, env === 'windows' ? `Get-Content ${path}` : `cat ${path}`, env).lines.some((l) => l.type === 'error');

/** Runs `line` and answers its questions in order. */
function answer(line: string, env: TerminalEnv, replies: string[]) {
  let turn = shellDialog(createInitialState(env), line, env)!;
  const asked: string[] = [];
  for (const reply of replies) {
    if (!('ask' in turn) || !turn.ask) break;
    asked.push(turn.ask.text);
    turn = turn.ask.reply(reply);
  }
  if (!('done' in turn) || !turn.done) throw new Error('the dialog is still asking');
  return { asked, state: turn.done.newState, typed: turn.typed };
}

describe('rm -i and Remove-Item -Confirm ask before deleting', () => {
  it('deletes on a yes, keeps the file on a no', () => {
    const yes = answer('rm -i Documents/notes.txt', 'linux', ['y']);
    expect(yes.asked).toEqual(["rm: remove regular file 'Documents/notes.txt'? "]);
    expect(exists(yes.state, 'linux', 'Documents/notes.txt')).toBe(false);
    const no = answer('rm -i Documents/notes.txt', 'linux', ['n']);
    expect(exists(no.state, 'linux', 'Documents/notes.txt')).toBe(true);
    // What the server replays touches nothing either.
    expect(no.typed).toBe('true');
  });

  it('asks once per file of a pattern', () => {
    const run = answer('rm -i Documents/*', 'macos', ['o', 'n']);
    expect(run.asked).toHaveLength(2);
    expect(run.typed).toMatch(/^rm \S+$/);
  });

  it('takes Enter as a yes in PowerShell, as its own default', () => {
    const yes = answer('Remove-Item Documents/notes.txt -Confirm', 'windows', ['']);
    expect(yes.asked[0]).toContain('[Y] Yes');
    expect(exists(yes.state, 'windows', 'Documents/notes.txt')).toBe(false);
    const no = answer('del Documents/notes.txt -Confirm', 'windows', ['n']);
    expect(exists(no.state, 'windows', 'Documents/notes.txt')).toBe(true);
  });

  it('asks about a quoted name with two spaces instead of deleting it', () => {
    for (const [env, line] of [['linux', "rm -i 'a  b.txt'"], ['windows', "Remove-Item 'a  b.txt' -Confirm"]] as const) {
      const made = processCommand(createInitialState(env), env === 'windows' ? "New-Item 'a  b.txt'" : "touch 'a  b.txt'", env).newState;
      const turn = shellDialog(made, line, env);
      expect(turn && 'ask' in turn && turn.ask?.text, line).toContain('a  b.txt');
    }
  });

  it('leaves the other forms to the engine', () => {
    for (const line of ['rm Documents/notes.txt', 'rm -ri Documents', 'rm -i a; rm -i b']) {
      expect(shellDialog(createInitialState('linux'), line, 'linux'), line).toBeNull();
    }
  });
});

describe('the help commands the first lesson announces', () => {
  it('whatis and apropos describe commands', () => {
    expect(text('whatis ls', 'linux')).toMatch(/^ls \(1\)\s+- /);
    expect(text('apropos ls', 'macos')).toContain('ls (1)');
    expect(text('whatis inconnu', 'linux')).toContain('nothing appropriate');
  });

  it('Get-Command lists the cmdlets, and filters them', () => {
    expect(text('Get-Command', 'windows')).toContain('Get-ChildItem');
    expect(text('gcm *Item*', 'windows')).toContain('New-Item');
    expect(text('Get-Command -Verb Get -Noun Child*', 'windows')).toContain('Get-ChildItem');
    expect(text('gcm -Noun Item', 'windows')).not.toContain('Get-ChildItem');
  });

  it.each(['Get-Help Compress-Archive', 'Get-Help Expand-Archive', 'Get-Help Get-PSDrive'])('%s answers', (command) => {
    expect(processCommand(createInitialState('windows'), command, 'windows').lines.some((l) => l.type === 'error')).toBe(false);
  });
});

describe('small gestures of a beginner', () => {
  it('notepad opens the editor on Windows only', () => {
    expect(processCommand(createInitialState('windows'), 'notepad memo.txt', 'windows').editor).toBeTruthy();
    expect(text('notepad memo.txt', 'linux')).toContain('nano');
  });

  it('looking around during a mission is not a failed try', () => {
    const state = createInitialState('linux');
    const { lines, newState } = processCommand(state, 'ls', 'linux');
    expect(attemptKind({ command: 'ls', answer: 'ls -R Downloads', env: 'linux', prevState: state, state: newState, lines, mission: true })).toBe('look');
  });

  it('tells where to type until the first command, then stays out of the way', () => {
    render(<TerminalEmulator environment="linux" />);
    const input = screen.getByLabelText('Commande terminal') as HTMLInputElement;
    expect(input.placeholder).toBe('tapez ici ↵');
    fireEvent.change(input, { target: { value: 'pwd' } });
    fireEvent.submit(input.closest('form')!);
    expect(input.placeholder).toBe('');
  });
});
