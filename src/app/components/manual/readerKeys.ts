/** The keys of a manual, as `less`, nano and vim read them. The arrows, PgUp, PgDn, Home and End work in all three. `more` (Windows) only goes down. */
export type ReaderKind = 'less' | 'more' | 'nano' | 'vim';
export type ReaderAction = 'close' | 'line-down' | 'line-up' | 'page-down' | 'page-up' | 'half-down' | 'half-up' | 'top' | 'bottom' | 'search' | 'next' | 'previous' | 'order' | 'how-to-leave';

const EVERYWHERE: Record<string, ReaderAction> = {
  ArrowDown: 'line-down', ArrowUp: 'line-up', PageDown: 'page-down', PageUp: 'page-up', Home: 'top', End: 'bottom', '/': 'search', n: 'next', N: 'previous',
};
const KEYS: Record<ReaderKind, Record<string, ReaderAction>> = {
  less: {
    q: 'close', Q: 'close', ' ': 'page-down', f: 'page-down', '^F': 'page-down', '^V': 'page-down', b: 'page-up', '^B': 'page-up', Enter: 'line-down', j: 'line-down', e: 'line-down', '^N': 'line-down',
    k: 'line-up', y: 'line-up', '^P': 'line-up', d: 'half-down', '^D': 'half-down', u: 'half-up', '^U': 'half-up', g: 'top', '<': 'top', G: 'bottom', '>': 'bottom',
  },
  more: { q: 'close', Q: 'close', '^C': 'close', ' ': 'page-down', f: 'page-down', Enter: 'line-down' },
  nano: {
    '^X': 'close', F2: 'close', q: 'close', x: 'close', ' ': 'page-down', '^V': 'page-down', '-': 'page-up', '^Y': 'page-up', '^N': 'line-down', '^P': 'line-up', F6: 'search', w: 'search',
  },
  vim: {
    ZZ: 'close', ZQ: 'close', ':': 'order', q: 'how-to-leave', j: 'line-down', Enter: 'line-down', k: 'line-up', '^F': 'page-down', '^B': 'page-up', '^D': 'half-down', '^U': 'half-up', gg: 'top', G: 'bottom',
  },
};

const has = (keys: object, name: string) => Object.prototype.hasOwnProperty.call(keys, name);

interface Pressed { key: string; ctrlKey: boolean; altKey: boolean; metaKey: boolean; altGraph: boolean }

/** What a key does. `before`: the first half of `gg` or `ZZ`. Null: the browser keeps the key. */
export function readerAction(kind: ReaderKind, e: Pressed, before = ''): ReaderAction | null {
  if (e.metaKey || (e.altKey && !e.altGraph)) return null;
  const ctrl = e.ctrlKey && !e.altGraph;
  const name = ctrl ? `^${e.key.toUpperCase()}` : e.key;
  const keys = KEYS[kind];
  if (has(keys, before + name)) return keys[before + name];
  if (has(keys, name)) return keys[name];
  return kind !== 'more' && !ctrl && has(EVERYWHERE, name) ? EVERYWHERE[name] : null;
}
