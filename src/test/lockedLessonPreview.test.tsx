/**
 * A lesson whose module is locked opens as a read-only preview (13 December
 * 2026): a visitor arriving from a search engine reads the theory instead of a
 * wall, and can resume the guided path or unlock everything.
 */
import { describe, it, expect, vi, beforeEach } from 'vitest';
import { render, screen, fireEvent, act, renderHook } from '@testing-library/react';
import { MemoryRouter, Routes, Route, useLocation } from 'react-router';
import { LessonPage } from '../app/components/LessonPage';
import { FREE_ACCESS_KEY, setFreeAccess, useFreeAccess } from '../app/lib/freeAccess';
import { getLessonById } from '../app/data/curriculum';

let unlocked: (id: string) => boolean = (id) => id === 'navigation';
let navigationEarned = false;

vi.mock('../app/context/ProgressContext', () => ({
  useProgress: () => ({
    completeLesson: vi.fn(),
    isLessonEarned: () => false,
    isLessonCompleted: () => false,
    isModuleUnlocked: (id: string) => unlocked(id),
    unlockTree: [
      { moduleId: 'navigation', unlocked: true, earned: navigationEarned, missingPrerequisites: [], missingPrerequisiteLabels: [] },
      { moduleId: 'lecture', unlocked: false, missingPrerequisites: ['fichiers'], missingPrerequisiteLabels: ['Fichiers & Dossiers'] },
    ],
  }),
}));
vi.mock('../app/context/AuthContext', () => ({ useAuth: () => ({ user: null }) }));
vi.mock('../app/context/EnvironmentContext', () => ({ useEnvironment: () => ({ selectedEnv: 'linux' }) }));
const rememberReels = vi.hoisted(() => vi.fn());
vi.mock('../lib/signUpSource', () => ({ rememberReels }));
vi.mock('../app/hooks/useLessonSEO', () => ({ useLessonSEO: () => undefined }));
vi.mock('@/lib/hooks/useUserRole', () => ({ useUserRole: () => ({ role: 'student' }) }));
vi.mock('../app/components/ai/AiTutorPanel', () => ({ AiTutorPanel: () => null, isAiTutorEnabled: () => false }));

function Where() {
  return <div data-testid="where">{useLocation().pathname}</div>;
}

function open(path: string) {
  return render(
    <MemoryRouter initialEntries={[path]}>
      <Routes>
        <Route path="/app/learn/:moduleId/:lessonId" element={<><LessonPage /><Where /></>} />
        <Route path="*" element={<Where />} />
      </Routes>
    </MemoryRouter>,
  );
}

beforeEach(() => {
  localStorage.removeItem(FREE_ACCESS_KEY);
  unlocked = (id: string) => id === 'navigation';
  navigationEarned = false;
});

describe('locked lesson preview', () => {
  it('is never a dead end: the way back and Précédent / Suivant, as in an open lesson', () => {
    open('/app/learn/lecture/head-tail');
    fireEvent.click(screen.getByRole('button', { name: 'Suivant : passer à la leçon suivante' }));
    const next = screen.getByTestId('where').textContent;
    expect(next).toMatch(/^\/app\/learn\//);
    expect(next).not.toBe('/app/learn/lecture/head-tail');
    fireEvent.click(screen.getByRole('button', { name: 'Précédent' }));
    expect(screen.getByTestId('where').textContent).toBe('/app/learn/lecture/head-tail');
    fireEvent.click(screen.getByRole('button', { name: 'Retour au tableau de bord' }));
    expect(screen.getByTestId('where').textContent).toBe('/app');
  });

  it('shows the theory instead of a wall, without a terminal', () => {
    open('/app/learn/lecture/cat');
    const lesson = getLessonById('lecture', 'cat')!;
    expect(screen.getByRole('heading', { level: 1, name: lesson.title })).toBeInTheDocument();
    expect(screen.getByText('Tu lis cette leçon en aperçu.')).toBeInTheDocument();
    expect(screen.getByText(/quand tu as terminé Fichiers & Dossiers/)).toBeInTheDocument();
    expect(screen.queryByText('Ce module est verrouillé')).toBeNull();
    expect(screen.queryByLabelText('Commande terminal')).toBeNull();
  });

  it('opens the terminal of a tip seen in a reel, without unlocking anything else', () => {
    const tip = open('/app/learn/lecture/grep?from=reels');
    expect(screen.getAllByLabelText('Commande terminal').length).toBeGreaterThan(0);
    expect(localStorage.getItem(FREE_ACCESS_KEY)).toBeNull();
    tip.unmount();
    // Counted if the visitor then signs up from another page.
    expect(rememberReels).toHaveBeenCalledOnce();
    open('/app/learn/lecture/cat?from=reels');
    expect(screen.getByText('Tu lis cette leçon en aperçu.')).toBeInTheDocument();
    expect(rememberReels).toHaveBeenCalledOnce();
  });

  it('resumes the guided path at the first lesson not done in an open module', () => {
    open('/app/learn/lecture/cat');
    fireEvent.click(screen.getByRole('button', { name: 'Reprendre le parcours guidé' }));
    expect(screen.getByTestId('where').textContent).toBe('/app/learn/navigation/orientation');
  });

  it('resumes after a finished module, even if a lesson was added to it', () => {
    navigationEarned = true;
    unlocked = (id: string) => id === 'navigation' || id === 'fichiers';
    open('/app/learn/lecture/cat');
    fireEvent.click(screen.getByRole('button', { name: 'Reprendre le parcours guidé' }));
    expect(screen.getByTestId('where').textContent).toBe('/app/learn/fichiers/mkdir');
  });

  it('turns free access on', () => {
    open('/app/learn/lecture/cat');
    fireEvent.click(screen.getByRole('button', { name: /Je connais déjà les bases/ }));
    expect(localStorage.getItem(FREE_ACCESS_KEY)).toBe('1');
  });
});

describe('free access store', () => {
  it('is off by default and notifies subscribers', () => {
    const { result } = renderHook(() => useFreeAccess());
    expect(result.current).toBe(false);
    act(() => setFreeAccess(true));
    expect(result.current).toBe(true);
    act(() => setFreeAccess(false));
    expect(result.current).toBe(false);
    expect(localStorage.getItem(FREE_ACCESS_KEY)).toBeNull();
  });
});
