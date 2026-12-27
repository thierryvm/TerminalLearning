/**
 * Our emails, from the request to the account opened with the right password.
 * The sign-in service is played by `fetch`; the client is the real SDK.
 */
import { act, cleanup, fireEvent, render, screen, waitFor, within } from '@testing-library/react';
import { createMemoryRouter, RouterProvider } from 'react-router';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { AUTH_COPY } from '@/app/i18n/auth';

const T = AUTH_COPY.fr;
const GOOD = 'une-phrase-longue-42';
type Call = { url: URL; method: string; body: Record<string, unknown> };
const calls: Call[] = [];
/** Answers that differ from the usual success, by path. */
let answers: Record<string, () => Response | Promise<Response>> = {};
let providers = ['email'];

/** The service names its version; without it the SDK does not read `code`. */
const json = (body: unknown, status = 200) =>
  new Response(JSON.stringify(body), { status, headers: { 'x-supabase-api-version': '2024-01-01' } });
const user = (id = 'user-1') => ({
  id,
  aud: 'authenticated',
  email: id === 'user-1' ? 'camille@example.test' : 'noa@example.test',
  app_metadata: { providers },
  user_metadata: {},
  identities: providers.map((provider) => ({ provider })),
});
const b64 = (value: unknown) => btoa(JSON.stringify(value)).replace(/=+$/, '');
const session = (id = 'user-1') => {
  const exp = Math.floor(Date.now() / 1000) + 3600;
  const access_token = `${b64({ alg: 'HS256', typ: 'JWT' })}.${b64({ sub: id, exp })}.c2ln`;
  return { access_token, refresh_token: 'r', token_type: 'bearer', expires_in: 3600, expires_at: exp, user: user(id) };
};

const sent = (path: string) => calls.filter((call) => call.url.pathname.endsWith(path));
/** The SDK puts the kind of request next to the verifier it keeps in this browser. */
const keepVerifier = () => localStorage.setItem('sb-localhost-auth-token-code-verifier', JSON.stringify('verifier'));

beforeEach(() => {
  vi.resetModules();
  vi.stubEnv('VITE_SUPABASE_URL', 'http://localhost:54321');
  vi.stubEnv('VITE_SUPABASE_ANON_KEY', 'local-stub');
  localStorage.clear();
  sessionStorage.clear();
  localStorage.setItem('auth_recovery_lang', 'fr');
  calls.length = 0;
  answers = {};
  providers = ['email'];
  vi.stubGlobal('fetch', vi.fn(async (input: RequestInfo | URL, init?: RequestInit) => {
    const url = new URL(String(input));
    calls.push({ url, method: init?.method ?? 'GET', body: init?.body ? JSON.parse(String(init.body)) : {} });
    const special = Object.keys(answers).find((path) => url.pathname.endsWith(path));
    if (special) return answers[special]();
    if (/\/(token|verify)$/.test(url.pathname)) return json(session());
    if (url.pathname.endsWith('/user')) return json(user());
    if (url.pathname.endsWith('/logout')) return new Response(null, { status: 204 });
    if (url.pathname.endsWith('/get_my_role')) return json('student');
    return json({});
  }));
});

afterEach(() => {
  cleanup();
  vi.unstubAllEnvs();
  vi.unstubAllGlobals();
  vi.restoreAllMocks();
  window.history.replaceState(null, '', '/');
});

/** Loads the page as the browser does: the SDK reads the address on its own. */
async function open(address: string) {
  window.history.replaceState(null, '', address);
  const { AuthProvider } = await import('@/app/context/AuthContext');
  const { AuthCallback } = await import('@/app/components/auth/AuthCallback');
  const { HelmetProvider } = await import('react-helmet-async');
  const router = createMemoryRouter(
    [
      { path: '/auth/callback', element: <AuthCallback /> },
      { path: '*', element: <p>ailleurs</p> },
    ],
    { initialEntries: ['/auth/callback'] },
  );
  render(
    <HelmetProvider>
      <AuthProvider>
        <RouterProvider router={router} />
      </AuthProvider>
    </HelmetProvider>,
  );
  return () => router.state.location.pathname;
}

const TOKEN = 'pkce_0123456789abcdef0123456789abcdef';
type Kind = 'signup' | 'recovery';
const link = (kind: Kind) => `/auth/callback#${kind}=${TOKEN}`;

