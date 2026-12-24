/**
 * Following a career path (13 December 2026): the choice lives on this device,
 * never unlocks anything, and links the lessons back to the path.
 */
import { describe, it, expect, vi, beforeEach } from 'vitest';
import { act, render, renderHook, screen, fireEvent } from '@testing-library/react';
import { MemoryRouter, Routes, Route } from 'react-router';
import { CAREER_PATH_KEY, keyLessons, nextKeyLesson, setCareerPath, useCareerPath } from '../app/lib/careerPathChoice';
import { findCareerPath } from '../app/data/careerPaths';
import { getLessonById } from '../app/data/curriculum';
import { CareerPathLessonNote } from '../app/components/paths/CareerPathLessonNote';
import { CareerPathDashboardCard } from '../app/components/paths/CareerPathDashboardCard';
import { CareerPathContent, CareerPathIndexContent, CareerPathPage } from '../app/components/paths/CareerPathPage';
import { renderToString } from 'react-dom/server';

let done = new Set<string>();
let unlocked = new Set<string>(['navigation']);

vi.mock('../app/context/ProgressContext', () => ({
  useProgress: () => ({
    isLessonCompleted: (m: string, l: string) => done.has(`${m}/${l}`),
    isModuleUnlocked: (m: string) => unlocked.has(m),
  }),
}));
// What career_exam_results (migration 045) returns for the signed-in learner.
let passedExams = new Set<string>();
vi.mock('../app/lib/examResults', () => ({
  usePassedExams: () => ({ passed: passedExams, loading: false, refresh: () => {} }),
}));
vi.mock('../app/components/NotFound', () => ({ NotFound: () => <p>introuvable</p> }));

const admin = findCareerPath('admin-systeme-devops')!;

beforeEach(() => {
  localStorage.removeItem(CAREER_PATH_KEY);
  act(() => setCareerPath(null));
  done = new Set();
  unlocked = new Set(['navigation']);
  passedExams = new Set();
  vi.restoreAllMocks();
});

function renderAt(path: string, element: React.ReactNode, route = '*') {
  return render(
    <MemoryRouter initialEntries={[path]}>
      <Routes>
        <Route path={route} element={element} />
      </Routes>
    </MemoryRouter>,
  );
}

describe('the stored choice', () => {
  it('keeps a known path and drops an unknown or tampered one', () => {
    const { result } = renderHook(() => useCareerPath());
    expect(result.current).toBeUndefined();
    act(() => setCareerPath('data'));
    expect(result.current?.slug).toBe('data');
    expect(localStorage.getItem(CAREER_PATH_KEY)).toBe('data');
    act(() => setCareerPath('"><script>'));
    expect(result.current).toBeUndefined();
    expect(localStorage.getItem(CAREER_PATH_KEY)).toBeNull();
    // A value tampered in storage (here by another tab) is read back as no path.
    act(() => {
      localStorage.setItem(CAREER_PATH_KEY, 'astronaute');
      window.dispatchEvent(new StorageEvent('storage', { key: CAREER_PATH_KEY }));
    });
    expect(result.current).toBeUndefined();
  });

  it('follows another tab, including a full clear of the storage', () => {
    const { result } = renderHook(() => useCareerPath());
    act(() => {
      localStorage.setItem(CAREER_PATH_KEY, 'data');
      window.dispatchEvent(new StorageEvent('storage', { key: CAREER_PATH_KEY }));
    });
    expect(result.current?.slug).toBe('data');
    act(() => {
      localStorage.clear();
      window.dispatchEvent(new StorageEvent('storage', { key: null }));
    });
    expect(result.current).toBeUndefined();
  });

  it('keeps the choice in memory when the storage refuses the write', () => {
    vi.spyOn(Storage.prototype, 'setItem').mockImplementation(() => {
      throw new Error('QuotaExceededError');
    });
    const { result } = renderHook(() => useCareerPath());
    act(() => setCareerPath('cybersecurite'));
    expect(result.current?.slug).toBe('cybersecurite');
  });

  it('points to the next key lesson not done, after the current one first', () => {
    const all = keyLessons(admin);
    expect(nextKeyLesson(admin, () => false)).toEqual(all[0]);
    done.add(`${all[0].moduleId}/${all[0].lessonId}`);
    expect(nextKeyLesson(admin, (m, l) => done.has(`${m}/${l}`))).toEqual(all[1]);
    // From the last key lesson, it wraps to the first one still to do.
    const last = all[all.length - 1];
    expect(nextKeyLesson(admin, (m, l) => done.has(`${m}/${l}`), last)).toEqual(all[1]);
    // On a lesson of the path that is not a key lesson, it looks forward from its module.
    const fromReseau = nextKeyLesson(admin, () => false, { moduleId: 'reseau', lessonId: 'wget' });
    expect(fromReseau).toEqual({ moduleId: 'reseau', lessonId: 'ping', step: 11 });
    // Everything done: nothing left.
    expect(nextKeyLesson(admin, () => true)).toBeUndefined();
  });
});

