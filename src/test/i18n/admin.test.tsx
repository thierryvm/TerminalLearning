/**
 * « Mon institution » and the « Panneau administrateur » in English: same
 * components as in French, other words. Both pages keep their role guard on
 * the two addresses, and every French message of their hooks has its English.
 */
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { cleanup, fireEvent, render, screen, waitFor } from '@testing-library/react';
import { readFileSync } from 'node:fs';
import { HelmetProvider } from 'react-helmet-async';
import { MemoryRouter } from 'react-router';

import type { PendingTeacher } from '../../lib/hooks/usePendingTeachers';
import type { SupportTicket } from '../../lib/hooks/useSupportTickets';

const auth = vi.hoisted(() => ({ user: null as unknown, initialized: true }));
vi.mock('../../app/context/AuthContext', () => ({ useAuth: () => auth }));

const role = vi.hoisted(() => ({ role: null as string | null, loading: false }));
vi.mock('@/lib/hooks/useUserRole', () => ({ useUserRole: () => role }));

const pending = vi.hoisted(() => ({
  pendingTeachers: [] as unknown[],
  loading: false,
  approving: null as string | null,
  declining: null as string | null,
  lastDeclined: null as string | null,
  error: null as Error | null,
  lastSuccess: null as { displayName: string } | null,
  approve: vi.fn(async () => true),
  decline: vi.fn(async () => true),
  refresh: vi.fn(async () => {}),
  clearLastSuccess: vi.fn(),
}));
vi.mock('@/lib/hooks/usePendingTeachers', () => ({ usePendingTeachers: () => pending }));

const tickets = vi.hoisted(() => ({
  tickets: [] as unknown[],
  loading: false,
  error: null as Error | null,
  updatingId: null as string | null,
  deletingId: null as string | null,
  updateStatus: vi.fn(async () => true),
  deleteTicket: vi.fn(async () => true),
  sendReply: vi.fn(async () => true),
  refresh: vi.fn(async () => {}),
  freshUrl: null as string | null,
}));
vi.mock('@/lib/hooks/useSupportTickets', () => ({
  REPLY_MAX: 4000,
  useSupportTickets: () => tickets,
  getFreshScreenshotUrl: async () => tickets.freshUrl,
}));

const analytics = vi.hoisted(() => ({
  stats: null as unknown,
  heatmap: [] as unknown[],
  loading: false,
  error: null as Error | null,
  refresh: vi.fn(async () => {}),
}));
const failures = vi.hoisted(() => ({ rows: [] as FailureRow[], loading: false, failed: false }));
vi.mock('@/lib/hooks/useFailures', () => ({ useFailures: () => failures }));
const signUps = vi.hoisted(() => ({ weeks: null as SignUpWeek[] | null, failed: false }));
vi.mock('@/lib/hooks/useSignUps', () => ({ useSignUps: () => signUps }));

vi.mock('@/lib/hooks/useAdminAnalytics', () => ({ useAdminAnalytics: () => analytics }));

const waiting = vi.hoisted(() => ({ count: 0 as number | null }));
vi.mock('@/lib/hooks/useOpenTickets', () => ({ useOpenTickets: () => waiting.count }));

vi.mock('@/lib/hooks/useTeacherClasses', () => ({
  useTeacherClasses: () => ({ classes: [], loading: false, error: null }),
}));

// Schools have their own tests (institutionsSection, schoolStaff).
vi.mock('@/lib/hooks/useInstitutionStaff', () => ({
  useInstitutionStaff: () => ({ loading: false, failed: false, school: null, busy: false, refresh: vi.fn() }),
}));
vi.mock('@/lib/hooks/useInstitutions', () => ({
  useInstitutions: () => ({ loading: false, failed: false, schools: [], busy: false }),
}));

