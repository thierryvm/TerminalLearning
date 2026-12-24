/**
 * Translates a grep pattern into a JavaScript regular expression.
 *
 * `grep` reads a "basic" expression (BRE), where `|`, `+`, `?`, `(` and `{` are
 * ordinary characters until a backslash turns them into operators; `grep -E`
 * reads an "extended" one (ERE), the other way round. Handing the pattern to
 * JavaScript as it is gave wrong matches without a word: `grep "a|b"` found
 * `a` or `b` where the real one looks for the text `a|b`.
 * Checked against GNU grep 3.11 (Ubuntu 24.04) on 21 December 2026.
 */

/** `js`: the pattern is already a JavaScript/.NET one (`grep -P`, Select-String). */
export type GrepDialect = 'basic' | 'extended' | 'fixed' | 'js';

export type PatternResult = { ok: true; source: string; flags: string } | { ok: false; error: string };

const WORD = '[\\p{L}\\p{N}_]';
const NOT_WORD = '[^\\p{L}\\p{N}_]';
/** `\b`: neither inside a word nor inside a gap. Written without `|`, which sed reads as a choice to order. */
const EDGE = `(?!(?<=${WORD})(?=${WORD}))(?!(?<!${WORD})(?!${WORD}))`;

const CLASSES: Record<string, string> = {
  alpha: '\\p{L}', upper: '\\p{Lu}', lower: '\\p{Ll}', digit: '0-9', alnum: '\\p{L}\\p{N}', space: '\\s', blank: ' \\t',
  punct: '!-\\/:-@\\[-`\\{-~', xdigit: '0-9A-Fa-f', cntrl: '\\p{Cc}', graph: '\\p{L}\\p{N}\\p{P}\\p{S}', print: '\\p{L}\\p{N}\\p{P}\\p{S} ',
};

const literal = (c: string) => (/[\\^$.*+?()[\]{}|/]/.test(c) ? `\\${c}` : c);

const UNMATCHED_BRACKET = 'Unmatched [, [^, [:, [., or [=';

/** The bracket expression opened at `p[start]`; `end` is the index of its `]`. */
function bracket(p: string[], start: number): { source: string; end: number } | { error: string } {
  let i = start + 1;
  const negate = p[i] === '^';
  if (negate) i++;
  let body = '';
  for (let first = true; i < p.length; first = false) {
    const c = p[i];
    if (c === ']' && !first) return { source: `[${negate ? '^' : ''}${body}]`, end: i };
    if (c === '[' && p[i + 1] === ':') {
      const close = p.join('').indexOf(':]', i + 2);
      if (close < 0) return { error: UNMATCHED_BRACKET };
      const name = p.slice(i + 2, close).join('');
      if (!Object.prototype.hasOwnProperty.call(CLASSES, name)) return { error: 'Invalid character class name' };
      body += CLASSES[name];
      i = close + 2;
      continue;
    }
    const member = (x: string) => (/[\\\]^[\-&~|]/.test(x) ? `\\${x}` : x);
    if (p[i + 1] === '-' && p[i + 2] !== undefined && p[i + 2] !== ']') {
      if (p[i + 2] < c) return { error: 'Invalid range end' };
      body += `${member(c)}-${member(p[i + 2])}`;
      i += 3;
      continue;
    }
    // A backslash is an ordinary member of a POSIX bracket expression.
    body += c === '&' || c === '~' || c === '|' ? c : member(c);
    i++;
  }
  return { error: UNMATCHED_BRACKET };
}

