/**
 * THI-340 — the age gate as wired into LoginModal.
 *
 * The rule these tests pin down: **every path that can create an account goes
 * through the screen, and no other path does.** `signInWithOAuth` transparently
 * creates an account for a first-time visitor, so the GitHub/Google buttons are
 * account-creation surfaces even in "Connexion" mode — whereas
 * `signInWithPassword` can only authenticate an account that already exists and
 * is therefore deliberately left ungated.
 */
import { describe, it, expect, beforeEach, vi } from 'vitest';
import { act, render, screen, fireEvent, waitFor } from '@testing-library/react';
import { MemoryRouter } from 'react-router';

const mockSignUp = vi.fn().mockResolvedValue({ error: null });
const mockSignInWithPassword = vi.fn().mockResolvedValue({ error: null });
const mockSignInWithOAuth = vi.fn().mockResolvedValue({ error: null });
const countEmailSignUp = vi.hoisted(() => vi.fn());
vi.mock('../lib/signUpSource', async (original) => ({ ...(await original<object>()), countEmailSignUp }));

vi.mock('../lib/supabase', () => ({
  supabase: {
    auth: {
      signUp: (...args: unknown[]) => mockSignUp(...args),
      signInWithPassword: (...args: unknown[]) => mockSignInWithPassword(...args),
      signInWithOAuth: (...args: unknown[]) => mockSignInWithOAuth(...args),
    },
  },
}));

import { LoginModal } from '../app/components/auth/LoginModal';
import { markAgeBlocked, markAgeVerified } from '../lib/auth/ageGate';
import { setReturnTo } from '../lib/auth/returnToStorage';

/** Comfortably above 13 and below 13, relative to any plausible test clock. */
const ADULT_DOB = '1990-05-20';
const CHILD_DOB = `${new Date().getFullYear() - 8}-05-20`;

function renderModal() {
  return render(
    <MemoryRouter>
      <LoginModal open={true} onClose={vi.fn()} />
    </MemoryRouter>,
  );
}

/** Switch to the account-creation tab, which is where the gate stands. */
function goToSignup() {
  fireEvent.click(screen.getByRole('button', { name: /^créer un compte$/i }));
}

/** `YYYY-MM-DD`, typed in the three boxes. */
function typeBirthDate(dob: string) {
  const [year = '', month = '', day = ''] = dob.split('-');
  fireEvent.change(screen.getByLabelText('Jour'), { target: { value: day } });
  fireEvent.change(screen.getByLabelText('Mois'), { target: { value: month } });
  fireEvent.change(screen.getByLabelText('Année'), { target: { value: year } });
}

function answerGate(dob: string) {
  typeBirthDate(dob);
  fireEvent.click(screen.getByRole('button', { name: /^continuer$/i }));
}

beforeEach(() => {
  localStorage.clear();
  sessionStorage.clear();
  vi.clearAllMocks();
});

