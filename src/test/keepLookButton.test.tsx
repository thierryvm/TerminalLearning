/** « Garder ce look », then the other lessons, then « Terminal d'origine » (23 December 2026). */
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { fireEvent, render, screen } from '@testing-library/react';
import { MemoryRouter, Route, Routes } from 'react-router';
import { LessonPage } from '../app/components/LessonPage';
import { LESSON_SOLUTIONS } from '../app/data/lessonSolutions';
import { LOOK_KEY, forgetLooks } from '../app/lib/terminalLook';

let completed = false;
vi.mock('../app/context/ProgressContext', () => ({ useProgress: () => ({ completeLesson: vi.fn(), isLessonCompleted: () => completed, isModuleUnlocked: () => true }) }));
vi.mock('../app/context/AuthContext', () => ({ useAuth: () => ({ user: null, initialized: true }) }));
let env: 'linux' | 'macos' | 'windows' = 'linux';
vi.mock('../app/context/EnvironmentContext', () => ({ useEnvironment: () => ({ selectedEnv: env }) }));
vi.mock('../app/hooks/useLessonSEO', () => ({ useLessonSEO: () => undefined }));
vi.mock('@/lib/hooks/useUserRole', () => ({ useUserRole: () => ({ role: 'student' }) }));
vi.mock('../app/components/ai/AiTutorPanel', () => ({ AiTutorPanel: () => null, isAiTutorEnabled: () => false }));

const open = (path: string) => render(
  <MemoryRouter initialEntries={[path]}><Routes><Route path="/app/learn/:moduleId/:lessonId" element={<LessonPage />} /></Routes></MemoryRouter>,
);
function type(command: string) {
  const input = screen.getByLabelText('Commande terminal');
  fireEvent.change(input, { target: { value: command } });
  fireEvent.submit(input.closest('form')!);
}
/** The prompt before the cursor. */
const prompt = () => [...screen.getByLabelText('Commande terminal').closest('form')!.children].filter((c) => c.tagName === 'SPAN' && !c.id).map((c) => c.textContent).join('');
const button = (name: string) => screen.queryByRole('button', { name });

beforeEach(() => { completed = false; env = 'linux'; });
afterEach(forgetLooks);

describe('« Garder ce look »', () => {
  it.each(['linux', 'macos', 'windows'] as const)('follows to the other lessons of the system, and comes off (%s)', (system) => {
    env = system;
    const lesson = open('/app/learn/personnaliser/invite');
    const steps = (LESSON_SOLUTIONS['personnaliser/invite'] as Record<string, string[]>)[system];
    steps.slice(0, -1).forEach(type);
    expect(button('Garder ce look')).toBeNull();
    type(steps[steps.length - 1]);
    fireEvent.click(button('Garder ce look')!);
    expect(screen.getByText(/C'est gardé/)).toBeTruthy();
    lesson.unmount();

    const other = open('/app/learn/navigation/pwd');
    expect(prompt()).toBe('~ > '.replace('~', system === 'windows' ? 'user' : '~'));
    fireEvent.click(button("Terminal d'origine")!);
    expect(prompt()).toMatch(/^(?:user@terminal-lab|PS C:)/);
    fireEvent.click(button('Mon look')!);
    expect(prompt()).toContain(' > ');
    other.unmount();

    // The module itself always starts from the original terminal.
    const workshop = open('/app/learn/personnaliser/raccourcis');
    expect(prompt()).toMatch(/^(?:user@terminal-lab|PS C:)/);
    workshop.unmount();
    // The lesson where the look was made comes back as it was left, look included.
    completed = true;
    const back = open('/app/learn/personnaliser/invite');
    expect(prompt()).toContain(' > ');
    expect(screen.getByText(/C'est gardé/)).toBeTruthy();
    back.unmount();
    // Another system keeps its own terminal.
    env = system === 'linux' ? 'windows' : 'linux';
    open('/app/learn/navigation/pwd');
    expect(prompt()).toMatch(/^(?:user@terminal-lab|PS C:)/);
    expect(button("Terminal d'origine")).toBeNull();
  });

  it('is offered again in a lesson already done, once a prompt is made there', () => {
    completed = true;
    open('/app/learn/personnaliser/invite');
    expect(button('Garder ce look')).toBeNull();
    type("PS1='moi > '");
    expect(button('Garder ce look')).toBeTruthy();
  });

  it('is not offered elsewhere, and a prompt set in a lesson wins', () => {
    localStorage.setItem(LOOK_KEY, JSON.stringify({ linux: { on: true, look: { vars: { PS1: 'garde > ' } } } }));
    completed = true;
    open('/app/learn/navigation/pwd');
    expect(prompt()).toBe('garde > ');
    type("PS1='ici > '");
    expect(prompt()).toBe('ici > ');
    expect(button('Garder ce look')).toBeNull();
  });

  it('opens the lesson whatever the storage holds', () => {
    localStorage.setItem(LOOK_KEY, '{"linux":{"on":true,"look":{"vars":{"PS1":7}}}');
    open('/app/learn/navigation/pwd');
    expect(prompt()).toMatch(/^user@terminal-lab/);
  });
});
