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
vi.mock('../app/components/NotFound', () => ({ NotFound: () => <p>introuvable</p> }));

const admin = findCareerPath('admin-systeme-devops')!;

beforeEach(() => {
  localStorage.removeItem(CAREER_PATH_KEY);
  act(() => setCareerPath(null));
  done = new Set();
  unlocked = new Set(['navigation']);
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
    const fromReseau = nextKeyLesson(admin, () => false, { moduleId: 'reseau', lessonId: 'curl' });
    expect(fromReseau).toEqual({ moduleId: 'reseau', lessonId: 'ping', step: 8 });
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
    expect(note).toHaveTextContent('étape 8/8, leçon clé');
    expect(note).toHaveTextContent('Tester une connexion et travailler à distance en SSH.');
    const scp = getLessonById('reseau', 'scp')!;
    const next = screen.getByRole('link', { name: new RegExp(`Prochaine leçon clé : ${scp.title}`) });
    expect(next.getAttribute('href')).toBe('/app/learn/reseau/scp');
    expect(next).toHaveTextContent('en aperçu, module pas encore débloqué');
    expect(screen.getByRole('link', { name: /Parcours Administration/ }).getAttribute('href')).toBe('/parcours/admin-systeme-devops');
  });
});

describe('on the dashboard and the path page', () => {
  it('invites to choose a path, then shows its key lessons done and the next one', () => {
    renderAt('/', <CareerPathDashboardCard />);
    expect(screen.getByRole('link', { name: 'Choisis un parcours' }).getAttribute('href')).toBe('/parcours');
    act(() => setCareerPath('data'));
    const data = findCareerPath('data')!;
    const total = keyLessons(data).length;
    expect(screen.getByText(`Tronc commun : 0/${total} leçons clés terminées`)).toBeInTheDocument();
    expect(screen.getByText(/Niveaux métier validés : 0\/3/)).toBeInTheDocument();
    const first = keyLessons(data)[0];
    const link = screen.getByRole('link', { name: /Prochaine leçon clé/ });
    expect(link.getAttribute('href')).toBe(`/app/learn/${first.moduleId}/${first.lessonId}`);
    expect(link).not.toHaveTextContent('en aperçu');
  });

  it('says when every key lesson is done', () => {
    done = new Set(keyLessons(findCareerPath('data')!).map((k) => `${k.moduleId}/${k.lessonId}`));
    act(() => setCareerPath('data'));
    renderAt('/', <CareerPathDashboardCard />);
    expect(screen.getByText(/Tronc commun terminé pour ce parcours/)).toBeInTheDocument();
    // The job levels start blank: finishing lessons validates no level.
    expect(screen.getByText(/Niveaux métier validés : 0\/3/)).toBeInTheDocument();
  });

  it('fills the progress bar with a visible colour (bug of 14 December: a dark bar at 21/21)', () => {
    done = new Set(keyLessons(findCareerPath('data')!).map((k) => `${k.moduleId}/${k.lessonId}`));
    act(() => setCareerPath('data'));
    const { container } = renderAt('/', <CareerPathDashboardCard />);
    const bar = container.querySelector('[data-slot="progress-indicator"]') as HTMLElement;
    expect(bar.className).toContain('emerald');
    // -0% and 0% are the same offset; jsdom 31 serialises it as 0%.
    expect(bar.style.transform).toMatch(/^translateX\(-?0%\)$/);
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
