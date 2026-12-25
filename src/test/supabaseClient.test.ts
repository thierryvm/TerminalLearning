/**
 * How a session may enter through the address bar: only as a PKCE code, in the
 * browser that started the sign-in, and never from the class code of /app/join.
 */
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

const STORAGE = 'sb-localhost-auth-token';
const calls: string[] = [];

async function openAt(path: string) {
  window.history.replaceState(null, '', path);
  const { supabase } = await import('@/lib/supabase');
  const { data } = await supabase!.auth.getSession();
  return data.session;
}

beforeEach(() => {
  vi.resetModules();
  vi.stubEnv('VITE_SUPABASE_URL', 'http://localhost:54321');
  vi.stubEnv('VITE_SUPABASE_ANON_KEY', 'local-stub');
  calls.length = 0;
  vi.stubGlobal('fetch', vi.fn(async (input: RequestInfo | URL) => {
    calls.push(String(input));
    return new Response(JSON.stringify({ code: 'bad_code_verifier', message: 'no' }), { status: 400 });
  }));
  localStorage.setItem(`${STORAGE}-code-verifier`, JSON.stringify('left-by-an-unfinished-sign-in'));
});

afterEach(() => {
  localStorage.clear();
  vi.unstubAllEnvs();
  vi.unstubAllGlobals();
  window.history.replaceState(null, '', '/');
});

describe('session from the address bar', () => {
  it('exchanges the code on the sign-in return', async () => {
    await openAt('/auth/callback?code=abc');
    expect(calls.some((url) => url.includes('/token?grant_type=pkce'))).toBe(true);
  });

  it.each(['/app/join?code=ABCD1234', '/en/app/join?code=ABCD1234'])('leaves the class code of %s alone', async (path) => {
    await openAt(path);
    expect(calls).toEqual([]);
    expect(window.location.search).toBe('?code=ABCD1234');
  });

  it('does not sign in the person who opens a link that carries a session', async () => {
    const session = await openAt('/#access_token=a.b.c&refresh_token=r&expires_in=3600&token_type=bearer&type=signup');
    expect(session).toBeNull();
    expect(calls).toEqual([]);
  });
});