import type { FailureRow } from '@/lib/failures/journal';
import type { SignUpWeek } from '@/lib/hooks/useSignUps';
import { AdminPanel } from '../../app/components/AdminPanel';
import { AdminTicketsPage } from '../../app/components/admin/AdminTicketsPage';
import { StaffQuickActions } from '../../app/components/dashboard/StaffQuickActions';
import { InstitutionAdminPanel } from '../../app/components/InstitutionAdminPanel';
import { ACCOUNT_COPY } from '../../app/i18n/account';
import { ADMIN_COPY, ADMIN_ERRORS_EN, localizeAdminError, localizeProfileName } from '../../app/i18n/admin';
import { LocaleProvider, type Locale } from '../../app/i18n/locale';
import { hasEnglish, localizePath, otherLanguage } from '../../app/i18n/paths';
import { formatTicketDate as formatFrenchDate, TICKET_STATUS_LABELS, TICKET_TYPE_LABELS } from '../../lib/support/ticketDisplay';
import { readdirSync } from 'node:fs';
import { auditPairs, frenchLeftovers, pairsOf, skeleton, wordsOf } from './toolkit';

const teacher = (over: Partial<PendingTeacher> = {}): PendingTeacher =>
  ({
    id: 'p1',
    display_name: 'Camille Dupont',
    username: 'camille',
    sector: 'Informatique',
    institution_id: 'i1',
    role_requested_at: '2026-12-18T10:00:00Z',
    teacher_request_note: 'Professeur de réseaux en 5e',
    created_at: '2026-12-01T10:00:00Z',
    ...over,
  }) as PendingTeacher;

const ticket = (over: Partial<SupportTicket> = {}): SupportTicket => ({
  id: 'abcdef12-0000-0000-0000-000000000000',
  user_id: 'u1',
  type: 'bug',
  description: 'Le bouton ne répond plus',
  screenshot_url: null,
  status: 'open',
  created_at: '2026-12-18T10:00:00Z',
  resolved_at: null,
  resolved_by: null,
  admin_reply: null,
  replied_at: null,
  owner_update_at: null,
  owner_seen_at: null,
  has_owner_update: false,
  ...over,
});

/** What people typed (names, sector, note, report) is shown as written in every language. */
const TYPED = ['Camille', 'Dupont', 'Informatique', 'Professeur', 'de', 'réseaux', 'en', 'Le', 'bouton', 'ne', 'répond', 'plus'];

beforeEach(() => {
  auth.user = { id: 'admin-1' };
  auth.initialized = true;
  waiting.count = 0;
  role.role = 'super_admin';
  role.loading = false;
  Object.assign(pending, {
    pendingTeachers: [],
    loading: false,
    approving: null,
    declining: null,
    lastDeclined: null,
    error: null,
    lastSuccess: null,
  });
  Object.assign(tickets, { tickets: [], loading: false, error: null, updatingId: null, deletingId: null, freshUrl: null });
  Object.assign(analytics, { stats: null, heatmap: [], loading: false, error: null });
  pending.approve.mockClear();
  pending.decline.mockClear();
  tickets.deleteTicket.mockClear();
});
afterEach(cleanup);

type Page = 'institution' | 'admin' | 'admin/signalements';
const PAGES = { institution: InstitutionAdminPanel, admin: AdminPanel, 'admin/signalements': AdminTicketsPage };
function draw(page: Page, locale: Locale) {
  const Drawn = PAGES[page];
  return render(
    <HelmetProvider>
      <MemoryRouter initialEntries={[localizePath(`/app/${page}`, locale)]}>
        <LocaleProvider locale={locale}><Drawn /></LocaleProvider>
      </MemoryRouter>
    </HelmetProvider>,
  );
}

/** Ids written in the code; those React generates (`:r1:`, `_r_1_`) change from one render to the next. */
const named = (id: string) => !/^[:_]r[\w:]*$/.test(id);

/** The page drawn in French then in English, after the same gestures: same structure, no French left. */
function sameInBoth(page: Page, act: (locale: Locale) => void | Promise<void> = () => {}) {
  return (async () => {
    const fr = draw(page, 'fr');
    await act('fr');
    const frSkeleton = skeleton(fr.container);
    const frWords = wordsOf(fr.container);
    const frIds = Array.from(fr.container.querySelectorAll('[id]'), (n) => n.id).filter(named);
    cleanup();
    const en = draw(page, 'en');
    await act('en');
    expect(skeleton(en.container)).toBe(frSkeleton);
    expect(frenchLeftovers(wordsOf(en.container), TYPED)).toEqual([]);
    expect(Array.from(en.container.querySelectorAll('[id]'), (n) => n.id).filter(named)).toEqual(frIds);
    return { frWords, words: wordsOf(en.container), text: en.container.textContent ?? '' };
  })();
}

