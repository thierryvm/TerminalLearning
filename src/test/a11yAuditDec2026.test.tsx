/**
 * Accessibility fixes from the Gemini Neon audit (20/12/2026).
 * - terminal output is a polite live log (screen readers hear new lines);
 * - the closed mobile drawer is `invisible` below lg (out of Tab order);
 * - the AI tutor dialog traps the focus while open (aria-modal);
 * - pages rendered inside Layout do not open a second <main>.
 */
import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { render, screen } from '@testing-library/react';
import { MemoryRouter } from 'react-router';
import { describe, expect, it, vi } from 'vitest';
import { TerminalEmulator } from '../app/components/TerminalEmulator';
import { Sidebar } from '../app/components/Sidebar';
import { EnvironmentProvider } from '../app/context/EnvironmentContext';
import { ProgressProvider } from '../app/context/ProgressContext';

vi.mock('../app/context/AuthContext', () => ({
  useAuth: () => ({ user: null, session: null, loading: false, initialized: true, signOut: vi.fn() }),
}));
vi.mock('@/lib/hooks/useUserRole', () => ({
  useUserRole: () => ({ role: null, loading: false }),
}));

function sidebar(isOpen: boolean) {
  const { container } = render(
    <MemoryRouter initialEntries={['/app']}>
      <EnvironmentProvider>
        <ProgressProvider>
          <Sidebar isOpen={isOpen} onClose={() => {}} />
        </ProgressProvider>
      </EnvironmentProvider>
    </MemoryRouter>,
  );
  return container.querySelector('aside')!;
}

describe('a11y fixes (audit 20/12/2026)', () => {
  it('the terminal output is a labelled polite live log', () => {
    render(<TerminalEmulator />);
    const log = screen.getByRole('log', { name: 'Sortie du terminal' });
    expect(log).toHaveAttribute('aria-live', 'polite');
  });

  it('the closed drawer is invisible below lg, the open one visible', () => {
    expect(sidebar(false).className).toContain('max-lg:invisible');
    document.body.innerHTML = '';
    const open = sidebar(true);
    expect(open.className).toContain('visible');
    expect(open.className).not.toContain('max-lg:invisible');
    // Visibility must flip at once on open, or the focus trap cannot focus
    // the first link of a still-hidden drawer (seen in Chromium).
    expect(open.className).not.toContain('visibility');
  });

  it.each(['AiSettings', 'ProfilePage', 'JoinClass', 'InstitutionAdminPanel'])(
    '%s (rendered inside Layout) opens no second <main>',
    (name) => {
      const src = readFileSync(resolve(__dirname, `../app/components/${name}.tsx`), 'utf8');
      expect(src).not.toMatch(/<main\b/);
    },
  );
});
