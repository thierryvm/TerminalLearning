/**
 * Sidebar footer of /app: the environment switcher, the account card and the
 * way back to the home page, nothing else. The prompt preview line that used
 * to sit under the switcher ("machine ~ %") is gone, and "Mon institution" is
 * reachable from the account menu for the roles allowed on /app/institution.
 */
import { render, screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { MemoryRouter } from 'react-router';
import { beforeEach, describe, it, expect, vi } from 'vitest';
import { Sidebar } from '../app/components/Sidebar';
import { EnvironmentProvider, ENV_META } from '../app/context/EnvironmentContext';
import { ProgressProvider } from '../app/context/ProgressContext';

type Role = 'super_admin' | 'institution_admin' | 'teacher' | 'pending_teacher' | 'student' | null;
const state: { role: Role; signedIn: boolean } = { role: null, signedIn: false };

vi.mock('../app/context/AuthContext', () => ({
  useAuth: () => ({
    user: state.signedIn ? { id: 'user-1', email: 'eleve@example.test', user_metadata: { full_name: 'Camille' } } : null,
    session: null,
    loading: false,
    initialized: true,
    signOut: vi.fn(),
  }),
}));

vi.mock('@/lib/hooks/useUserRole', () => ({
  useUserRole: () => ({ role: state.role, loading: false }),
}));

function renderSidebar(onClose: () => void = () => {}) {
  return render(
    <MemoryRouter initialEntries={['/app']}>
      <EnvironmentProvider>
        <ProgressProvider>
          <Sidebar isOpen onClose={onClose} />
        </ProgressProvider>
      </EnvironmentProvider>
    </MemoryRouter>,
  );
}

async function openAccountMenu() {
  await userEvent.click(screen.getByRole('button', { name: /^Compte de /, expanded: false }));
  return screen.getByRole('menu');
}

beforeEach(() => {
  state.role = null;
  state.signedIn = false;
  localStorage.clear();
});

describe('Sidebar footer', () => {
  it('shows the three environments, each with a drawn icon', () => {
    renderSidebar();
    for (const label of ['Linux', 'macOS', 'Windows']) {
      const pill = screen.getByRole('button', { name: label });
      // An svg, not a font glyph: the Apple logo character only exists in Apple's fonts.
      expect(pill.querySelector('svg')).not.toBeNull();
      expect(pill.textContent).toBe(label);
    }
  });

  it('no longer shows a prompt preview under the switcher, whatever the environment', async () => {
    renderSidebar();
    for (const label of ['Linux', 'macOS', 'Windows']) {
      await userEvent.click(screen.getByRole('button', { name: label }));
      for (const meta of Object.values(ENV_META)) {
        expect(screen.queryByText(meta.promptPreview)).not.toBeInTheDocument();
      }
    }
  });

  it('keeps the way back to the home page', () => {
    renderSidebar();
    expect(screen.getByRole('link', { name: "Retour à l'accueil" })).toHaveAttribute('href', '/');
  });
});

describe('Account menu: access to the institution page', () => {
  it.each(['institution_admin', 'super_admin'] as const)('offers "Mon institution" to a %s', async (role) => {
    state.signedIn = true;
    state.role = role;
    renderSidebar();
    const menu = await openAccountMenu();
    expect(within(menu).getByRole('menuitem', { name: 'Mon institution' })).toHaveAttribute('href', '/app/institution');
  });

  it.each(['teacher', 'pending_teacher', 'student'] as const)('does not offer it to a %s', async (role) => {
    state.signedIn = true;
    state.role = role;
    renderSidebar();
    const menu = await openAccountMenu();
    expect(within(menu).queryByRole('menuitem', { name: 'Mon institution' })).not.toBeInTheDocument();
  });
});

describe('On a phone, choosing a page closes the drawer', () => {
  it.each(['Mes signalements', 'Mon profil', 'Paramètres IA'])('« %s » does not stay hidden behind the menu', async (name) => {
    state.signedIn = true;
    const onClose = vi.fn();
    renderSidebar(onClose);
    await userEvent.click(within(await openAccountMenu()).getByRole('menuitem', { name }));
    expect(onClose).toHaveBeenCalledOnce();
  });

  it('nor do the AI settings of a guest', async () => {
    const onClose = vi.fn();
    renderSidebar(onClose);
    await userEvent.click(screen.getByRole('link', { name: 'Paramètres IA' }));
    expect(onClose).toHaveBeenCalledOnce();
  });
});
