/**
 * The application in English (/en/app): the menu, the dashboard and the lesson
 * page are the SAME components as in French, with other words. These tests
 * draw each of them in both languages and require the same structure, no
 * French word left on the English side, and English feedback in the terminal
 * while the exercise is still checked on what the simulator really printed.
 */
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { cleanup, fireEvent, render, screen, waitFor, within } from '@testing-library/react';
import { MemoryRouter, Route, Routes, useLocation } from 'react-router';
import { HelmetProvider } from 'react-helmet-async';
import { Dashboard } from '../../app/components/Dashboard';
import { LessonPage } from '../../app/components/LessonPage';
import { Layout } from '../../app/components/Layout';
import { Sidebar } from '../../app/components/Sidebar';
import { INSERT_KEYS, TerminalKeyBar } from '../../app/components/TerminalKeyBar';
import { TerminalEmulator, type CommandDetail } from '../../app/components/TerminalEmulator';
import { EnvironmentProvider } from '../../app/context/EnvironmentContext';
import { ProgressProvider } from '../../app/context/ProgressContext';
import { curriculum } from '../../app/data/curriculum';
import { lessonPageSeo } from '../../app/data/pageSeo';
import { APP_COPY } from '../../app/i18n/app';
import { lessonTitle, moduleTitle } from '../../app/i18n/curriculum';
import { LocaleProvider, type Locale } from '../../app/i18n/locale';
import { localizeLesson } from '../../app/i18n/lessons';
import { FREE_ACCESS_KEY } from '../../app/lib/freeAccess';
import { auditPairs, frenchLeftovers, pairsOf, skeleton, wordsOf } from './toolkit';

type Role = 'teacher' | 'super_admin' | null;
const who: { signedIn: boolean; role: Role } = { signedIn: false, role: null };

// One object for the whole file: effects that depend on the user must not see a new one at each render.
const CAMILLE = vi.hoisted(() => ({ id: 'user-1', email: 'camille@example.test', user_metadata: { full_name: 'Camille' } }));

vi.mock('../../app/context/AuthContext', () => ({
  useAuth: () => ({
    user: who.signedIn ? CAMILLE : null,
    session: null,
    loading: false,
    initialized: true,
    signOut: vi.fn(),
  }),
}));
vi.mock('@/lib/hooks/useUserRole', () => ({ useUserRole: () => ({ role: who.role, loading: false }) }));
vi.mock('../../app/components/ai/AiTutorPanel', () => ({ AiTutorPanel: () => null, isAiTutorEnabled: () => false }));

function Where() {
  return <div data-testid="where">{useLocation().pathname}</div>;
}

/** A page of the app as the router serves it: French at /app, English under /en. */
function draw(locale: Locale, frPath: string, sidebar = false) {
  const prefix = locale === 'en' ? '/en' : '';
  return render(
    <HelmetProvider>
      <MemoryRouter initialEntries={[`${prefix}${frPath}`]}>
        <LocaleProvider locale={locale}>
          <EnvironmentProvider>
            <ProgressProvider>
              {sidebar && <Sidebar isOpen onClose={() => {}} />}
              <Routes>
                <Route path={`${prefix}/app`} element={<Dashboard />} />
                <Route path={`${prefix}/app/learn/:moduleId/:lessonId`} element={<LessonPage />} />
                <Route path="*" element={<p>elsewhere</p>} />
              </Routes>
              <Where />
            </ProgressProvider>
          </EnvironmentProvider>
        </LocaleProvider>
      </MemoryRouter>
    </HelmetProvider>,
  );
}

/** The English texts arrive after a dynamic import: wait for the page behind the loader. */
async function drawn(locale: Locale, frPath: string, sidebar = false) {
  const view = draw(locale, frPath, sidebar);
  await waitFor(() => expect(view.container.querySelector('h1')).not.toBeNull());
  return view;
}

function type(command: string, label: string) {
  const input = screen.getByLabelText(label);
  fireEvent.change(input, { target: { value: command } });
  fireEvent.submit(input.closest('form')!);
}

