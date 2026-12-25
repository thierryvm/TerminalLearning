/** For fingers: the keys a phone keyboard lacks, and the scroll xterm 6 does not do. */
import type { Terminal } from '@xterm/xterm';

const ARROWS: Record<string, string> = { '←': 'D', '↓': 'B', '↑': 'A', '→': 'C' };
const KEYS: Record<string, string> = { Esc: '\x1b', Tab: '\t', 'Ctrl+C': '\x03', 'Ctrl+O': '\x0f', 'Ctrl+X': '\x18' };

export function setUpTouch(term: Terminal) {
  const bar = document.getElementById('keys')!;
  for (const key of ['Esc', 'Tab', ...Object.keys(ARROWS), 'Ctrl+C', 'Ctrl+O', 'Ctrl+X']) {
    const button = document.createElement('button');
    button.type = 'button';
    button.tabIndex = -1;
    button.textContent = key;
    // Keeps the keyboard of the phone open.
    button.addEventListener('pointerdown', (event) => event.preventDefault());
    button.addEventListener('click', () => {
      const arrow = ARROWS[key];
      term.input(arrow ? `\x1b${term.modes.applicationCursorKeysMode ? 'O' : '['}${arrow}` : KEYS[key]);
      term.focus();
    });
    bar.append(button);
  }

  const screen = document.getElementById('screen')!;
  let last = 0;
  screen.addEventListener('touchstart', (event) => { last = event.touches[0].clientY; }, { passive: true });
  screen.addEventListener('touchmove', (event) => {
    const line = screen.clientHeight / term.rows;
    const lines = Math.trunc((last - event.touches[0].clientY) / line);
    if (!lines) return;
    term.scrollLines(lines);
    last -= lines * line;
  }, { passive: true });
}
