/**
 * The account pages in English: « Mon profil » with its classes and its
 * teacher-access block, and « Mes signalements ». Same components as in
 * French, other words; the guard that asks to sign in first is the same on
 * both addresses.
 */
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { cleanup, fireEvent, render, screen, waitFor } from '@testing-library/react';
import { readFileSync } from 'node:fs';
import { HelmetProvider } from 'react-helmet-async';
import { MemoryRouter } from 'react-router';

const auth = vi.hoisted(() => ({ session: null as unknown, user: null as unknown, initialized: true }));
vi.mock('../../app/context/AuthContext', () => ({ useAuth: () => auth }));

const updateUser = vi.hoisted(() => vi.fn(async (_request: { data: { chosen_name: string } }) => ({ error: null })));
vi.mock('../../lib/supabase', () => ({ supabase: { auth: { updateUser } } }));

vi.mock('../../app/context/EnvironmentContext', async (original) => ({
  ...(await original<typeof import('../../app/context/EnvironmentContext')>()),
  useEnvironment: () => ({ selectedEnv: 'linux' }),
}));

type ClassesState = import('../../lib/hooks/useMyClassesAndRequest').UseMyClassesAndRequestResult;
const classes = vi.hoisted(() => ({ state: null as unknown }));
vi.mock('@/lib/hooks/useMyClassesAndRequest', async (original) => ({
  ...(await original<typeof import('../../lib/hooks/useMyClassesAndRequest')>()),
  useMyClassesAndRequest: () => classes.state,
}));
vi.mock('@/lib/hooks/useMyAssignments', () => ({
  useMyAssignments: () => ({ loading: false, failed: false, assignments: [] }),
}));
// Evaluations have their own tests (evaluations.test.tsx).
vi.mock('@/lib/hooks/useMyEvaluations', () => ({
  useMyEvaluations: () => ({ loading: false, failed: false, evaluations: [] }),
}));
// Certificates have their own tests (certificates.test.tsx).
vi.mock('@/lib/hooks/useMyCertificates', () => ({
  useMyCertificates: () => ({ loading: true, failed: false, certificates: [], busy: false, issue: vi.fn(), remove: vi.fn() }),
}));

type TicketsState = import('../../lib/hooks/useMySupportTickets').UseMySupportTicketsResult;
const tickets = vi.hoisted(() => ({ state: null as unknown }));
vi.mock('@/lib/hooks/useMySupportTickets', () => ({ useMySupportTickets: () => tickets.state }));

import { ProfilePage } from '../../app/components/ProfilePage';
import { MySupportTickets } from '../../app/components/support/MySupportTickets';
import { ACCOUNT_COPY, ACCOUNT_ERRORS_EN, formatTicketDate, localizeAccountError } from '../../app/i18n/account';
import { APP_COPY } from '../../app/i18n/app';
import { LocaleProvider, type Locale } from '../../app/i18n/locale';
import { localizePath } from '../../app/i18n/paths';
import { auditPairs, frenchLeftovers, pairsOf, skeleton, wordsOf } from './toolkit';

/** A school of Liège named in the example of the teacher note: a proper noun. */
const NAMES = ['Athénée', 'Liège'];

const user = { id: 'user-1', email: 'sam@example.com', user_metadata: { full_name: 'Sam' }, app_metadata: { provider: 'github' } };

function classesState(over: Partial<ClassesState> = {}): ClassesState {
  return {
    loading: false,
    loadFailed: false,
    classes: [],
    request: { role: 'student', note: null, requestedAt: null, school: null },
    busy: false,
    error: null,
    accountName: 'Sam',
    requestTeacher: vi.fn(async () => true),
    joinSchool: vi.fn(async () => true),
    cancelRequest: vi.fn(async () => true),
    leaveClass: vi.fn(async () => true),
    ...over,
  };
}

function ticketsState(over: Partial<TicketsState> = {}): TicketsState {
  return { tickets: [], loading: false, error: null, refresh: vi.fn(async () => {}), ...over };
}

const ticket = (over: Record<string, unknown> = {}) => ({
  id: 't1',
  user_id: 'user-1',
  type: 'bug',
  status: 'open',
  description: 'The terminal froze after ls.',
  screenshot_url: null,
  created_at: '2026-12-19T10:05:00Z',
  resolved_at: null,
  admin_reply: null,
  replied_at: null,
  owner_update_at: null,
  owner_seen_at: null,
  has_owner_update: false,
  ...over,
});

