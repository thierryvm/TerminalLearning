/**
 * The keys pressed in an editor, written on one line so that the server can
 * play them again: `Port 22<^O><CR><^X>`. A character stands for itself, `<lt>`
 * for `<`, `<Down*12>` for twelve times the same key.
 */
export const KEY_MARK = ' ⌨';
const MAX_KEYS = 20_000;
const NAMED = /<([A-Za-z]{2,5}|F\d{1,2}|\^[@-_?]|M-.)(?:\*(\d{1,4}))?>/y;

export function encodeKeys(keys: readonly string[]): string {
  let out = '';
  for (let i = 0; i < keys.length; ) {
    const key = keys[i];
    let n = 1;
    while (n < 9999 && keys[i + n] === key) n++;
    if (key === ' ') {
      // The ends of the line are trimmed before it runs.
      const edge = i === 0 || i + n === keys.length;
      out += edge || n > 8 ? (n > 1 ? `<sp*${n}>` : '<sp>') : ' '.repeat(n);
    } else if (key === '<') out += '<lt>'.repeat(n);
    else if (key.length > 1 && !/^[\uD800-\uDBFF]/.test(key)) out += n > 1 ? `<${key}*${n}>` : `<${key}>`;
    else out += key.repeat(n);
    i += n;
  }
  return out;
}

export function decodeKeys(text: string): string[] {
  const keys: string[] = [];
  for (let i = 0; i < text.length && keys.length < MAX_KEYS; ) {
    NAMED.lastIndex = i;
    const m = text[i] === '<' ? NAMED.exec(text) : null;
    if (m) {
      const key = m[1] === 'lt' ? '<' : m[1] === 'sp' ? ' ' : m[1];
      for (let n = Math.min(Number(m[2] ?? 1), MAX_KEYS - keys.length); n > 0; n--) keys.push(key);
      i += m[0].length;
    } else {
      const char = String.fromCodePoint(text.codePointAt(i)!);
      keys.push(char);
      i += char.length;
    }
  }
  return keys;
}

/** A key that writes a character. */
export const isText = (key: string): boolean => key.length === 1 || /^[\uD800-\uDBFF]/.test(key);

/** The line and the sessions written after it: `nano f ⌨x<^X>` is `nano f` and `x<^X>`. */
export function splitKeys(line: string): { command: string; sessions: string[][] } {
  const [command, ...rest] = line.split(KEY_MARK);
  return { command, sessions: rest.map(decodeKeys) };
}
