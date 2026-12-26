/**
 * Signing in and asking for help in English: the sign-in window, the
 * date-of-birth step, the return from GitHub or Google, the pages that ask to
 * sign in first, and the help form. Same components as in French, other
 * words; and the visitor comes back from the provider in the language of the
 * page they left, without the address allowlist learning anything new.
 */
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { cleanup, fireEvent, render, screen, waitFor } from '@testing-library/react';
import { readFileSync } from 'node:fs';
import { MemoryRouter, Route, Routes, useLocation } from 'react-router';

const signInWithOAuth = vi.hoisted(() => vi.fn(async (_request: { options: { redirectTo: string } }) => ({ error: null })));
const rpc = vi.hoisted(() => vi.fn(async () => ({ data: 'student', error: null })));
vi.mock('../../lib/supabase', () => ({
  supabase: {
    auth: { signInWithOAuth, signInWithPassword: vi.fn(), signUp: vi.fn(async () => ({ error: null })) },
    rpc,
    from: () => ({ update: () => ({ eq: () => ({ is: async () => ({ error: null }) }) }) }),
  },
}));

const auth = vi.hoisted(() => ({ session: null as unknown, user: null as unknown, initialized: true }));
vi.mock('../../app/context/AuthContext', () => ({ useAuth: () => auth }));
const countProviderSignUp = vi.hoisted(() => vi.fn());
vi.mock('@/lib/signUpSource', async (original) => ({ ...(await original<object>()), countProviderSignUp }));
vi.mock('@/lib/hooks/useUserRole', () => ({ useUserRole: () => ({ role: 'student', loading: false }) }));
const submitTicket = vi.hoisted(() => vi.fn());
vi.mock('@/lib/support/submitTicket', async (original) => ({
  ...(await original<typeof import('../../lib/support/submitTicket')>()),
  submitTicket,
}));

import { AgeGateStep } from '../../app/components/auth/AgeGateStep';
import { AuthCallback } from '../../app/components/auth/AuthCallback';
import { SignInReturn } from '../../app/components/auth/SignInReturn';
import { LoginModal } from '../../app/components/auth/LoginModal';
import { RequireAuth } from '../../app/components/auth/RequireAuth';
import { RequireRole } from '../../app/components/auth/RequireRole';
import { SupportTicketModal } from '../../app/components/support/SupportTicketModal';
import { AUTH_COPY } from '../../app/i18n/auth';
import { LocaleProvider, type Locale } from '../../app/i18n/locale';
import { consumeReturnLanguage, peekReturnLanguage, rememberReturnLanguage } from '../../app/i18n/returnLanguage';
import { ERRORS_EN, localizeSupportError, SUPPORT_COPY } from '../../app/i18n/support';
import { markAgeBlocked, markAgeVerified } from '../../lib/auth/ageGate';
import { consumeReturnTo, setReturnTo } from '../../lib/auth/returnToStorage';
import { validateReturnTo } from '../../lib/auth/validateReturnTo';
import { auditPairs, frenchLeftovers, pairsOf, skeleton, wordsOf } from './toolkit';

beforeEach(() => {
  sessionStorage.clear();
  localStorage.clear();
  auth.session = null;
  auth.user = null;
  signInWithOAuth.mockClear();
  rpc.mockClear();
  submitTicket.mockReset();
});
afterEach(cleanup);

function Where() {
  const location = useLocation();
  return <div data-testid="where">{location.pathname + location.search}</div>;
}

function inLocale(locale: Locale, node: React.ReactNode, at = locale === 'en' ? '/en' : '/') {
  return render(
    <MemoryRouter initialEntries={[at]}>
      <LocaleProvider locale={locale}>{node}</LocaleProvider>
      <Where />
    </MemoryRouter>,
  );
}

