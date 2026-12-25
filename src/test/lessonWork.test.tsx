/**
 * The terminal of a lesson survives a visit to another page (@thierry,
 * 25/12/2026: « ce qui est composé dans mon terminal ne devrait pas
 * disparaître. Je devrais pouvoir naviguer d'un à l'autre sans perdre le contenu »).
 */
import { describe, it, expect, vi, beforeEach } from 'vitest';
import { render, screen, fireEvent, within, cleanup } from '@testing-library/react';
import { MemoryRouter, Routes, Route } from 'react-router';
import { LessonPage } from '../app/components/LessonPage';
import { curriculum, type EnvId } from '../app/data/curriculum';
import { exerciseSteps } from '../app/data/exerciseSteps';
import { stepAnswer } from '../app/data/lessonSolutions';
import { createInitialState, processCommand } from '../app/data/terminalEngine';
import { forgetAllLessonWork, readLessonWork, writeLessonWork, type LessonWork } from '../app/lib/lessonWork';

const completeLesson = vi.fn();
let env: EnvId = 'macos';
let user: { id: string; user_metadata: Record<string, string> } | null = null;
vi.mock('../app/context/ProgressContext', () => ({
  useProgress: () => ({ completeLesson, isLessonCompleted: () => false, isModuleUnlocked: () => true }),
}));
vi.mock('../app/context/AuthContext', () => ({ useAuth: () => ({ user, session: null, initialized: true }) }));
vi.mock('../app/context/EnvironmentContext', () => ({ useEnvironment: () => ({ selectedEnv: env }) }));
vi.mock('../app/hooks/useLessonSEO', () => ({ useLessonSEO: () => undefined }));
vi.mock('@/lib/hooks/useUserRole', () => ({ useUserRole: () => ({ role: 'student' }) }));
vi.mock('../app/components/ai/AiTutorPanel', () => ({ AiTutorPanel: () => null, isAiTutorEnabled: () => false }));

const LESSON = '/app/learn/depannage/fiche-du-poste';
const page = (path = LESSON) => (
  <MemoryRouter initialEntries={[path]}>
    <Routes><Route path="/app/learn/:moduleId/:lessonId" element={<LessonPage />} /></Routes>
  </MemoryRouter>
);
const input = () => screen.getByLabelText('Commande terminal') as HTMLInputElement;
function type(...commands: string[]) {
  for (const command of commands) {
    fireEvent.change(input(), { target: { value: command } });
    fireEvent.submit(input().closest('form')!);
  }
}
const currentStep = () =>
  within(screen.getByRole('list', { name: "Étapes de l'exercice" })).getAllByRole('listitem').findIndex((li) => li.getAttribute('aria-current') === 'step');
const answer = (step: number) => stepAnswer('depannage/fiche-du-poste', env, step)!;
const log = () => screen.getByRole('log').textContent ?? '';
const RESTORED = /Votre terminal est comme vous l'avez laissé/;

beforeEach(() => {
  completeLesson.mockClear();
  env = 'macos';
  user = null;
});

describe('leaving a lesson and coming back', () => {
  it('finds the screen, the step, the files, the history and the line being typed', () => {
    render(page());
    type('echo MARQUE', answer(0));
    expect(currentStep()).toBe(1);
    fireEvent.change(input(), { target: { value: 'uptime > ' } });
    cleanup();

    render(page());
    expect(log()).toContain('MARQUE');
    expect(log()).toMatch(RESTORED);
    expect(currentStep()).toBe(1);
    expect(input().value).toBe('uptime > ');
    fireEvent.keyDown(input(), { key: 'ArrowUp' });
    expect(input().value).toBe(answer(0));
    type(answer(1), answer(2));
    expect(completeLesson).toHaveBeenCalledTimes(1);
  });

  it('keeps the help already reached, and says it is back only once', () => {
    render(page('/app/learn/fichiers/cp'));
    type('cp', 'cp', 'cp');
    for (let i = 0; i < 2; i++) {
      cleanup();
      render(page('/app/learn/fichiers/cp'));
    }
    expect(within(screen.getByRole('region', { name: 'Terminal interactif' })).getByRole('button', { name: 'Voir la réponse' })).toBeInTheDocument();
    expect(screen.getAllByText(RESTORED)).toHaveLength(1);
  });

  it('starts fresh when nothing was typed, or after « Réinitialiser »', () => {
    render(page());
    cleanup();
    render(page());
    expect(log()).not.toMatch(RESTORED);
    type('echo MARQUE');
    fireEvent.click(screen.getByRole('button', { name: 'Réinitialiser le terminal' }));
    expect(log()).not.toContain('MARQUE');
    cleanup();
    render(page());
    expect(log()).not.toContain('MARQUE');
  });

  it('keeps one terminal per system', () => {
    const { rerender } = render(page());
    type('echo SUR_MAC');
    env = 'linux';
    rerender(page());
    expect(log()).not.toContain('SUR_MAC');
    type('echo SUR_LINUX');
    env = 'macos';
    rerender(page());
    expect(log()).toContain('SUR_MAC');
    expect(log()).not.toContain('SUR_LINUX');
  });

  it('shows the finished exercise as it was left', () => {
    render(page('/app/learn/navigation/pwd'));
    type('pwd');
    cleanup();
    render(page('/app/learn/navigation/pwd'));
    expect(screen.getByText('Exercice complété !')).toBeInTheDocument();
    expect(screen.getByText(/^✓ Exercice réussi/)).toBeInTheDocument();
  });
});

