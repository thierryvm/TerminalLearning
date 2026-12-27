/**
 * The teacher space in English: « Mes classes » and the page of one class are
 * the same components as in French, with other words. Both keep their role
 * guard on the two addresses, every French message of their hooks has its
 * English, and the CSV export speaks the language of the page.
 */
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { cleanup, fireEvent, render, screen, waitFor, within } from '@testing-library/react';
import { readFileSync } from 'node:fs';
import { HelmetProvider } from 'react-helmet-async';
import { MemoryRouter, Route, Routes } from 'react-router';

import type { ClassProgressRow } from '../../lib/teacher/classProgress';
import type { TeacherClass } from '../../lib/hooks/useTeacherClasses';

const auth = vi.hoisted(() => ({ user: null as unknown, initialized: true }));
vi.mock('../../app/context/AuthContext', () => ({ useAuth: () => auth }));

const role = vi.hoisted(() => ({ role: null as string | null, loading: false }));
vi.mock('@/lib/hooks/useUserRole', () => ({ useUserRole: () => role }));

const classes = vi.hoisted(() => ({
  classes: [] as unknown[],
  loading: false,
  creating: false,
  error: null as Error | null,
  createClass: vi.fn(async (_name: string) => null),
  refresh: vi.fn(async () => {}),
}));
vi.mock('@/lib/hooks/useTeacherClasses', () => ({ useTeacherClasses: () => classes }));

const progress = vi.hoisted(() => ({
  status: 'loading' as string,
  classInfo: null as unknown,
  rows: [] as unknown[],
  refresh: vi.fn(async () => {}),
}));
vi.mock('@/lib/hooks/useClassProgress', () => ({ useClassProgress: () => progress }));

const manage = vi.hoisted(() => ({
  busy: null as string | null,
  error: null as string | null,
  clearError: vi.fn(),
  rename: vi.fn(async (_name: string) => true),
  setArchived: vi.fn(async (_archived: boolean) => true),
  regenerateCode: vi.fn(async () => true),
  removeStudent: vi.fn(async (_id: string) => true),
}));
vi.mock('@/lib/hooks/useClassManagement', () => ({ CLASS_NAME_MAX: 80, useClassManagement: () => manage }));

// Assignments have their own bilingual tests (assignments.test.tsx).
vi.mock('@/lib/hooks/useClassAssignments', () => ({
  useClassAssignments: () => ({ loading: false, loadFailed: false, assignments: [], busy: null, error: null, give: vi.fn(), close: vi.fn() }),
}));

import { TeacherDashboard } from '../../app/components/TeacherDashboard';
import { TeacherClassPage } from '../../app/components/teacher/TeacherClassPage';
import { curriculum } from '../../app/data/curriculum';
import { curriculumOutline } from '../../app/data/curriculumOutline';
import { lessonTitle, moduleTitle } from '../../app/i18n/curriculum';
import { LocaleProvider, type Locale } from '../../app/i18n/locale';
import { hasEnglish, localizePath, otherLanguage } from '../../app/i18n/paths';
import { TEACHER_COPY, TEACHER_ERRORS_EN, curriculumFor, localizeTeacherError } from '../../app/i18n/teacher';
import {
  FRENCH_CSV_LABELS,
  classProgressToCsv,
  csvFileName,
  summarizeClassProgress,
} from '../../lib/teacher/classProgress';
import { auditPairs, frenchLeftovers, pairsOf, skeleton, wordsOf } from './toolkit';

const CLASS_ID = '11111111-2222-4333-8444-555555555555';
const first = curriculum[0];
const lessonId = (i: number) => `${first.id}/${first.lessons[i].id}`;
const daysAgo = (n: number) => new Date(Date.now() - n * 86_400_000).toISOString();

const klass = (over: Partial<TeacherClass> = {}): TeacherClass =>
  ({
    id: CLASS_ID,
    name: 'Rhéto B',
    teacher_id: 't1',
    institution_id: null,
    invitation_code: 'abc123def456',
    created_at: '2026-12-01T08:00:00Z',
    archived_at: null,
    enrollment_count: 3,
    ...over,
  }) as TeacherClass;

const info = (over: Record<string, unknown> = {}) => ({
  id: CLASS_ID,
  name: 'Rhéto B',
  invitation_code: 'abc123def456',
  created_at: '2026-12-01T08:00:00Z',
  archived_at: null,
  ...over,
});

const row = (over: Partial<ClassProgressRow>): ClassProgressRow => ({
  student_id: 's1',
  display_name: 'Alice',
  enrolled_at: '2026-11-01T08:00:00Z',
  lesson_id: null,
  completed_at: null,
  ...over,
});