describe('signup path', () => {
  it('shows the age screen instead of the signup form', () => {
    renderModal();
    goToSignup();

    expect(screen.getByRole('group', { name: /date de naissance/i })).toBeInTheDocument();
    expect(screen.queryByPlaceholderText(/email/i)).not.toBeInTheDocument();
  });

  it('takes a day and a month typed with one digit, and digits only', async () => {
    renderModal();
    goToSignup();
    answerGate('1990-5-2x');

    await waitFor(() => expect(screen.getByPlaceholderText(/email/i)).toBeInTheDocument());
  });

  it('asks for a date without hinting at the threshold', () => {
    renderModal();
    goToSignup();

    // A "je confirme avoir 13 ans ou plus" control would teach which answer
    // unlocks the form — the screen must stay neutral.
    expect(screen.queryByRole('checkbox')).not.toBeInTheDocument();
    expect(screen.queryByText(/13 ans/i)).not.toBeInTheDocument();
  });

  it('reveals the form once the visitor is old enough', async () => {
    renderModal();
    goToSignup();
    answerGate(ADULT_DOB);

    await waitFor(() => expect(screen.getByPlaceholderText(/email/i)).toBeInTheDocument());
    expect(screen.queryByRole('group', { name: /date de naissance/i })).not.toBeInTheDocument();
  });

  it('carries the declaration into signUp so the server can stamp it', async () => {
    renderModal();
    goToSignup();
    answerGate(ADULT_DOB);

    await waitFor(() => expect(screen.getByPlaceholderText(/email/i)).toBeInTheDocument());
    fireEvent.change(screen.getByPlaceholderText(/email/i), { target: { value: 'user@test.com' } });
    fireEvent.change(screen.getByPlaceholderText(/mot de passe/i), { target: { value: 'girafe nuage tasse velo' } });
    fireEvent.click(screen.getByRole('button', { name: /créer le compte/i }));

    await waitFor(() => expect(mockSignUp).toHaveBeenCalledOnce());
    expect(mockSignUp).toHaveBeenCalledWith(
      expect.objectContaining({ options: { data: { age_confirmed: true } } }),
    );
  });

  it('hands the new account to the counter of sign-ups, and nothing when it is refused', async () => {
    const user = { id: 'u', identities: [] };
    mockSignUp.mockResolvedValueOnce({ data: { user: null }, error: { message: 'nope' } });
    mockSignUp.mockResolvedValueOnce({ data: { user }, error: null });
    renderModal();
    goToSignup();
    answerGate(ADULT_DOB);
    await waitFor(() => expect(screen.getByPlaceholderText(/email/i)).toBeInTheDocument());
    const send = () => {
      fireEvent.change(screen.getByPlaceholderText(/email/i), { target: { value: 'user@test.com' } });
      fireEvent.change(screen.getByPlaceholderText(/mot de passe/i), { target: { value: 'quatre mots au hasard' } });
      fireEvent.click(screen.getByRole('button', { name: /créer le compte/i }));
    };
    send();
    await waitFor(() => expect(screen.getByRole('alert')).toBeInTheDocument());
    expect(countEmailSignUp).not.toHaveBeenCalled();
    send();
    await waitFor(() => expect(countEmailSignUp).toHaveBeenCalledExactlyOnceWith(user));
  });

  it('creates the account with the password it suggested, and suggests none to sign in', async () => {
    renderModal();
    expect(screen.queryByRole('button', { name: /propose-moi/i })).not.toBeInTheDocument();
    goToSignup();
    answerGate(ADULT_DOB);

    fireEvent.change(await screen.findByPlaceholderText(/email/i), { target: { value: 'user@test.com' } });
    fireEvent.click(screen.getByRole('button', { name: /propose-moi/i }));
    const shown = await screen.findByText(/^[a-z]+(-[a-z]+){4}$/);
    fireEvent.click(screen.getByRole('button', { name: /créer le compte/i }));

    await waitFor(() => expect(mockSignUp).toHaveBeenCalledOnce());
    expect(mockSignUp).toHaveBeenCalledWith(expect.objectContaining({ password: shown.textContent }));
  });

  it('starts each form with the eye closed, and tells password managers which password it wants', () => {
    markAgeVerified();
    renderModal();
    const password = () => screen.getByPlaceholderText(/mot de passe/i);
    fireEvent.change(password(), { target: { value: 'mes mots à moi' } });
    fireEvent.click(screen.getByRole('button', { name: 'Voir le mot de passe' }));
    expect(password()).toHaveAttribute('type', 'text');
    expect(password()).toHaveAttribute('autocomplete', 'current-password');
    expect(screen.getByPlaceholderText(/email/i)).toHaveAttribute('autocomplete', 'username');
    goToSignup();
    expect(password()).toHaveAttribute('type', 'password');
    expect(password()).toHaveAttribute('autocomplete', 'new-password');
  });

  it('takes a refused visitor back to the password, with the rule and the reason', () => {
    markAgeVerified();
    renderModal();
    goToSignup();
    const password = screen.getByPlaceholderText(/mot de passe/i);
    fireEvent.change(screen.getByPlaceholderText(/email/i), { target: { value: 'a@example.test' } });
    fireEvent.change(password, { target: { value: 'court' } });
    fireEvent.click(screen.getByRole('button', { name: /^créer le compte$/i }));
    expect(password).toHaveFocus();
    expect(password).toHaveAccessibleDescription(/Au moins 16 caractères.*16 caractères/s);
    expect(mockSignUp).not.toHaveBeenCalled();
  });

  it.each([
    ['sign-in', mockSignInWithPassword, /^se connecter$/i],
    ['sign-up', mockSignUp, /^créer le compte$/i],
  ] as const)('keeps the password closed for the whole %s request', async (form, request, send) => {
    let answer = (_: { error: null }) => {};
    request.mockReturnValueOnce(new Promise((resolve) => { answer = resolve; }));
    markAgeVerified();
    renderModal();
    if (form === 'sign-up') goToSignup();
    const password = screen.getByPlaceholderText(/mot de passe/i);
    fireEvent.change(screen.getByPlaceholderText(/email/i), { target: { value: 'user@test.com' } });
    fireEvent.change(password, { target: { value: 'girafe nuage tasse velo' } });
    fireEvent.click(screen.getByRole('button', { name: 'Voir le mot de passe' }));
    expect(password).toHaveAttribute('type', 'text');
    fireEvent.click(screen.getByRole('button', { name: send }));
    await waitFor(() => expect(request).toHaveBeenCalledOnce());
    // Past the moment when a form refused at once gives the password back.
    await act(() => new Promise((resolve) => setTimeout(resolve, 20)));
    expect(password).toHaveAttribute('type', 'password');
    expect(screen.getByRole('button', { name: 'Voir le mot de passe' })).toBeDisabled();
    await act(async () => answer({ error: null }));
  });

  it('never lets a script send the password in the address', () => {
    renderModal();
    expect(screen.getByPlaceholderText(/mot de passe/i).closest('form')).toHaveAttribute('method', 'post');
  });

  it('keeps the suggested words readable when the address is refused', async () => {
    markAgeVerified();
    renderModal();
    goToSignup();
    fireEvent.click(screen.getByRole('button', { name: 'Propose-moi un mot de passe' }));
    fireEvent.click(screen.getByRole('button', { name: /^créer le compte$/i }));
    expect(screen.getByRole('alert')).toHaveTextContent(/e-mail invalide/i);
    expect(await screen.findByText(/^[a-z]+(-[a-z]+){4}$/)).toBeInTheDocument();
  });

  it('does not carry a suggested password over to sign-in, where nobody could read it', async () => {
    renderModal();
    goToSignup();
    answerGate(ADULT_DOB);
    fireEvent.click(await screen.findByRole('button', { name: /propose-moi/i }));
    expect(screen.getByPlaceholderText(/mot de passe/i)).not.toHaveValue('');
    fireEvent.click(screen.getByRole('button', { name: /^se connecter$/i }));
    expect(screen.getByPlaceholderText(/mot de passe/i)).toHaveValue('');
  });

  it('refuses the account under 13 and never reaches the form', async () => {
    renderModal();
    goToSignup();
    answerGate(CHILD_DOB);

    await waitFor(() => expect(screen.getByRole('button', { name: /continuer sans compte/i })).toBeInTheDocument());
    expect(screen.queryByPlaceholderText(/email/i)).not.toBeInTheDocument();
    expect(mockSignUp).not.toHaveBeenCalled();
  });

  it('never turns an unusable date into a block or a pass', async () => {
    renderModal();
    goToSignup();
    // Empty, in the future, a day that does not exist, a year in two digits.
    for (const unusable of ['', `${new Date().getFullYear() + 3}-01-01`, '1990-02-30', '90-05-20']) {
      answerGate(unusable);

      expect(screen.getByRole('group', { name: /date de naissance/i })).toBeInTheDocument();
      expect(screen.queryByPlaceholderText(/email/i)).not.toBeInTheDocument();
      expect(localStorage.getItem('tl.age.blocked_until')).toBeNull();
      expect(sessionStorage.getItem('tl.age.verified')).toBeNull();
    }
  });
});