describe('in a lesson', () => {
  it('says nothing when no path is followed, or when the path skips this module', () => {
    const { container } = renderAt('/', <CareerPathLessonNote moduleId="reseau" lessonId="ssh" />);
    expect(container).toBeEmptyDOMElement();
    act(() => setCareerPath('creatifs-bureautique'));
    expect(container).toBeEmptyDOMElement();
  });

  it('reminds the path, why the module matters and the next key lesson', () => {
    act(() => setCareerPath('admin-systeme-devops'));
    renderAt('/', <CareerPathLessonNote moduleId="reseau" lessonId="ssh" />);
    const note = screen.getByRole('complementary', { name: /Ton parcours : Administration système et DevOps/ });
    expect(note).toHaveTextContent('étape 11/16, leçon à connaître');
    // Passing the lesson is module theory: the note says it does not validate the path.
    expect(note).toHaveTextContent('compte pour le module, pas pour ton parcours. Parcours : 0/3 niveaux');
    expect(note).toHaveTextContent('Tester une connexion et travailler à distance en SSH.');
    const scp = getLessonById('reseau', 'scp')!;
    const next = screen.getByRole('link', { name: new RegExp(`Prochaine leçon à connaître : ${scp.title}`) });
    expect(next.getAttribute('href')).toBe('/app/learn/reseau/scp');
    expect(next).toHaveTextContent('en aperçu, module pas encore débloqué');
    expect(screen.getByRole('link', { name: /Parcours Administration/ }).getAttribute('href')).toBe('/parcours/admin-systeme-devops');
  });

  it('counts the levels the exams validated', () => {
    passedExams = new Set(['fondations', 'data-n2']);
    act(() => setCareerPath('admin-systeme-devops'));
    renderAt('/', <CareerPathLessonNote moduleId="reseau" lessonId="ssh" />);
    // The level 2 exam of another path does not count here.
    expect(screen.getByRole('complementary')).toHaveTextContent('Parcours : 1/3 niveaux');
  });
});