/** Where two drawings first differ, as a short excerpt (a whole page would drown the report). */
function firstDifference(a: string, b: string): string | null {
  if (a === b) return null;
  let i = 0;
  while (i < a.length && a[i] === b[i]) i++;
  return `at ${i}\n  fr: …${a.slice(Math.max(0, i - 120), i + 160)}\n  en: …${b.slice(Math.max(0, i - 120), i + 160)}`;
}

beforeEach(() => {
  who.signedIn = false;
  who.role = null;
  localStorage.clear();
  // Every module open, as for a learner who knows the basics: the terminal is on the page.
  localStorage.setItem(FREE_ACCESS_KEY, '1');
});
afterEach(cleanup);

/** Names that are the same in every language, and the practice files, which stay French. */
const NAMES = ['Terminal Learning', 'Terminal', 'Navigation', 'Modules', 'Linux', 'macOS', 'Windows', 'Git', 'GitHub'];
/** The language switch names the other language in that language: « Version française » on an English page. */
const SWITCH = ['française'];

describe('texts of the app', () => {
  it('has every French text in English, faithfully and with the imposed terms', () => {
    const same = ['Terminal', 'Modules', 'Navigation', 'Administration', 'slash', 'apostrophe', 'Dashboard'];
    expect(auditPairs(pairsOf(APP_COPY.fr, APP_COPY.en), { allow: NAMES, sameInBoth: same })).toEqual([]);
  });

  it('names every key of the touch bar in both languages', () => {
    for (const keys of Object.values(INSERT_KEYS)) {
      for (const key of keys) {
        expect(APP_COPY.fr.terminal.key[key], key).toBeTruthy();
        expect(APP_COPY.en.terminal.key[key], key).toBeTruthy();
      }
      expect(Object.keys(APP_COPY.en.terminal.key).sort()).toEqual([...keys].sort());
    }
  });

  it('speaks the keys of the touch bar in the language of the page', () => {
    const bar = (locale: Locale) =>
      render(
        <LocaleProvider locale={locale}>
          <TerminalKeyBar onInsert={() => {}} onTab={() => {}} onHistoryPrev={() => {}} onHistoryNext={() => {}} />
        </LocaleProvider>,
      );
    const fr = bar('fr');
    expect(screen.getByRole('button', { name: 'insérer pipe (barre verticale)' })).toBeInTheDocument();
    const frenchShape = skeleton(fr.container);
    cleanup();
    const en = bar('en');
    expect(screen.getByRole('button', { name: 'insert pipe (vertical bar)' })).toBeInTheDocument();
    expect(screen.getByRole('toolbar', { name: APP_COPY.en.terminal.keys })).toBeInTheDocument();
    expect(frenchLeftovers(wordsOf(en.container))).toEqual([]);
    expect(firstDifference(frenchShape, skeleton(en.container))).toBeNull();
  });
});