describe('closing the modal', () => {
  it('does not let a close-and-reopen slip past the gate', () => {
    const view = render(
      <MemoryRouter>
        <LoginModal open={true} onClose={vi.fn()} />
      </MemoryRouter>,
    );
    goToSignup();
    expect(screen.getByRole('group', { name: /date de naissance/i })).toBeInTheDocument();

    fireEvent.click(screen.getByRole('button', { name: /fermer/i }));
    view.rerender(
      <MemoryRouter>
        <LoginModal open={false} onClose={vi.fn()} />
      </MemoryRouter>,
    );
    view.rerender(
      <MemoryRouter>
        <LoginModal open={true} onClose={vi.fn()} />
      </MemoryRouter>,
    );

    // The modal is kept mounted between openings, so without resetting `mode`
    // on close it would reopen on the signup tab with the gate already
    // dismissed — i.e. the creation form, unguarded.
    expect(screen.queryByPlaceholderText(/email/i)).toBeInTheDocument();
    goToSignup();
    expect(screen.getByRole('group', { name: /date de naissance/i })).toBeInTheDocument();
  });
});

describe('OAuth path — an account-creation surface even in login mode', () => {
  it('gates the GitHub button and does not redirect yet', () => {
    renderModal();
    fireEvent.click(screen.getByRole('button', { name: /continuer avec github/i }));

    expect(screen.getByRole('group', { name: /date de naissance/i })).toBeInTheDocument();
    expect(mockSignInWithOAuth).not.toHaveBeenCalled();
  });

  it('resumes the provider the visitor originally clicked', async () => {
    renderModal();
    fireEvent.click(screen.getByRole('button', { name: /continuer avec google/i }));
    answerGate(ADULT_DOB);

    await waitFor(() => expect(mockSignInWithOAuth).toHaveBeenCalledOnce());
    expect(mockSignInWithOAuth).toHaveBeenCalledWith(
      expect.objectContaining({ provider: 'google' }),
    );
  });

  it('refuses OAuth under 13', async () => {
    renderModal();
    fireEvent.click(screen.getByRole('button', { name: /continuer avec github/i }));
    answerGate(CHILD_DOB);

    await waitFor(() => expect(screen.getByRole('button', { name: /continuer sans compte/i })).toBeInTheDocument());
    expect(mockSignInWithOAuth).not.toHaveBeenCalled();
  });

  it('skips the screen once this tab has answered', async () => {
    markAgeVerified();
    renderModal();
    fireEvent.click(screen.getByRole('button', { name: /continuer avec github/i }));

    await waitFor(() => expect(mockSignInWithOAuth).toHaveBeenCalledOnce());
    expect(screen.queryByRole('group', { name: /date de naissance/i })).not.toBeInTheDocument();
  });

  it('still refuses a device blocked in an earlier tab', async () => {
    markAgeBlocked(`${new Date().getFullYear() + 5}-01-01`);
    renderModal();
    fireEvent.click(screen.getByRole('button', { name: /continuer avec github/i }));

    // Straight to the refusal — a blocked visitor does not get to answer again.
    await waitFor(() => expect(screen.getByRole('button', { name: /continuer sans compte/i })).toBeInTheDocument());
    expect(screen.queryByRole('group', { name: /date de naissance/i })).not.toBeInTheDocument();
    expect(mockSignInWithOAuth).not.toHaveBeenCalled();
  });
});

