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

/**
 * On a phone, an accent chosen with a long press and an emoji arrive as text,
 * without a key. xterm leaves them out when it speaks to screen readers
 * (`_inputEvent`, screenReaderMode). They are sent here, unless xterm did it.
 */
export function readTouchLetters(term: Terminal) {
  const box = term.textarea!;
  let sent = false;
  term.onData(() => { sent = true; });
  // On the document, to run before xterm, which sends most keys right there.
  // 229: a keyboard that composes (Android), xterm compares the text itself.
  document.addEventListener('keydown', (event) => { sent = event.keyCode === 229; }, true);
  // It compares only once, in a timer: a letter that comes later is sent here.
  box.addEventListener('keydown', (event) => { if (event.keyCode === 229) setTimeout(() => { sent = false; }); });
  box.addEventListener('keyup', () => { sent = false; });
  box.addEventListener('input', (event) => {
    const { inputType, data } = event as InputEvent;
    if (inputType === 'insertText' && data && !sent) term.input(data);
    sent = false;
  });
}
