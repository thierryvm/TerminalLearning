import { afterEach, beforeEach, expect, it, vi } from 'vitest';
import { stillServed, takeOver } from '../app/lib/servedPage';

let root: HTMLElement;
const start = vi.fn(() => { root.innerHTML = '<p>App</p>'; });
const reload = vi.fn();

beforeEach(() => {
  document.body.innerHTML = '<div id="root"><p>La leçon</p></div>';
  root = document.getElementById('root')!;
  document.documentElement.lang = 'fr';
});
afterEach(() => {
  vi.clearAllMocks();
  vi.unstubAllGlobals();
});

it('the served text stays until the code of the page has arrived', async () => {
  let arrive = (_: boolean) => {};
  const done = takeOver(root, new Promise<boolean>((resolve) => { arrive = resolve; }), start);
  await Promise.resolve();
  expect(start).not.toHaveBeenCalled();
  expect(root.textContent).toBe('La leçon');
  expect(stillServed()).toBe(true);
  arrive(true);
  await done;
  expect(stillServed()).toBe(false);
  expect(root.textContent).toBe('App');
  expect(root.classList.contains('tl-served')).toBe(true);
});

it.each([['empty', ''], ['with its loader only', '<div data-loading></div>']])('a page served %s starts at once', (_, html) => {
  root.innerHTML = html;
  void takeOver(root, new Promise<boolean>(() => {}), start);
  expect(start).toHaveBeenCalledOnce();
});

it.each([['fr', 'Recharger'], ['en', 'Reload']])('the code never came (%s): the text stays, with a button to reload', async (lang, label) => {
  document.documentElement.lang = lang;
  vi.stubGlobal('location', { ...window.location, reload });
  await takeOver(root, Promise.resolve(false), start);
  expect(stillServed()).toBe(true);
  expect(start).not.toHaveBeenCalled();
  expect(root.textContent).toBe('La leçon');
  const button = document.querySelector('[role="status"] button') as HTMLButtonElement;
  expect(button.textContent).toBe(label);
  button.click();
  expect(reload).toHaveBeenCalledOnce();
});
