/**
 * « Retour » brings back to the page just before, one step, on every page
 * (report from Thierry, 25/12/2026: no way out of « Mes signalements »).
 */
import { readdirSync, readFileSync } from 'node:fs';
import path from 'node:path';
import { act, cleanup, fireEvent, render, screen, waitFor } from '@testing-library/react';
import { createBrowserRouter, RouterProvider } from 'react-router';
import { afterEach, describe, expect, it, vi } from 'vitest';

import { BackLink } from '../app/components/BackLink';
import { RootLayout } from '../app/components/RootLayout';
import { EnglishRoutes } from '../app/i18n/EnglishRoutes';
import { parentPage } from '../app/lib/visitTrail';

const page = { path: '*', Component: () => <BackLink look="bar" /> };
let router: ReturnType<typeof createBrowserRouter> | undefined;

/** The real browser router: the history is the one a visitor has. */
function open(first: string) {
  // A new tab: nothing before its first page (the module remembers the test before).
  window.history.replaceState({ trail: [] }, '', first);
  router = createBrowserRouter([
    { Component: RootLayout, children: [{ path: '/en', Component: EnglishRoutes, children: [page] }, page] },
  ]);
  render(<RouterProvider router={router} />);
  return router;
}

const go = (to: string, options?: { replace: boolean }) => act(async () => { await router!.navigate(to, options); });
const here = () => window.location.pathname + window.location.search + window.location.hash;
async function back(expected: string, name = 'Retour') {
  fireEvent.click(screen.getByRole('link', { name }));
  await waitFor(() => expect(here()).toBe(expected));
}

afterEach(() => router?.dispose());

describe('« Retour »', () => {
  it('goes back one page at a time, never higher', async () => {
    open('/app');
    await go('/app/profile');
    await go('/app/support');
    await back('/app/profile');
    await back('/app');
  });

  it('brings a reader of the privacy page back into the app, not to the home page', async () => {
    open('/app');
    await go('/app/settings');
    await go('/privacy#ai-processing');
    await back('/app/settings');
  });

  it('leaves the page at once after an #anchor or a change of language', async () => {
    open('/app');
    await go('/app/support');
    await go('/app/support#bas');
    await go('/en/app/support');
    await back('/app', 'Back');
  });

  it('leaves the page after a plain #anchor (table of contents, « skip to content »)', async () => {
    open('/app');
    await go('/app/profile');
    await go('/story');
    // What the browser does by itself on <a href="#…">.
    await act(async () => { window.location.hash = '#prologue'; await new Promise((r) => setTimeout(r, 20)); });
    expect(here()).toBe('/story#prologue');
    await go('/privacy');
    await back('/story#prologue');
    await back('/app/profile');
    await back('/app');
  });

  it('knows the way back after a reload, even in the other language', async () => {
    const before = open('/app');
    await go('/app/support');
    await go('/en/app/support');
    before.dispose();
    cleanup();
    // A reload: the scripts start over, the browser keeps its history.
    vi.resetModules();
    const [{ BackLink: Fresh }, { RootLayout: FreshRoot }] = await Promise.all([
      import('../app/components/BackLink'),
      import('../app/components/RootLayout'),
    ]);
    router = createBrowserRouter([{ Component: FreshRoot, children: [{ path: '*', Component: () => <Fresh look="bar" /> }] }]);
    render(<RouterProvider router={router} />);
    await back('/app');
  });

  it('does not come back to a first page whose language was changed', async () => {
    open('/parcours/developpeur');
    await go('/en/parcours/developpeur');
    await back('/en/parcours', 'Back');
    await back('/en', 'Back');
  });

  it('forgets the pages left behind when another one is opened', async () => {
    open('/app');
    await go('/app/support');
    await go('/app/profile');
    await back('/app/support');
    await go('/app/support?vu=1');
    await back('/app');
  });

  it('opens the page above on the first page of a tab, and does not go round in circles', async () => {
    open('/app/admin/signalements');
    expect(screen.getByRole('link', { name: 'Retour' })).toHaveAttribute('href', '/app/admin');
    await back('/app/admin');
    await back('/app');
  });

  it('stays in English', () => {
    open('/en/app/teacher/classes/c1');
    expect(screen.getByRole('link', { name: 'Back' })).toHaveAttribute('href', '/en/app/teacher');
  });

  it('leaves Ctrl + click to the browser, for a new tab', async () => {
    open('/app');
    await go('/app/support');
    fireEvent.click(screen.getByRole('link', { name: 'Retour' }), { ctrlKey: true });
    expect(here()).toBe('/app/support');
  });
});

describe('the page above', () => {
  it.each([
    ['/app/support', '/app'],
    ['/app/learn/navigation/pwd', '/app'],
    ['/app/admin', '/app'],
    ['/app/admin/signalements', '/app/admin'],
    ['/app/teacher/classes/c1', '/app/teacher'],
    ['/app/reference/ls', '/app/reference'],
    ['/en/parcours/developpeur', '/parcours'],
    ['/parcours', '/'],
    ['/et-apres', '/app'],
    ['/privacy', '/'],
    ['/en/mentions-legales', '/'],
    ['/conditions', '/'],
  ])('%s → %s', (from, to) => expect(parentPage(from)).toBe(to));
});

describe('no page without a way back', () => {
  const root = path.resolve(import.meta.dirname, '../app');
  const files = readdirSync(path.join(root, 'components'), { recursive: true, encoding: 'utf8' }).filter((f) => f.endsWith('.tsx'));
  const sources = new Map(files.map((f) => [path.basename(f, '.tsx'), readFileSync(path.join(root, 'components', f), 'utf8')]));
  // The dashboard and the home page are where the others lead back to; the sign-in
  // step moves on by itself; the 404 page has its own two buttons.
  const WITHOUT = ['Dashboard', 'Landing', 'EnglishLanding', 'HomePage', 'EnglishHomePage', 'AuthCallback', 'NotFound', 'Layout', 'RootLayout', 'EnglishRoutes'];
  // What gives a page its « Retour »: the component itself, or a shell that holds it.
  const HOLDS_IT = /<(BackLink|PageHeading|PathsShell|MarkdownPage|ChangelogPage)\b/;

  /** Pages written in the file of another one. The machine lives in the layout, to outlive its page. */
  const SHARED_FILE: Record<string, string> = { CareerPathIndex: 'CareerPathPage', LegalNotice: 'LegalPage', TermsOfUse: 'LegalPage', MachinePage: 'MachineHost', ComicFr: 'ComicHeader', ComicEn: 'ComicHeader' };

  const routes = readFileSync(path.join(root, 'routes.ts'), 'utf8');
  const pages = [...new Set([...routes.matchAll(/Component: (\w+)/g)].map((m) => m[1]))].filter((name) => !WITHOUT.includes(name));

  it.each(pages)('%s', (name) => {
    const file = SHARED_FILE[name] ?? name;
    expect(sources.get(file), `${name} : ajoute <BackLink /> ou <PageHeading />`).toMatch(HOLDS_IT);
  });

  it('reads the real list of pages', () => {
    expect(pages).toContain('MySupportTickets');
    expect(pages.length).toBeGreaterThan(15);
  });
});
