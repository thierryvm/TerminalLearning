/**
 * A forgotten password, from the request to the new one. The sign-in service is
 * played by `fetch`; the client is the real SDK, because the whole journey rests
 * on how it recognises the link (PASSWORD_RECOVERY, PKCE verifier, `code` left
 * in the address when it cannot be used).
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
let answers: Record<string, () => Response> = {};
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
const keepVerifier = (kind: '' | '/recovery') =>
  localStorage.setItem('sb-localhost-auth-token-code-verifier', JSON.stringify(`verifier${kind}`));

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
    if (url.pathname.endsWith('/token')) return json(session());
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

async function choose(password: string, label: string = T.reset.newPassword) {
  fireEvent.change(await screen.findByLabelText(label), { target: { value: password } });
  fireEvent.click(screen.getByRole('button', { name: T.reset.save }));
}

describe('the link received by email', () => {
  it('asks for a new password, saves it and signs the other devices out', async () => {
    keepVerifier('/recovery');
    const where = await open('/auth/callback?code=abc');
    expect(await screen.findByRole('heading', { name: T.reset.chooseTitle })).toHaveFocus();
    expect(screen.getByText('camille@example.test')).toBeInTheDocument();
    expect(where()).toBe('/auth/callback');

    await choose(GOOD);
    expect(await screen.findByRole('heading', { name: T.reset.savedTitle })).toHaveFocus();
    expect(sent('/user').find((call) => call.method === 'PUT')?.body).toMatchObject({ password: GOOD });
    expect(sent('/logout').map((call) => call.url.searchParams.get('scope'))).toEqual(['others']);
    expect(screen.getByText(T.reset.savedElsewhere)).toBeInTheDocument();

    fireEvent.click(screen.getByRole('button', { name: T.reset.continue }));
    await waitFor(() => expect(where()).toBe('/app'));
  });

  it('does not claim that the other devices are signed out when that failed', async () => {
    answers['/logout'] = () => json({ message: 'down' }, 500);
    keepVerifier('/recovery');
    await open('/auth/callback?code=abc');
    await choose(GOOD);
    await screen.findByRole('heading', { name: T.reset.savedTitle });
    expect(screen.queryByText(T.reset.savedElsewhere)).toBeNull();
  });

  it('still asks after the page is reloaded', async () => {
    keepVerifier('/recovery');
    await open('/auth/callback?code=abc');
    await screen.findByRole('heading', { name: T.reset.chooseTitle });
    cleanup();
    vi.resetModules();
    await open('/auth/callback');
    expect(await screen.findByRole('heading', { name: T.reset.chooseTitle })).toBeInTheDocument();
  });

  it('signs out a visitor who does not want to choose now', async () => {
    keepVerifier('/recovery');
    const where = await open('/auth/callback?code=abc');
    fireEvent.click(await screen.findByRole('button', { name: T.reset.signOut }));
    await waitFor(() => expect(where()).toBe('/'));
    await waitFor(() => expect(sent('/logout')).toHaveLength(1));
    expect(sent('/user').some((call) => call.method === 'PUT')).toBe(false);
    expect(sessionStorage.getItem('auth_recovery_user')).toBeNull();
  });

  it('serves once: reloading after the change does not offer another', async () => {
    keepVerifier('/recovery');
    await open('/auth/callback?code=abc');
    await choose(GOOD);
    await screen.findByRole('heading', { name: T.reset.savedTitle });
    cleanup();
    vi.resetModules();
    const where = await open('/auth/callback');
    await waitFor(() => expect(where()).toBe('/app'));
  });

  it.each(['open', 'reloaded'])('signs out when the page was left too long (%s)', async (how) => {
    keepVerifier('/recovery');
    await open('/auth/callback?code=abc');
    fireEvent.change(await screen.findByLabelText(T.reset.newPassword), { target: { value: GOOD } });
    const later = Date.now() + 16 * 60_000;
    vi.spyOn(Date, 'now').mockImplementation(() => later);
    if (how === 'reloaded') {
      cleanup();
      vi.resetModules();
      await open('/auth/callback');
    } else {
      fireEvent.click(screen.getByRole('button', { name: T.reset.save }));
    }
    expect(await screen.findByRole('heading', { name: T.reset.failed.over.title })).toBeInTheDocument();
    await waitFor(() => expect(localStorage.getItem('sb-localhost-auth-token')).toBeNull());
    expect(sent('/logout').map((call) => call.url.searchParams.get('scope'))).toEqual(['local']);
    expect(sent('/user').some((call) => call.method === 'PUT')).toBe(false);
  });

  it('goes on to the class invitation that asked for the sign-in', async () => {
    localStorage.setItem('auth_recovery_to', '/app/join?code=0a1b2c3d4e5f');
    keepVerifier('/recovery');
    const where = await open('/auth/callback?code=abc');
    await choose(GOOD);
    fireEvent.click(await screen.findByRole('button', { name: T.reset.continue }));
    await waitFor(() => expect(where()).toBe('/app/join'));
    expect(localStorage.getItem('auth_recovery_to')).toBeNull();
  });

  it('does not use an age answer given in the tab by someone else', async () => {
    sessionStorage.setItem('tl.age.verified', 'yes');
    keepVerifier('/recovery');
    await open('/auth/callback?code=abc');
    await screen.findByRole('heading', { name: T.reset.chooseTitle });
    expect(sessionStorage.getItem('tl.age.verified')).toBeNull();
  });

  it('refuses a password that is too short or too long before sending it', async () => {
    keepVerifier('/recovery');
    await open('/auth/callback?code=abc');
    await choose('court');
    expect(screen.getByRole('alert')).toHaveTextContent(T.errors.passwordTooShort);
    // 40 letters, 80 bytes: the limit is counted in bytes.
    await choose('é'.repeat(40));
    expect(screen.getByRole('alert')).toHaveTextContent(T.errors.passwordTooLong);
    expect(sent('/user').some((call) => call.method === 'PUT')).toBe(false);
  });

  it('explains a refusal in the words of the site', async () => {
    answers['/user'] = () => json({ code: 'same_password', message: 'New password should be different' }, 422);
    keepVerifier('/recovery');
    await open('/auth/callback?code=abc');
    await choose(GOOD);
    await waitFor(() => expect(screen.getByRole('alert')).toHaveTextContent(T.errors.samePassword));
    expect(sent('/logout')).toEqual([]);
  });

  it('does not give a password to an account opened with Google', async () => {
    providers = ['google'];
    keepVerifier('/recovery');
    await open('/auth/callback?code=abc');
    expect(await screen.findByText(T.reset.noPassword)).toBeInTheDocument();
    expect(screen.queryByLabelText(T.reset.newPassword)).toBeNull();
  });

  it('speaks English when it was asked for from an English page', async () => {
    localStorage.setItem('auth_recovery_lang', 'en');
    keepVerifier('/recovery');
    const where = await open('/auth/callback?code=abc');
    expect(await screen.findByRole('heading', { name: AUTH_COPY.en.reset.chooseTitle })).toBeInTheDocument();
    // Read aloud with an English voice: the address itself says no language.
    expect(screen.getByRole('main')).toHaveAttribute('lang', 'en');
    fireEvent.change(screen.getByLabelText(AUTH_COPY.en.reset.newPassword), { target: { value: GOOD } });
    fireEvent.click(screen.getByRole('button', { name: AUTH_COPY.en.reset.save }));
    fireEvent.click(await screen.findByRole('button', { name: AUTH_COPY.en.reset.continue }));
    await waitFor(() => expect(where()).toBe('/en/app'));
  });
});

describe('two people on one computer', () => {
  /** What the SDK does when another tab signs someone in or out: storage, then a message. */
  async function otherTab(event: 'SIGNED_IN' | 'SIGNED_OUT', id?: string) {
    const next = id ? session(id) : null;
    if (next) localStorage.setItem('sb-localhost-auth-token', JSON.stringify(next));
    else localStorage.removeItem('sb-localhost-auth-token');
    const channel = new BroadcastChannel('sb-localhost-auth-token');
    await act(async () => {
      channel.postMessage({ event, session: next });
      await new Promise((resolve) => setTimeout(resolve, 50));
    });
    channel.close();
  }

  it('never offers to change the password of the next person', async () => {
    keepVerifier('/recovery');
    const where = await open('/auth/callback?code=abc');
    await screen.findByRole('heading', { name: T.reset.chooseTitle });
    await otherTab('SIGNED_OUT');
    expect(screen.getByRole('heading', { name: T.reset.failed.over.title })).toBeInTheDocument();
    await otherTab('SIGNED_IN', 'user-2');
    expect(screen.queryByLabelText(T.reset.newPassword)).toBeNull();
    await waitFor(() => expect(where()).toBe('/app'));
  });

  it('drops the password being typed when someone else signs in', async () => {
    keepVerifier('/recovery');
    const where = await open('/auth/callback?code=abc');
    fireEvent.change(await screen.findByLabelText(T.reset.newPassword), { target: { value: GOOD } });
    await otherTab('SIGNED_IN', 'user-2');
    expect(screen.queryByLabelText(T.reset.newPassword)).toBeNull();
    await waitFor(() => expect(where()).toBe('/app'));
    expect(sent('/user').some((call) => call.method === 'PUT')).toBe(false);
  });

  it('checks who is signed in at the very last moment', async () => {
    keepVerifier('/recovery');
    await open('/auth/callback?code=abc');
    await screen.findByLabelText(T.reset.newPassword);
    // Storage already holds the next person; this page has not been told.
    localStorage.setItem('sb-localhost-auth-token', JSON.stringify(session('user-2')));
    await choose(GOOD);
    await waitFor(() => expect(screen.getByRole('alert')).toHaveTextContent(T.errors.sessionOver));
    expect(sent('/user').some((call) => call.method === 'PUT')).toBe(false);
  });

  it('clears what the previous person left when a link signs in over them', async () => {
    localStorage.setItem('tl-device-account', 'user-2');
    localStorage.setItem('ai_consent_v1', 'yes');
    keepVerifier('/recovery');
    await open('/auth/callback?code=abc');
    await screen.findByRole('heading', { name: T.reset.chooseTitle });
    expect(localStorage.getItem('ai_consent_v1')).toBeNull();
    expect(localStorage.getItem('tl-device-account')).toBe('user-1');
  });

  it('leaves the data of someone who comes back to their own account', async () => {
    localStorage.setItem('tl-device-account', 'user-1');
    localStorage.setItem('ai_consent_v1', 'yes');
    keepVerifier('/recovery');
    await open('/auth/callback?code=abc');
    await screen.findByRole('heading', { name: T.reset.chooseTitle });
    expect(localStorage.getItem('ai_consent_v1')).toBe('yes');
  });
});

