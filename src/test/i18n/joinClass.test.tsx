/**
 * « Rejoindre une classe » in English: same component as in French, other
 * words. The invitation link keeps its code through the language switch and
 * through the sign-in round trip, and the page is guarded on both addresses.
 */
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { cleanup, fireEvent, render, screen, waitFor } from '@testing-library/react';
import { readFileSync } from 'node:fs';
import { HelmetProvider } from 'react-helmet-async';
import { MemoryRouter, useLocation } from 'react-router';

type JoinResult = NonNullable<import('../../lib/hooks/useJoinClass').UseJoinClassResult['result']>;
const auth = vi.hoisted(() => ({ user: null as unknown, initialized: true }));
vi.mock('../../app/context/AuthContext', () => ({ useAuth: () => auth }));

const hook = vi.hoisted(() => ({
  result: null as unknown,
  loading: false,
  error: null as string | null,
  joinClass: vi.fn(async (_code: string) => {}),
  reset: vi.fn(),
}));
vi.mock('@/lib/hooks/useJoinClass', () => ({ useJoinClass: () => hook }));

import { JoinClass } from '../../app/components/JoinClass';
import { JOIN_COPY, JOIN_ERRORS_EN, localizeJoinError } from '../../app/i18n/joinClass';
import { LanguageSwitch } from '../../app/i18n/LanguageSwitch';
import { LocaleProvider, type Locale } from '../../app/i18n/locale';
import { hasEnglish, localizePath, otherLanguage } from '../../app/i18n/paths';
import { consumeReturnTo } from '../../lib/auth/returnToStorage';
import { auditPairs, frenchLeftovers, pairsOf, skeleton, wordsOf } from './toolkit';

const CODE = '0a1b2c3d4e5f';
const joined = (over: Partial<JoinResult> = {}): JoinResult => ({
  class_id: 'c1',
  class_name: '5B — Réseaux',
  teacher_id: 't1',
  joined_at: '2026-12-19T10:00:00Z',
  already_enrolled: false,
  ...over,
});
/** The class name is what the teacher typed: shown as written in every language. */
const NAMES = ['Réseaux'];

beforeEach(() => {
  sessionStorage.clear();
  auth.user = { id: 'user-1' };
  auth.initialized = true;
  hook.result = null;
  hook.loading = false;
  hook.error = null;
  hook.joinClass.mockClear();
  hook.reset.mockClear();
});
afterEach(cleanup);

function Where() {
  const { pathname, search } = useLocation();
  return <p data-testid="where">{pathname + search}</p>;
}

function join(locale: Locale, query = '') {
  return render(
    <HelmetProvider>
      <MemoryRouter initialEntries={[`${localizePath('/app/join', locale)}${query}`]}>
        <LocaleProvider locale={locale}>
          <JoinClass />
          <Where />
        </LocaleProvider>
      </MemoryRouter>
    </HelmetProvider>,
  );
}

/** The page drawn in French then in English: same structure, no French left. */
function sameInBoth(query = '') {
  const fr = join('fr', query);
  // The address differs by design (`/en` prefix): compare the page, not the probe.
  // The signed-out state is a <section> (Layout already holds the page's <main>).
  const page = (c: HTMLElement) => (c.querySelector('main') ?? c.querySelector('section')) as HTMLElement;
  const frSkeleton = skeleton(page(fr.container));
  const frWords = wordsOf(page(fr.container));
  cleanup();
  const en = join('en', query);
  expect(skeleton(page(en.container))).toBe(frSkeleton);
  expect(frenchLeftovers(wordsOf(page(en.container)), NAMES)).toEqual([]);
  return { frWords, text: page(en.container).textContent ?? '' };
}