async function type(kind: Kind, password = GOOD) {
  fireEvent.change(await screen.findByLabelText(T.password[kind].label), { target: { value: password } });
  fireEvent.click(screen.getByRole('button', { name: T.password[kind].button }));
}
const changes = () => sent('/user').filter((call) => call.method === 'PUT');
const scopes = () => sent('/logout').map((call) => call.url.searchParams.get('scope'));

describe('the link of our emails', () => {
  it.each([
    ['signup', 'email'],
    ['recovery', 'recovery'],
  ] as const)('uses nothing before a password is typed, and hides the token at once (%s)', async (kind, asked) => {
    await open(link(kind));
    expect(window.location.href).not.toContain(TOKEN);
    expect(await screen.findByRole('heading', { name: T.password[kind].title })).toHaveFocus();
    await type(kind, 'court');
    expect(screen.getByRole('alert')).toHaveTextContent(T.errors.passwordTooShort);
    const field = screen.getByLabelText(T.password[kind].label);
    expect(field).toHaveFocus();
    expect(field).toHaveAccessibleDescription(`${T.password.rule} ${T.errors.passwordTooShort}`);
    // 40 letters, 80 bytes: the limit is counted in bytes.
    await type(kind, 'é'.repeat(40));
    expect(screen.getByRole('alert')).toHaveTextContent(T.errors.passwordTooLong);
    expect(calls.filter((call) => call.method !== 'GET')).toEqual([]);

    await type(kind);
    expect(await screen.findByRole('heading', { name: T.password[kind].savedTitle })).toHaveFocus();
    expect(sent('/verify').map((call) => call.body)).toEqual([expect.objectContaining({ type: asked, token_hash: TOKEN })]);
    expect(changes().map((call) => call.body)).toEqual([expect.objectContaining({ password: GOOD })]);
    expect(scopes()).toEqual(['others']);
    expect(screen.getByText('camille@example.test')).toBeInTheDocument();
  });

  it('saves the password it suggested, drawn without a request', async () => {
    await open(link('recovery'));
    fireEvent.click(await screen.findByRole('button', { name: T.suggest.ask }));
    const shown = (await screen.findByText(/^[a-z]+(-[a-z]+){4}$/)).textContent;
    expect(calls.filter((call) => call.method !== 'GET')).toEqual([]);
    fireEvent.click(screen.getByRole('button', { name: T.password.recovery.button }));
    await screen.findByRole('heading', { name: T.password.recovery.savedTitle });
    expect(changes().map((call) => call.body)).toEqual([expect.objectContaining({ password: shown })]);
  });

  it('keeps the password closed for the whole request', async () => {
    await open(link('recovery'));
    let answer = () => {};
    answers['/user'] = () => new Promise((resolve) => { answer = () => resolve(json(user())); });
    fireEvent.click(await screen.findByRole('button', { name: T.suggest.ask }));
    const field = screen.getByLabelText(T.password.recovery.label);
    expect(field.closest('form')).toHaveAttribute('method', 'post');
    expect(field).toHaveAttribute('type', 'text');
    fireEvent.click(screen.getByRole('button', { name: T.password.recovery.button }));
    await waitFor(() => expect(changes()).toHaveLength(1));
    // Past the moment when a form refused at once gives the password back.
    await act(() => new Promise((resolve) => setTimeout(resolve, 20)));
    expect(field).toHaveAttribute('type', 'password');
    expect(screen.getByRole('button', { name: T.password.show })).toBeDisabled();
    answer();
    await screen.findByRole('heading', { name: T.password.recovery.savedTitle });
  });

  it('refuses the address of the account, known once the link has served, without using the link again', async () => {
    await open(link('recovery'));
    await type('recovery', 'camille@example.test');
    expect(await screen.findByRole('alert')).toHaveTextContent(T.errors.weakPassword);
    expect(changes()).toEqual([]);
    await type('recovery');
    await screen.findByRole('heading', { name: T.password.recovery.savedTitle });
    expect(sent('/verify')).toHaveLength(1);
  });

  it('asks for the password even in the browser where the account was created, then goes back to the class', async () => {
    localStorage.setItem('auth_recovery_to', `${Date.now()} /app/join?code=0a1b2c3d4e5f`);
    const where = await open(link('signup'));
    await type('signup');
    fireEvent.click(await screen.findByRole('button', { name: T.password.continue }));
    await waitFor(() => expect(where()).toBe('/app/join'));
    expect(localStorage.getItem('auth_recovery_to')).toBeNull();
  });

  it('accepts the password the account already has, and still closes the other sessions', async () => {
    await open(link('signup'));
    answers['/user'] = () => json({ code: 'same_password', message: 'x' }, 422);
    await type('signup');
    expect(await screen.findByRole('heading', { name: T.password.signup.savedTitle })).toHaveFocus();
    expect(scopes()).toEqual(['others']);
  });

  it('keeps the account open after a refused password, without using the link twice', async () => {
    await open(link('recovery'));
    answers['/user'] = () => json({ code: 'weak_password', message: 'x' }, 422);
    await type('recovery');
    await waitFor(() => expect(screen.getByRole('alert')).toHaveTextContent(T.errors.weakPassword));
    delete answers['/user'];
    await type('recovery', `${GOOD}-bis`);
    expect(await screen.findByRole('heading', { name: T.password.recovery.savedTitle })).toHaveFocus();
    expect(sent('/verify')).toHaveLength(1);
  });

  it('keeps a link that could not be tried, and says when it has served', async () => {
    vi.spyOn(console, 'error').mockImplementation(() => {});
    answers['/verify'] = () => { throw new TypeError('Failed to fetch'); };
    await open(link('recovery'));
    await type('recovery');
    await waitFor(() => expect(screen.getByRole('alert')).toHaveTextContent(T.errors.offline));
    answers['/verify'] = () => json({ code: 'otp_expired', message: 'x' }, 403);
    await type('recovery');
    expect(await screen.findByRole('heading', { name: T.failedLink.title })).toHaveFocus();
  });

  it('asks again when the page is reloaded before the password is saved', async () => {
    await open(link('signup'));
    answers['/user'] = () => json({ code: 'weak_password', message: 'x' }, 422);
    await type('signup');
    await screen.findByRole('alert');
    delete answers['/user'];
    const reload = async () => {
      cleanup();
      vi.resetModules();
      return open('/auth/callback');
    };
    await reload();
    await type('recovery');
    await screen.findByRole('heading', { name: T.password.recovery.savedTitle });
    expect(sent('/verify')).toHaveLength(1);
    const where = await reload();
    await waitFor(() => expect(where()).toBe('/app'));
  });

  it("still asks after the service's own link, which opens the account by itself", async () => {
    localStorage.setItem('sb-localhost-auth-token-code-verifier', JSON.stringify('verifier/recovery'));
    await open('/auth/callback?code=abc');
    await type('recovery');
    expect(await screen.findByRole('heading', { name: T.password.recovery.savedTitle })).toHaveFocus();
  });

  it('does not pass off a session that ended as a saved password', async () => {
    await open(link('signup'));
    answers['/user'] = () => json({ code: 'session_not_found', message: 'x' }, 403);
    await type('signup');
    expect(await screen.findByRole('heading', { name: T.failedLink.title })).toHaveFocus();
  });

  it.each([
    ['too old', `${Date.now() - 2 * 3_600_000} /app/join?code=0a1b2c3d4e5f`],
    ['without a date', '/app/join?code=0a1b2c3d4e5f'],
  ])('leaves aside the page of someone who used this computer before (%s)', async (_case, stored) => {
    localStorage.setItem('auth_recovery_to', stored);
    const where = await open(link('signup'));
    await type('signup');
    fireEvent.click(await screen.findByRole('button', { name: T.password.continue }));
    await waitFor(() => expect(where()).toBe('/app'));
  });

  it('does not claim that the other devices are signed out when that failed', async () => {
    answers['/logout'] = () => json({ message: 'down' }, 500);
    await open(link('recovery'));
    await type('recovery');
    await screen.findByRole('heading', { name: T.password.recovery.savedTitle });
    expect(screen.queryByText(T.password.savedElsewhere)).toBeNull();
  });

  it('does not give a password to an account opened with Google', async () => {
    providers = ['google'];
    await open(link('recovery'));
    await type('recovery');
    expect(await screen.findByText(T.password.none)).toBeInTheDocument();
    expect(changes()).toEqual([]);
  });

  it('does not use an age answer given in the tab by someone else', async () => {
    sessionStorage.setItem('tl.age.verified', 'yes');
    const where = await open(link('signup'));
    await type('signup');
    fireEvent.click(await screen.findByRole('button', { name: T.password.continue }));
    await waitFor(() => expect(where()).toBe('/app'));
    expect(sessionStorage.getItem('tl.age.verified')).toBeNull();
  });

  it('speaks English when it was asked for from an English page', async () => {
    const EN = AUTH_COPY.en.password;
    localStorage.setItem('auth_recovery_lang', 'en');
    const where = await open(link('recovery'));
    // Read aloud with an English voice: the address itself says no language.
    expect(await screen.findByRole('main')).toHaveAttribute('lang', 'en');
    fireEvent.change(screen.getByLabelText(EN.recovery.label), { target: { value: GOOD } });
    fireEvent.click(screen.getByRole('button', { name: EN.recovery.button }));
    fireEvent.click(await screen.findByRole('button', { name: EN.continue }));
    await waitFor(() => expect(where()).toBe('/en/app'));
  });

  it.each(['#signup=', '#signup=<script>', '#other=0123456789abcdef0123456789'])('ignores what is not a token (%s)', async (hash) => {
    const where = await open(`/auth/callback${hash}`);
    await waitFor(() => expect(where()).toBe('/'));
  });
});

