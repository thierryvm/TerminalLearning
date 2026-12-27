/**
 * A page is served with its text, then React puts its own version in its place a
 * few seconds later on a slow phone. The reader may already be halfway down: the
 * new page opened at its top, and took them back there. This keeps the line they
 * were reading at the same height on the screen.
 */
const TEXT_BLOCKS = 'h1, h2, h3, p, li, pre';
/** Shorter texts (« Linux », « Retour ») are too common to find a place by. */
const MIN_LENGTH = 12;
const MAX_CANDIDATES = 12;
/** One second at 60 images per second: past that, the reader has moved on. */
const MAX_FRAMES = 60;

interface Place { tag: string; text: string; top: number }

const textOf = (el: Element): string => (el.textContent ?? '').trim();

/** What is on the screen first, from the top, then what comes just before it. */
function placesIn(root: HTMLElement): Place[] {
  const all = [...root.querySelectorAll(TEXT_BLOCKS)]
    // A block hidden on this screen has no place, and says it is at the top.
    .filter((el) => el.getClientRects().length > 0)
    .map((el) => ({ tag: el.tagName, text: textOf(el), top: el.getBoundingClientRect().top }))
    .filter(({ text }) => text.length >= MIN_LENGTH);
  const count = new Map<string, number>();
  for (const { text } of all) count.set(text, (count.get(text) ?? 0) + 1);
  const single = all.filter(({ text }) => count.get(text) === 1);
  return [...single.filter(({ top }) => top >= 0), ...single.filter(({ top }) => top < 0).reverse()].slice(0, MAX_CANDIDATES);
}

function scrollerOf(el: Element): Element {
  for (let parent = el.parentElement; parent && parent !== document.body; parent = parent.parentElement) {
    if (/auto|scroll/.test(getComputedStyle(parent).overflowY) && parent.scrollHeight > parent.clientHeight) return parent;
  }
  return document.scrollingElement ?? document.documentElement;
}

/**
 * To call on the served page, just before React renders. The function it returns
 * is called right after: it waits for the new page and gives the place back.
 */
export function keepReadingPlace(root: HTMLElement): () => void {
  if (window.scrollY <= 0 || window.location.hash) return () => {};
  const places = placesIn(root);
  const served = root.firstElementChild;
  return () => {
    let frames = 0;
    let left = false;
    const leave = () => { left = true; };
    const moves = ['wheel', 'touchstart', 'keydown'] as const;
    // Only once the new page is there: a scroll of the served one is still a reading.
    const watch = () => moves.forEach((type) => window.addEventListener(type, leave, { passive: true, once: true }));
    const stop = () => moves.forEach((type) => window.removeEventListener(type, leave));
    let watching = false;
    const restore = () => {
      if (left || frames++ >= MAX_FRAMES) return stop();
      if (!served?.isConnected) {
        if (!watching) { watch(); watching = true; }
        const blocks = [...root.querySelectorAll(TEXT_BLOCKS)];
        for (const { tag, text, top } of places) {
          const found = blocks.find((el) => el.tagName === tag && textOf(el) === text && el.getClientRects().length > 0);
          if (!found) continue;
          scrollerOf(found).scrollTop += found.getBoundingClientRect().top - top;
          return stop();
        }
      }
      requestAnimationFrame(restore);
    };
    requestAnimationFrame(restore);
  };
}