/** Three students: one active today with a verified lesson, one from yesterday, one who never started. */
const threeStudents = (): ClassProgressRow[] => [
  row({ lesson_id: lessonId(0), completed_at: daysAgo(0), verified_at: daysAgo(0) }),
  row({ lesson_id: lessonId(1), completed_at: daysAgo(0) }),
  row({ student_id: 's2', display_name: 'Bob', lesson_id: lessonId(0), completed_at: daysAgo(1) }),
  row({ student_id: 's3', display_name: 'Chloé' }),
];

/** What people typed (class and student names) is shown as written in every language. */
const TYPED = ['Rhéto', 'Chloé'];

beforeEach(() => {
  auth.user = { id: 'teacher-1' };
  auth.initialized = true;
  role.role = 'teacher';
  role.loading = false;
  Object.assign(classes, { classes: [], loading: false, creating: false, error: null });
  Object.assign(progress, { status: 'loading', classInfo: null, rows: [] });
  Object.assign(manage, { busy: null, error: null });
  for (const fn of [classes.createClass, manage.rename, manage.setArchived, manage.regenerateCode, manage.removeStudent]) {
    fn.mockClear();
  }
});
afterEach(cleanup);

type Page = 'classes' | 'class';
function draw(page: Page, locale: Locale) {
  const french = page === 'classes' ? '/app/teacher' : `/app/teacher/classes/${CLASS_ID}`;
  const prefix = locale === 'en' ? '/en' : '';
  return render(
    <HelmetProvider>
      <MemoryRouter initialEntries={[localizePath(french, locale)]}>
        <LocaleProvider locale={locale}>
          <Routes>
            <Route path={`${prefix}/app/teacher`} element={<TeacherDashboard />} />
            <Route path={`${prefix}/app/teacher/classes/:classId`} element={<TeacherClassPage />} />
          </Routes>
        </LocaleProvider>
      </MemoryRouter>
    </HelmetProvider>,
  );
}

/** Ids written in the code; those React generates (`:r1:`, `_r_1_`) change from one render to the next. */
const named = (id: string) => !/^[:_]r[\w:]*$/.test(id);
/** Classes and ids built from a generated id are not part of the structure. */
const stable = (html: string) => html.replace(/[:_]r[\w:]*[:_]/g, 'ID');

/** The page drawn in French then in English, after the same gestures: same structure, no French left. */
async function sameInBoth(page: Page, act: (locale: Locale) => void | Promise<void> = () => {}) {
  const fr = draw(page, 'fr');
  await act('fr');
  const frSkeleton = stable(skeleton(fr.container));
  const frWords = wordsOf(fr.container);
  const frText = fr.container.textContent ?? '';
  const frIds = Array.from(fr.container.querySelectorAll('[id]'), (n) => n.id).filter(named);
  const frLinks = Array.from(fr.container.querySelectorAll('a'), (a) => a.getAttribute('href') ?? '');
  cleanup();
  const en = draw(page, 'en');
  await act('en');
  expect(stable(skeleton(en.container))).toBe(frSkeleton);
  expect(frenchLeftovers(wordsOf(en.container), TYPED)).toEqual([]);
  expect(Array.from(en.container.querySelectorAll('[id]'), (n) => n.id).filter(named)).toEqual(frIds);
  // Every link of the English page is the English twin of the French link.
  const links = Array.from(en.container.querySelectorAll('a'), (a) => a.getAttribute('href') ?? '');
  expect(links).toEqual(frLinks.map((href) => localizePath(href, 'en')));
  for (const href of links) expect(href, href).toMatch(/^\/en(\/|$)/);
  return { frWords, frText, words: wordsOf(en.container), text: en.container.textContent ?? '' };
}

