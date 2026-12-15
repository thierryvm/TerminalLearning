/**
 * Hotfix (15 December 2026) — a signed-in learner could not pass the chmod,
 * chown and security-permissions lessons on Linux/macOS: the terminal put the
 * learner's name on the shell state, while every lesson file belongs to `user`.
 * The shell now always runs as `user`; the name is only shown in the title bar.
 */
import { describe, it, expect } from 'vitest';
import { render, screen, fireEvent } from '@testing-library/react';
import { TerminalEmulator } from '../app/components/TerminalEmulator';
import { createInitialState } from '../app/data/terminalEngine';
import { findExercise } from '../lib/verify/replayExercise';

function type(command: string) {
  const input = screen.getByLabelText('Commande terminal');
  fireEvent.change(input, { target: { value: command } });
  fireEvent.submit(input.closest('form')!);
}

function lessonState(key: string) {
  const exercise = findExercise(key);
  if (typeof exercise === 'string') throw new Error(exercise);
  return () => (exercise.setup ? exercise.setup.apply(createInitialState(), 'linux') : createInitialState());
}

describe('TerminalEmulator with a signed-in learner', () => {
  it('lets the learner chmod the lesson files', () => {
    render(<TerminalEmulator username="alice" initialState={lessonState('permissions/chmod')} />);
    type('chmod +x projets/script.sh');
    expect(screen.queryByText(/Operation not permitted/)).toBeNull();
  });

  it('runs as the lesson account and shows the learner only in the title bar', () => {
    render(<TerminalEmulator username="alice" />);
    type('whoami');
    expect(screen.getByText('user', { selector: 'div,span,pre' })).toBeInTheDocument();
    expect(screen.getAllByText(/^user@terminal-lab:~\$$/).length).toBeGreaterThan(0);
    expect(screen.getByText(/— alice@terminal-lab/)).toBeInTheDocument();
  });
});