beforeEach(() => {
  sessionStorage.clear();
  auth.session = { user };
  auth.user = user;
  classes.state = classesState();
  tickets.state = ticketsState();
  updateUser.mockClear();
});
afterEach(cleanup);

function page(locale: Locale, node: React.ReactNode, frPath: string) {
  return render(
    <HelmetProvider>
      <MemoryRouter initialEntries={[localizePath(frPath, locale)]}>
        <LocaleProvider locale={locale}>{node}</LocaleProvider>
      </MemoryRouter>
    </HelmetProvider>,
  );
}
const profile = (locale: Locale) => page(locale, <ProfilePage />, '/app/profile');
const reports = (locale: Locale) => page(locale, <MySupportTickets />, '/app/support');

/** The page drawn in French then in English, after the same gestures: same structure, no French left. */
async function sameInBoth(draw: (locale: Locale) => ReturnType<typeof render>, act: (locale: Locale) => void | Promise<void> = () => {}) {
  const fr = draw('fr');
  await act('fr');
  const frSkeleton = skeleton(fr.container);
  const frWords = wordsOf(fr.container);
  cleanup();
  const en = draw('en');
  await act('en');
  expect(skeleton(en.container)).toBe(frSkeleton);
  expect(frenchLeftovers(wordsOf(en.container), NAMES)).toEqual([]);
  return { frWords, en };
}

