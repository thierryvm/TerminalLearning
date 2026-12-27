import { render, screen, waitFor, fireEvent } from '@testing-library/react';
import { MemoryRouter } from 'react-router';
import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest';

// ── Mocks ────────────────────────────────────────────────────────────────────

const mockNavigate = vi.fn();
vi.mock('react-router', async () => {
  const actual = await vi.importActual('react-router');
  return { ...actual, useNavigate: () => mockNavigate };
});

// ── UserMenu ──────────────────────────────────────────────────────────────────

const mockSignOut = vi.fn();

vi.mock('../app/context/AuthContext', () => ({
  useAuth: () => ({
    user: { email: 'test@example.com', user_metadata: {} },
    session: {},
    loading: false,
    initialized: true,
    signOut: mockSignOut,
  }),
}));

import { UserMenu } from '../app/components/auth/UserMenu';

function renderCard() {
  return render(
    <MemoryRouter>
      <UserMenu syncStatus="local" />
    </MemoryRouter>,
  );
}

function renderCompact() {
  return render(
    <MemoryRouter>
      <UserMenu syncStatus="synced" variant="compact" />
    </MemoryRouter>,
  );
}

// ── Card variant (sidebar) — THI-341 : maintenant un menu avatar (dropdown ↑) ──

describe('UserMenu card variant (sidebar menu)', () => {
  beforeEach(() => {
    mockSignOut.mockResolvedValue(undefined);
    mockNavigate.mockClear();
    mockSignOut.mockClear();
  });

  it('shows display name + sync label in the trigger (dropdown closed)', () => {
    renderCard();
    expect(screen.getByText('test')).toBeInTheDocument(); // displayName from email
    expect(screen.getByText('Local')).toBeInTheDocument(); // sync status
  });

  it('does not show sign-out before the dropdown is opened', () => {
    renderCard();
    expect(screen.queryByText(/se déconnecter/i)).not.toBeInTheDocument();
  });

  it('opens the dropdown and shows sign-out on trigger click', () => {
    renderCard();
    fireEvent.click(screen.getByRole('button', { name: /compte de test/i }));
    expect(screen.getByText(/se déconnecter/i)).toBeInTheDocument();
  });

  it('renders role-gated secondaryItems (link + action) in the dropdown', () => {
    const onAction = vi.fn();
    render(
      <MemoryRouter>
        <UserMenu
          syncStatus="local"
          secondaryItems={[
            { label: 'Administration', to: '/app/admin', icon: <span /> },
            { label: 'Aide & feedback', onClick: onAction, icon: <span /> },
          ]}
        />
      </MemoryRouter>,
    );
    fireEvent.click(screen.getByRole('button', { name: /compte de test/i }));
    expect(screen.getByRole('menuitem', { name: /administration/i })).toBeInTheDocument();
    fireEvent.click(screen.getByRole('menuitem', { name: /aide & feedback/i }));
    expect(onAction).toHaveBeenCalledOnce();
  });

  it('calls signOut and navigates to "/" from the dropdown', async () => {
    renderCard();
    fireEvent.click(screen.getByRole('button', { name: /compte de test/i }));
    fireEvent.click(screen.getByText(/se déconnecter/i));
    await waitFor(() => expect(mockSignOut).toHaveBeenCalledOnce());
    await waitFor(() => expect(mockNavigate).toHaveBeenCalledWith('/', { replace: true }));
  });

  it('closes the dropdown on sign-out click (item unmounts) and calls signOut', async () => {
    mockSignOut.mockReturnValue(new Promise(() => {})); // never resolves
    renderCard();
    fireEvent.click(screen.getByRole('button', { name: /compte de test/i }));
    expect(screen.getByText(/se déconnecter/i)).toBeInTheDocument();
    fireEvent.click(screen.getByText(/se déconnecter/i));
    // handleSignOut sets open=false first → the dropdown (and its items) unmount.
    await waitFor(() => expect(screen.queryByText(/se déconnecter/i)).not.toBeInTheDocument());
    expect(mockSignOut).toHaveBeenCalledOnce();
  });
});

