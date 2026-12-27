import { afterEach, beforeEach, expect, it, vi } from 'vitest';
import { keepReadingPlace } from '../app/lib/readingPlace';

// jsdom has no layout: each block says where it stands, minus the scroll of its box.
const root = document.createElement('div');
const frame = () => vi.advanceTimersByTime(20);

function draw(html: string, tops: Record<string, number>) {
  root.innerHTML = html;
  const box = root.firstElementChild as HTMLElement;
  for (const el of root.querySelectorAll<HTMLElement>('p')) {
    el.getBoundingClientRect = () => ({ top: (tops[el.textContent!] ?? 0) - box.scrollTop }) as DOMRect;
    el.getClientRects = () => [{}] as unknown as DOMRectList;
  }
  return box;
}
const page = (style: string, texts: string[]) => `<main style="${style}">${texts.map((t) => `<p>${t}</p>`).join('')}</main>`;
const FIRST = 'Premier paragraphe', SECOND = 'Second paragraphe', THIRD = 'Troisième paragraphe';

function newPage() {
  const box = draw(page('overflow-y: auto', [FIRST, SECOND, THIRD]), { [FIRST]: 100, [SECOND]: 500, [THIRD]: 900 });
  Object.defineProperties(box, { scrollHeight: { value: 2000 }, clientHeight: { value: 600 } });
  return box;
}

beforeEach(() => {
  vi.useFakeTimers({ toFake: ['requestAnimationFrame', 'cancelAnimationFrame', 'performance'] });
  document.body.append(root);
  vi.stubGlobal('scrollY', 400);
});
afterEach(() => {
  vi.useRealTimers();
  vi.unstubAllGlobals();
  root.remove();
});

const served = () => draw(page('', [FIRST, SECOND, THIRD]), { [FIRST]: -300, [SECOND]: 80, [THIRD]: 480 });

it('the line being read stays at the same height when the app takes the place of the served page', () => {
  served();
  const giveBack = keepReadingPlace(root);
  giveBack();
  frame(); // React has not rendered yet
  const box = newPage();
  frame();
  expect(box.scrollTop).toBe(420); // SECOND: 500 down the page, 80 on the screen
});

it('the text is not there any more (another system): the next one is used', () => {
  served();
  const giveBack = keepReadingPlace(root);
  const box = newPage();
  root.querySelectorAll('p')[1].remove();
  giveBack();
  frame();
  expect(box.scrollTop).toBe(420); // THIRD: 900 down the page, 480 on the screen
});

it('a block hidden on this screen is not taken for the line being read', () => {
  const box = draw(page('', [...Array.from({ length: 12 }, (_, i) => `Description cachée ${i}`), SECOND]), { [SECOND]: 80 });
  box.querySelectorAll('p').forEach((el) => { if (el.textContent !== SECOND) el.getClientRects = () => [] as unknown as DOMRectList; });
  const giveBack = keepReadingPlace(root);
  const next = newPage();
  giveBack();
  frame();
  expect(next.scrollTop).toBe(420);
});

it('never moves a reader who is at the top, nor one who has already moved the new page', () => {
  vi.stubGlobal('scrollY', 0);
  served();
  let giveBack = keepReadingPlace(root);
  let box = newPage();
  giveBack();
  frame();
  expect(box.scrollTop).toBe(0);

  vi.stubGlobal('scrollY', 400);
  served();
  giveBack = keepReadingPlace(root);
  box = draw(page('overflow-y: auto', ['Une page en attente']), {});
  giveBack();
  frame();
  window.dispatchEvent(new Event('wheel'));
  box = newPage();
  frame();
  expect(box.scrollTop).toBe(0);
});
