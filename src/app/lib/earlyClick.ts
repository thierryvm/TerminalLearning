/** Set by public/early-click.js, which runs long before the application. */
interface EarlyClick extends EventListener { button?: HTMLButtonElement | null; at?: number }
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
 * button of the new page. Links need nothing: they work in the served page.
 */
export function repeatEarlyClick(root: HTMLElement): () => void {
  const early = window.tlEarlyClick;
  if (!early) return () => {};
  document.removeEventListener('click', early, true);
  const { button, at = 0 } = early;
  early.button = null;
  if (!button || !root.contains(button) || performance.now() - at > MAX_AGE_MS) return () => {};
  const name = nameOf(button);
  const rank = namesakes(root, name).indexOf(button);
  return () => {
    let frames = 0;
    const press = () => {
      if (!button.isConnected) {
        const same = namesakes(root, name)[rank];
        if (same) return same.click();
      }
      if (frames++ < MAX_FRAMES) requestAnimationFrame(press);
    };
    requestAnimationFrame(press);
  };
}