// ── Sign-out with an unencrypted AI key on the device ────────────────────────

describe('UserMenu sign-out with an unencrypted AI key', () => {
  beforeEach(() => {
    mockSignOut.mockResolvedValue(undefined);
    mockSignOut.mockClear();
    localStorage.setItem('ai_key_openrouter', 'sk-or-v1-FAKE_TEST_KEY_DO_NOT_USE');
  });
  afterEach(() => localStorage.clear());

  const askSignOut = () => {
    renderCard();
    fireEvent.click(screen.getByRole('button', { name: /compte de test/i }));
    fireEvent.click(screen.getByRole('menuitem', { name: /^se déconnecter$/i }));
  };

  it('warns first, with the focus on the way back', () => {
    askSignOut();
    expect(screen.getByText(/efface de cet appareil les clés/i)).toBeInTheDocument();
    expect(screen.getByRole('menuitem', { name: /annuler/i })).toHaveFocus();
    expect(mockSignOut).not.toHaveBeenCalled();
  });

  it('keeps the session when the learner cancels', () => {
    askSignOut();
    fireEvent.click(screen.getByRole('menuitem', { name: /annuler/i }));
    expect(screen.queryByText(/efface de cet appareil les clés/i)).not.toBeInTheDocument();
    expect(mockSignOut).not.toHaveBeenCalled();
    expect(localStorage.getItem('ai_key_openrouter')).not.toBeNull();
    expect(screen.getByRole('menuitem', { name: /^se déconnecter$/i })).toHaveFocus();
  });

  it('ignores the second click of a double-click', () => {
    askSignOut();
    fireEvent.click(screen.getByRole('menuitem', { name: /effacer et se déconnecter/i }), { detail: 2 });
    expect(mockSignOut).not.toHaveBeenCalled();
  });

  it('starts from the plain button again after Escape', () => {
    askSignOut();
    fireEvent.keyDown(document, { key: 'Escape' });
    fireEvent.click(screen.getByRole('button', { name: /compte de test/i }));
    expect(screen.getByRole('menuitem', { name: /^se déconnecter$/i })).toBeInTheDocument();
    expect(screen.queryByText(/efface de cet appareil les clés/i)).not.toBeInTheDocument();
  });

  it('gives no re-paste advice for a key of a withdrawn provider', () => {
    localStorage.clear();
    localStorage.setItem('ai_key_openai', 'sk-FAKE_TEST_KEY_DO_NOT_USE');
    askSignOut();
    expect(screen.getByText(/efface de cet appareil les clés/i)).toBeInTheDocument();
    expect(screen.queryByText(/colle-la de nouveau/i)).not.toBeInTheDocument();
  });

  it('signs out once the erasure is confirmed', async () => {
    askSignOut();
    fireEvent.click(screen.getByRole('menuitem', { name: /effacer et se déconnecter/i }));
    await waitFor(() => expect(mockSignOut).toHaveBeenCalledOnce());
  });
});

// ── Compact variant (landing header) ─────────────────────────────────────────

describe('UserMenu compact variant (landing header)', () => {
  beforeEach(() => {
    mockSignOut.mockResolvedValue(undefined);
    mockNavigate.mockClear();
    mockSignOut.mockClear();
  });

  it('renders avatar trigger button', () => {
    renderCompact();
    expect(screen.getByRole('button')).toBeInTheDocument();
  });

  it('does not show sign-out before the dropdown is opened', () => {
    renderCompact();
    expect(screen.queryByText(/se déconnecter/i)).not.toBeInTheDocument();
  });

  it('opens dropdown and shows sign-out on trigger click', () => {
    renderCompact();
    fireEvent.click(screen.getByRole('button'));
    expect(screen.getByText(/se déconnecter/i)).toBeInTheDocument();
  });

  it('shows user email in open dropdown', () => {
    renderCompact();
    fireEvent.click(screen.getByRole('button'));
    expect(screen.getAllByText('test@example.com').length).toBeGreaterThanOrEqual(1);
  });

  it('calls signOut and navigates to "/" from dropdown', async () => {
    renderCompact();
    fireEvent.click(screen.getByRole('button'));
    fireEvent.click(screen.getByText(/se déconnecter/i));
    await waitFor(() => expect(mockSignOut).toHaveBeenCalledOnce());
    await waitFor(() => expect(mockNavigate).toHaveBeenCalledWith('/', { replace: true }));
  });

  it('closes dropdown synchronously on sign-out click', async () => {
    mockSignOut.mockReturnValue(new Promise(() => {})); // never resolves
    renderCompact();
    fireEvent.click(screen.getByRole('button'));
    expect(screen.getByText(/se déconnecter/i)).toBeInTheDocument();
    fireEvent.click(screen.getByText(/se déconnecter/i));
    await waitFor(() => expect(screen.queryByText(/se déconnecter/i)).not.toBeInTheDocument());
  });
});

