import { hasStoredSession } from './firstLesson';

/** Set by public/early-click.js, which runs long before the application. */
interface EarlyClick extends EventListener { button?: HTMLButtonElement | null; at?: number; y?: number }
declare global {
  interface Window { tlEarlyClick?: EarlyClick }
}

/** Past that, a window that opens by itself would surprise more than it helps. */
const MAX_AGE_MS = 5000;
const MAX_FRAMES = 60;

const nameOf = (button: HTMLButtonElement): string => (button.getAttribute('aria-label') ?? button.textContent ?? '').trim();
const namesakes = (root: HTMLElement, name: string): HTMLButtonElement[] =>
  [...root.querySelectorAll('button')].filter((button) => nameOf(button) === name);

/**
 * A button of the served page does nothing until React has replaced it: « Se
 * connecter », pressed while the page finished loading, was lost. To call on the
 * served page; the function it returns, called after the render, presses the same
 * button of the new page. It listens until that page is there: React takes a
 * moment to build it, and the old button is pressed until then. Links need
 * nothing: they work in the served page.
 */
export function repeatEarlyClick(root: HTMLElement): () => void {
  const early = window.tlEarlyClick;
  if (!early) return () => {};
  const served = root.firstElementChild;
  const buttons = [...root.querySelectorAll('button')];
  const names = buttons.map(nameOf);
  const scrollY = window.scrollY;

  /** The new page's button for the last press, if that press is still worth repeating. */
  const target = (): HTMLButtonElement | undefined => {
    const { button, at = 0, y = 0 } = early;
    const index = button ? buttons.indexOf(button) : -1;
    if (index < 0 || performance.now() - at > MAX_AGE_MS) return undefined;
    // Gone on reading since: the press is forgotten.
    if (Math.abs(scrollY - y) > window.innerHeight / 2) return undefined;
    // The served page says « Se connecter » to everyone, even to someone whose account is about to appear.
    if (hasStoredSession()) return undefined;
    const rank = names.slice(0, index).filter((name) => name === names[index]).length;
    return namesakes(root, names[index])[rank];
  };

  return () => {
    let frames = 0;
    const press = () => {
      if (!served?.isConnected) {
        const same = target();
        if (same) {
          document.removeEventListener('click', early, true);
          early.button = null;
          return same.click();
        }
      }
      if (frames++ < MAX_FRAMES) return void requestAnimationFrame(press);
      document.removeEventListener('click', early, true);
    };
    requestAnimationFrame(press);
  };
}