describe('signing out', () => {
  it('does not wait for the SDK to renew an expired session without network', async () => {
    vi.spyOn(console, 'error').mockImplementation(() => {});
    keepVerifier('/recovery');
    const where = await open('/auth/callback?code=abc');
    const button = await screen.findByRole('button', { name: T.reset.signOut });
    const past = Math.floor(Date.now() / 1000) - 60;
    localStorage.setItem('sb-localhost-auth-token', JSON.stringify({ ...session(), expires_at: past }));
    vi.mocked(fetch).mockRejectedValue(new TypeError('Failed to fetch'));
    fireEvent.click(button);
    await waitFor(() => expect(localStorage.getItem('sb-localhost-auth-token')).toBeNull(), { timeout: 7000 });
    expect(where()).toBe('/');
  }, 10_000);

  it.each([
    ['the service is down', () => json({ message: 'down' }, 500)],
    ['the network is gone', () => { throw new TypeError('Failed to fetch'); }],
  ])('leaves no session on the device even when %s', async (_case, answer) => {
    vi.spyOn(console, 'error').mockImplementation(() => {});
    answers['/logout'] = answer;
    keepVerifier('/recovery');
    await open('/auth/callback?code=abc');
    fireEvent.click(await screen.findByRole('button', { name: T.reset.signOut }));
    await waitFor(() => expect(localStorage.getItem('sb-localhost-auth-token')).toBeNull());
  });
});