describe('join a class: every text has its English', () => {
  it('translates the words faithfully', () => {
    expect(auditPairs(pairsOf(JOIN_COPY.fr, JOIN_COPY.en))).toEqual([]);
  });

  // The snapshot guards later edits; the French was compared with main by hand when it was written.
  it('leaves every French word as it is', () => {
    expect(JOIN_COPY.fr).toMatchSnapshot();
  });

  it('has an English line for every French message of the hook', () => {
    const source = readFileSync('src/lib/hooks/useJoinClass.ts', 'utf8');
    const code = source.replace(/\/\*[\s\S]*?\*\//g, '').replace(/^\s*\/\/.*$/gm, '');
    const messages = Array.from(
      new Set(Array.from(code.matchAll(/(?:return|setError\()\s*'([^']+)'/g), (m) => m[1])),
    );
    expect(messages).toHaveLength(5);
    for (const message of messages) {
      const rules = JOIN_ERRORS_EN.filter(([re]) => re.test(message));
      expect(rules, message).toHaveLength(1);
      expect(localizeJoinError(message, 'en')).toBe(rules[0][1]);
      expect(localizeJoinError(message, 'fr')).toBe(message);
      expect(frenchLeftovers(rules[0][1])).toEqual([]);
    }
    // No English line left behind for a message that is gone.
    for (const [re] of JOIN_ERRORS_EN) expect(messages.some((m) => re.test(m)), String(re)).toBe(true);
    expect(localizeJoinError('Ce code est invalide ou expiré. Vérifiez avec votre enseignant.', 'en')).toBe(
      'This code is invalid or has expired. Check with your teacher.',
    );
    expect(localizeJoinError('Connectez-vous pour rejoindre une classe.', 'en')).toBe('Sign in to join a class.');
  });

  it('never shows a French or technical message to an English reader', () => {
    expect(localizeJoinError('duplicate key value violates unique constraint', 'en')).toBe(
      'The class cannot be joined right now. Try again in a moment.',
    );
    expect(localizeJoinError('Nouveau message', 'en')).toBe('The class cannot be joined right now. Try again in a moment.');
  });

  it('keeps no French sentence in the component', () => {
    const source = readFileSync('src/app/components/JoinClass.tsx', 'utf8');
    const drawn = source.slice(source.indexOf('function JoinClassContent'));
    const code = drawn.replace(/\{\/\*[\s\S]*?\*\/\}/g, '').replace(/^\s*\/\/.*$/gm, '');
    const texts = [
      ...Array.from(code.matchAll(/>\s*([^<>{}=;]*[\p{L}][^<>{}=;]*)\s*</gu), (m) => m[1].trim()),
      ...Array.from(code.matchAll(/(?:aria-label|title|content)="([^"]+)"/g), (m) => m[1]),
      // Any quoted sentence (two words or more) drawn from the code itself.
      ...Array.from(code.matchAll(/'([^'\n]*\p{L}+ \p{L}+[^'\n]*)'/gu), (m) => m[1]),
      ...Array.from(code.matchAll(/[?:]\s*'(\p{Lu}[^'\n]*)'/gu), (m) => m[1]),
    ].filter((text) => /\p{L}/u.test(text) && text !== 'noindex,nofollow' && !/^join-[a-z]+ join-[a-z]+$/.test(text));
    expect(texts).toEqual([]);
  });
});

describe('join a class: the same page in both languages', () => {
  it('with an empty form', async () => {
    const { text, frWords } = sameInBoth();
    for (const word of ['Rejoindre une classe', "Code d'invitation", 'Le code fait 12 caractères', 'Personne ne voit ton adresse e-mail.', 'Annuler']) {
      expect(frWords, word).toContain(word);
    }
    for (const word of [
      'Join a class',
      'Enter the invitation code your teacher shared with you.',
      'The code is 12 characters long (letters and digits).',
      'your teacher will see your display name',
      'Nobody sees your email address.',
    ]) {
      expect(text, word).toContain(word);
    }
    expect(text).not.toContain('to confirm');
    expect(screen.getByLabelText('Invitation code')).toBeTruthy();
    expect(screen.getByRole('button', { name: 'Join the class' })).toBeTruthy();
    expect(screen.getByRole('link', { name: 'Cancel' }).getAttribute('href')).toBe('/en/app');
    await waitFor(() => expect(document.title).toBe('Join a class — Terminal Learning'));
    expect(document.querySelector('meta[name="description"]')?.getAttribute('content')).toBe(
      'Join your teacher’s class by entering the invitation code they shared with you.',
    );
    expect(document.querySelector('meta[name="robots"]')?.getAttribute('content')).toBe('noindex,nofollow');
  });

  it('with the code of the link already filled in', () => {
    const { text, frWords } = sameInBoth(`?code=${CODE}`);
    expect(frWords).toContain('Cliquez sur « Rejoindre » pour confirmer.');
    expect(text).toContain('Click “Join the class” to confirm.');
    expect((screen.getByLabelText('Invitation code') as HTMLInputElement).value).toBe(CODE);
    // The English button it names is the one on the page.
    expect(screen.getByRole('button', { name: 'Join the class' })).toBeTruthy();
  });

  it('sends the same code whatever the language', () => {
    join('en', `?code=${CODE}`);
    fireEvent.submit(screen.getByLabelText('Invitation code').closest('form') as HTMLFormElement);
    expect(hook.joinClass).toHaveBeenCalledWith(CODE);
    cleanup();
    // A code typed by hand is sent as typed, in both languages.
    for (const locale of ['fr', 'en'] as const) {
      hook.joinClass.mockClear();
      join(locale);
      const input = screen.getByLabelText(JOIN_COPY[locale].codeLabel);
      fireEvent.change(input, { target: { value: 'abcdef012345' } });
      fireEvent.submit(input.closest('form') as HTMLFormElement);
      expect(hook.joinClass, locale).toHaveBeenCalledWith('abcdef012345');
      cleanup();
    }
  });

  it('while joining', () => {
    hook.loading = true;
    const { text, frWords } = sameInBoth(`?code=${CODE}`);
    expect(frWords).toContain('Rejoindre…');
    expect(text).toContain('Joining…');
  });

  it('with an error', () => {
    hook.error = 'Ce code est invalide ou expiré. Vérifiez avec votre enseignant.';
    const { frWords } = sameInBoth(`?code=${CODE}`);
    expect(frWords).toContain(hook.error);
    expect(screen.getByRole('alert').textContent).toBe('This code is invalid or has expired. Check with your teacher.');
  });

  it('once the class is joined', () => {
    hook.result = joined();
    const { text, frWords } = sameInBoth();
    for (const word of ['Bienvenue dans la classe !', 'Classe rejointe', 'Voir le tableau de bord', 'Rejoindre une autre classe']) {
      expect(frWords, word).toContain(word);
    }
    for (const word of ['Welcome to the class!', 'You can now access the lessons shared with your classmates.', 'Class joined', '5B — Réseaux']) {
      expect(text, word).toContain(word);
    }
    expect(screen.getByRole('link', { name: 'Go to the dashboard' }).getAttribute('href')).toBe('/en/app');
    fireEvent.click(screen.getByRole('button', { name: 'Join another class' }));
    expect(hook.reset).toHaveBeenCalledTimes(1);
  });

  it('when the learner was already in the class', () => {
    hook.result = joined({ already_enrolled: true });
    const { text, frWords } = sameInBoth();
    expect(frWords).toContain('Tu fais déjà partie de cette classe');
    expect(text).toContain('You are already in this class');
    expect(text).toContain('No problem: you can carry on learning where you left off.');
    expect(text).not.toContain('Welcome');
  });

  it('keeps the French links on the French page', () => {
    hook.result = joined();
    join('fr');
    expect(screen.getByRole('link', { name: 'Voir le tableau de bord' }).getAttribute('href')).toBe('/app');
  });
});

describe('join a class: guarded on both addresses, the code never lost', () => {
  it('asks a visitor to sign in, in the language of the page', () => {
    auth.user = null;
    const { text } = sameInBoth(`?code=${CODE}`);
    expect(text).toBe(
      'Sign in to continueThis page needs an account, which is free.The lessons, the Reference and your local progress stay open without an account.Sign inDashboard',
    );
    expect(screen.getByRole('heading', { name: 'Sign in to continue' })).toBeTruthy();
    expect(screen.queryByLabelText('Invitation code')).toBeNull();
    expect(screen.queryByRole('heading', { name: 'Join a class' })).toBeNull();
  });

  it('stores the French link with its code before the sign-in, from either address', () => {
    auth.user = null;
    for (const locale of ['fr', 'en'] as const) {
      join(locale, `?code=${CODE}`);
      fireEvent.click(screen.getByRole('button', { name: locale === 'en' ? 'Sign in' : 'Se connecter' }));
      expect(consumeReturnTo(), locale).toBe(`/app/join?code=${CODE}`);
      cleanup();
    }
  });

  it('carries the query and the anchor of a link to its English twin', () => {
    expect(hasEnglish('/app/join')).toBe(true);
    expect(localizePath(`/app/join?code=${CODE}`, 'en')).toBe(`/en/app/join?code=${CODE}`);
    expect(localizePath(`/app/join?code=${CODE}`, 'fr')).toBe(`/app/join?code=${CODE}`);
    expect(localizePath('/privacy#ai-processing', 'en')).toBe('/en/privacy#ai-processing');
    expect(localizePath('/?login=open', 'en')).toBe('/en?login=open');
    expect(localizePath('/app/learn/navigation/pwd?x=1#top', 'en')).toBe('/en/app/learn/navigation/pwd?x=1#top');
    // A page with no English keeps its only address, whatever follows it.
    expect(localizePath('/auth/callback?tab=classes', 'en')).toBe('/auth/callback?tab=classes');
    expect(localizePath('/app/teacher/pending#x', 'en')).toBe('/app/teacher/pending#x');
    // What follows the path cannot make an untranslated page look translated.
    expect(localizePath('/auth/callback?next=/app/join', 'en')).toBe('/auth/callback?next=/app/join');
    expect(localizePath('/auth/callback#/app/join', 'en')).toBe('/auth/callback#/app/join');
  });

  it('keeps the code when the reader changes language', () => {
    for (const [from, to, label] of [
      [`/app/join?code=${CODE}`, `/en/app/join?code=${CODE}`, 'EN — English version'],
      [`/en/app/join?code=${CODE}`, `/app/join?code=${CODE}`, 'FR — version française'],
      ['/app/profile', '/en/app/profile', 'EN — English version'],
    ]) {
      render(
        <MemoryRouter initialEntries={[from]}>
          <LanguageSwitch />
        </MemoryRouter>,
      );
      expect(screen.getByRole('link', { name: label }).getAttribute('href'), from).toBe(to);
      cleanup();
    }
    expect(otherLanguage('/app/join')).toEqual({ locale: 'en', to: '/en/app/join' });
    expect(otherLanguage('/en/app/join')).toEqual({ locale: 'fr', to: '/app/join' });
  });

  it('is declared under /en/app with the same guarded component as the French page', () => {
    const routes = readFileSync('src/app/routes.ts', 'utf8');
    expect(routes.match(/\{ path: 'join', Component: JoinClass \}/g)).toHaveLength(2);
    const source = readFileSync('src/app/components/JoinClass.tsx', 'utf8');
    expect(source).toMatch(/export function JoinClass\(\) \{\s*return \(\s*<RequireAuth>\s*<JoinClassContent \/>\s*<\/RequireAuth>/);
  });
});