describe('two people on one computer', () => {
  const signedIn = (id: string) => localStorage.setItem('sb-localhost-auth-token', JSON.stringify(session(id)));

  it('says that the account already open will give way', async () => {
    signedIn('user-2');
    await open(link('recovery'));
    expect(await screen.findByText(T.password.replaces('noa@example.test'))).toBeInTheDocument();
    await type('recovery');
    expect(await screen.findByText('camille@example.test')).toBeInTheDocument();
    expect(screen.queryByText(T.password.replaces('noa@example.test'))).toBeNull();
  });

  it('lets the visitor out of an account that is not theirs', async () => {
    const where = await open(link('signup'));
    await type('signup');
    fireEvent.click(await screen.findByRole('button', { name: T.password.notMine }));
    await waitFor(() => expect(where()).toBe('/'));
    await waitFor(() => expect(localStorage.getItem('sb-localhost-auth-token')).toBeNull());
  });

  it('does not offer to sign out while the answer that would sign back in is awaited', async () => {
    await open(link('signup'));
    answers['/user'] = () => json({ code: 'weak_password', message: 'x' }, 422);
    await type('signup');
    expect(await screen.findByRole('button', { name: T.password.notMine })).toBeEnabled();
    answers['/user'] = () => new Promise(() => {});
    await type('signup');
    await waitFor(() => expect(screen.getByRole('button', { name: T.password.notMine })).toBeDisabled());
  });

  it('forgets a link left on screen too long', async () => {
    await open(link('recovery'));
    await screen.findByLabelText(T.password.recovery.label);
    const later = Date.now() + 16 * 60_000;
    vi.spyOn(Date, 'now').mockImplementation(() => later);
    await type('recovery');
    expect(await screen.findByRole('heading', { name: T.failedLink.title })).toBeInTheDocument();
    expect(sent('/verify')).toEqual([]);
  });

  it('signs out when the account was opened and the password never typed', async () => {
    await open(link('recovery'));
    answers['/user'] = () => json({ code: 'weak_password', message: 'x' }, 422);
    await type('recovery');
    await screen.findByRole('alert');
    const later = Date.now() + 16 * 60_000;
    vi.spyOn(Date, 'now').mockImplementation(() => later);
    await type('recovery');
    await waitFor(() => expect(localStorage.getItem('sb-localhost-auth-token')).toBeNull());
  });

  it('never changes the password of someone who has just signed in from another tab', async () => {
    await open(link('recovery'));
    answers['/user'] = () => json({ code: 'weak_password', message: 'x' }, 422);
    await type('recovery');
    await screen.findByRole('alert');
    const before = changes().length;
    // Storage already holds the next person; this page has not been told.
    signedIn('user-2');
    await type('recovery', `${GOOD}-bis`);
    await waitFor(() => expect(screen.queryByLabelText(T.password.recovery.label)).toBeNull());
    expect(changes()).toHaveLength(before);
  });

  it.each([
    ['clears what the previous person left', 'user-2', null],
    ['leaves the data of someone who comes back to their own account', 'user-1', 'yes'],
  ])('%s', async (_case, previous, left) => {
    localStorage.setItem('tl-device-account', previous);
    localStorage.setItem('ai_consent_v1', 'yes');
    await open(link('recovery'));
    await type('recovery');
    await screen.findByRole('heading', { name: T.password.recovery.savedTitle });
    expect(localStorage.getItem('ai_consent_v1')).toBe(left);
    expect(localStorage.getItem('tl-device-account')).toBe('user-1');
  });
});