describe('teacher space: every text has its English', () => {
  it('translates the words faithfully', () => {
    const pairs = pairsOf(TEACHER_COPY.fr, TEACHER_COPY.en);
    expect(pairs.length).toBeGreaterThan(80);
    expect(auditPairs(pairs, { sameInBoth: ['Actions', 'Module'] })).toEqual([]);
  });

  // The snapshot guards later edits; the French was compared with main by script when it was written.
  it('leaves every French word as it is', () => {
    const call = (copy: unknown): unknown =>
      typeof copy === 'function'
        ? [(copy as (...a: unknown[]) => unknown)(1, 7), (copy as (...a: unknown[]) => unknown)(3, 7), (copy as (...a: unknown[]) => unknown)('Rhéto B', 7)]
        : copy && typeof copy === 'object'
          ? Object.fromEntries(Object.entries(copy).map(([k, v]) => [k, call(v)]))
          : copy;
    expect(call(TEACHER_COPY.fr)).toMatchSnapshot();
    expect(TEACHER_COPY.fr.classPage.metaTitle(null)).toBe('Suivi de classe — Terminal Learning');
    expect(TEACHER_COPY.fr.classPage.metaTitle('Rhéto B')).toBe('Rhéto B — Suivi de classe — Terminal Learning');
    expect(TEACHER_COPY.fr.csv).toEqual(FRENCH_CSV_LABELS);
  });

  it('agrees in number in both languages', () => {
    const { fr, en } = { fr: TEACHER_COPY.fr.classPage, en: TEACHER_COPY.en.classPage };
    expect([fr.studentCount(0), fr.studentCount(1), fr.studentCount(2)]).toEqual(['0 élève', '1 élève', '2 élèves']);
    expect([en.studentCount(0), en.studentCount(1), en.studentCount(2)]).toEqual(['0 students', '1 student', '2 students']);
    expect([en.lessonsAria(0, 6), en.lessonsAria(1, 6), en.lessonsAria(2, 6)]).toEqual([
      '0 lessons passed out of 6',
      '1 lesson passed out of 6',
      '2 lessons passed out of 6',
    ]);
    expect(fr.lessonsAria(2, 6)).toBe('2 leçons réussies sur 6');
    expect([fr.verified(0), fr.verified(1), fr.verified(2)]).toEqual([
      'dont 0 vérifiée par le serveur',
      'dont 1 vérifiée par le serveur',
      'dont 2 vérifiées par le serveur',
    ]);
    expect(en.verified(2)).toBe('2 of them verified by the server');
    expect(en.inactive(2, 7)).toBe('2 with no activity for 7 days or more');
    expect(en.daysAgo(3)).toBe('3 days ago');
  });

  it('has an English line for every French message of the two hooks', () => {
    const messages = new Set<string>();
    for (const file of ['useTeacherClasses', 'useClassManagement']) {
      const source = readFileSync(`src/lib/hooks/${file}.ts`, 'utf8');
      const code = source.replace(/\/\*[\s\S]*?\*\//g, '').replace(/^\s*\/\/.*$/gm, '');
      for (const m of code.matchAll(/(?:new Error\(|setError\(|GENERIC_ERROR = |: )\s*(?:'([^'\n]*\p{L} \p{L}[^'\n]*)'|`([^`\n]*\p{L} \p{L}[^`\n]*)`)/gu)) {
        messages.add((m[1] ?? m[2]).replace(/\$\{[^}]+\}/g, '80'));
      }
    }
    // The one message the hook already writes in English.
    expect(messages.delete('Failed to fetch classes')).toBe(true);
    expect([...messages].sort()).toEqual(
      [
        'Authentification requise',
        'Création de la classe impossible',
        'La création de la classe a échoué silencieusement',
        'Le nom de la classe est requis',
        'Le nom doit faire au maximum 80 caractères',
        'Le nom doit faire entre 1 et 80 caractères.',
        'L’action n’a pas abouti. Vérifie ta connexion, puis réessaie.',
      ].sort(),
    );
    for (const message of messages) {
      const rules = TEACHER_ERRORS_EN.filter(([re]) => re.test(message));
      expect(rules, message).toHaveLength(1);
      const english = localizeTeacherError(message, 'en');
      expect(english).not.toBe(message);
      expect(english).not.toContain('$1');
      expect(localizeTeacherError(message, 'fr')).toBe(message);
      expect(frenchLeftovers(english)).toEqual([]);
      expect(english.endsWith('.'), message).toBe(message.endsWith('.'));
    }
    for (const [re] of TEACHER_ERRORS_EN) expect([...messages].some((m) => re.test(m)), String(re)).toBe(true);
    expect(localizeTeacherError('Le nom doit faire au maximum 80 caractères', 'en')).toBe(
      'The name must be at most 80 characters long',
    );
    expect(localizeTeacherError('Le nom doit faire entre 1 et 80 caractères.', 'en')).toBe(
      'The name must be between 1 and 80 characters long.',
    );
    expect(localizeTeacherError('L’action n’a pas abouti. Vérifie ta connexion, puis réessaie.', 'en')).toBe(
      'That did not work. Check your connection, then try again.',
    );
    // The number comes from the hook's message, not from the table.
    expect(localizeTeacherError('Le nom doit faire au maximum 60 caractères', 'en')).toBe('The name must be at most 60 characters long');
    expect(localizeTeacherError('Le nom doit faire entre 1 et 120 caractères.', 'en')).toBe('The name must be between 1 and 120 characters long.');
    // A raw message of the database client is shown as received, as in French.
    expect(localizeTeacherError('JWT expired', 'en')).toBe('JWT expired');
  });

  it('keeps no French sentence in the teacher components', () => {
    for (const file of [
      'TeacherDashboard',
      'teacher/TeacherClassPage',
      'teacher/ClassManagementPanel',
      'teacher/CreateClassForm',
      'teacher/ClassCard',
      'teacher/StudentEvaluationCell',
    ]) {
      const source = readFileSync(`src/app/components/${file}.tsx`, 'utf8');
      const code = source
        .replace(/\/\*[\s\S]*?\*\//g, '')
        .replace(/^\s*\/\/.*$/gm, '')
        .replace(/^import [\s\S]*?;$/gm, '')
        // Type annotations (`() => Promise<boolean>;`) are not text on the page.
        .replace(/=> [A-Za-z<>[\] |]+;/g, ';');
      const texts = [
        ...Array.from(code.matchAll(/>\s*([^<>{}=;()]*[\p{L}][^<>{}=;()]*)\s*</gu), (m) => m[1].trim()),
        ...Array.from(code.matchAll(/(?:aria-label|title|content|alt|placeholder|scrollLabel)="([^"]+)"/g), (m) => m[1]),
        ...Array.from(code.matchAll(/['`]([^'`\n]*\p{L}+ \p{L}+[^'`\n]*)['`]/gu), (m) => m[1]),
        ...Array.from(code.matchAll(/[?:]\s*'(\p{Lu}[^'\n]*)'/gu), (m) => m[1]),
        // A line of plain words between two tags or braces.
        ...Array.from(code.matchAll(/^\s*(\p{Lu}[\p{L}\d ’'…().:,?!-]*)$/gmu), (m) => m[1]),
        // Any accented word or French apostrophe left in the code.
        ...Array.from(code.matchAll(/[^\s'"`<>{}]*[àâçéèêëîïôùûœ’][^\s'"`<>{}]*/giu), (m) => m[0]),
      ].filter(
        (text) =>
          /\p{L}/u.test(text) &&
          text !== 'noindex,nofollow' &&
          // Class names and technical values, not words shown to a reader.
          !/^[a-zL0-9 :/\-[\]().,_%!&>*#$={}?|+]+$/.test(text),
      );
      expect(texts, file).toEqual([]);
    }
  });
});

describe('« Mes classes »: same page, other words', () => {
  it('draws the empty page and its invitation to create a class', async () => {
    const { text, frWords } = await sameInBoth('classes');
    expect(frWords).toContain('Aucune classe pour le moment');
    expect(text).toContain('My classes');
    expect(text).toContain('Create a class, share the invitation code with your students, follow their progress.');
    expect(text).toContain('No classes yet');
    expect(text).toContain('Create my first class');
    await waitFor(() => expect(document.title).toBe('My classes — Terminal Learning'));
    expect(document.querySelector('meta[name="robots"]')?.getAttribute('content')).toBe('noindex, nofollow');
    cleanup();
    classes.loading = true;
    expect((await sameInBoth('classes')).text).toContain('Loading your classes…');
  });

  it('draws open and closed classes, each card opening the class in the language read', async () => {
    classes.classes = [klass(), klass({ id: '22222222-2222-4333-8444-555555555555', name: 'Rhéto A', archived_at: '2026-12-10T08:00:00Z', enrollment_count: 0 })];
    const { text, words } = await sameInBoth('classes');
    expect(text).toContain('Open classes');
    expect(text).toContain('Closed classes');
    expect(text).toContain('3 enrolled students');
    expect(text).toContain('Created on 1 Dec 2026');
    expect(words).toContain('Open the class Rhéto B: tracking, assignments and management');
    const open = screen.getByRole('link', { name: 'Open the class Rhéto B: tracking, assignments and management' });
    expect(open.getAttribute('href')).toBe(`/en/app/teacher/classes/${CLASS_ID}`);
  });

  it('draws the form, creates the class with the typed name and carries the error in English', async () => {
    classes.error = new Error('Le nom doit faire au maximum 80 caractères');
    const { text, words, frText } = await sameInBoth('classes', (locale) => {
      fireEvent.click(screen.getByRole('button', { name: locale === 'en' ? 'Create a class' : 'Créer une classe' }));
    });
    expect(frText).toContain('Le nom doit faire au maximum 80 caractères');
    expect(text).toContain('New class');
    expect(text).toContain('The name must be at most 80 characters long');
    expect(text).toContain('A 12-character invitation code will be generated automatically.');
    expect(words).toContain('Close the form');
    expect(words).toContain('E.g. Bash 101 — Class of 2026');
    fireEvent.change(screen.getByLabelText('Class name'), { target: { value: '  Bash 101 ' } });
    fireEvent.click(screen.getByRole('button', { name: 'Create the class' }));
    await waitFor(() => expect(classes.createClass).toHaveBeenLastCalledWith('Bash 101'));
    cleanup();
    classes.error = null;
    classes.creating = true;
    draw('classes', 'en');
    fireEvent.click(screen.getByRole('button', { name: 'Create a class' }));
    expect(screen.getByRole('button', { name: 'Creating…' }).hasAttribute('disabled')).toBe(true);
  });
});

describe('the page of one class: same page, other words', () => {
  it('draws the waiting, missing and failed states', async () => {
    expect((await sameInBoth('class')).text).toContain('Loading the class…');
    await waitFor(() => expect(document.title).toBe('Class tracking — Terminal Learning'));
    cleanup();
    progress.status = 'not-found';
    const missing = await sameInBoth('class');
    expect(missing.frText).toContain("Cette classe n'existe pas, ou tu n'en es pas l'enseignant.");
    expect(missing.text).toContain('Class not found');
    expect(missing.text).toContain('This class does not exist, or you are not its teacher.');
    cleanup();
    progress.status = 'error';
    const failed = await sameInBoth('class');
    expect(failed.text).toContain('Loading failed');
    expect(failed.text).toContain('Check your connection, then try again.');
    fireEvent.click(screen.getByRole('button', { name: 'Try again' }));
    expect(progress.refresh).toHaveBeenCalled();
  });

  it('draws an empty class, open then closed', async () => {
    Object.assign(progress, { status: 'ready', classInfo: info() });
    const open = await sameInBoth('class');
    expect(open.text).toContain('0 students');
    expect(open.text).toContain('Students will appear here as soon as they have used the invitation link.');
    expect(open.text).toContain('You only see names and passed lessons, never email addresses.');
    expect(open.text).toContain('“Verified” means that the server replayed their commands');
    expect(screen.getByRole('button', { name: 'Export as CSV' }).hasAttribute('disabled')).toBe(true);
    expect(screen.getByRole('link', { name: 'Back' }).getAttribute('href')).toBe('/en/app/teacher');
    await waitFor(() => expect(document.title).toBe('Rhéto B — Class tracking — Terminal Learning'));
    cleanup();
    progress.classInfo = info({ archived_at: '2026-12-10T08:00:00Z' });
    const closed = await sameInBoth('class');
    expect(closed.text).toContain('Closed class');
    expect(closed.text).toContain('Reopen the class so that students can join it.');
    expect(closed.text).toContain('Closed class: nobody can join it any more.');
    fireEvent.click(screen.getByRole('button', { name: 'Reopen the class' }));
    await waitFor(() => expect(manage.setArchived).toHaveBeenLastCalledWith(false));
  });

  it('draws the students: lessons, verified ones, activity, next lesson in English', async () => {
    Object.assign(progress, { status: 'ready', classInfo: info(), rows: threeStudents() });
    const { text, words, frText } = await sameInBoth('class');
    expect(frText).toContain('dont 1 vérifiée par le serveur');
    expect(frText).toContain("Aujourd'hui");
    expect(frText).toContain(`${first.title} : ${first.lessons[2].title}`);
    expect(text).toContain('3 students');
    expect(text).toContain('1 with no activity for 7 days or more');
    for (const head of ['Student', 'Passed lessons', 'Completed modules', 'Last activity', 'Next lesson', 'By module', 'Completed by', 'In progress']) {
      expect(text, head).toContain(head);
    }
    // Each title sits over its own column: two titles swapped would pass a plain « contains ».
    const heads = screen.getAllByRole('columnheader').map((cell) => cell.textContent?.trim());
    const t = TEACHER_COPY.en.classPage;
    expect(heads).toEqual([
      t.colStudent, t.colLessons, t.colModules, t.colActivity, t.colNext, TEACHER_COPY.en.evaluation.column, t.colActions,
      t.colModule, t.colLessonCount, t.colCompletedBy, t.colInProgress,
    ]);
    expect(heads).toEqual([
      'Student', 'Passed lessons', 'Completed modules', 'Last activity', 'Next lesson', 'Assessment', 'Actions',
      'Module', 'Lessons', 'Completed by', 'In progress',
    ]);
    const students = screen.getByRole('region', { name: 'Students' });
    const alice = within(students).getByRole('row', { name: /Alice/ });
    expect(within(alice).getByText('Today')).toBeTruthy();
    expect(within(alice).getByText('1 of them verified by the server')).toBeTruthy();
    // The next lesson is named with its English titles and opens the English lesson.
    const next = within(alice).getByRole('link');
    expect(next.textContent).toBe(`${moduleTitle(first, 'en')}: ${lessonTitle(first.id, first.lessons[2], 'en')}`);
    expect(next.getAttribute('href')).toBe(`/en/app/learn/${first.id}/${first.lessons[2].id}`);
    const bob = within(students).getByRole('row', { name: /Bob/ });
    expect(within(bob).getByText('Yesterday')).toBeTruthy();
    expect(within(bob).getByText('0 of them verified by the server')).toBeTruthy();
    const chloe = within(students).getByRole('row', { name: /Chloé/ });
    expect(within(chloe).getByText('No lesson passed yet')).toBeTruthy();
    expect(within(chloe).getByText('Needs a nudge')).toBeTruthy();
    expect(words).toContain(`2 lessons passed out of ${curriculum.reduce((n, m) => n + m.lessons.length, 0)}`);
    expect(words).toContain('Table of students, scrolls horizontally');
    expect(words).toContain('Remove Alice from the class');
    // What the button says, not only how it is announced.
    expect(screen.getByRole('button', { name: 'Remove Alice from the class' }).textContent).toBe('Remove');
    // The module table names every module in English.
    const modules = screen.getByRole('region', { name: 'By module' });
    for (const mod of curriculum) expect(within(modules).getByText(moduleTitle(mod, 'en'))).toBeTruthy();
    // Nothing on the page looks like an email address.
    expect(text).not.toMatch(/\S+@\S+\.\S+/);
  });

  it('says « Everything completed » for a student who finished', async () => {
    const all = curriculum.flatMap((m) => m.lessons.map((l) => row({ lesson_id: `${m.id}/${l.id}`, completed_at: daysAgo(3) })));
    Object.assign(progress, { status: 'ready', classInfo: info(), rows: all });
    const { text, frText } = await sameInBoth('class');
    expect(frText).toContain('Tout est terminé');
    expect(frText).toContain('Il y a 3 jours');
    expect(text).toContain('Everything completed');
    expect(text).toContain('3 days ago');
    expect(text).toContain('1 student');
  });

  it('asks to confirm before removing a student, then removes that one', async () => {
    Object.assign(progress, { status: 'ready', classInfo: info(), rows: threeStudents() });
    const { words, text } = await sameInBoth('class', (locale) => {
      fireEvent.click(screen.getByRole('button', { name: locale === 'en' ? 'Remove Bob from the class' : 'Retirer Bob de la classe' }));
    });
    expect(words).toContain('Confirm removing Bob');
    expect(words).toContain('Cancel removing Bob');
    expect(text).toContain('Confirm removal');
    fireEvent.click(screen.getByRole('button', { name: 'Confirm removing Bob' }));
    await waitFor(() => expect(manage.removeStudent).toHaveBeenLastCalledWith('s2'));
  });

  it('draws « Manage the class »: rename, new code, close, and the error in English', async () => {
    Object.assign(progress, { status: 'ready', classInfo: info(), rows: threeStudents() });
    manage.error = 'L’action n’a pas abouti. Vérifie ta connexion, puis réessaie.';
    const { text, frText } = await sameInBoth('class', (locale) => {
      const en = locale === 'en';
      fireEvent.click(screen.getByRole('button', { name: en ? 'Rename' : 'Renommer' }));
      fireEvent.click(screen.getByRole('button', { name: en ? 'New code' : 'Nouveau code' }));
    });
    expect(frText).toContain("Confirmer : l'ancien code ne marchera plus");
    expect(text).toContain('Manage the class');
    expect(text).toContain('Invitation code');
    expect(text).toContain('Confirm: the old code will stop working');
    expect(text).toContain('A new code is useful if the old one has spread outside the class');
    expect(text).toContain('Close the class at the end of the year');
    expect(text).toContain('That did not work. Check your connection, then try again.');
    fireEvent.click(screen.getByRole('button', { name: 'Confirm: the old code will stop working' }));
    await waitFor(() => expect(manage.regenerateCode).toHaveBeenCalled());
    fireEvent.change(screen.getByLabelText('Class name'), { target: { value: 'Rhéto C' } });
    fireEvent.click(screen.getByRole('button', { name: 'Save' }));
    await waitFor(() => expect(manage.rename).toHaveBeenLastCalledWith('Rhéto C'));
    fireEvent.click(screen.getByRole('button', { name: 'Close the class' }));
    fireEvent.click(screen.getByRole('button', { name: 'Confirm closing' }));
    await waitFor(() => expect(manage.setArchived).toHaveBeenLastCalledWith(true));
  });

  it('copies the same invitation link from both languages', async () => {
    Object.assign(progress, { status: 'ready', classInfo: info(), rows: threeStudents() });
    for (const [locale, label, done] of [['fr', 'Copier le lien d’invitation', 'Lien copié'], ['en', 'Copy the invitation link', 'Link copied']] as const) {
      const writeText = vi.fn().mockResolvedValue(undefined);
      Object.assign(navigator, { clipboard: { writeText } });
      draw('class', locale);
      fireEvent.click(screen.getByRole('button', { name: label }));
      // The link a teacher shares is the same whatever their language: the student's page decides its own.
      await waitFor(() => expect(writeText).toHaveBeenCalledWith(`${window.location.origin}/app/join?code=abc123def456`));
      expect(await screen.findByRole('button', { name: done })).toBeTruthy();
      cleanup();
    }
  });
});

describe('the CSV export speaks the language of the page', () => {
  const summaryIn = (locale: Locale) => summarizeClassProgress(threeStudents(), curriculumFor(locale), new Date());

  it('keeps the French export exactly as it was', () => {
    const french = classProgressToCsv(summaryIn('fr'));
    expect(classProgressToCsv(summaryIn('fr'), TEACHER_COPY.fr.csv)).toBe(french);
    const header = french.split('\r\n')[0];
    expect(header.startsWith('\uFEFF"Élève";"Inscrit le";"Leçons réussies";"Dont vérifiées par le serveur";"Leçons au total";"Modules terminés";"Dernière activité";"Prochaine leçon";')).toBe(true);
    expect(french).toContain(`"${first.title} : ${first.lessons[2].title}"`);
    expect(csvFileName('Rhéto B', new Date('2026-12-20T10:00:00Z'))).toBe('progression-rheto-b-2026-12-20.csv');
    expect(csvFileName('!!!', new Date('2026-12-20T10:00:00Z'))).toBe('progression-classe-2026-12-20.csv');
    expect(curriculumFor('fr')).toBe(curriculumOutline);
  });

  it('writes the English export with English columns and titles, same figures', () => {
    const french = classProgressToCsv(summaryIn('fr')).split('\r\n');
    const english = classProgressToCsv(summaryIn('en'), TEACHER_COPY.en.csv).split('\r\n');
    expect(english[0].startsWith('\uFEFF"Student";"Enrolled on";"Passed lessons";"Of which verified by the server";"Total lessons";"Completed modules";"Last activity";"Next lesson";')).toBe(true);
    expect(english[0]).toContain(`"${moduleTitle(first, 'en')} (/${first.lessons.length})"`);
    expect(english.join('\n')).toContain(`"${moduleTitle(first, 'en')}: ${lessonTitle(first.id, first.lessons[2], 'en')}"`);
    expect(frenchLeftovers(english.join(' '), TYPED)).toEqual([]);
    // Same lines, same cells, same numbers and dates.
    expect(english).toHaveLength(french.length);
    const figures = (line: string) => line.split(';').filter((cell) => /^"[\d-]*"$/.test(cell));
    for (let i = 1; i < french.length; i++) expect(figures(english[i]), String(i)).toEqual(figures(french[i]));
    expect(csvFileName('Rhéto B', new Date('2026-12-20T10:00:00Z'), TEACHER_COPY.en.csv)).toBe('progress-rheto-b-2026-12-20.csv');
    expect(csvFileName('!!!', new Date('2026-12-20T10:00:00Z'), TEACHER_COPY.en.csv)).toBe('progress-class-2026-12-20.csv');
  });

  it('writes « Everything completed » for a student who finished', () => {
    const all = curriculum.flatMap((m) => m.lessons.map((l) => row({ lesson_id: `${m.id}/${l.id}`, completed_at: daysAgo(3) })));
    const summary = (locale: Locale) => summarizeClassProgress(all, curriculumFor(locale), new Date());
    expect(classProgressToCsv(summary('fr'))).toContain('"Tout est terminé"');
    expect(classProgressToCsv(summary('en'), TEACHER_COPY.en.csv)).toContain('"Everything completed"');
  });

  it('Downloads the export of the language read', async () => {
    Object.assign(progress, { status: 'ready', classInfo: info(), rows: threeStudents() });
    const blobs: Blob[] = [];
    const names: string[] = [];
    const createObjectURL = vi.fn((blob: Blob) => {
      blobs.push(blob);
      return 'blob:x';
    });
    Object.assign(URL, { createObjectURL, revokeObjectURL: vi.fn() });
    const click = vi.spyOn(HTMLAnchorElement.prototype, 'click').mockImplementation(function (this: HTMLAnchorElement) {
      names.push(this.download);
    });
    for (const [locale, label] of [['fr', 'Exporter en CSV'], ['en', 'Export as CSV']] as const) {
      draw('class', locale);
      fireEvent.click(screen.getByRole('button', { name: label }));
      cleanup();
    }
    click.mockRestore();
    expect(names[0]).toMatch(/^progression-rheto-b-\d{4}-\d\d-\d\d\.csv$/);
    expect(names[1]).toMatch(/^progress-rheto-b-\d{4}-\d\d-\d\d\.csv$/);
    const [french, english] = await Promise.all(blobs.map((b) => b.text()));
    expect(french).toContain('"Élève";"Inscrit le"');
    expect(english).toContain('"Student";"Enrolled on"');
    expect(english).not.toContain('Élève');
  });
});

describe('teacher space: guarded on both addresses', () => {
  const HIDDEN = ['My classes', 'Mes classes', 'Rhéto B', 'Alice', 'abc123def456', 'Export', 'Create a class', 'Créer une classe'];

  it('shows nothing of either page to a visitor, a learner or a school administrator', () => {
    classes.classes = [klass()];
    Object.assign(progress, { status: 'ready', classInfo: info(), rows: threeStudents() });
    const cases: [unknown, string | null][] = [
      [null, null],
      [{ id: 'u' }, 'student'],
      [{ id: 'u' }, 'pending_teacher'],
      [{ id: 'u' }, 'institution_admin'],
      [{ id: 'u' }, null],
    ];
    for (const page of ['classes', 'class'] as const) {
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

  it('shows nothing while the role is still loading, and opens for a teacher and an administrator', () => {
    classes.classes = [klass()];
    role.loading = true;
    const waiting = draw('classes', 'en');
    for (const word of HIDDEN) expect(waiting.container.textContent, word).not.toContain(word);
    cleanup();
    role.loading = false;
    for (const r of ['teacher', 'super_admin']) {
      role.role = r;
      expect(draw('classes', 'en').container.textContent, r).toContain('My classes');
      cleanup();
    }
  });

  it('is declared under /en/app with the same guarded components as the French pages', () => {
    const routes = readFileSync('src/app/routes.ts', 'utf8');
    const english = routes.slice(routes.indexOf("path: '/en'"), routes.indexOf("path: '/auth/callback'"));
    expect(english).toContain("{ path: 'teacher', Component: TeacherDashboard }");
    expect(english).toContain("{ path: 'teacher/classes/:classId', Component: TeacherClassPage }");
    expect(routes.match(/\{ path: 'teacher', Component: TeacherDashboard \}/g)).toHaveLength(2);
    expect(routes.match(/\{ path: 'teacher\/classes\/:classId', Component: TeacherClassPage \}/g)).toHaveLength(2);
    const dashboard = readFileSync('src/app/components/TeacherDashboard.tsx', 'utf8');
    expect(dashboard).toMatch(/export function TeacherDashboard\(\) \{\s*return \(\s*<RequireRole allowed=\{\['teacher', 'super_admin'\]\}>/);
    const page = readFileSync('src/app/components/teacher/TeacherClassPage.tsx', 'utf8');
    expect(page).toMatch(/export function TeacherClassPage\(\) \{\s*return \(\s*<RequireRole allowed=\{\['teacher', 'super_admin'\]\}>/);
  });

  it('gives each page its twin, and only a real class address', () => {
    for (const path of ['/app/teacher', `/app/teacher/classes/${CLASS_ID}`]) {
      expect(hasEnglish(path)).toBe(true);
      expect(localizePath(path, 'en')).toBe(`/en${path}`);
      expect(otherLanguage(path)).toEqual({ locale: 'en', to: `/en${path}` });
      expect(otherLanguage(`/en${path}`)).toEqual({ locale: 'fr', to: path });
    }
    for (const path of ['/app/teacher/classes', '/app/teacher/classes/', `/app/teacher/classes/${CLASS_ID}/x`, '/app/teacher/classes/a b', '/app/teacher/classes/..', '/app/teacherx']) {
      expect(hasEnglish(path), path).toBe(false);
    }
  });
});
