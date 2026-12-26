/** A key of the browser under the name the editors know (data/editor/keys.ts). */
const NAMES: Record<string, string> = {
  Enter: 'CR', Backspace: 'BS', Delete: 'Del', Escape: 'Esc', Tab: 'Tab', Home: 'Home', End: 'End', PageUp: 'PgUp', PageDown: 'PgDn',
  ArrowUp: 'Up', ArrowDown: 'Down', ArrowLeft: 'Left', ArrowRight: 'Right', F1: 'F1', F2: 'F2', F3: 'F3', F6: 'F6',
};

interface Pressed { key: string; ctrlKey: boolean; altKey: boolean; metaKey: boolean; shiftKey: boolean; altGraph: boolean; composing: boolean }

/** Null: a character, which the text field receives, or a key left to the browser. */
export function editorKey(e: Pressed): string | null {
  if (e.composing || e.metaKey) return null;
  // Shift+Tab is the way out for the keyboard: no editor here uses it.
  if (e.key === 'Tab' && e.shiftKey) return null;
  if (NAMES[e.key]) return e.ctrlKey || e.altKey ? null : NAMES[e.key];
  // AltGr writes characters (`\`, `[`, `@` on a Belgian keyboard): Windows reports it as Ctrl+Alt.
  if (e.altGraph || (e.ctrlKey && e.altKey) || [...e.key].length !== 1) return null;
  if (e.ctrlKey) {
    if (/^[a-z]$/i.test(e.key)) return `^${e.key.toUpperCase()}`;
    if (e.key === '\\') return '^\\';
    if (e.key === '_' || e.key === '/' || e.key === '-' || e.key === ':') return '^_';
    if (e.key === '[') return 'Esc';
    return null;
  }
  return e.altKey ? `M-${e.key.toUpperCase()}` : null;
}

/** A pasted text, key by key. */
export const pastedKeys = (text: string): string[] =>
  [...text.replace(/\r\n?/g, '\n').slice(0, 5_000)].flatMap((c) => (c === '\n' ? ['CR'] : c === '\t' ? ['Tab'] : c < ' ' || c === '\x7f' ? [] : [c]));