describe('signing out', () => {
  async function signOut(before = () => {}) {
    localStorage.setItem('sb-localhost-auth-token', JSON.stringify(session()));
    const { AuthProvider, useAuth } = await import('@/app/context/AuthContext');
    const Leave = () => {
      const { session: current, signOut: leave } = useAuth();
      return current ? <button onClick={() => void leave()}>sortir</button> : <p>dehors</p>;
    };
    render(<AuthProvider><Leave /></AuthProvider>);
    const button = await screen.findByRole('button', { name: 'sortir' });
    before();
    fireEvent.click(button);
    await waitFor(() => expect(localStorage.getItem('sb-localhost-auth-token')).toBeNull(), { timeout: 7000 });
    expect(screen.getByText('dehors')).toBeInTheDocument();
  }

  it('does not wait for the SDK to renew an expired session without network', async () => {
    vi.spyOn(console, 'error').mockImplementation(() => {});
    await signOut(() => {
      const past = Math.floor(Date.now() / 1000) - 60;
      localStorage.setItem('sb-localhost-auth-token', JSON.stringify({ ...session(), expires_at: past }));
      vi.mocked(fetch).mockRejectedValue(new TypeError('Failed to fetch'));
    });
  }, 10_000);

  it.each([
    ['the service is down', () => json({ message: 'down' }, 500)],
    ['the network is gone', () => { throw new TypeError('Failed to fetch'); }],
  ])('leaves no session on the device even when %s', async (_case, answer) => {
    vi.spyOn(console, 'error').mockImplementation(() => {});
    answers['/logout'] = answer;
    await signOut();
  });
});

