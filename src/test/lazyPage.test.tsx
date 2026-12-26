import { act, render, screen } from '@testing-library/react';
import { Suspense } from 'react';
import { expect, it, vi } from 'vitest';
import { lazyOptional, lazyPage, loadingOptional } from '../app/lib/lazyWithRetry';
import { pagesAt, preloadPage } from '../app/routes';

const Real = () => <p>La page</p>;
const shown = (Page: ReturnType<typeof lazyPage>) => render(<Suspense fallback={<p>Chargement</p>}><Page /></Suspense>);

it('a preloaded page renders at once, without its loader', async () => {
  const Page = lazyPage(async () => ({ default: Real }));
  await Page.preload();
  shown(Page);
  expect(screen.getByText('La page')).toBeTruthy();
});

it('a page that is not preloaded shows the loader, then itself', async () => {
  shown(lazyPage(async () => ({ default: Real })));
  expect(screen.getByText('Chargement')).toBeTruthy();
  expect(await screen.findByText('La page')).toBeTruthy();
});

it('a preload that fails is tried again by the render', async () => {
  const factory = vi.fn().mockRejectedValueOnce(new Error('offline')).mockResolvedValue({ default: Real });
  const Page = lazyPage(factory);
  await expect(Page.preload()).resolves.toBe(false);
  shown(Page);
  expect(await screen.findByText('La page')).toBeTruthy();
});

it('an optional part that cannot load leaves the page as it is, and says so to the reload guard', async () => {
  let fail = (_: Error) => {};
  const Part = lazyOptional(() => new Promise<{ default: typeof Real }>((_, reject) => { fail = reject; }));
  render(<><p>La leçon</p><Suspense fallback={<p>Chargement</p>}><Part /></Suspense></>);
  expect(loadingOptional()).toBe(true);
  await act(async () => fail(new Error('Failed to fetch dynamically imported module')));
  expect(screen.getByText('La leçon')).toBeTruthy();
  expect(screen.queryByText('Chargement')).toBeNull();
  expect(loadingOptional()).toBe(false);
});

it.each([
  ['/', 1], ['/en', 1], ['/privacy', 1], ['/parcours/developpeur', 1], ['/nulle-part', 1],
  ['/app', 2], ['/app/learn/navigation/pwd', 2], ['/en/app/learn/navigation/pwd', 2], ['/app/reference/grep', 2],
])('%s: the page is found, with its layout', (path, count) => {
  expect(pagesAt(path)).toHaveLength(count);
});

it('loading ahead never fails, in both languages, nor on an unknown address', async () => {
  for (const path of ['/privacy', '/en/privacy', '/nulle-part']) await expect(preloadPage(path)).resolves.toBe(true);
});