describe('email login — deliberately ungated', () => {
  it('signs in an existing account without asking for a date of birth', async () => {
    renderModal();

    expect(screen.queryByRole('group', { name: /date de naissance/i })).not.toBeInTheDocument();
    fireEvent.change(screen.getByPlaceholderText(/email/i), { target: { value: 'user@test.com' } });
    fireEvent.change(screen.getByPlaceholderText(/mot de passe/i), { target: { value: 'password123' } });
    fireEvent.click(screen.getByRole('button', { name: /^se connecter$/i }));

    await waitFor(() => expect(mockSignInWithPassword).toHaveBeenCalledOnce());
  });

  it('brings the user back to the page that asked for sign-in (Moodle launch)', async () => {
    setReturnTo('/app/lti');
    const assign = vi.fn();
    vi.stubGlobal('location', { ...window.location, assign });
    try {
      renderModal();
      fireEvent.change(screen.getByPlaceholderText(/email/i), { target: { value: 'user@test.com' } });
      fireEvent.change(screen.getByPlaceholderText(/mot de passe/i), { target: { value: 'password123' } });
      fireEvent.click(screen.getByRole('button', { name: /^se connecter$/i }));
      await waitFor(() => expect(assign).toHaveBeenCalledWith('/app/lti'));
    } finally {
      vi.unstubAllGlobals();
    }
  });

  it('stays available to an adult on a device blocked for someone else', () => {
    markAgeBlocked(`${new Date().getFullYear() + 5}-01-01`);
    renderModal();

    // The block gates account creation, not access to an existing account.
    expect(screen.getByPlaceholderText(/email/i)).toBeInTheDocument();
  });
});

describe('age gate accessibility (ui-auditor H1)', () => {
  it('moves focus to the refusal message when the answer is under the threshold', () => {
    renderModal();
    goToSignup();
    answerGate(CHILD_DOB);
    expect(document.activeElement?.textContent).toMatch(/tu peux apprendre sans compte/i);
  });

  it('announces an unusable date and ties the message to the field', () => {
    renderModal();
    goToSignup();
    const field = screen.getByLabelText('Année');
    // A date in the future is "not usable", not a refusal.
    answerGate('2999-01-01');
    const alert = screen.getByRole('alert');
    expect(alert).toHaveTextContent(/date ne semble pas valide/i);
    expect(field).toHaveAttribute('aria-invalid', 'true');
    expect(field.getAttribute('aria-describedby')).toContain(alert.id);
    expect(field).toHaveFocus();
  });
});