describe('a link that does not open the account', () => {
  it('takes the unused code off the screen', async () => {
    await open('/auth/callback?code=abc');
    await screen.findByRole('heading', { name: T.failedLink.title });
    expect(window.location.href).not.toContain('abc');
  });

  it.each([
    ['a code this browser cannot use', '/auth/callback?code=abc'],
    ['used or expired', '/auth/callback?error=access_denied&error_code=otp_expired&error_description=x'],
    ['the same, said after the #', '/auth/callback#error=access_denied&error_code=otp_expired&error_description=x'],
  ])('says why and offers a new one: %s', async (_case, address) => {
    const where = await open(address);
    expect(await screen.findByRole('heading', { name: T.failedLink.title })).toHaveFocus();
    expect(screen.getByText(T.failedLink.reason)).toBeInTheDocument();
    fireEvent.click(screen.getByRole('button', { name: T.failedLink.askAgain }));
    expect(await screen.findByRole('dialog', { name: T.reset.title })).toBeInTheDocument();
    expect(where()).toBe('/auth/callback');
  });

  it('goes on once the visitor signs in from that page', async () => {
    const where = await open('/auth/callback?code=abc');
    fireEvent.click(await screen.findByRole('button', { name: T.guard.signIn }));
    const dialog = within(await screen.findByRole('dialog', { name: T.login.titleLogin }));
    fireEvent.change(screen.getByPlaceholderText(T.login.emailPlaceholder), { target: { value: 'camille@example.test' } });
    fireEvent.change(screen.getByPlaceholderText(T.login.passwordPlaceholder), { target: { value: GOOD } });
    fireEvent.click(dialog.getByRole('button', { name: T.login.signIn }));
    await waitFor(() => expect(where()).toBe('/app'));
  });

  it('names the account already open here, and goes on with it', async () => {
    localStorage.setItem('sb-localhost-auth-token', JSON.stringify(session()));
    const where = await open('/auth/callback#error=access_denied&error_code=otp_expired');
    fireEvent.click(await screen.findByRole('button', { name: T.failedLink.continueAs('camille@example.test') }));
    await waitFor(() => expect(where()).toBe('/app'));
  });
});

describe('the return from GitHub or Google is unchanged', () => {
  it('goes straight to the application', async () => {
    keepVerifier();
    const where = await open('/auth/callback?code=abc');
    await waitFor(() => expect(where()).toBe('/app'));
    expect(sent('/token')).toHaveLength(1);
  });

  it('goes back to the home page when the visitor gave up', async () => {
    const where = await open('/auth/callback?error=access_denied&error_description=x');
    await waitFor(() => expect(where()).toBe('/'));
  });
});