describe('dashboard and menu', () => {
  it('are the same components in both languages', async () => {
    const fr = await drawn('fr', '/app', true);
    const frenchShape = skeleton(fr.container);
    cleanup();
    const en = await drawn('en', '/app', true);
    expect(firstDifference(frenchShape, skeleton(en.container))).toBeNull();
  });

  it('show free access as a visible status with a clear button, in both languages', async () => {
    for (const locale of ['fr', 'en'] as const) {
      const t = APP_COPY[locale].dashboard.freeAccess;
      await drawn(locale, '/app');
      expect(screen.getByText(t.onTitle)).toBeTruthy();
      fireEvent.click(screen.getByRole('button', { name: t.onAction }));
      expect(localStorage.getItem(FREE_ACCESS_KEY)).toBeNull();
      expect(screen.getByText(t.offTitle)).toBeTruthy();
      fireEvent.click(screen.getByRole('button', { name: t.offAction }));
      expect(localStorage.getItem(FREE_ACCESS_KEY)).toBe('1');
      cleanup();
    }
  });

  it('show English words only on the English page', async () => {
    const { container } = await drawn('en', '/app', true);
    expect(screen.getByRole('heading', { level: 1 }).textContent).toBe(APP_COPY.en.dashboard.title);
    for (const mod of curriculum) {
      expect(container.textContent).toContain(moduleTitle(mod, 'en'));
    }
    expect(frenchLeftovers(wordsOf(container), [...NAMES, ...SWITCH])).toEqual([]);
  });

  it('keep the reader in English: lessons open under /en/app', async () => {
    const { container } = await drawn('en', '/app', true);
    const links = Array.from(container.querySelectorAll('a')).map((a) => a.getAttribute('href') ?? '');
    expect(links).toContain('/en/app');
    expect(links).toContain('/en/app/reference');
    // From the menu and from the bottom of the dashboard: a learner looked for the machine and did not find it.
    expect(links.filter((l) => l === '/en/app/machine')).toHaveLength(2);
    // The French twin is never linked from the English menu.
    expect(links).not.toContain('/app/reference');
    // The first module of the menu, then its first lesson.
    const first = curriculum[0];
    const menu = screen.getByRole('dialog', { name: APP_COPY.en.sidebar.navLabel });
    fireEvent.click(within(menu).getByRole('button', { name: new RegExp(moduleTitle(first, 'en')) }));
    // Lessons are real links (open in a new tab, address on hover).
    const lessonLink = within(menu).getByRole('link', { name: lessonTitle(first.id, first.lessons[0], 'en') });
    expect(lessonLink.getAttribute('href')).toBe(`/en/app/learn/${first.id}/${first.lessons[0].id}`);
    fireEvent.click(lessonLink);
    await waitFor(() =>
      expect(screen.getByTestId('where').textContent).toBe(`/en/app/learn/${first.id}/${first.lessons[0].id}`),
    );
  });

  it('mark the open lesson in the menu (highlighted, aria-current)', async () => {
    const first = curriculum[0];
    const lesson = first.lessons[1];
    await drawn('fr', `/app/learn/${first.id}/${lesson.id}`, true);
    const current = screen
      .getAllByRole('link', { name: lessonTitle(first.id, lesson, 'fr') })
      .find((a) => a.closest('aside'));
    expect(current?.getAttribute('aria-current')).toBe('page');
    const other = screen.getAllByRole('link', { name: lessonTitle(first.id, first.lessons[0], 'fr') })[0];
    expect(other.getAttribute('aria-current')).toBeNull();
  });

  it('offer a skip link to the page, in both languages', async () => {
    for (const locale of ['fr', 'en'] as const) {
      const prefix = locale === 'en' ? '/en' : '';
      const { container } = render(
        <HelmetProvider>
          <MemoryRouter initialEntries={[`${prefix}/app`]}>
            <LocaleProvider locale={locale}>
              <EnvironmentProvider>
                <ProgressProvider>
                  <Routes>
                    <Route path={`${prefix}/app`} element={<Layout />}>
                      <Route index element={<h1>page</h1>} />
                    </Route>
                  </Routes>
                </ProgressProvider>
              </EnvironmentProvider>
            </LocaleProvider>
          </MemoryRouter>
        </HelmetProvider>,
      );
      const skip = screen.getByRole('link', { name: APP_COPY[locale].sidebar.skipToContent });
      expect(skip.getAttribute('href')).toBe('#contenu');
      expect(container.querySelector('main#contenu')).not.toBeNull();
      cleanup();
    }
  });

  it.each<[Role]>([['teacher'], ['super_admin']])('are translated for a signed-in %s too', async (role) => {
    who.signedIn = true;
    who.role = role;
    const fr = await drawn('fr', '/app', true);
    const frenchShape = skeleton(fr.container);
    cleanup();
    const en = await drawn('en', '/app', true);
    expect(firstDifference(frenchShape, skeleton(en.container))).toBeNull();
    // The learner's own name and address are theirs; the support form is still French (its own lot).
    expect(frenchLeftovers(wordsOf(en.container), [...NAMES, ...SWITCH])).toEqual([]);
  });

  it('leave the French page untouched', async () => {
    const { container } = await drawn('fr', '/app', true);
    expect(screen.getByRole('heading', { level: 1 }).textContent).toBe(APP_COPY.fr.dashboard.title);
    // The only way to English is the language switch.
    const english = Array.from(container.querySelectorAll('a')).filter((a) => a.getAttribute('href')?.startsWith('/en'));
    expect(english.map((a) => [a.getAttribute('href'), a.getAttribute('hreflang')])).toEqual([['/en/app', 'en']]);
  });
});

