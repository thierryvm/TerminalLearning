import { render, screen } from '@testing-library/react';
import { MemoryRouter } from 'react-router';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { Landing } from '../app/components/Landing';
import { EnvironmentProvider } from '../app/context/EnvironmentContext';
import { GUEST_OWNER, ProgressProvider } from '../app/context/ProgressContext';
import { curriculum } from '../app/data/curriculum';
import { CAREER_PATH_KEY } from '../app/lib/careerPathChoice';
import { FIRST_LESSON_PATH, hasAnyProgress } from '../app/lib/firstLesson';

const auth = vi.hoisted(() => ({ user: null as { id: string } | null }));
vi.mock('../app/context/AuthContext', () => ({
  useAuth: () => ({ user: auth.user, session: null, loading: false, initialized: true, signOut: vi.fn() }),
}));
vi.mock('../app/components/landing/TerminalPreview', () => ({ TerminalPreview: () => null }));
vi.mock('../app/components/auth/UserMenu', () => ({ UserMenu: () => null }));

function startLinks(locale: 'fr' | 'en' = 'fr') {
  render(
    <MemoryRouter>
      <EnvironmentProvider><ProgressProvider><Landing locale={locale} /></ProgressProvider></EnvironmentProvider>
    </MemoryRouter>,
  );
  const names = locale === 'fr' ? ['Commencer', "Commencer l'apprentissage gratuitement"] : ['Start', 'Start learning for free'];
  return names.map((name) => screen.getByRole('link', { name }).getAttribute('href'));
}

describe('where the start buttons of the home page lead', () => {
  beforeEach(() => {
    localStorage.clear();
    auth.user = null;
  });

  it('is the first lesson of the curriculum', () => {
    expect(FIRST_LESSON_PATH).toBe(`/app/learn/${curriculum[0].id}/${curriculum[0].lessons[0].id}`);
  });

  it('a newcomer goes straight to it, in both languages', () => {
    expect(startLinks()).toEqual([FIRST_LESSON_PATH, FIRST_LESSON_PATH]);
    expect(startLinks('en')).toEqual([`/en${FIRST_LESSON_PATH}`, `/en${FIRST_LESSON_PATH}`]);
  });

  it('a learner who already did a lesson finds the dashboard', () => {
    localStorage.setItem('terminal-master-progress-owner', GUEST_OWNER);
    localStorage.setItem('terminal-master-progress', JSON.stringify({ completedLessons: { 'navigation/pwd': true } }));
    expect(startLinks()).toEqual(['/app', '/app']);
  });

  it('so does a learner who chose a career path', () => {
    localStorage.setItem(CAREER_PATH_KEY, 'cybersecurite');
    expect(startLinks()).toEqual(['/app', '/app']);
  });

  it('so does a signed-in learner', () => {
    auth.user = { id: 'u1' };
    expect(startLinks()).toEqual(['/app', '/app']);
  });

  it('so does one whose session is still being read', () => {
    localStorage.setItem('sb-projet-auth-token', '{}');
    expect(startLinks()).toEqual(['/app', '/app']);
  });

  it('lessons archived by a restart still count as progress', () => {
    expect(hasAnyProgress({ completedLessons: {}, archivedLessons: { 'navigation/pwd': true } })).toBe(true);
    expect(hasAnyProgress({ completedLessons: {} })).toBe(false);
  });
});