describe('asking for the link', () => {
  async function ask(email = 'camille@example.test') {
    const { LoginModal } = await import('@/app/components/auth/LoginModal');
    render(<LoginModal open onClose={() => {}} />);
    fireEvent.change(screen.getByPlaceholderText(T.login.emailPlaceholder), { target: { value: email } });
    // A click gives the focus to the button, which then disappears.
    const forgot = screen.getByRole('button', { name: T.login.forgotPassword });
    forgot.focus();
    fireEvent.click(forgot);
    expect(screen.getByRole('heading', { name: T.reset.title })).toHaveFocus();
    // The address already typed is not asked twice.
    expect(screen.getByLabelText(T.reset.emailLabel)).toHaveValue(email);
    fireEvent.click(screen.getByRole('button', { name: T.reset.send }));
  }

  it('keeps the page the visitor was going to for the tab of the link', async () => {
    localStorage.setItem('auth_recovery_to', '/app/left-by-someone-else');
    sessionStorage.setItem('auth_return_to', '/app/join?code=0a1b2c3d4e5f');
    await ask();
    await screen.findByText(T.reset.sentIfAccount);
    expect(localStorage.getItem('auth_recovery_to')).toMatch(/^\d+ \/app\/join\?code=0a1b2c3d4e5f$/);
    cleanup();
    sessionStorage.clear();
    await ask();
    await screen.findByText(T.reset.sentIfAccount);
    expect(localStorage.getItem('auth_recovery_to')).toBeNull();
  });

  it('does not keep a Moodle launch, which only its own tab can finish', async () => {
    sessionStorage.setItem('auth_return_to', '/app/lti');
    await ask();
    await screen.findByText(T.reset.sentIfAccount);
    expect(localStorage.getItem('auth_recovery_to')).toBeNull();
  });

  it('asks the service with the address of this site', async () => {
    await ask();
    expect(await screen.findByText(T.reset.sentIfAccount)).toBeInTheDocument();
    const [call] = sent('/recover');
    expect(call.url.searchParams.get('redirect_to')).toBe(`${window.location.origin}/auth/callback`);
    expect(call.body).toMatchObject({ email: 'camille@example.test', code_challenge_method: 's256' });
  });

  it('does not break the link already sent by asking twice in a row', async () => {
    await ask();
    await screen.findByText(T.reset.sentIfAccount);
    // The page is reloaded, the address typed another way.
    cleanup();
    vi.resetModules();
    await ask('Camille@Example.test');
    expect(await screen.findByText(T.reset.sentIfAccount)).toBeInTheDocument();
    expect(sent('/recover')).toHaveLength(1);
  });

  // These refusals only exist for a registered address.
  it.each([
    [429, 'over_email_send_rate_limit'],
    [500, 'unexpected_failure'],
    [400, 'email_address_not_authorized'],
  ])('does not reveal that the account exists (%s %s)', async (status, code) => {
    vi.spyOn(console, 'error').mockImplementation(() => {});
    answers['/recover'] = () => json({ code, message: 'technical words' }, status);
    await ask();
    expect(await screen.findByText(T.reset.sentIfAccount)).toBeInTheDocument();
  });

  it.each([
    ['too many requests', () => json({ code: 'over_request_rate_limit', message: 'x' }, 429), T.errors.tooMany],
    ['refused address', () => json({ code: 'email_address_invalid', message: 'x' }, 400), T.errors.generic],
    ['no network', () => { throw new TypeError('Failed to fetch'); }, T.errors.offline],
  ])('says it when nothing could be sent, whoever asks: %s', async (_case, answer, message) => {
    vi.spyOn(console, 'error').mockImplementation(() => {});
    answers['/recover'] = answer;
    await ask();
    await waitFor(() => expect(screen.getByRole('alert')).toHaveTextContent(message));
    expect(screen.queryByText(T.reset.sentIfAccount)).toBeNull();
  });

  it('checks the address first', async () => {
    await ask('pas-une-adresse');
    expect(screen.getByRole('alert')).toHaveTextContent(T.login.invalidEmail);
    expect(sent('/recover')).toEqual([]);
  });
});

