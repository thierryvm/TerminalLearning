/**
 * Progressive help of a lesson exercise (exerciseHelp.ts): the hint is always
 * one click away, the terminal prints it after two failed tries, and the answer
 * opens after three. Looking around is not a failed try (@thierry, 25/12/2026). Nothing
 * gives the command before that.
 */
import { describe, it, expect, vi, beforeEach } from 'vitest';
import { render, screen, fireEvent, within } from '@testing-library/react';
import { MemoryRouter, Routes, Route } from 'react-router';
import { createInitialState, processCommand } from '../app/data/terminalEngine';
import type { EnvId } from '../app/data/curriculum';
import { LessonPage } from '../app/components/LessonPage';
import { attemptKind, effort, unlockedBy } from '../app/data/exerciseHelp';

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
// The help shows under the instruction and above the terminal: these tests read the second, next to where the learner types.
const terminal = () => within(screen.getByRole('region', { name: 'Terminal interactif' }));
const answerButton = () => terminal().queryByRole('button', { name: /^(?:Voir|Masquer) la réponse, au-dessus du terminal$/ });

beforeEach(() => completeLesson.mockClear());

describe('lesson exercise — progressive help', () => {
  it('keeps the answer locked, and says when it unlocks', () => {
    open('/app/learn/fichiers/cp');
    expect(answerButton()).toBeNull();
    expect(screen.getByText(/^La réponse se débloque après 3 essais\. Entre-temps, explorez/)).toBeInTheDocument();
    expect(document.body.textContent).not.toContain('cp Documents/notes.txt Documents/notes-copy.txt');
  });

  it('prints the hint after two failed tries, opens the answer after three', () => {
    open('/app/learn/fichiers/cp');
    type('cp notes.txt');
    expect(screen.queryByText(/^💡 Un coup de pouce : /)).toBeNull();
    type('cp Documents');
    expect(screen.getByText(/^💡 Un coup de pouce : /)).toBeInTheDocument();
    expect(answerButton()).toBeNull();
    type('cp');
    expect(screen.getByText(/^🔓 La réponse est débloquée/)).toBeInTheDocument();
    // Unlocked, not shown: opening it stays the learner's choice.
    expect(terminal().queryByRole('region', { name: /^Réponse/ })).toBeNull();
    fireEvent.click(answerButton()!);
    expect(within(terminal().getByRole('region', { name: /^Réponse/ })).getByText('cp Documents/notes.txt Documents/notes-copy.txt')).toBeInTheDocument();
  });

  it('does not count looking for help as a try', () => {
    open('/app/learn/fichiers/cp');
    type('help', 'man cp', 'help cp', 'man cp');
    expect(answerButton()).toBeNull();
  });

  it('starts each step again with its help closed and locked', () => {
    open('/app/learn/variables/scripts');
    type('cat projets', './deploy', './deploy.sh', './script.sh');
    fireEvent.click(answerButton()!);
    expect(terminal().getByRole('region', { name: /^Réponse/ })).toBeInTheDocument();
    type('cd projets');
    expect(terminal().queryByRole('region', { name: /^Réponse/ })).toBeNull();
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

describe('lesson exercise — looking around', () => {
  const noHelpPrinted = () => {
    expect(screen.queryByText(/^💡/)).toBeNull();
    expect(screen.queryByText(/^🔓/)).toBeNull();
    expect(screen.queryByText(/^📍/)).toBeNull();
  };

  it('walks through the folders without a warning (the help desk lesson of 25/12/2026)', () => {
    open('/app/learn/depannage/fiche-du-poste');
    type('ls', 'cd Documents', 'ls', 'cd ..', 'uptime', 'pwd', 'cat Documents/notes.txt');
    noHelpPrinted();
    expect(answerButton()).toBeNull();
  });

  it('still helps someone who has been looking around for a long time', () => {
    open('/app/learn/depannage/fiche-du-poste');
    type(...Array.from({ length: 8 }, () => 'ls'));
    expect(screen.getByText(/^💡 Un coup de pouce : /)).toBeInTheDocument();
    type(...Array.from({ length: 4 }, () => 'ls'));
    expect(answerButton()).not.toBeNull();
  });

  it('gives the way back with the answer, and drops it once the learner is back', () => {
    open('/app/learn/fichiers/cp');
    type('cd Documents', 'cp', 'cp', 'cp');
    fireEvent.click(answerButton()!);
    expect(terminal().getByText('Vous êtes dans un autre dossier. Tapez d\'abord :')).toBeInTheDocument();
    type('cd ~');
    expect(terminal().queryByText('Vous êtes dans un autre dossier. Tapez d\'abord :')).toBeNull();
    expect(terminal().getByRole('region', { name: /^Réponse/ })).toBeInTheDocument();
  });

  it('offers the hint next to the terminal from the start', () => {
    open('/app/learn/fichiers/cp');
    fireEvent.click(terminal().getByRole('button', { name: 'Indice' }));
    expect(terminal().getByRole('region', { name: /^Indice/ })).toBeInTheDocument();
  });
});

describe('exerciseHelp', () => {
  const kind = (command: string, answer: string, env: EnvId = 'linux', before: string[] = []) => {
    const prevState = before.reduce((s, c) => processCommand(s, c, env).newState, createInitialState(env));
    const { lines, newState } = processCommand(prevState, command, env);
    return attemptKind({ command, answer, env, prevState, state: newState, lines });
  };

  it.each([
    ['help', 'none'], ['man cp', 'none'], ['clear', 'none'], ['', 'none'],
    ['ls', 'look'], ['cd Documents', 'look'], ['cd nulle-part', 'look'], ['cat inconnu.txt', 'look'], ['ls | head -3', 'look'], ['date', 'look'],
    ['sysctl hw.memsize', 'look'],
    ['cp a b', 'try'], ['cpp a b', 'try'], ['mkdir essai', 'try'], ['cat Documents/notes.txt > copie.txt', 'try'],
  ] as const)('%s, when a copy is asked, is « %s »', (command, expected) => {
    expect(kind(command, 'cp Documents/notes.txt copie.txt')).toBe(expected);
  });

  it('counts the command of the step itself when it does not show what is asked', () => {
    expect(kind('ls', 'ls -la')).toBe('try');
    expect(kind('cd Documents', 'cd projets')).toBe('try');
    expect(kind('uptime', 'uptime -p')).toBe('try');
  });

  it('lets the learner see a result on screen before writing it in a file', () => {
    expect(kind('uptime', 'uptime > fiche.txt')).toBe('look');
    expect(kind('whoami', 'whoami >> test.log')).toBe('look');
    expect(kind('cat Documents/notes.txt', 'cat Documents/notes.txt > copie.txt')).toBe('look');
    expect(kind('Get-Uptime', 'Get-Uptime > fiche.txt', 'windows')).toBe('look');
  });

  it('knows the script is the point of `cd … && ./script.sh`', () => {
    expect(kind('cd projets', 'cd projets && ./deploy.sh')).toBe('look');
  });

  it('reads the short names of PowerShell, and the commands of another system', () => {
    expect(kind('gci', 'Copy-Item a b', 'windows')).toBe('look');
    expect(kind('sl Documents', 'Copy-Item a b', 'windows')).toBe('look');
    expect(kind('free -h', 'sysctl -n hw.memsize', 'macos')).toBe('look');
  });

  it('weighs a long search as a try, and unlocks each help once', () => {
    expect([effort(0, 3), effort(0, 4), effort(2, 4)]).toEqual([0, 1, 3]);
    expect([unlockedBy(0, 1), unlockedBy(1, 2), unlockedBy(2, 2), unlockedBy(2, 3), unlockedBy(3, 4), unlockedBy(1, 3)])
      .toEqual([null, 'hint', null, 'answer', null, 'answer']);
  });
});
