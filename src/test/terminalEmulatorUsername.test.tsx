/**
 * The terminal carries the learner's own name (22 December 2026), without the
 * bug of 15 December: with the name on the shell state alone, a signed-in
 * learner could not pass the chmod and chown lessons.
 */
import { describe, it, expect } from 'vitest';
import { render, screen, fireEvent } from '@testing-library/react';
import { TerminalEmulator } from '../app/components/TerminalEmulator';
import { withAccount } from '../app/data/commands/account';
import { createInitialState } from '../app/data/terminalEngine';
import { findExercise } from '../lib/verify/replayExercise';

function type(command: string) {
  const input = screen.getByLabelText('Commande terminal');
  fireEvent.change(input, { target: { value: command } });
  fireEvent.submit(input.closest('form')!);
}

function lessonState(key: string, name?: string) {
  const exercise = findExercise(key);
  if (typeof exercise === 'string') throw new Error(exercise);
  return () => withAccount(exercise.setup ? exercise.setup.apply(createInitialState(), 'linux') : createInitialState(), name);
}

describe('TerminalEmulator with a signed-in learner', () => {
  it('lets the learner chmod the lesson files', () => {
    render(<TerminalEmulator initialState={lessonState('permissions/chmod', 'thierry')} />);
    type('chmod +x projets/script.sh');
    expect(screen.queryByText(/Operation not permitted/)).toBeNull();
  });

  it('shows the name in the prompt, the title bar and whoami', () => {
    render(<TerminalEmulator initialState={() => withAccount(createInitialState(), 'thierry')} />);
    type('whoami');
    expect(screen.getAllByText('thierry').length).toBeGreaterThan(0);
    expect(screen.getAllByText(/^thierry@terminal-lab:~\$$/).length).toBeGreaterThan(0);
    expect(screen.getByText('— thierry@terminal-lab')).toBeInTheDocument();
    expect(screen.queryByText('user')).toBeNull();
  });

  it('stays `user` for a guest', () => {
    render(<TerminalEmulator />);
    type('whoami');
    expect(screen.getAllByText('user').length).toBeGreaterThan(0);
    expect(screen.getByText('— user@terminal-lab')).toBeInTheDocument();
  });
});