describe('account pages: every text has its English', () => {
  it('translates the words faithfully', () => {
    expect(
      auditPairs(pairsOf(ACCOUNT_COPY.fr, ACCOUNT_COPY.en), { allow: NAMES, sameInBoth: ['Bug', 'Suggestion', 'Question'] }),
    ).toEqual([]);
  });

  it('leaves every French word as it was before the translation', () => {
    const { fr } = ACCOUNT_COPY;
    expect({
      ...fr,
      teaching: {
        ...fr.teaching,
        joinedOn: fr.teaching.joinedOn('3 mars 2026'),
        confirmLeaveAria: fr.teaching.confirmLeaveAria('5B'),
        stayAria: fr.teaching.stayAria('5B'),
        leaveAria: fr.teaching.leaveAria('5B'),
        pending: [fr.teaching.pending('3 mars 2026'), fr.teaching.pending(null)],
        yourNote: fr.teaching.yourNote('note'),
        noteHelp: fr.teaching.noteHelp(10, 300, 12),
      },
      tickets: { ...fr.tickets, resolvedOn: fr.tickets.resolvedOn('3 mars 2026 à 10:05'), repliedOn: fr.tickets.repliedOn('3 mars 2026 à 10:05') },
    }).toMatchSnapshot();
  });

  it('uses the names the menu gives to these pages', () => {
    for (const locale of ['fr', 'en'] as const) {
      const t = ACCOUNT_COPY[locale];
      expect(t.profile.heading).toBe(APP_COPY[locale].userMenu.profile);
      expect(t.profile.aiSettings).toBe(APP_COPY[locale].userMenu.aiSettings);
      expect(t.profile.user).toBe(APP_COPY[locale].userMenu.fallbackName);
      expect(t.tickets.heading).toBe(APP_COPY[locale].sidebar.tickets);
      expect(t.tickets.emptyHint).toContain(APP_COPY[locale].sidebar.help);
    }
  });

  it('has an English text for every message the account hooks can answer', () => {
    const classesSource = readFileSync('src/lib/hooks/useMyClassesAndRequest.ts', 'utf-8');
    const ticketsSource = readFileSync('src/lib/hooks/useMySupportTickets.ts', 'utf-8');
    const constants = [...classesSource.matchAll(/const [A-Z_]+_ERROR = '([^']+)';/g)].map((m) => m[1]);
    const inline = [...classesSource.matchAll(/setError\(([`'])((?:(?!\1).)+)\1\)/g)].map((m) =>
      m[2].replace('${TEACHER_NOTE_MIN}', '10').replace('${TEACHER_NOTE_MAX}', '300'),
    );
    const thrown = [...ticketsSource.matchAll(/new Error\('([^']+)'\)/g)].map((m) => m[1]);
    const messages = [...constants, ...inline, ...thrown];
    expect(constants.length).toBe(5);
    expect(inline.length).toBe(1);
    expect(thrown.length).toBe(1);
    // Every setError of the hook is one of those: a constant, null, the note message,
    // or explain(), which picks one of the constants.
    const calls = [...classesSource.matchAll(/setError\(([^)]*)\)/g)].map((m) => m[1]);
    for (const call of calls) expect(call, call).toMatch(/^(null|[A-Z_]+_ERROR|`Ta note .*`|explain\(opError)$/);

    for (const message of messages) {
      const en = localizeAccountError(message, 'en');
      expect(en, message).not.toBe(message);
      expect(frenchLeftovers(en), message).toEqual([]);
      expect(localizeAccountError(message, 'fr')).toBe(message);
    }
    expect(localizeAccountError('Ta note doit faire entre 10 et 300 caractères.', 'en')).toBe(
      'Your note must be between 10 and 300 characters.',
    );
    for (const [french] of ACCOUNT_ERRORS_EN) expect(messages.some((m) => french.test(m)), String(french)).toBe(true);
    // A message of the database service is shown as it is.
    expect(localizeAccountError('JWT expired', 'en')).toBe('JWT expired');
  });

  it('writes dates in the language of the page', () => {
    expect(formatTicketDate('2026-12-19T10:05:00Z', 'en')).toMatch(/19 December 2026/);
    expect(formatTicketDate('2026-12-19T10:05:00Z', 'fr')).toMatch(/19 décembre 2026/);
  });
});

describe('profile page: the same in both languages', () => {
  it('for a learner without a class', async () => {
    const { en } = await sameInBoth(profile);
    expect(screen.getByRole('heading', { level: 1 }).textContent).toBe('My profile');
    expect(en.container.textContent).toContain('Signed in with GitHub');
    await waitFor(() => expect(document.title).toBe('My profile — Terminal Learning'));
  });

  it('for a learner in classes, asked to confirm before leaving one', async () => {
    classes.state = classesState({
      classes: [
        { classId: 'c1', name: '5B', archived: false, enrolledAt: '2026-03-03T08:00:00Z' },
        { classId: 'c2', name: '6A', archived: true, enrolledAt: '2026-09-01T08:00:00Z' },
      ],
    });
    const leave = { fr: 'Quitter la classe 5B', en: 'Leave the class 5B' };
    const { en, frWords } = await sameInBoth(profile, (locale) => {
      fireEvent.click(screen.getByRole('button', { name: leave[locale] }));
    });
    expect(frWords).toContain('Rejointe le 3 mars 2026');
    expect(en.container.textContent).toContain('Joined on 3 March 2026');
    expect(en.container.textContent).toContain('Closed');
    expect(screen.getByRole('button', { name: 'Confirm: leave the class 5B' })).toBeTruthy();
    expect(screen.getByRole('button', { name: 'Stay in the class 5B' })).toBeTruthy();
  });

  it('for each kind of account: request pending, teacher, head of an institution', async () => {
    const states: Partial<ClassesState>[] = [
      { request: { role: 'pending_teacher', note: 'Computing, years 5 and 6', requestedAt: '2026-12-01T08:00:00Z', school: null } },
      { request: { role: 'pending_teacher', note: null, requestedAt: null, school: null } },
      { request: { role: 'teacher', note: null, requestedAt: null, school: null } },
      { request: { role: 'pending_teacher', note: null, requestedAt: null, school: 'Campus' } },
      { request: { role: 'teacher', note: null, requestedAt: null, school: 'Campus' } },
      { request: { role: 'super_admin', note: null, requestedAt: null, school: null } },
      { request: { role: 'institution_admin', note: null, requestedAt: null, school: null } },
    ];
    for (const state of states) {
      classes.state = classesState(state);
      await sameInBoth(profile);
      cleanup();
    }
    classes.state = classesState(states[0]);
    const pending = profile('en');
    expect(pending.container.textContent).toContain('Your request has been under review since 1 December 2026.');
    expect(pending.container.textContent).toContain('Your note: “Computing, years 5 and 6”');
    fireEvent.click(screen.getByRole('button', { name: 'Withdraw my request' }));
    expect(screen.getByRole('button', { name: 'Confirm withdrawal of the request' })).toBeTruthy();
  });

  it('with the teacher-access form open', async () => {
    const open = { fr: 'Je suis enseignant', en: 'I am a teacher' };
    const { en } = await sameInBoth(profile, (locale) => {
      fireEvent.click(screen.getByRole('button', { name: open[locale] }));
    });
    expect(en.container.textContent).toContain('10 to 300 characters (0).');
    expect(screen.getByLabelText('Where and what do you teach?')).toBeTruthy();
  });

  it('while the name is edited, and refused', async () => {
    const edit = { fr: 'Modifier le nom affiché', en: 'Edit the display name' };
    const save = { fr: 'Enregistrer', en: 'Save' };
    const label = { fr: 'Nom affiché', en: 'Display name' };
    await sameInBoth(profile, (locale) => {
      fireEvent.click(screen.getByRole('button', { name: edit[locale] }));
      fireEvent.change(screen.getByLabelText(label[locale]), { target: { value: '   ' } });
      fireEvent.click(screen.getByRole('button', { name: save[locale] }));
    });
    expect(screen.getByRole('alert').textContent).toBe('The name cannot be empty');
    fireEvent.change(screen.getByLabelText('Display name'), { target: { value: 'x'.repeat(51) } });
    fireEvent.click(screen.getByRole('button', { name: 'Save' }));
    expect(screen.getByRole('alert').textContent).toBe('Maximum 50 characters');
    expect(updateUser).not.toHaveBeenCalled();
  });

  it('keeps the French refusals of a name as they were', () => {
    profile('fr');
    fireEvent.click(screen.getByRole('button', { name: 'Modifier le nom affiché' }));
    fireEvent.change(screen.getByLabelText('Nom affiché'), { target: { value: '' } });
    fireEvent.click(screen.getByRole('button', { name: 'Enregistrer' }));
    expect(screen.getByRole('alert').textContent).toBe('Le nom ne peut pas être vide');
    fireEvent.change(screen.getByLabelText('Nom affiché'), { target: { value: 'x'.repeat(51) } });
    fireEvent.click(screen.getByRole('button', { name: 'Enregistrer' }));
    expect(screen.getByRole('alert').textContent).toBe('Maximum 50 caractères');
  });

  it('saves the same name whatever the language', async () => {
    for (const [locale, edit, label, save] of [
      ['fr', 'Modifier le nom affiché', 'Nom affiché', 'Enregistrer'],
      ['en', 'Edit the display name', 'Display name', 'Save'],
    ] as const) {
      updateUser.mockClear();
      profile(locale);
      fireEvent.click(screen.getByRole('button', { name: edit }));
      fireEvent.change(screen.getByLabelText(label), { target: { value: '  Sam Lee ' } });
      fireEvent.click(screen.getByRole('button', { name: save }));
      await waitFor(() => expect(updateUser).toHaveBeenCalledWith({ data: { chosen_name: 'Sam Lee' } }));
      cleanup();
    }
  });

  it('shows what the classes service answers in the language of the page', async () => {
    const generic = 'L’action n’a pas abouti. Vérifie ta connexion, puis réessaie.';
    classes.state = classesState({ error: generic });
    await sameInBoth(profile);
    expect(screen.getByRole('alert').textContent).toBe('That did not work. Check your connection, then try again.');
    cleanup();
    classes.state = classesState({
      loadFailed: true,
      error: 'Impossible de charger tes classes et ta demande. Recharge la page pour réessayer.',
    });
    await sameInBoth(profile);
    expect(screen.getByRole('alert').textContent).toBe(
      'Your classes and your request could not be loaded. Reload the page to try again.',
    );
    cleanup();
    classes.state = classesState({ error: generic });
    profile('fr');
    expect(screen.getByRole('alert').textContent).toBe(generic);
  });

  it('links to the pages of the language being read', () => {
    classes.state = classesState({ request: { role: 'teacher', note: null, requestedAt: null, school: null } });
    const hrefs = (container: HTMLElement) => Array.from(container.querySelectorAll('a')).map((a) => a.getAttribute('href'));
    expect(hrefs(profile('en').container)).toEqual(['/en/app', '/en/app/join', '/en/app/teacher', '/en/guide-enseignant', '/en/app/settings']);
    cleanup();
    expect(hrefs(profile('fr').container)).toEqual(['/app', '/app/join', '/app/teacher', '/guide-enseignant', '/app/settings']);
  });
});

describe('my reports: the same in both languages', () => {
  it('while loading, empty and in error', async () => {
    tickets.state = ticketsState({ loading: true });
    await sameInBoth(reports);
    expect(screen.getByText('Loading…')).toBeTruthy();
    cleanup();

    tickets.state = ticketsState();
    const { en } = await sameInBoth(reports);
    expect(en.container.textContent).toContain('No reports yet.');
    expect(en.container.textContent).toContain('Use “Help & feedback” in the menu');
    await waitFor(() => expect(document.title).toBe('My reports — Terminal Learning'));
    cleanup();

    tickets.state = ticketsState({ error: new Error('Chargement des signalements impossible') });
    await sameInBoth(reports);
    expect(screen.getByRole('alert').textContent).toBe('The reports could not be loaded');
  });

  it('with reports of every type and status', async () => {
    tickets.state = ticketsState({
      tickets: [
        ticket(),
        ticket({ id: 't2', type: 'suggestion', status: 'in_progress', screenshot_url: 'https://example.com/x.png' }),
        ticket({ id: 't3', type: 'question', status: 'resolved', resolved_at: '2026-12-20T09:00:00Z' }),
        ticket({ id: 't4', status: 'closed', admin_reply: 'Try ls -a.', replied_at: '2026-12-21T09:00:00Z', has_owner_update: true }),
      ] as TicketsState['tickets'],
    });
    const { en, frWords } = await sameInBoth(reports);
    for (const word of ['En attente', 'En cours', 'Résolu', 'Fermé', 'Capture jointe', 'Résolu le 20 décembre 2026', 'Nouveau', 'Notre réponse le 21 décembre 2026', "C'est pris en compte"]) {
      expect(frWords, word).toContain(word);
    }
    const text = en.container.textContent ?? '';
    for (const word of ['Pending', 'In progress', 'Resolved', 'Closed', 'Screenshot attached', 'Resolved on 20 December 2026', '19 December 2026', 'New', 'Our reply on 21 December 2026', 'We have taken it on', 'Try ls -a.']) {
      expect(text, word).toContain(word);
    }
    // What the person wrote is shown as written.
    expect(text).toContain('The terminal froze after ls.');
  });
});

describe('the English account pages are guarded like the French ones', () => {
  it('have an English address, like the teacher space', () => {
    expect(localizePath('/app/profile', 'en')).toBe('/en/app/profile');
    expect(localizePath('/app/support', 'en')).toBe('/en/app/support');
    expect(localizePath('/app/settings', 'en')).toBe('/en/app/settings');
    expect(localizePath('/app/join', 'en')).toBe('/en/app/join');
    expect(localizePath('/app/teacher', 'en')).toBe('/en/app/teacher');
  });

  it('are declared under /en/app with the same components as under /app', () => {
    const routes = readFileSync('src/app/routes.ts', 'utf-8');
    const english = routes.slice(routes.indexOf("path: '/en'"), routes.indexOf("path: '/auth/callback'"));
    const french = routes.slice(routes.indexOf("path: '/auth/callback'"));
    for (const line of ["{ path: 'profile', Component: ProfilePage }", "{ path: 'support', Component: MySupportTickets }"]) {
      expect(english, line).toContain(line);
      expect(french, line).toContain(line);
    }
    // Every page of the application now has its English address: same lines on both sides.
    const lines = (block: string) => Array.from(block.matchAll(/\{ path: '([^']+)', Component: (\w+) \}/g), (m) => `${m[1]} ${m[2]}`);
    const appOf = (block: string) => {
      const app = block.slice(block.indexOf('Component: Layout'));
      return app.slice(0, app.indexOf('],'));
    };
    expect(lines(appOf(english)).length).toBeGreaterThan(8);
    expect(lines(appOf(english)).sort()).toEqual(lines(appOf(french)).sort());
  });

  it('show nothing of the account to a visitor who is not signed in', () => {
    auth.session = null;
    auth.user = null;
    for (const [draw, refusal] of [
      [profile, (locale: Locale) => ACCOUNT_COPY[locale].profile.mustSignIn],
      [reports, (locale: Locale) => ACCOUNT_COPY[locale].tickets.mustSignIn],
    ] as const) {
      const fr = draw('fr');
      const frSkeleton = skeleton(fr.container);
      expect(fr.container.textContent).toContain(refusal('fr'));
      expect(fr.container.querySelector('a')?.getAttribute('href')).toBe('/app');
      cleanup();
      const { container } = draw('en');
      expect(skeleton(container)).toBe(frSkeleton);
      expect(container.textContent).toContain(refusal('en'));
      expect(container.textContent).not.toContain('sam@example.com');
      // The only heading is the sign-in invitation, never an account title.
      expect(container.querySelector('h1')?.textContent).toBe('Sign in to continue');
      expect(container.querySelector('a')?.getAttribute('href')).toBe('/en/app');
      expect(frenchLeftovers(wordsOf(container))).toEqual([]);
      cleanup();
    }
  });
});