function posix(pattern: string, extended: boolean, mac: boolean): { source: string } | { error: string } {
  // `[:upper:]` alone is a classic slip: GNU grep refuses it, BSD grep reads the letters.
  if (!mac && /(^|[^[\\])\[:([a-z]+):\]/.test(pattern.replace(/\[\^?(?:\[:[a-z]+:\]|[^[\]])*\[:[a-z]+:\][^\]]*\]/g, ''))) {
    return { error: 'character class syntax is [[:space:]], not [:space:]' };
  }
  const p = [...pattern];
  let source = '';
  let open = 0;
  let groups = 0;
  /** Nothing to repeat yet: at the start, after `(` or after `|`. */
  let atStart = true;
  let repeated = false;
  const atom = (s: string) => { source += s; atStart = false; repeated = false; };
  const repeat = (s: string) => {
    // `a**` or `a+*`: legal in grep, an error in JavaScript, so the repetition is grouped.
    if (repeated) {
      const from = groupStart(source);
      source = `${source.slice(0, from)}(?:${source.slice(from)})`;
    }
    source += s;
    repeated = true;
  };

  for (let i = 0; i < p.length; i++) {
    let c = p[i];
    let operator = extended && '|+?(){}'.includes(c);
    if (c === '\\') {
      const next = p[++i];
      if (next === undefined) return { error: 'Trailing backslash' };
      if ('|+?(){}'.includes(next)) {
        operator = !extended;
        if (extended) { atom(literal(next)); continue; }
        c = next;
      } else {
        if (/[1-9]/.test(next)) {
          if (Number(next) > groups - open) return { error: 'Invalid back reference' };
          atom(`(?:\\${next})`);
        } else if (next === 'w') atom(WORD);
        else if (next === 'W') atom(NOT_WORD);
        else if (next === 's') atom('\\s');
        else if (next === 'S') atom('\\S');
        else if (next === 'b') source += EDGE;
        else if (next === 'B') source += `(?!${EDGE})`;
        else if (next === '<') source += `(?<!${WORD})(?=${WORD})`;
        else if (next === '>') source += `(?<=${WORD})(?!${WORD})`;
        // macOS's regex library knows `\d`; GNU grep reads a plain "d" (that takes -P).
        else if (next === 'd' && mac) atom('[0-9]');
        else atom(literal(next));
        continue;
      }
    }
    if (operator) {
      if (c === '(') { source += '('; open++; groups++; atStart = true; continue; }
      if (c === ')') {
        if (!open) {
          // `grep -E "a)"` looks for the character; the basic `\)` is an error.
          if (extended) { atom('\\)'); continue; }
          return { error: 'Unmatched ) or \\)' };
        }
        source += ')'; open--; atStart = false; repeated = false; continue;
      }
      if (c === '|') { source += '|'; atStart = true; continue; }
      if (c === '}') { atom('\\}'); continue; }
      if (c === '{') {
        const rest = p.slice(i + 1).join('');
        const m = (extended ? /^(\d*)(,?)(\d*)\}/ : /^(\d*)(,?)(\d*)\\\}/).exec(rest);
        if (!m || (!m[1] && !m[2])) {
          if (extended) { atom('\\{'); continue; }
          return { error: rest.includes('\\}') ? 'Invalid content of \\{\\}' : 'Unmatched { or \\{' };
        }
        const [min, max] = [Number(m[1] || 0), m[2] ? (m[3] ? Number(m[3]) : undefined) : Number(m[1])];
        if (max !== undefined && min > max) return { error: 'Invalid content of \\{\\}' };
        if (Math.max(min, max ?? 0) > 32767) return { error: 'Regular expression too big' };
        i += m[0].length;
        if (!atStart) repeat(`{${min}${max === undefined ? ',' : max === min ? '' : `,${max}`}}`);
        continue;
      }
      // `+` or `?` with nothing before it.
      if (atStart) { if (!extended) atom(literal(c)); continue; }
      repeat(c);
      continue;
    }
    if (c === '*') {
      if (!atStart) repeat('*');
      else if (!extended) atom('\\*');
      continue;
    }
    if (c === '^') {
      if (extended || atStart) source += '^';
      else atom('\\^');
      continue;
    }
    if (c === '$') {
      const after = p.slice(i + 1).join('');
      if (extended || after === '' || after.startsWith('\\)') || after.startsWith('\\|')) source += '$';
      else atom('\\$');
      continue;
    }
    if (c === '[') {
      const b = bracket(p, i);
      if ('error' in b) return b;
      atom(b.source);
      i = b.end;
      continue;
    }
    atom(c === '.' ? '.' : literal(c));
  }
  if (open) return { error: 'Unmatched ( or \\(' };
  return { source };
}