describe('sign-in and help: every text has its English', () => {
  it('translates the sign-in words faithfully', () => {
    // An address typed as an example differs by design (exemple.com / example.com).
    expect(auditPairs(pairsOf(AUTH_COPY.fr, AUTH_COPY.en))).toEqual([]);
  });

  it('translates the help form faithfully', () => {
    expect(auditPairs(pairsOf(SUPPORT_COPY.fr, SUPPORT_COPY.en), { sameInBoth: ['Bug', 'Suggestion', 'Question'] })).toEqual([]);
  });

  it('leaves every French word as it was before the translation', () => {
    // The French is the original: this file of record changes only on purpose.
    expect({ auth: AUTH_COPY.fr, support: SUPPORT_COPY.fr }).toMatchSnapshot();
  });

  it('has an English text for every message the help service can answer', () => {
    const source = readFileSync('src/lib/support/submitTicket.ts', 'utf-8');
    const messages = [...source.matchAll(/error:\s*(['`])((?:(?!\1).)+)\1/g)].map((m) =>
      m[2].replace('${DESCRIPTION_MIN}', '10').replace('${DESCRIPTION_MAX}', '2000'),
    );
    expect(messages.length).toBeGreaterThanOrEqual(9);
    for (const message of messages) {
      const en = localizeSupportError(message, 'en');
      expect(en, message).not.toBe(message);
      expect(frenchLeftovers(en), message).toEqual([]);
      expect(localizeSupportError(message, 'fr')).toBe(message);
    }
    // Numbers of the French message are carried over as written.
    expect(localizeSupportError('La description doit faire entre 10 et 2000 caractères.', 'en')).toBe(
      'The description must be between 10 and 2000 characters long.',
    );
    // No English rule is left without a French message.
    for (const [french] of ERRORS_EN) expect(messages.some((m) => french.test(m)), String(french)).toBe(true);
    // An unknown message (a new one, or one from the network) is shown as it is.
    expect(localizeSupportError('Failed to fetch', 'en')).toBe('Failed to fetch');
  });
});

describe('sign-in window: the same in both languages', () => {
  const draw = (locale: Locale) => inLocale(locale, <LoginModal open onClose={() => {}} />);

  it('has the same structure and no French word in English, in each of its states', () => {
    const states: ((container: HTMLElement, t: (typeof AUTH_COPY)['fr']) => void)[] = [
      () => {},
      // The creation form, past the date-of-birth step.
      (_c, t) => {
        markAgeVerified();
        fireEvent.click(screen.getByRole('button', { name: t.login.createAccount }));
      },
      // The date-of-birth step.
      (_c, t) => fireEvent.click(screen.getByRole('button', { name: t.login.createAccount })),
      // The refusal.
      (_c, t) => {
        markAgeBlocked('2099-01-01');
        fireEvent.click(screen.getByRole('button', { name: t.login.createAccount }));
      },
      // The forgotten password.
      (_c, t) => fireEvent.click(screen.getByRole('button', { name: t.login.forgotPassword })),
      // A form error.
      (container, t) => {
        fireEvent.change(container.querySelector('input[type=email]')!, { target: { value: 'not-an-email' } });
        fireEvent.submit(container.querySelector('form')!);
        expect(container.textContent).toContain(t.login.invalidEmail);
      },
      (container, t) => {
        fireEvent.change(container.querySelector('input[type=email]')!, { target: { value: 'a@example.test' } });
        fireEvent.submit(container.querySelector('form')!);
        expect(container.textContent).toContain(t.errors.passwordMissing);
      },
      (container, t) => {
        markAgeVerified();
        fireEvent.click(screen.getByRole('button', { name: t.login.createAccount }));
        fireEvent.change(container.querySelector('input[type=email]')!, { target: { value: 'a@example.test' } });
        fireEvent.change(container.querySelector('input[type=password]')!, { target: { value: 'short' } });
        fireEvent.submit(container.querySelector('form')!);
        expect(container.textContent).toContain(t.errors.passwordTooShort);
      },
    ];
    states.forEach((reach, i) => {
      sessionStorage.clear();
      localStorage.clear();
      const fr = draw('fr');
      reach(fr.container, AUTH_COPY.fr);
      const frSkeleton = skeleton(fr.container);
      cleanup();
      sessionStorage.clear();
      localStorage.clear();
      const en = draw('en');
      reach(en.container, AUTH_COPY.en);
      expect(skeleton(en.container) === frSkeleton, `state ${i}: structure differs`).toBe(true);
      expect(frenchLeftovers(wordsOf(en.container)), `state ${i}`).toEqual([]);
      cleanup();
    });
  });

  it('keeps the French window in French', () => {
    const { container } = draw('fr');
    expect(screen.getByRole('heading', { name: 'Connexion' })).toBeInTheDocument();
    expect(container.textContent).toContain('Continuer avec GitHub');
    expect(container.querySelector('input[type=password]')?.getAttribute('placeholder')).toBe('Mot de passe');
  });

  it('remembers the language of the page when leaving for GitHub or Google', async () => {
    markAgeVerified();
    draw('en');
    fireEvent.click(screen.getByRole('button', { name: AUTH_COPY.en.login.continueWith('GitHub') }));
    await waitFor(() => expect(signInWithOAuth).toHaveBeenCalledTimes(1));
    expect(peekReturnLanguage()).toBe('en');
    // The address given to the provider has no language and does not change.
    expect(signInWithOAuth.mock.calls[0][0]).toMatchObject({ options: { redirectTo: `${window.location.origin}/auth/callback` } });
    cleanup();
    // Signing in from a French page afterwards forgets it.
    draw('fr');
    fireEvent.click(screen.getByRole('button', { name: 'Continuer avec Google' }));
    await waitFor(() => expect(signInWithOAuth).toHaveBeenCalledTimes(2));
    expect(peekReturnLanguage()).toBe('fr');
  });
});

describe('date-of-birth step', () => {
  it('leads to the English app and the English privacy page from an English page', () => {
    markAgeBlocked('2099-01-01');
    const onDismiss = vi.fn();
    const { container } = inLocale('en', <AgeGateStep onVerified={() => {}} onDismiss={onDismiss} blockedUntil="2099-01-01" />);
    expect(container.querySelector('a')?.getAttribute('href')).toBe('/en/privacy');
    fireEvent.click(screen.getByRole('button', { name: AUTH_COPY.en.ageGate.continueWithout }));
    expect(onDismiss).toHaveBeenCalled();
    expect(screen.getByTestId('where').textContent).toBe('/en/app');
  });

  it('keeps the French addresses on a French page', () => {
    const { container } = inLocale('fr', <AgeGateStep onVerified={() => {}} onDismiss={() => {}} blockedUntil="2099-01-01" />);
    expect(container.querySelector('a')?.getAttribute('href')).toBe('/privacy');
    fireEvent.click(screen.getByRole('button', { name: 'Continuer sans compte' }));
    expect(screen.getByTestId('where').textContent).toBe('/app');
  });

  it('answers an impossible date in the language of the page', () => {
    const { container } = inLocale('en', <AgeGateStep onVerified={() => {}} onDismiss={() => {}} />);
    fireEvent.change(screen.getByLabelText('Day'), { target: { value: '1' } });
    fireEvent.change(screen.getByLabelText('Month'), { target: { value: '1' } });
    fireEvent.change(screen.getByLabelText('Year'), { target: { value: '2999' } });
    fireEvent.submit(container.querySelector('form')!);
    expect(screen.getByRole('alert').textContent).toBe(AUTH_COPY.en.ageGate.invalidDate);
  });
});

function callback() {
  return render(
    <MemoryRouter initialEntries={['/auth/callback']}>
      <Routes>
        <Route path="/auth/callback" element={<AuthCallback />} />
        <Route path="*" element={<Where />} />
      </Routes>
    </MemoryRouter>,
  );
}
const landed = async () => (await screen.findByTestId('where')).textContent;

describe('return from GitHub or Google', () => {
  beforeEach(() => {
    auth.session = { user: { id: 'user-1' } };
  });

  it('comes back to the English dashboard after signing in from an English page', async () => {
    rememberReturnLanguage('en');
    callback();
    expect(await landed()).toBe('/en/app');
    // Read once: the next sign-in starts from scratch.
    expect(peekReturnLanguage()).toBe('fr');
  });

  it('comes back to the lesson of an Instagram tip and counts the new account, not from an email link', async () => {
    const user = { id: 'user-1' };
    setReturnTo('/app/learn/lecture/grep?from=reels');
    callback();
    expect(await landed()).toBe('/app/learn/lecture/grep?from=reels');
    expect(countProviderSignUp).toHaveBeenCalledExactlyOnceWith(user, '/app/learn/lecture/grep?from=reels');
    cleanup();
    // Elsewhere the mark was only for the count: it leaves the address.
    setReturnTo('/app/profile?from=reels');
    callback();
    expect(await landed()).toBe('/app/profile');
    cleanup();
    countProviderSignUp.mockClear();
    render(<MemoryRouter><SignInReturn linkLanguage="fr" /></MemoryRouter>);
    expect(countProviderSignUp).not.toHaveBeenCalled();
  });

  it('comes back to the French dashboard otherwise, as before', async () => {
    callback();
    expect(await landed()).toBe('/app');
  });

  it('shows its waiting line in the language being returned to', () => {
    auth.session = null;
    (auth as { initialized: boolean }).initialized = false;
    rememberReturnLanguage('en');
    const en = callback();
    expect(en.container.textContent).toBe(AUTH_COPY.en.callback.signingIn);
    cleanup();
    sessionStorage.clear();
    const fr = callback();
    expect(fr.container.textContent).toBe('Connexion en cours…');
    (auth as { initialized: boolean }).initialized = true;
  });

  it('gives a stored destination its English twin when it has one, the same page otherwise', async () => {
    rememberReturnLanguage('en');
    setReturnTo('/app/learn/navigation/pwd');
    callback();
    expect(await landed()).toBe('/en/app/learn/navigation/pwd');
    cleanup();
    // An invitation link keeps its code on the way to the English page.
    rememberReturnLanguage('en');
    setReturnTo('/app/join?code=0a1b2c3d4e5f');
    callback();
    expect(await landed()).toBe('/en/app/join?code=0a1b2c3d4e5f');
    cleanup();
    // A French reader comes back to the link as it was shared.
    setReturnTo('/app/join?code=0a1b2c3d4e5f');
    callback();
    expect(await landed()).toBe('/app/join?code=0a1b2c3d4e5f');
    cleanup();
    // A page that is not translated keeps its only address.
    rememberReturnLanguage('en');
    setReturnTo('/app/teacher/pending');
    callback();
    expect(await landed()).toBe('/app/teacher/pending');
    cleanup();
    // The teacher space has its English twin, the page of one class too.
    rememberReturnLanguage('en');
    setReturnTo('/app/teacher/classes/0a1b2c3d-0000-4000-8000-000000000001');
    callback();
    expect(await landed()).toBe('/en/app/teacher/classes/0a1b2c3d-0000-4000-8000-000000000001');
  });

  it('sends a teacher to the teacher space of the language they signed in from', async () => {
    rpc.mockResolvedValueOnce({ data: 'teacher', error: null });
    rememberReturnLanguage('en');
    callback();
    expect(await landed()).toBe('/en/app/teacher');
    cleanup();
    rpc.mockResolvedValueOnce({ data: 'teacher', error: null });
    callback();
    expect(await landed()).toBe('/app/teacher');
  });

  it('returns to the home page of the language when signing in failed', async () => {
    auth.session = null;
    rememberReturnLanguage('en');
    callback();
    expect(await landed()).toBe('/en');
    cleanup();
    callback();
    expect(await landed()).toBe('/');
  });
});

describe('the language of the return can never choose an address', () => {
  it('reads back nothing but "en"', () => {
    for (const planted of ['https://evil.example', '//evil.example', '/en/../admin', 'EN', 'en ', 'fr', '', 'javascript:alert(1)']) {
      sessionStorage.setItem('auth_return_lang', planted);
      expect(consumeReturnLanguage(), planted).toBe('fr');
      expect(sessionStorage.getItem('auth_return_lang')).toBeNull();
    }
    sessionStorage.setItem('auth_return_lang', 'en');
    expect(consumeReturnLanguage()).toBe('en');
  });

  it('stores only "en", and clears it for French', () => {
    rememberReturnLanguage('en');
    expect(sessionStorage.getItem('auth_return_lang')).toBe('en');
    rememberReturnLanguage('fr');
    expect(sessionStorage.getItem('auth_return_lang')).toBeNull();
  });

  it('leaves the allowlist of return addresses as strict as it was: /en is still refused', () => {
    expect(validateReturnTo('/en/app')).toBe('/app');
    expect(validateReturnTo('/en/app/learn/navigation/pwd')).toBe('/app');
    setReturnTo('/en/app/profile');
    expect(consumeReturnTo()).toBeNull();
  });

  it('cannot be turned into an open redirect by a planted destination', async () => {
    auth.session = { user: { id: 'user-1' } };
    for (const planted of ['https://evil.example/app', '//evil.example/app', '/app/../../evil', '/en/app']) {
      rememberReturnLanguage('en');
      sessionStorage.setItem('auth_return_to', planted);
      callback();
      // The planted value is refused; the role decides, then the language.
      expect(await landed(), planted).toBe('/en/app');
      cleanup();
    }
  });
});

describe('pages that ask to sign in first', () => {
  const guarded = (locale: Locale, node: React.ReactNode, at: string) => inLocale(locale, node, at);

  it('are the same in both languages', () => {
    for (const node of [
      <RequireAuth key="a"><p>inside</p></RequireAuth>,
      <RequireRole key="r" allowed={['super_admin']}><p>inside</p></RequireRole>,
    ]) {
      const fr = skeleton(guarded('fr', node, '/app/profile').container);
      cleanup();
      const en = guarded('en', node, '/en/app/profile');
      expect(skeleton(en.container)).toBe(fr);
      expect(frenchLeftovers(wordsOf(en.container))).toEqual([]);
      cleanup();
    }
    // Signed in without the role: the refusal.
    auth.user = { id: 'user-1' };
    const node = <RequireRole allowed={['super_admin']}><p>inside</p></RequireRole>;
    const fr = skeleton(guarded('fr', node, '/app/admin').container);
    cleanup();
    const en = guarded('en', node, '/en/app/admin');
    expect(skeleton(en.container)).toBe(fr);
    expect(screen.getByRole('heading', { level: 1 }).textContent).toBe(AUTH_COPY.en.guard.restricted);
    expect(screen.getByRole('link').getAttribute('href')).toBe('/en/app');
    expect(frenchLeftovers(wordsOf(en.container))).toEqual([]);
  });

  it('store the French address, remember the language and open the sign-in window of that language', () => {
    for (const Guard of [RequireAuth, (p: { children: React.ReactNode }) => <RequireRole allowed={['teacher']}>{p.children}</RequireRole>]) {
      sessionStorage.clear();
      guarded('en', <Guard><p>inside</p></Guard>, '/en/app/learn/navigation/pwd');
      fireEvent.click(screen.getByRole('button', { name: AUTH_COPY.en.guard.signIn }));
      expect(screen.getByTestId('where').textContent).toBe('/en?login=open');
      expect(peekReturnLanguage()).toBe('en');
      // The allowlist accepts what was stored: the French address.
      expect(consumeReturnTo()).toBe('/app/learn/navigation/pwd');
      cleanup();

      sessionStorage.clear();
      guarded('fr', <Guard><p>inside</p></Guard>, '/app/join?code=0a1b2c3d4e5f');
      fireEvent.click(screen.getByRole('button', { name: 'Se connecter' }));
      expect(screen.getByTestId('where').textContent).toBe('/?login=open');
      expect(peekReturnLanguage()).toBe('fr');
      expect(consumeReturnTo()).toBe('/app/join?code=0a1b2c3d4e5f');
      cleanup();
    }
  });
});

describe('help form', () => {
  const draw = (locale: Locale) => inLocale(locale, <SupportTicketModal userId="user-1" onClose={() => {}} />);
  const describeIt = (container: HTMLElement, text: string) =>
    fireEvent.change(container.querySelector('textarea')!, { target: { value: text } });

  it('is the same form in both languages, empty, refused and sent', async () => {
    const reach: ((container: HTMLElement) => Promise<void>)[] = [
      async () => {},
      async (container) => {
        describeIt(container, 'A description that is long enough to be sent.');
      },
      async (container) => {
        const file = new File(['x'], 'notes.txt', { type: 'text/plain' });
        fireEvent.change(container.querySelector('input[type=file]')!, { target: { files: [file] } });
      },
      async (container) => {
        submitTicket.mockResolvedValueOnce({ error: 'Connectez-vous pour envoyer un signalement.' });
        describeIt(container, 'A description that is long enough to be sent.');
        fireEvent.submit(container.querySelector('form')!);
        await waitFor(() => expect(container.querySelectorAll('[role=alert]').length).toBe(1));
      },
      async (container) => {
        submitTicket.mockResolvedValueOnce({ error: null });
        describeIt(container, 'A description that is long enough to be sent.');
        fireEvent.submit(container.querySelector('form')!);
        await waitFor(() => expect(container.querySelector('[role=status]')).not.toBeNull());
      },
    ];
    for (const [i, step] of reach.entries()) {
      const fr = draw('fr');
      await step(fr.container);
      // Generated ids (useId) differ between two renders: they are not structure.
      const frSkeleton = skeleton(fr.container);
      cleanup();
      const en = draw('en');
      await step(en.container);
      expect(skeleton(en.container) === frSkeleton, `state ${i}: structure differs`).toBe(true);
      expect(frenchLeftovers(wordsOf(en.container)), `state ${i}`).toEqual([]);
      cleanup();
    }
  });

  it('shows the answer of the service in English, and sends the same report', async () => {
    submitTicket.mockResolvedValueOnce({ error: 'Vous avez envoyé beaucoup de signalements en peu de temps. Réessayez dans une heure.' });
    const { container } = draw('en');
    fireEvent.click(screen.getByLabelText(SUPPORT_COPY.en.types.question));
    describeIt(container, 'A description that is long enough to be sent.');
    fireEvent.submit(container.querySelector('form')!);
    expect((await screen.findByRole('alert')).textContent).toBe('You have sent many reports in a short time. Try again in an hour.');
    // What is sent does not depend on the language: the type stays the stored value.
    expect(submitTicket).toHaveBeenCalledWith({
      userId: 'user-1', type: 'question', description: 'A description that is long enough to be sent.', screenshot: null,
    });
  });

  it('keeps the French form in French', () => {
    const { container } = draw('fr');
    expect(screen.getByRole('heading', { name: 'Signaler un problème' })).toBeInTheDocument();
    expect(container.textContent).toContain('Encore 10 caractère(s) minimum.');
    expect(screen.getByLabelText('Capture d’écran (optionnel)')).toBeInTheDocument();
  });
});
