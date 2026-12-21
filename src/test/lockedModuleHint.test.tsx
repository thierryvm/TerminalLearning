/**
 * A beginner at 0 % sees the locked modules in the sidebar. Each one used to
 * carry a long "Termine A & B & C… pour débloquer" line; it now says how many
 * modules come first, keeps the full list in the tooltip, and opens the
 * module's preview page on click (which explains what to finish first).
 */
import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { MemoryRouter, Route, Routes, useLocation } from 'react-router';
import { beforeEach, describe, it, expect, vi } from 'vitest';
import { Sidebar } from '../app/components/Sidebar';
import { EnvironmentProvider } from '../app/context/EnvironmentContext';
import { ProgressProvider } from '../app/context/ProgressContext';
import { LOCKED_MODULE_COPY, modulesBefore } from '../app/i18n/lockedModules';
import { curriculum } from '../app/data/curriculum';

vi.mock('../app/context/AuthContext', () => ({
  useAuth: () => ({ user: null, session: null, loading: false, initialized: true, signOut: vi.fn() }),
}));
vi.mock('@/lib/hooks/useUserRole', () => ({
  useUserRole: () => ({ role: null, loading: false }),
}));

function Where() {
  return <output data-testid="where">{useLocation().pathname}</output>;
}

function renderSidebar() {
  return render(
    <MemoryRouter initialEntries={['/app']}>
      <EnvironmentProvider>
        <ProgressProvider>
          <Sidebar isOpen onClose={() => {}} />
          <Routes>
            <Route path="*" element={<Where />} />
          </Routes>
        </ProgressProvider>
      </EnvironmentProvider>
    </MemoryRouter>,
  );
}

beforeEach(() => localStorage.clear());

describe('locked modules in the sidebar', () => {
  it('no longer lists every prerequisite under a locked module', async () => {
    renderSidebar();
    // The curriculum bundle loads lazily: wait for the locked rows.
    expect((await screen.findAllByText(/^\d+ modules? avant$/)).length).toBeGreaterThan(0);
    expect(screen.queryByText(/pour débloquer/)).toBeNull();
  });

  it('keeps the full list in the tooltip and opens the preview on click', async () => {
    renderSidebar();
    const locked = curriculum.find((m) => (m.prerequisites?.length ?? 0) > 0);
    expect(locked).toBeDefined();
    const row = await screen.findByRole('button', { name: new RegExp(`^${locked!.title}\\s*Niv\\. \\d+\\s*— verrouillé`) });
    expect(row.getAttribute('title')).toMatch(/^À terminer avant : /);
    await userEvent.click(row);
    expect(screen.getByTestId('where').textContent).toBe(`/app/learn/${locked!.id}/${locked!.lessons[0].id}`);
  });
});

describe('modules before a locked module', () => {
  it('counts the whole chain, not only the direct prerequisites', () => {
    // L'IA comme outil dev: one direct prerequisite (GitHub), at the end of the developer track.
    const last = curriculum.find((m) => m.id === 'ia-dev')!;
    expect(last.prerequisites?.length).toBe(1);
    // At 0 %, its single direct prerequisite hides a long chain back to the first module.
    const before = modulesBefore(last.id, curriculum, () => false);
    expect(before.length).toBeGreaterThan(5);
    expect(before[0]).toBe(curriculum[0].title);
  });

  it('leaves out what is already done, in course order', () => {
    const mods = [
      { id: 'a', title: 'A', prerequisites: [] },
      { id: 'b', title: 'B', prerequisites: ['a'] },
      { id: 'c', title: 'C', prerequisites: ['b', 'a'] },
    ];
    expect(modulesBefore('c', mods, () => false)).toEqual(['A', 'B']);
    expect(modulesBefore('c', mods, (id) => id === 'a')).toEqual(['B']);
  });
});

describe('locked module copy', () => {
  it('says the same thing in French and English', () => {
    for (const copy of Object.values(LOCKED_MODULE_COPY)) {
      expect(copy.hint(1)).toMatch(/^1 module /);
      expect(copy.hint(5)).toMatch(/^5 modules /);
      expect(copy.tooltip(['A', 'B'])).toContain('A, B');
      expect(copy.detail(2)).toMatch(/^— .*2 modules/);
    }
    expect(LOCKED_MODULE_COPY.en.hint(5)).toBe('5 modules first');
  });
});