describe('a link that does not open the account', () => {
  it('takes the unused code off the screen', async () => {
    await open('/auth/callback?code=abc');
    await screen.findByRole('heading', { name: T.reset.failed.spent.title });
    expect(window.location.href).not.toContain('abc');
  });

  it.each([
    ['a code this browser cannot use', '/auth/callback?code=abc'],
    ['used or expired', '/auth/callback?error=access_denied&error_code=otp_expired&error_description=x'],
    ['the same, said after the #', '/auth/callback#error=access_denied&error_code=otp_expired&error_description=x'],
  ])('says why and offers a new one: %s', async (_case, address) => {
    const where = await open(address);
    expect(await screen.findByRole('heading', { name: T.reset.failed.spent.title })).toHaveFocus();
    expect(screen.getByText(T.reset.failed.spent.reason)).toBeInTheDocument();
    fireEvent.click(screen.getByRole('button', { name: T.reset.askAgain }));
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
    fireEvent.click(await screen.findByRole('button', { name: T.reset.continueAs('camille@example.test') }));
    await waitFor(() => expect(where()).toBe('/app'));
  });
});

describe('the link of our own emails', () => {
  const TOKEN = 'pkce_0123456789abcdef0123456789abcdef';
  const press = async (kind: 'signup' | 'recovery') =>
    fireEvent.click(await screen.findByRole('button', { name: T.emailLink[kind].button }));
  /** What the sign-up window leaves in the browser that created the account. */
  const createdHere = (id = 'user-1') => {
    localStorage.setItem('auth_signup_link', id);
    localStorage.setItem('auth_recovery_to', '/app/join?code=0a1b2c3d4e5f');
  };
  /** The account as the service gives it back, with its two dates. */
  const confirmed = (sentAfter: number) => {
    const created = Date.now() - 86_400_000;
    const dates = { created_at: new Date(created).toISOString(), confirmation_sent_at: new Date(created + sentAfter).toISOString() };
    answers['/verify'] = () => json({ ...session(), user: { ...user(), ...dates } });
  };

  it.each([
    ['signup', 'email'],
    ['recovery', 'recovery'],
  ] as const)('does nothing before the button, and hides the token at once (%s)', async (kind, type) => {
    confirmed(100);
    await open(`/auth/callback#${kind}=${TOKEN}`);
    expect(window.location.href).not.toContain(TOKEN);
    expect(await screen.findByRole('heading', { name: T.emailLink[kind].title })).toHaveFocus();
    expect(sent('/verify')).toHaveLength(0);
    await press(kind);
    await waitFor(() => expect(sent('/verify')).toHaveLength(1));
    expect(sent('/verify')[0].body).toMatchObject({ type, token_hash: TOKEN });
  });

  it('asks for a new password after a forgotten one, in any browser', async () => {
    confirmed(100);
    await open(`/auth/callback#recovery=${TOKEN}`);
    await press('recovery');
    await screen.findByRole('heading', { name: T.reset.chooseTitle });
    await choose(GOOD);
    expect(await screen.findByRole('heading', { name: T.reset.savedTitle })).toHaveFocus();
    expect(sent('/logout').map((call) => call.url.searchParams.get('scope'))).toEqual(['others']);
  });

  it('opens a new account on the page the visitor wanted, where it was created', async () => {
    createdHere();
    confirmed(100);
    const where = await open(`/auth/callback#signup=${TOKEN}`);
    await press('signup');
    await waitFor(() => expect(where()).toBe('/app/join'));
    expect(localStorage.getItem('auth_signup_link')).toBeNull();
    expect(localStorage.getItem('auth_recovery_to')).toBeNull();
  });

  it.each([
    ['opened in another browser', () => {}, 100],
    ['another account was created here', () => createdHere('user-2'), 100],
    ['someone had signed up with this address before', () => createdHere(), 3_600_000],
  ])('asks whoever reads the mailbox for the password of a new account: %s', async (_case, prepare, sentAfter) => {
    prepare();
    confirmed(sentAfter);
    await open(`/auth/callback#signup=${TOKEN}`);
    await press('signup');
    expect(await screen.findByRole('heading', { name: T.newAccount.chooseTitle })).toHaveFocus();
    expect(screen.getByText(T.newAccount.why)).toBeInTheDocument();
    await choose(GOOD, T.newAccount.newPassword);
    expect(await screen.findByRole('heading', { name: T.newAccount.savedTitle })).toHaveFocus();
    expect(sent('/user').find((call) => call.method === 'PUT')?.body).toMatchObject({ password: GOOD });
    expect(sent('/logout').map((call) => call.url.searchParams.get('scope'))).toEqual(['others']);
  });

  it('accepts the password already given at sign-up, and still closes the other sessions', async () => {
    confirmed(100);
    await open(`/auth/callback#signup=${TOKEN}`);
    await press('signup');
    await screen.findByRole('heading', { name: T.newAccount.chooseTitle });
    answers['/user'] = () => json({ code: 'same_password', message: 'x' }, 422);
    await choose(GOOD, T.newAccount.newPassword);
    expect(await screen.findByRole('heading', { name: T.newAccount.savedTitle })).toHaveFocus();
    expect(sent('/logout').map((call) => call.url.searchParams.get('scope'))).toEqual(['others']);
  });

  it('says that a link has served, and keeps one that could not be tried', async () => {
    vi.spyOn(console, 'error').mockImplementation(() => {});
    answers['/verify'] = () => { throw new TypeError('Failed to fetch'); };
    await open(`/auth/callback#recovery=${TOKEN}`);
    await press('recovery');
    expect(await screen.findByRole('alert')).toHaveTextContent(T.errors.offline);
    answers['/verify'] = () => json({ code: 'otp_expired', message: 'x' }, 403);
    await press('recovery');
    expect(await screen.findByRole('heading', { name: T.reset.failed.spent.title })).toHaveFocus();
  });

  it.each(['#signup=', '#signup=<script>', '#other=0123456789abcdef0123456789'])('ignores what is not a token (%s)', async (hash) => {
    const where = await open(`/auth/callback${hash}`);
    await waitFor(() => expect(where()).toBe('/'));
  });
});