/** One lesson per kind: a plain exercise, an exercise in steps, a lesson with a prepared state, Git, the AI module. */
const SAMPLE: [string, string][] = [
  ['navigation', 'pwd'],
  ['fichiers', 'mkdir'],
  ['permissions', curriculum.find((m) => m.id === 'permissions')!.lessons.find((l) => l.exercise?.steps)?.id ?? 'chmod'],
  ['processus', 'kill'],
  ['git', curriculum.find((m) => m.id === 'git')!.lessons[0].id],
  ['ia-dev', curriculum.find((m) => m.id === 'ia-dev')!.lessons[0].id],
];

describe('lesson page', () => {
  it.each(SAMPLE)('is the same component in both languages (%s/%s)', async (moduleId, lessonId) => {
    const fr = await drawn('fr', `/app/learn/${moduleId}/${lessonId}`);
    const frenchShape = skeleton(fr.container);
    cleanup();
    const en = await drawn('en', `/app/learn/${moduleId}/${lessonId}`);
    expect(firstDifference(frenchShape, skeleton(en.container))).toBeNull();
  });

  it.each(SAMPLE)('shows the English lesson, its English title and English buttons (%s/%s)', async (moduleId, lessonId) => {
    const mod = curriculum.find((m) => m.id === moduleId)!;
    const french = mod.lessons.find((l) => l.id === lessonId)!;
    const english = localizeLesson(moduleId, french, 'en');
    const { container } = await drawn('en', `/app/learn/${moduleId}/${lessonId}`);
    expect(screen.getByRole('heading', { level: 1 }).textContent).toBe(lessonTitle(moduleId, french, 'en'));
    expect(english.description).not.toBe(french.description);
    expect(container.textContent).toContain(english.description);
    expect(container.textContent).not.toContain(french.description);
    const t = APP_COPY.en.lesson;
    expect(screen.getByLabelText(APP_COPY.en.terminal.input)).toBeInTheDocument();
    expect(screen.getByRole('button', { name: t.resetAria })).toBeInTheDocument();
    for (const french of ['Précédent', 'Suivant', 'Tableau de bord', 'Exercice', 'Réinitialiser', 'Indice', 'Étape']) {
      expect(container.textContent).not.toContain(french);
    }
  });

  it('answers in English in the terminal, and still validates the exercise', async () => {
    await drawn('en', '/app/learn/navigation/pwd');
    type('pwd', APP_COPY.en.terminal.input);
    expect(screen.getByText(/^✓ Exercise passed! /)).toBeInTheDocument();
    expect(screen.getByText(APP_COPY.en.lesson.thenNext)).toBeInTheDocument();
    expect(screen.queryByText(/Exercice réussi/)).toBeNull();
    // The simulator's own help comes out in English too.
    type('help', APP_COPY.en.terminal.input);
    const terminal = screen.getByLabelText(APP_COPY.en.terminal.input).closest('[class*="font-mono"]')?.parentElement ?? document.body;
    expect(within(terminal as HTMLElement).queryByText(/Commandes disponibles/)).toBeNull();
    expect(screen.getAllByText(/Available commands/).length).toBeGreaterThan(0);
  });

  it('guides an exercise in steps in English, checked on what the simulator really printed', async () => {
    await drawn('en', '/app/learn/permissions/chown');
    const label = APP_COPY.en.terminal.input;
    // Step 1 is an observation: it passes on the listing the terminal shows.
    type('ls -l Documents', label);
    expect(screen.getByText('✓ Step 1/2 passed.')).toBeInTheDocument();
    expect(screen.getByText(/^Step 2\/2: /)).toBeInTheDocument();
    type('sudo chown user Documents/rapport.txt', label);
    expect(screen.getByText(/^✓ Exercise passed! /)).toBeInTheDocument();
    expect(document.body.textContent).not.toMatch(/Étape|réussie|Exercice/);
  });

  it('warns in English when the learner takes a dead end', async () => {
    await drawn('en', '/app/learn/permissions/chown');
    type('sudo rm Documents/rapport.txt', APP_COPY.en.terminal.input);
    const warning = screen.getAllByText(/^⚠ /).map((n) => n.textContent as string);
    expect(warning.length).toBeGreaterThan(0);
    expect(warning.join(' ')).toContain(`"${APP_COPY.en.lesson.reset}"`);
    expect(frenchLeftovers(warning.join(' '), NAMES)).toEqual([]);
  });

  it('prints back what the learner typed, word for word', async () => {
    await drawn('en', '/app/learn/navigation/pwd');
    type('echo Options :', APP_COPY.en.terminal.input);
    expect(screen.getByText('Options :', { selector: 'div' })).toBeInTheDocument();
  });

  it('leaves a real shell message as it is, in both languages', async () => {
    const printed = () => screen.getAllByText(/nulle-part/).map((n) => n.textContent as string);
    await drawn('fr', '/app/learn/navigation/pwd');
    type('cd nulle-part', APP_COPY.fr.terminal.input);
    const french = printed();
    expect(french).toContain('bash: cd: nulle-part: No such file or directory');
    cleanup();
    sessionStorage.clear();
    await drawn('en', '/app/learn/navigation/pwd');
    type('cd nulle-part', APP_COPY.en.terminal.input);
    // bash's own message is not ours to translate.
    expect(printed()).toEqual(french);
  });

  it('goes to the next lesson in English', async () => {
    await drawn('en', '/app/learn/navigation/pwd');
    fireEvent.click(screen.getAllByRole('button', { name: APP_COPY.en.lesson.nextAria })[0]);
    await waitFor(() => expect(screen.getByTestId('where').textContent).toMatch(/^\/en\/app\/learn\/navigation\//));
  });

  it('says in English that a lesson does not exist', async () => {
    draw('en', '/app/learn/navigation/does-not-exist');
    expect(await screen.findByText(APP_COPY.en.lesson.notFound)).toBeInTheDocument();
    fireEvent.click(screen.getByRole('button', { name: APP_COPY.en.lesson.back }));
    expect(screen.getByTestId('where').textContent).toBe('/en/app');
  });

  it('previews a locked lesson in English, naming the module to finish in English', async () => {
    localStorage.removeItem(FREE_ACCESS_KEY);
    const { container } = await drawn('en', '/app/learn/lecture/cat');
    const t = APP_COPY.en.lesson;
    expect(screen.getByText(t.previewTitle)).toBeInTheDocument();
    const required = curriculum.find((m) => m.id === 'fichiers')!;
    expect(container.textContent).toContain(moduleTitle(required, 'en'));
    expect(container.textContent).not.toContain(`terminé ${required.title}`);
    expect(screen.queryByLabelText(APP_COPY.en.terminal.input)).toBeNull();
    expect(screen.getByRole('button', { name: t.unlockAll })).toBeInTheDocument();
  });
});

describe('terminal: translation is for the eyes only', () => {
  it('hands the exercise what the simulator printed, not what the page shows', () => {
    const seen: CommandDetail[] = [];
    render(
      <TerminalEmulator
        localize={(text, typed) => `EN(${typed}) ${text}`}
        onCommand={(_command, _state, detail) => {
          seen.push(detail);
          return [];
        }}
      />,
    );
    type('pwd', APP_COPY.fr.terminal.input);
    expect(seen).toHaveLength(1);
    expect(seen[0].lines.map((l) => l.text)).toEqual(['/home/user']);
    expect(screen.getByText('EN(pwd) /home/user')).toBeInTheDocument();
  });
});

describe('head of an English lesson', () => {
  it('has its own address and an English title', () => {
    const mod = curriculum[0];
    const lesson = localizeLesson(mod.id, mod.lessons[0], 'en');
    const seo = lessonPageSeo({ id: mod.id, title: moduleTitle(mod, 'en') }, lesson, 'en');
    expect(seo.path).toBe(`/en/app/learn/${mod.id}/${lesson.id}`);
    expect(seo.lang).toBe('en');
    expect(seo.title).toContain(lessonTitle(mod.id, mod.lessons[0], 'en'));
    expect(frenchLeftovers(`${seo.title} ${seo.description}`, NAMES)).toEqual([]);
    // The French head does not move.
    expect(lessonPageSeo(mod, mod.lessons[0]).path).toBe(`/app/learn/${mod.id}/${mod.lessons[0].id}`);
    expect(lessonPageSeo(mod, mod.lessons[0]).lang).toBeUndefined();
  });
});