/** Where the last atom of `source` (with its repetition) starts, for `a**`. */
function groupStart(source: string): number {
  let i = source.length;
  // The repetition itself: `*`, `+`, `?` or `{…}`.
  i = source[i - 1] === '}' && source[i - 2] !== '\\' ? source.lastIndexOf('{', i - 1) : i - 1;
  const escaped = (k: number) => { let n = 0; while (source[k - 1 - n] === '\\') n++; return n % 2 === 1; };
  const last = source[i - 1];
  if ((last === ')' || last === ']') && !escaped(i - 1)) {
    if (last === ']') {
      let k = i - 2;
      while (k >= 0 && (source[k] !== '[' || escaped(k))) k--;
      return Math.max(0, k);
    }
    let depth = 0;
    let inClass = false;
    for (let k = i - 1; k >= 0; k--) {
      if (escaped(k)) continue;
      if (source[k] === ']') inClass = true;
      else if (source[k] === '[') inClass = false;
      else if (inClass) continue;
      else if (source[k] === ')') depth++;
      else if (source[k] === '(' && --depth === 0) return k;
    }
    return 0;
  }
  const code = source.codePointAt(i - 2);
  if (code !== undefined && code > 0xffff) return i - 2;
  return escaped(i - 1) ? i - 2 : i - 1;
}

export interface PatternOptions { dialect: GrepDialect; ignoreCase?: boolean; word?: boolean; line?: boolean; mac?: boolean; /** `grep -P`: `\\K` has a meaning. */ pcre?: boolean }

/** One regular expression for all the patterns (`-e a -e b`), or grep's own error message. */
/**
 * `(a+)+`, `(.*)*`: a repeated group that repeats inside. JavaScript has no
 * limit on backtracking (PCRE stops), so such a pattern can freeze the page.
 */
function repeatsInsideRepeat(source: string): boolean {
  const repeat = /^(?:[*+]|\{\d+,\})/;
  const open: boolean[] = [];
  let inside = false;
  for (let i = 0; i < source.length; i++) {
    const c = source[i];
    if (c === '\\') { i++; continue; }
    if (c === '[') {
      // A bracket holds plain characters up to its `]`.
      for (i++; i < source.length && source[i] !== ']'; i++) if (source[i] === '\\') i++;
    } else if (c === '(') { open.push(inside); inside = false; }
    else if (c === ')') {
      const again = repeat.test(source.slice(i + 1, i + 24));
      if (again && inside) return true;
      inside = inside || again || (open.pop() ?? false);
      continue;
    } else if (repeat.test(source.slice(i, i + 24))) inside = true;
  }
  return false;
}

/** PCRE's `\\K` (`grep -oP 'code=\\K\\d+'`): what comes before must be there, but is not part of the match. */
function keptPart(pattern: string): string {
  const cut = /^((?:[^\\]|\\[^K])*)\\K([\s\S]*)$/.exec(pattern);
  return cut && !/[|()]/.test(cut[1]) ? `(?<=${cut[1]})(?:${cut[2]})` : pattern;
}

export function grepPattern(patterns: string[], o: PatternOptions): PatternResult {
  const parts: string[] = [];
  for (const pattern of patterns) {
    if (o.dialect === 'js') parts.push(o.pcre ? keptPart(pattern) : pattern);
    else if (o.dialect === 'fixed') parts.push([...pattern].map(literal).join(''));
    else {
      const t = posix(pattern, o.dialect === 'extended', Boolean(o.mac));
      if ('error' in t) return { ok: false, error: t.error };
      parts.push(t.source);
    }
  }
  let source = parts.length === 1 ? parts[0] : parts.map((s) => `(?:${s})`).join('|');
  if (o.line) source = `^(?:${source})$`;
  else if (o.word) source = `(?<!${WORD})(?:${source})(?!${WORD})`;
  if (o.dialect === 'js' && repeatsInsideRepeat(source)) return { ok: false, error: 'exceeded PCRE\'s backtracking limit' };
  // A raw JavaScript pattern may hold escapes the `u` flag refuses (`\-`).
  const flags = `${o.ignoreCase ? 'i' : ''}${o.dialect === 'js' && !o.word ? '' : 'u'}`;
  try {
    new RegExp(source, flags);
  } catch {
    return { ok: false, error: `invalid regular expression: ${patterns.join('|')}` };
  }
  return { ok: true, source, flags };
}
