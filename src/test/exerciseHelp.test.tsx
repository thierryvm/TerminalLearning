/**
 * Progressive help of a lesson exercise (exerciseHelp.ts): the hint is always
 * one click away, the terminal prints it after two failed tries, and the answer
 * opens after three. Nothing gives the command before that.
 */
import { describe, it, expect, vi, beforeEach } from 'vitest';
import { render, screen, fireEvent, within } from '@testing-library/react';
import { MemoryRouter, Routes, Route } from 'react-router';
import { LessonPage } from '../app/components/LessonPage';
import { isTry, unlockedBy } from '../app/data/exerciseHelp';

const completeLesson = vi.fn();
vi.mock('../app/context/ProgressContext', () => ({
  useProgress: () => ({ completeLesson, isLessonCompleted: () => false, isModuleUnlocked: () => true }),
}));
vi.mock('../app/context/AuthContext', () => ({ useAuth: () => ({ user: null }) }));
vi.mock('../app/context/EnvironmentContext', () => ({ useEnvironment: () => ({ selectedEnv: 'linux' }) }));
vi.mock('../app/hooks/useLessonSEO', () => ({ useLessonSEO: () => undefined }));
vi.mock('@/lib/hooks/useUserRole', () => ({ useUserRole: () => ({ role: 'student' }) }));
vi.mock('../app/components/ai/AiTutorPanel', () => ({ AiTutorPanel: () => null, isAiTutorEnabled: () => false }));

const open = (path: string) =>
  render(
    <MemoryRouter initialEntries={[path]}>
      <Routes><Route path="/app/learn/:moduleId/:lessonId" element={<LessonPage />} /></Routes>
    </MemoryRouter>,
  );

function type(...commands: string[]) {
  for (const command of commands) {
    const input = screen.getByLabelText('Commande terminal');
    fireEvent.change(input, { target: { value: command } });
    fireEvent.submit(input.closest('form')!);
  }
}
const answerButton = () => screen.queryByRole('button', { name: 'Voir la réponse' });

beforeEach(() => completeLesson.mockClear());

describe('lesson exercise — progressive help', () => {
  it('keeps the answer locked, and says when it unlocks', () => {
    open('/app/learn/fichiers/cp');
    expect(answerButton()).toBeNull();
    expect(screen.getByText('La réponse se débloque après 3 essais.')).toBeInTheDocument();
    expect(document.body.textContent).not.toContain('cp Documents/notes.txt Documents/notes-copy.txt');
  });

  it('prints the hint after two failed tries, opens the answer after three', () => {
    open('/app/learn/fichiers/cp');
    type('cp notes.txt');
    expect(screen.queryByText(/^💡 Pas encore\. Indice : /)).toBeNull();
    type('cp Documents');
    expect(screen.getByText(/^💡 Pas encore\. Indice : /)).toBeInTheDocument();
    expect(answerButton()).toBeNull();
    type('cp');
    expect(screen.getByText(/^🔓 La réponse est débloquée/)).toBeInTheDocument();
    // Unlocked, not shown: opening it stays the learner's choice.
    expect(screen.queryByRole('region', { name: 'Réponse' })).toBeNull();
    fireEvent.click(answerButton()!);
    expect(within(screen.getByRole('region', { name: 'Réponse' })).getByText('cp Documents/notes.txt Documents/notes-copy.txt')).toBeInTheDocument();
  });

  it('does not count looking for help as a try', () => {
    open('/app/learn/fichiers/cp');
    type('help', 'man cp', 'help cp', 'man cp');
    expect(answerButton()).toBeNull();
  });

  it('starts each step again with its help closed and locked', () => {
    open('/app/learn/variables/scripts');
    type('ls', 'ls', 'ls');
    fireEvent.click(answerButton()!);
    expect(screen.getByRole('region', { name: 'Réponse' })).toBeInTheDocument();
    type('cd projets');
    expect(screen.queryByRole('region', { name: 'Réponse' })).toBeNull();
    expect(answerButton()).toBeNull();
  });

  it('« Réinitialiser » locks the answer again', () => {
    open('/app/learn/fichiers/cp');
    type('cp', 'cp', 'cp');
    expect(answerButton()).not.toBeNull();
    fireEvent.click(screen.getByRole('button', { name: 'Réinitialiser le terminal' }));
    expect(answerButton()).toBeNull();
  });
});

describe('exerciseHelp', () => {
  it('knows what counts as a try', () => {
    expect(['cp a b', 'ls', 'helpful'].every(isTry)).toBe(true);
    expect(['help', 'man ls', 'Get-Help cd', 'clear', ' '].some(isTry)).toBe(false);
  });
  it('unlocks each help once', () => {
    expect([1, 2, 3, 4].map(unlockedBy)).toEqual([null, 'hint', 'answer', null]);
  });
});