describe('supervision pages: every text has its English', () => {
  it('translates the words faithfully', () => {
    expect(
      auditPairs(pairsOf(ADMIN_COPY.fr, ADMIN_COPY.en)),
    ).toEqual([]);
  });

  // The snapshot guards later edits; the French was compared with main by hand when it was written.
  it('leaves every French word as it is', () => {
    expect(ADMIN_COPY.fr).toMatchSnapshot();
    const call = (copy: unknown): unknown =>
      typeof copy === 'function'
        ? (copy as (...a: unknown[]) => unknown)('A', 'B', 'C')
        : copy && typeof copy === 'object'
          ? Object.fromEntries(Object.entries(copy).map(([k, v]) => [k, call(v)]))
          : copy;
    expect(call(ADMIN_COPY.fr)).toMatchSnapshot();
    expect(ADMIN_COPY.fr.institution.requestedOn('1 mai 2026', null)).toBe('Demande déposée le 1 mai 2026');
  });

  it('has an English line for every French message of the two hooks', () => {
    const messages = new Set<string>();
    for (const file of ['usePendingTeachers', 'useSupportTickets']) {
      const source = readFileSync(`src/lib/hooks/${file}.ts`, 'utf8');
      const code = source.replace(/\/\*[\s\S]*?\*\//g, '').replace(/^\s*\/\/.*$/gm, '');
      for (const m of code.matchAll(/new Error\(\s*(?:'([^']+)'|"([^"]+)")/g)) messages.add(m[1] ?? m[2]);
    }
    // The one message the hook already writes in English.
    expect(messages.delete('Failed to fetch pending teachers')).toBe(true);
    expect(messages.size).toBe(15);
    for (const message of messages) {
      const rules = ADMIN_ERRORS_EN.filter(([re]) => re.test(message));
      expect(rules, message).toHaveLength(1);
      expect(localizeAdminError(message, 'en')).toBe(rules[0][1]);
      expect(localizeAdminError(message, 'fr')).toBe(message);
      expect(frenchLeftovers(rules[0][1])).toEqual([]);
      // A full sentence stays a full sentence.
      expect(rules[0][1].endsWith('.'), message).toBe(message.endsWith('.'));
    }
    for (const [re] of ADMIN_ERRORS_EN) expect(Array.from(messages).some((m) => re.test(m)), String(re)).toBe(true);
    expect(localizeAdminError("Vous n'avez pas la permission d'approuver ce profil.", 'en')).toBe(
      'You are not allowed to approve this profile.',
    );
    expect(localizeAdminError('Suppression impossible. Réessaye dans un instant.', 'en')).toBe(
      'The report could not be deleted. Try again in a moment.',
    );
    // A raw message of the database client is shown as received, as in French.
    expect(localizeAdminError('JWT expired', 'en')).toBe('JWT expired');
  });

  it('gives the placeholder name its English and leaves a real name alone', () => {
    const source = readFileSync('src/lib/hooks/usePendingTeachers.ts', 'utf8');
    expect(source).toContain(`'${ADMIN_COPY.fr.institution.unnamed}'`);
    expect(localizeProfileName('Profil sans nom', 'en')).toBe('Unnamed profile');
    expect(localizeProfileName('Profil sans nom', 'fr')).toBe('Profil sans nom');
    expect(localizeProfileName('Camille Dupont', 'en')).toBe('Camille Dupont');
  });

  it('keeps the French labels of a report as the admin page always showed them', () => {
    expect(ACCOUNT_COPY.fr.tickets.statuses).toEqual(TICKET_STATUS_LABELS);
    expect(ACCOUNT_COPY.fr.tickets.types).toEqual(TICKET_TYPE_LABELS);
  });

  it('keeps no French sentence in the three components', () => {
    for (const file of ['InstitutionAdminPanel', 'AdminPanel', 'SupportTicketsSection']) {
      const source = readFileSync(`src/app/components/${file}.tsx`, 'utf8');
      const code = source
        .replace(/\/\*[\s\S]*?\*\//g, '')
        .replace(/^\s*\/\/.*$/gm, '')
        .replace(/^import [\s\S]*?;$/gm, '')
        // Type annotations (`() => Promise<boolean>;`) are not text on the page.
        .replace(/=> [A-Za-z<>[\] |]+;/g, ';');
      const texts = [
        ...Array.from(code.matchAll(/>\s*([^<>{}=;()]*[\p{L}][^<>{}=;()]*)\s*</gu), (m) => m[1].trim()),
        ...Array.from(code.matchAll(/(?:aria-label|title|content|alt|description|label|comingIn)="([^"]+)"/g), (m) => m[1]),
        ...Array.from(code.matchAll(/['`]([^'`\n]*\p{L}+ \p{L}+[^'`\n]*)['`]/gu), (m) => m[1]),
        ...Array.from(code.matchAll(/[?:]\s*'(\p{Lu}[^'\n]*)'/gu), (m) => m[1]),
        // A line of plain words between two tags or braces.
        ...Array.from(code.matchAll(/^\s*(\p{Lu}[\p{L}\d ’'…().:,?!-]*)$/gmu), (m) => m[1]),
      ].filter(
        (text) =>
          /\p{L}/u.test(text) &&
          text !== 'noindex,nofollow' &&
          // Class names and technical values, not words shown to a reader.
          !/^[a-z0-9 :/\-[\]().,_%!&>*#]+$/.test(text),
      );
      expect(texts, file).toEqual([]);
    }
  });
});

describe('« Mon institution »: same page, other words', () => {
  it('draws the empty list for the two roles', async () => {
    role.role = 'institution_admin';
    const own = await sameInBoth('institution');
    expect(own.frWords).toContain('Ton école');
    expect(own.text).toContain('My institution');
    expect(own.text).toContain('Your school');
    expect(own.text).toContain('You invite, accept and remove the teachers of your school, and only those.');
    expect(own.text).toContain('No pending requests.');
    expect(own.words).toContain('Scope: Your school');
    cleanup();
    role.role = 'super_admin';
    const all = await sameInBoth('institution');
    expect(all.frWords).toContain('Toutes les écoles');
    expect(all.text).toContain('All schools');
    expect(all.words).toContain('Scope: All schools');
  });

  it('draws a request with its date, sector, note and buttons', async () => {
    pending.pendingTeachers = [
      teacher(),
      teacher({ id: '11111111-1111-1111-1111-111111111101', display_name: null, username: null, sector: null, teacher_request_note: null }),
    ];
    const { text, words, frWords } = await sameInBoth('institution');
    expect(frWords).toContain('Demande déposée le 18 décembre 2026 — secteur Informatique');
    expect(frWords).toContain('« Professeur de réseaux en 5e »');
    expect(frWords).toContain('Profil sans nom');
    expect(text).toContain('Request submitted on 18 December 2026 — sector Informatique');
    expect(text).toContain('“Professeur de réseaux en 5e”');
    expect(text).toContain('Unnamed profile');
    expect(text).toContain('Test account');
    expect(text).toContain('it stays pending, do not approve it and do not decline it.');
    expect(words).toContain('Approve Camille Dupont');
    expect(words).toContain('Decline the request from Camille Dupont');
    expect(words).toContain('Approve Unnamed profile');
    expect(text).toContain('Teachers awaiting approval');
    // What the two buttons say, not only how they are announced.
    expect(screen.getByRole('button', { name: 'Approve Camille Dupont' }).textContent).toBe('Approve');
    expect(screen.getByRole('button', { name: 'Decline the request from Camille Dupont' }).textContent).toBe('Decline');
  });

  it('asks to confirm before declining, then declines the same person', async () => {
    pending.pendingTeachers = [teacher()];
    const { words } = await sameInBoth('institution', (locale) => {
      fireEvent.click(
        screen.getByRole('button', {
          name: locale === 'en' ? 'Decline the request from Camille Dupont' : 'Refuser la demande de Camille Dupont',
        }),
      );
    });
    expect(words).toContain('Confirm declining the request from Camille Dupont');
    expect(words).toContain('Cancel declining the request from Camille Dupont');
    fireEvent.click(screen.getByRole('button', { name: 'Confirm declining the request from Camille Dupont' }));
    expect(pending.decline).toHaveBeenLastCalledWith('p1');
    cleanup();
    draw('institution', 'en');
    fireEvent.click(screen.getByRole('button', { name: 'Approve Camille Dupont' }));
    expect(pending.approve).toHaveBeenLastCalledWith('p1');
  });

  it('says what just happened and what went wrong', async () => {
    pending.lastSuccess = { displayName: 'Camille Dupont' };
    pending.lastDeclined = 'Profil sans nom';
    pending.pendingTeachers = [teacher()];
    pending.approving = 'p1';
    const { text, words, frWords } = await sameInBoth('institution');
    expect(frWords).toContain('Demande de Profil sans nom refusée.');
    expect(text).toContain('Camille Dupont approved as a teacher');
    expect(text).toContain('Request from Unnamed profile declined.');
    expect(text).toContain('Approving…');
    expect(words).toContain('Close the confirmation message');
    cleanup();
    pending.error = new Error("Ce profil n'est plus en attente d'approbation.");
    const failed = await sameInBoth('institution');
    expect(failed.frWords).toContain("Ce profil n'est plus en attente d'approbation.");
    expect(failed.text).toContain('This profile is no longer awaiting approval.');
    expect(failed.text).not.toContain('approved as a teacher');
    cleanup();
    Object.assign(pending, { loading: true, pendingTeachers: [], error: null, lastSuccess: null, lastDeclined: null });
    expect((await sameInBoth('institution')).text).toContain('Loading…');
  });
});

describe('« Panneau administrateur »: same page, other words', () => {
  const stats = {
    total_users: 1234,
    active_users_7d: 56,
    lessons_completed_30d: 789,
    lessons_completed_total: 4321,
    top_lessons: [{ lesson_id: 'navigation/pwd', completions: 42 }],
  };

  it('draws the figures, the heatmap and the coming widgets', async () => {
    analytics.stats = stats;
    analytics.heatmap = [{ day: new Date().toISOString().slice(0, 10), completions: 7 }];
    failures.rows = [{
      day: '2026-12-25', system: 'python', kind: 'load_failed', place: 'donnees/python', browser: 'Firefox 147', os: 'Windows',
      detail: 'TypeError', times: 3,
    }];
    signUps.weeks = [
      { week: '2026-12-28', accounts: 5, from_reels: 2 },
      { week: '2026-12-21', accounts: 4, from_reels: null },
    ];
    const { text, words, frWords } = await sameInBoth('admin');
    expect(frWords).toContain('Panneau administrateur');
    for (const said of ['Du 28 décembre', 'en cours']) expect(frWords).toContain(said);
    expect(frWords).toContain('non compté');
    const rows = [...document.querySelectorAll('[aria-labelledby="sign-ups-heading"] tbody tr')];
    expect(rows.map((row) => row.textContent)).toEqual(['From 28 December (in progress)52', 'From 21 December4not counted']);
    expect(frWords).toContain('Python ne s\'est pas chargé');
    expect(text).toContain('Python did not load');
    expect(text).toContain('3 times, last on 25 December 2026');
    expect(text).toContain('Copy for Claude');
    expect(frWords).toContain('1 234'.replace(' ', '\u202f'));
    expect(text).toContain('Administrator panel');
    expect(text).toContain('Supervision and monitoring of the platform.');
    expect(text).toContain('Supabase health');
    expect(text).toContain('1,234');
    expect(text).toContain('Lessons completed (30 days)');
    // The ids of the widget headings come from the French titles, in both languages.
    for (const id of ['widget-santé-supabase', 'widget-événements-sentry', 'widget-santé-application', 'widget-activité-élèves']) {
      expect(document.getElementById(id), id).toBeTruthy();
      expect(document.querySelector(`[aria-labelledby="${id}"]`), id).toBeTruthy();
    }
    expect(text).toContain('Top lessons');
    expect(text).toContain('Sentry events');
    expect(text).toContain('Application health');
    expect(text).toContain('Not shown here yet. Until then, read it on supabase.com.');
    expect(text).toContain('Student activity');
    expect(text).toContain('7 completions · peak 7/day');
    expect(text).toContain('See detailed analytics on Vercel');
    expect(words).toMatch(/Activity heatmap: 7 lessons completed over the last \d+ weeks, busiest day 7\./);
    expect(words).toMatch(/\d{4}-\d\d-\d\d: 7 lesson\(s\)/);
    // The reports have their own page; the panel only leads to it.
    expect(text).toContain('No report is waiting.');
    expect(text).not.toContain('No reports yet.');
    expect(screen.getByRole('link', { name: /Reports/ }).getAttribute('href')).toBe('/en/app/admin/signalements');
    cleanup();
    waiting.count = 2;
    const busy = await sameInBoth('admin');
    expect(busy.frWords).toContain('2 signalements à traiter');
    expect(busy.text).toContain('2 reports to handle');
    cleanup();
    // Not known yet, or not readable: never « nothing is waiting ».
    waiting.count = null;
    const unknown = await sameInBoth('admin');
    expect(unknown.text).toContain('Read and reply');
    expect(unknown.text).not.toContain('No report is waiting.');
  });

  it('draws the waiting, failed and empty states', async () => {
    analytics.loading = true;
    expect((await sameInBoth('admin')).text).toContain('Loading…');
    cleanup();
    Object.assign(analytics, { loading: false, error: new Error('boom') });
    const failed = await sameInBoth('admin');
    expect(failed.frWords).toContain('Chargement impossible. Réessaie dans un instant.');
    expect(failed.text).toContain('Loading failed. Try again in a moment.');
    expect(failed.text).not.toContain('boom');
    cleanup();
    Object.assign(analytics, { error: null, stats: null, heatmap: [] });
    const empty = await sameInBoth('admin');
    expect(empty.text).toContain('No data yet.');
    expect(empty.words).toMatch(/No activity over the last \d+ weeks\./);
  });

  it('draws the reports page while it waits, when it fails and when it is empty', async () => {
    tickets.loading = true;
    expect((await sameInBoth('admin/signalements')).text).toContain('Loading…');
    cleanup();
    tickets.loading = false;
    tickets.error = new Error('Chargement des tickets impossible');
    expect((await sameInBoth('admin/signalements')).text).toContain('The reports could not be loaded');
    cleanup();
    tickets.error = null;
    const empty = await sameInBoth('admin/signalements');
    expect(empty.text).toContain('No reports yet.');
    expect(screen.getByRole('heading', { level: 1 }).textContent).toBe('Reports');
  });

  it('draws a reply already sent, and the form to change it', async () => {
    tickets.tickets = [ticket({ admin_reply: 'ls -a', replied_at: '2026-12-19T09:00:00Z', has_owner_update: true })];
    const { text, frWords } = await sameInBoth('admin/signalements', (locale) => {
      expect(document.body.textContent).toContain(locale === 'en' ? 'Reply sent on 19 December 2026' : 'Réponse envoyée le 19 décembre 2026');
      expect(document.body.textContent).toContain(locale === 'en' ? 'not seen yet' : 'pas encore vue');
      fireEvent.click(
        screen.getByRole('button', { name: locale === 'en' ? 'Edit the reply to report #abcdef12' : 'Modifier la réponse au signalement #abcdef12' }),
      );
    });
    expect(frWords).toContain('Retirer la réponse');
    for (const label of ['Your reply', 'Send the reply', 'Remove the reply', 'without an email']) expect(text, label).toContain(label);
  });

  it('draws the reports: filters, labels, dates, removal', async () => {
    tickets.tickets = [
      ticket(),
      ticket({ id: 'bbbbbbbb-0000-0000-0000-000000000000', type: 'suggestion', status: 'resolved', resolved_at: '2026-12-19T09:00:00Z' }),
      ticket({ id: 'cccccccc-0000-0000-0000-000000000000', type: 'question', status: 'in_progress' }),
    ];
    const { text, words, frWords } = await sameInBoth('admin/signalements', (locale) => {
      fireEvent.click(
        screen.getByRole('button', { name: locale === 'en' ? 'Delete report #abcdef12' : 'Supprimer le signalement #abcdef12' }),
      );
    });
    expect(frWords).toContain('Tous (3)');
    expect(frWords).toContain('En attente');
    // The French dates are the ones the page always drew; the English ones follow the same pattern.
    expect(frWords).toContain(`Résolu le ${formatFrenchDate('2026-12-19T09:00:00Z')}`);
    expect(frWords).toContain(formatFrenchDate('2026-12-18T10:00:00Z'));
    expect(formatFrenchDate('2026-12-18T10:00:00Z')).toMatch(/^18 décembre 2026 à \d\d:\d\d$/);
    expect(text).toContain('All (3)');
    for (const label of ['Pending', 'In progress', 'Resolved', 'Closed', 'Bug', 'Suggestion', 'Question', 'Status', 'Delete?']) {
      expect(text, label).toContain(label);
    }
    expect(text).toMatch(/Resolved on 19 December 2026 at \d\d:\d\d/);
    expect(text).toMatch(/18 December 2026 at \d\d:\d\d/);
    expect(words).toContain('Filter by status');
    expect(words).toContain('Confirm deleting report #abcdef12');
    expect(words).toContain('Cancel deleting report #abcdef12');
    expect(words).toContain('Delete report #bbbbbbbb');
    fireEvent.click(screen.getByRole('button', { name: 'Confirm deleting report #abcdef12' }));
    expect(tickets.deleteTicket).toHaveBeenLastCalledWith('abcdef12-0000-0000-0000-000000000000');
  });

  it('names an empty filter in the language of the page', async () => {
    tickets.tickets = [ticket()];
    const { text, frWords } = await sameInBoth('admin/signalements', (locale) => {
      fireEvent.click(screen.getByRole('button', { name: new RegExp(`^${locale === 'en' ? 'Closed' : 'Fermé'} \\(0\\)`) }));
    });
    expect(frWords).toContain('Aucun signalement « Fermé ».');
    expect(text).toContain('No “Closed” reports.');
  });

  it('shows the screenshot of a report, or says it is gone', async () => {
    tickets.tickets = [ticket({ screenshot_url: 'https://x.supabase.co/storage/v1/object/sign/support_screenshots/u1/a.png' })];
    const open = async (locale: Locale) => {
      fireEvent.click(screen.getByRole('button', { name: locale === 'en' ? 'View screenshot' : 'Voir la capture' }));
      await waitFor(() => expect(screen.queryByRole('button', { name: /capture|screenshot/i })).toBeNull());
    };
    const gone = await sameInBoth('admin/signalements', open);
    expect(gone.frWords).toContain('Capture indisponible (lien expiré ou supprimé).');
    expect(gone.text).toContain('Screenshot unavailable (link expired or deleted).');
    cleanup();
    tickets.freshUrl = 'https://x.supabase.co/fresh.png';
    const shown = await sameInBoth('admin/signalements', open);
    expect(shown.words).toContain('Screenshot attached to the report');
    expect(screen.getByAltText('Screenshot attached to the report').getAttribute('src')).toBe('https://x.supabase.co/fresh.png');
  });

  it('carries the removal failure in English', async () => {
    tickets.tickets = [ticket()];
    tickets.deletingId = 'abcdef12-0000-0000-0000-000000000000';
    tickets.error = new Error('Action non autorisée pour ce compte.');
    const { text } = await sameInBoth('admin/signalements');
    expect(text).toContain('This account is not allowed to do this.');
  });
});

describe('supervision pages: guarded on both addresses', () => {
  const HIDDEN = ['Administrator panel', 'Panneau administrateur', 'My institution', 'Mon institution', 'Camille Dupont', 'Reports', 'Signalements'];

  it('shows nothing of either page to a visitor, a learner or a teacher', async () => {
    pending.pendingTeachers = [teacher()];
    tickets.tickets = [ticket()];
    const cases: [unknown, string | null][] = [
      [null, null],
      [{ id: 'u' }, 'student'],
      [{ id: 'u' }, 'teacher'],
      [{ id: 'u' }, 'pending_teacher'],
      [{ id: 'u' }, null],
    ];
    for (const page of ['institution', 'admin', 'admin/signalements'] as const) {
      for (const [user, r] of cases) {
        for (const locale of ['fr', 'en'] as const) {
          auth.user = user;
          role.role = r;
          const { container } = draw(page, locale);
          const text = container.textContent ?? '';
          for (const word of HIDDEN) expect(text, `${page} ${locale} ${r}: ${word}`).not.toContain(word);
          expect(text.length, `${page} ${locale} ${r}`).toBeGreaterThan(0);
          if (locale === 'en') expect(frenchLeftovers(wordsOf(container))).toEqual([]);
          cleanup();
        }
      }
    }
  });

  it('keeps the platform panel closed to a school administrator, in both languages', () => {
    role.role = 'institution_admin';
    tickets.tickets = [ticket()];
    for (const [page, locale] of [['admin', 'fr'], ['admin', 'en'], ['admin/signalements', 'fr'], ['admin/signalements', 'en']] as const) {
      const { container } = draw(page, locale);
      for (const word of HIDDEN) expect(container.textContent, word).not.toContain(word);
      expect(container.textContent).not.toContain('Le bouton ne répond plus');
      cleanup();
    }
  });

  it('shows nothing while the role is still loading', () => {
    role.loading = true;
    pending.pendingTeachers = [teacher()];
    for (const page of ['institution', 'admin', 'admin/signalements'] as const) {
      const { container } = draw(page, 'en');
      for (const word of HIDDEN) expect(container.textContent, word).not.toContain(word);
      cleanup();
    }
  });

  it('opens the English panel from the English dashboard, the French one from the French', () => {
    for (const [locale, admin] of [['fr', '/app/admin'], ['en', '/en/app/admin']] as const) {
      const { container } = render(
        <MemoryRouter>
          <LocaleProvider locale={locale}>
            <StaffQuickActions />
          </LocaleProvider>
        </MemoryRouter>,
      );
      const hrefs = Array.from(container.querySelectorAll('a'), (a) => a.getAttribute('href'));
      expect(hrefs, locale).toEqual([locale === 'en' ? '/en/app/teacher' : '/app/teacher', admin]);
      cleanup();
    }
  });

  it('is declared under /en/app with the same guarded components as the French pages', () => {
    const routes = readFileSync('src/app/routes.ts', 'utf8');
    expect(routes.match(/\{ path: 'admin', Component: AdminPanel \}/g)).toHaveLength(2);
    expect(routes.match(/\{ path: 'institution', Component: InstitutionAdminPanel \}/g)).toHaveLength(2);
    const admin = readFileSync('src/app/components/AdminPanel.tsx', 'utf8');
    expect(admin).toMatch(/export function AdminPanel\(\) \{\s*return \(\s*<RequireRole allowed=\{\['super_admin'\]\}>/);
    const institution = readFileSync('src/app/components/InstitutionAdminPanel.tsx', 'utf8');
    expect(institution).toMatch(
      /export function InstitutionAdminPanel\(\) \{\s*return \(\s*<RequireRole allowed=\{\['institution_admin', 'super_admin'\]\}>/,
    );
    // The reports section is only ever drawn inside its guarded page.
    const users = (readdirSync('src/app', { recursive: true }) as string[])
      .filter((f) => /\.tsx?$/.test(f) && !f.endsWith('SupportTicketsSection.tsx'))
      .filter((f) => readFileSync(`src/app/${f}`, 'utf8').match(/import[^;]*SupportTicketsSection[^;]*;/) !== null);
    expect(users).toEqual(['components/admin/AdminTicketsPage.tsx']);
    expect(routes.match(/\{ path: 'admin\/signalements', Component: AdminTicketsPage \}/g)).toHaveLength(2);
    expect(readFileSync('src/app/components/admin/AdminTicketsPage.tsx', 'utf8')).toMatch(
      /export function AdminTicketsPage\(\) \{\s*return \(\s*<RequireRole allowed=\{\['super_admin'\]\}>/,
    );
    // Both new lines sit in the English subtree, after the French ones.
    const english = routes.slice(routes.indexOf("path: '/en'"), routes.indexOf("path: '/auth/callback'"));
    expect(english).toContain("{ path: 'admin', Component: AdminPanel }");
    expect(english).toContain("{ path: 'institution', Component: InstitutionAdminPanel }");
  });

  it('gives each page its twin and keeps both out of search engines', async () => {
    for (const page of ['/app/admin', '/app/admin/signalements', '/app/institution']) {
      expect(hasEnglish(page)).toBe(true);
      expect(localizePath(page, 'en')).toBe(`/en${page}`);
      expect(otherLanguage(page)).toEqual({ locale: 'en', to: `/en${page}` });
      expect(otherLanguage(`/en${page}`)).toEqual({ locale: 'fr', to: page });
      expect(hasEnglish(`${page}/x`)).toBe(false);
    }
    for (const file of ['AdminPanel', 'admin/AdminTicketsPage', 'InstitutionAdminPanel']) {
      expect(readFileSync(`src/app/components/${file}.tsx`, 'utf8')).toContain('useNoIndex()');
    }
    const robots = readFileSync('public/robots.txt', 'utf8');
    expect(robots).toContain('Disallow: /app/admin');
    expect(robots).toContain('Disallow: /en/app/admin');
    expect(robots).toContain('Disallow: /en/app/institution');
  });
});