// ── LoginModal — input validation ────────────────────────────────────────────
// supabase must be non-null so the form runs past the early-return guard
// and reaches the Zod validation layer.

vi.mock('../lib/supabase', () => ({
  supabase: {
    auth: {
      signInWithPassword: vi.fn().mockResolvedValue({ error: null }),
      signUp: vi.fn().mockResolvedValue({ error: null }),
    },
  },
}));

import { LoginModal } from '../app/components/auth/LoginModal';

function renderLoginModal() {
  return render(
    <MemoryRouter>
      <LoginModal open={true} onClose={vi.fn()} />
    </MemoryRouter>,
  );
}

describe('LoginModal — validation', () => {
  it('rejects an invalid email', async () => {
    renderLoginModal();
    fireEvent.change(screen.getByPlaceholderText(/email/i), { target: { value: 'notanemail' } });
    fireEvent.change(screen.getByPlaceholderText(/mot de passe/i), { target: { value: 'password123' } });
    fireEvent.submit(screen.getByRole('button', { name: /se connecter/i }));
    await waitFor(() => expect(screen.getByText(/e-mail invalide/i)).toBeInTheDocument());
  });

  it('asks for the password when it is missing', async () => {
    renderLoginModal();
    fireEvent.change(screen.getByPlaceholderText(/email/i), { target: { value: 'user@test.com' } });
    fireEvent.change(screen.getByPlaceholderText(/mot de passe/i), { target: { value: '' } });
    fireEvent.submit(screen.getByRole('button', { name: /se connecter/i }));
    await waitFor(() => expect(screen.getByText(/écris ton mot de passe/i)).toBeInTheDocument());
  });

  it('does not submit when supabase is null (no-op guard)', async () => {
    renderLoginModal();
    fireEvent.change(screen.getByPlaceholderText(/email/i), { target: { value: 'user@test.com' } });
    fireEvent.change(screen.getByPlaceholderText(/mot de passe/i), { target: { value: 'validpass' } });
    // With supabase: null, submit silently does nothing — no error thrown
    fireEvent.submit(screen.getByRole('button', { name: /se connecter/i }));
    await waitFor(() => expect(screen.queryByText(/erreur/i)).not.toBeInTheDocument());
  });

  it('closes with its button', () => {
    const onClose = vi.fn();
    render(<MemoryRouter><LoginModal open={true} onClose={onClose} /></MemoryRouter>);
    fireEvent.click(screen.getByRole('button', { name: /fermer/i }));
    expect(onClose).toHaveBeenCalledOnce();
  });

  it('closes on a press outside, not on a selection that ends outside', () => {
    const onClose = vi.fn();
    render(<MemoryRouter><LoginModal open={true} onClose={onClose} /></MemoryRouter>);
    const outside = screen.getByRole('dialog').parentElement!;

    fireEvent.pointerDown(screen.getByPlaceholderText(/mot de passe/i));
    fireEvent.click(outside);
    expect(onClose).not.toHaveBeenCalled();

    fireEvent.pointerDown(outside);
    fireEvent.click(outside);
    expect(onClose).toHaveBeenCalledOnce();
  });
});