describe('whose work it is', () => {
  const lea = { id: 'u-lea', user_metadata: { terminal_name: 'lea' } };

  it('follows a guest who signs in, on the page or elsewhere', () => {
    const { rerender } = render(page());
    type('echo MARQUE');
    user = lea;
    rerender(page());
    expect(log()).toContain('MARQUE');
    cleanup();
    render(page());
    expect(log()).toContain('MARQUE');
  });

  it('is never shown to someone else, on the page or on the way back', () => {
    user = lea;
    const { rerender } = render(page());
    type('echo SECRET_DE_LEA');
    user = null;
    rerender(page());
    expect(log()).not.toContain('SECRET_DE_LEA');
    expect(JSON.stringify({ ...sessionStorage })).not.toContain('SECRET_DE_LEA');
    cleanup();
    user = { id: 'u-tom', user_metadata: {} };
    render(page());
    expect(log()).not.toContain('SECRET_DE_LEA');
  });
});

/** JSON writes -0 (a time zone of UTC) as 0: the only difference allowed. */
const withoutMinusZero = (v: unknown): unknown => {
  if (v === 0) return 0;
  if (Array.isArray(v)) return v.map(withoutMinusZero);
  if (v === null || typeof v !== 'object' || ![Object.prototype, null].includes(Object.getPrototypeOf(v) as object | null)) return v;
  return Object.fromEntries(Object.entries(v).map(([k, inner]) => [k, withoutMinusZero(inner)]));
};

describe('lib/lessonWork', () => {
  const work = (over: Partial<LessonWork> = {}): LessonWork => ({
    owner: null, step: 0, help: { tries: 0, looks: 0, recovery: null }, startedOver: false,
    commands: ['ls'], state: createInitialState('linux'), lines: [], draft: '', ...over,
  });

  it('brings every machine back exactly, whatever the exercise did to it', () => {
    for (const e of ['linux', 'macos', 'windows'] as const) {
      for (const mod of curriculum) for (const lesson of mod.lessons) {
        if (!lesson.exercise) continue;
        const start = createInitialState(e);
        let state = lesson.exercise.setup?.apply(start, e) ?? start;
        exerciseSteps(lesson.exercise).forEach((_, i) => {
          const command = stepAnswer(`${mod.id}/${lesson.id}`, e, i);
          if (command) state = processCommand(state, command, e).newState;
        });
        writeLessonWork(`${mod.id}/${lesson.id}`, e, work({ state }));
        expect(readLessonWork(`${mod.id}/${lesson.id}`, e, null)?.state, `${e} ${mod.id}/${lesson.id}`).toEqual(withoutMinusZero(state));
        sessionStorage.clear();
      }
    }
  });

  it('finds no file that is not there, even named like a property of JavaScript', () => {
    writeLessonWork('a/b', 'linux', work());
    const state = readLessonWork('a/b', 'linux', null)!.state;
    expect(processCommand(state, 'cat constructor', 'linux').lines[0].text).toBe('cat: constructor: No such file or directory');
  });

  it('ignores what it cannot read', () => {
    writeLessonWork('a/b', 'linux', work());
    const key = Object.keys(sessionStorage)[0] ?? sessionStorage.key(0)!;
    const good = sessionStorage.getItem(key)!;
    for (const bad of ['', '{', 'null', '[]', good.replace('"v":1', '"v":0'), good.replace('"step":0', '"step":-1'), good.replace('"root":', '"racine":')]) {
      sessionStorage.setItem(key, bad);
      expect(readLessonWork('a/b', 'linux', null), bad.slice(0, 40)).toBeNull();
    }
  });

  it('works without storage, as long as the page lives', () => {
    const refuse = vi.spyOn(Storage.prototype, 'setItem').mockImplementation(() => { throw new DOMException('full', 'QuotaExceededError'); });
    writeLessonWork('a/b', 'linux', work({ draft: 'ls -l' }));
    expect(readLessonWork('a/b', 'linux', null)?.draft).toBe('ls -l');
    refuse.mockRestore();
    forgetAllLessonWork();
    expect(readLessonWork('a/b', 'linux', null)).toBeNull();
  });

  it('forgets a module when the learner starts it over', () => {
    writeLessonWork('fichiers/cp', 'linux', work());
    writeLessonWork('reseau/ping', 'linux', work());
    forgetAllLessonWork('fichiers');
    expect(readLessonWork('fichiers/cp', 'linux', null)).toBeNull();
    expect(readLessonWork('reseau/ping', 'linux', null)).not.toBeNull();
  });
});
