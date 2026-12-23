import { useEffect } from 'react';

/** Less than this missing at the bottom is a browser bar, not a keyboard. */
const KEYBOARD_MIN = 150;
/** Under this height (a phone on its side) the app would have no room: the browser scrolls instead. */
const ROOM_MIN = 260;

/**
 * While the on-screen keyboard is open for the terminal, the app takes the height
 * that is left (rules under `data-terminal-keyboard` in theme.css).
 *
 * The keyboard does not shrink the page: Safari slides it up to show the command
 * line, and the special keys end up under its floating bar, out of reach (seen on
 * iOS 26 with the simulator, 22/12/2026). Only the terminal asks for this: the
 * other fields are in pages that scroll, which the browser handles well.
 */
export function useRoomAboveKeyboard(): void {
  useEffect(() => {
    const viewport = window.visualViewport;
    if (!viewport) return;
    const root = document.documentElement;

    const close = () => {
      delete root.dataset.terminalKeyboard;
      root.style.removeProperty('--tl-room');
    };

    const update = () => {
      const terminal = document.activeElement?.closest('.tl-app-terminal');
      const keyboardOpen =
        !!terminal &&
        Math.abs(viewport.scale - 1) < 0.01 && // a pinch zoom shrinks the viewport too
        // Not innerHeight: Safari shrinks it too once the page has slid up.
        root.clientHeight - viewport.height > KEYBOARD_MIN &&
        viewport.height >= ROOM_MIN;
      if (!keyboardOpen) return close();

      const room = `${Math.round(viewport.height)}px`;
      if (root.style.getPropertyValue('--tl-room') !== room) {
        root.dataset.terminalKeyboard = '';
        root.style.setProperty('--tl-room', room);
        // On the exam page the terminal sits in a longer page.
        terminal.scrollIntoView({ block: 'nearest' });
        document.activeElement?.scrollIntoView({ block: 'nearest' });
      }
      // The app now fits above the keyboard: undo the slide.
      if (window.scrollY !== 0 || viewport.offsetTop > 0) window.scrollTo(0, 0);
    };

    viewport.addEventListener('resize', update);
    viewport.addEventListener('scroll', update);
    document.addEventListener('focusin', update);
    return () => {
      viewport.removeEventListener('resize', update);
      viewport.removeEventListener('scroll', update);
      document.removeEventListener('focusin', update);
      close();
    };
  }, []);
}