describe('the return from GitHub or Google is unchanged', () => {
  it('goes straight to the application', async () => {
    keepVerifier('');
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
    expect(localStorage.getItem('auth_recovery_to')).toBe('/app/join?code=0a1b2c3d4e5f');
    cleanup();
    sessionStorage.clear();
    await ask();
    await screen.findByText(T.reset.sentIfAccount);
    expect(localStorage.getItem('auth_recovery_to')).toBeNull();
  });

  it('sends the visitor back to this site, with a link tied to this browser', async () => {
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

describe('the other tabs', () => {
  it('do not change page when a link is opened next to them', async () => {
    const listeners: ((event: string, session: unknown) => void)[] = [];
    const client = { auth: { onAuthStateChange: (listener: (typeof listeners)[number]) => listeners.push(listener) } };
    const recovery = await import('@/lib/auth/passwordRecovery');
    recovery.watchPasswordRecovery(client as unknown as Parameters<typeof recovery.watchPasswordRecovery>[0]);
    window.history.replaceState(null, '', '/app');
    listeners[0]('PASSWORD_RECOVERY', { user: { id: 'user-1' } });
    expect(recovery.recoveryTimeLeft('user-1')).toBeNull();

    window.history.replaceState(null, '', '/auth/callback');
    listeners[0]('PASSWORD_RECOVERY', { user: { id: 'user-1' } });
    expect(recovery.recoveryTimeLeft('user-1')).toBeGreaterThan(0);
    expect(recovery.recoveryTimeLeft('user-2')).toBeNull();
    listeners[0]('SIGNED_OUT', null);
    expect(recovery.recoveryTimeLeft('user-1')).toBeNull();
  });
});