describe('on the dashboard and the path page', () => {
  it('invites to choose a path, then shows its levels apart from the lessons to know', () => {
    renderAt('/', <CareerPathDashboardCard />);
    expect(screen.getByRole('link', { name: 'Choisis un parcours' }).getAttribute('href')).toBe('/parcours');
    act(() => setCareerPath('data'));
    const data = findCareerPath('data')!;
    const total = keyLessons(data).length;
    expect(screen.getByText(`Leçons à connaître : 0/${total} vues dans les modules`)).toBeInTheDocument();
    expect(screen.getByText('Niveaux du parcours validés : 0/3')).toBeInTheDocument();
    const first = keyLessons(data)[0];
    // A real button to start (Thierry, 20/12/2026: a newcomer did not know where to click).
    const go = screen.getByRole('link', { name: /Continuer mon parcours/ });
    expect(go.getAttribute('href')).toBe(`/app/learn/${first.moduleId}/${first.lessonId}`);
    expect(screen.getByText(/Prochaine leçon à connaître/)).not.toHaveTextContent('en aperçu');
    expect(screen.getByRole('link', { name: /Passer l’épreuve du niveau 1/ }).getAttribute('href')).toBe('/app/epreuve/fondations');
  });

  it('shows level 1 validated only once the server recorded the exam', () => {
    act(() => setCareerPath('data'));
    renderAt('/', <CareerPathDashboardCard />);
    expect(screen.queryByText('validé par l’épreuve')).toBeNull();
    passedExams = new Set(['fondations']);
    act(() => setCareerPath('creatifs-bureautique'));
    expect(screen.getByText('Niveaux du parcours validés : 1/3')).toBeInTheDocument();
    expect(screen.getByText('validé par l’épreuve')).toBeInTheDocument();
    // Level 1 counts for every path; level 2 is the exam of this one.
    expect(screen.getByRole('link', { name: /Passer l’épreuve du niveau 2/ }).getAttribute('href')).toBe('/app/epreuve/creatifs-bureautique-n2');
    act(() => setCareerPath('data'));
    expect(screen.getByRole('link', { name: /Passer l’épreuve du niveau 2/ }).getAttribute('href')).toBe('/app/epreuve/data-n2');
    passedExams = new Set(['fondations', 'data-n2']);
    act(() => setCareerPath('creatifs-bureautique'));
    act(() => setCareerPath('data'));
    expect(screen.getByText('Niveaux du parcours validés : 2/3')).toBeInTheDocument();
  });

  it('never validates a level from the module lessons (Thierry, 19/12/2026)', () => {
    done = new Set(keyLessons(findCareerPath('data')!).map((k) => `${k.moduleId}/${k.lessonId}`));
    act(() => setCareerPath('data'));
    renderAt('/', <CareerPathDashboardCard />);
    expect(screen.getByText(/Tu as vu toutes les leçons à connaître/)).toBeInTheDocument();
    // Every lesson done, and still no level: only an exam validates one.
    expect(screen.getByText('Niveaux du parcours validés : 0/3')).toBeInTheDocument();
    const levels = screen.getByRole('list', { name: '0 niveau(x) du parcours validé(s) sur 3' });
    expect(levels.querySelectorAll('li')).toHaveLength(3);
    expect(levels).toHaveTextContent('Fondations');
    expect(screen.getByText(/Les leçons des modules ne le valident pas/)).toBeInTheDocument();
    // Nothing left to read: the exam is the way forward.
    expect(screen.getByRole('link', { name: /Passer l’épreuve du niveau 1/ })).toBeInTheDocument();
  });

  it('marks the followed path in the list of paths', () => {
    renderAt('/parcours', <CareerPathIndexContent />);
    expect(screen.queryByText('Ton parcours')).toBeNull();
    act(() => setCareerPath('data'));
    const badge = screen.getByText('Ton parcours');
    expect(badge.closest('a')?.getAttribute('href')).toBe('/parcours/data');
  });

  it('prerenders the path page in the "follow" state, without storage', () => {
    act(() => setCareerPath('data'));
    const html = renderToString(
      <MemoryRouter initialEntries={['/parcours/data']}>
        <CareerPathContent path={findCareerPath('data')!} />
      </MemoryRouter>,
    );
    expect(html).toContain('Suivre ce parcours');
    expect(html).not.toContain('Tu suis ce parcours');
  });

  it('follows and stops following from the path page', () => {
    renderAt('/parcours/data', <CareerPathPage />, '/parcours/:pathSlug');
    fireEvent.click(screen.getByRole('button', { name: /Suivre ce parcours/ }));
    expect(localStorage.getItem(CAREER_PATH_KEY)).toBe('data');
    expect(screen.getByText(/Tu suis ce parcours/)).toBeInTheDocument();
    fireEvent.click(screen.getByRole('button', { name: 'Ne plus suivre' }));
    expect(localStorage.getItem(CAREER_PATH_KEY)).toBeNull();
  });
});
