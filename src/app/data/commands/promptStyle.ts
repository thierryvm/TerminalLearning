/**
 * The prompt the learner chose: bash's `PS1`, zsh's `PROMPT`, PowerShell's
 * `prompt` function. Codes checked against bash 5.2, zsh 5.9 and PowerShell 7.7
 * (22 December 2026). Display only: the pieces are text and colours, never HTML.
 */
import { strftime } from './dateFormat';

/** A piece of the prompt, with the colour a real terminal would give it. */
export interface PromptPiece {
  text: string;
  /** CSS colour, one of this file's own values: never text typed by the learner. */
  color?: string;
  bold?: boolean;
  /** Background, for the segments a theme draws. */
  bg?: string;
}

/** What the codes of a prompt can show. */
export interface PromptContext {
  user: string;
  hostname: string;
  /** The current folder with `~` for home, as `\w` and `%~` print it. */
  dir: string;
  /** The current folder in full, as `pwd` prints it. */
  fullDir: string;
  /** Exit status of the last command. */
  status: number;
  /** Number of the next command in the history. */
  historyNumber: number;
  now: Date;
}

/** Longest prompt shown: a `$(cat big-file)` in it must not flood the screen. */
const MAX_PROMPT_LENGTH = 200;

/** The 8 colours of a terminal, then their bright versions (same order as the codes 30–37 and 90–97). */
const ANSI_COLORS = [
  '#8b949e', '#ff7b72', '#3fb950', '#d29922', '#58a6ff', '#bc8cff', '#39c5cf', '#c9d1d9',
  '#8b949e', '#ffa198', '#56d364', '#e3b341', '#79c0ff', '#d2a8ff', '#56d4dd', '#f0f6fc',
] as const;
/** Black on a coloured segment, or the segment itself: the grey above would be unreadable there. */
const SEGMENT_BLACK = '#161b22';
/** What a segment shows when it takes the colour of the screen. */
const SCREEN = 'var(--github-bg)';
const COLOR_NAMES = ['black', 'red', 'green', 'yellow', 'blue', 'magenta', 'cyan', 'white'];

const ESC = '\x1b';
/** The code that turns colour number `n` on (0–255). */
const colorCode = (n: number): string => `${ESC}[38;5;${n}m`;

function colorOf(n: number): string | undefined {
  if (n < 0 || n > 255) return undefined;
  if (n < 16) return ANSI_COLORS[n];
  if (n >= 232) { const grey = 8 + (n - 232) * 10; return `rgb(${grey}, ${grey}, ${grey})`; }
  const level = (v: number) => (v === 0 ? 0 : 55 + v * 40);
  const c = n - 16;
  return `rgb(${level(Math.floor(c / 36))}, ${level(Math.floor(c / 6) % 6)}, ${level(c % 6)})`;
}

const byte = (v: string | undefined): number => Math.min(255, Number(v) || 0);

/** Text with colour codes (`ESC[32m`) cut into pieces. Codes that move the cursor or set the window title show nothing. */
export function ansiPieces(raw: string): PromptPiece[] {
   
  const text = raw.replace(/\x1b\][^\x07\x1b]*(?:\x07|\x1b\\)/g, '').replace(/[\x07\r]/g, '');
  const pieces: PromptPiece[] = [];
  let color: string | undefined;
  let back: string | undefined;
  let bold = false;
  let inverse = false;
  let length = 0;
   
  for (const part of text.split(/(\x1b\[[0-9;?]*[A-Za-z])/)) {
    if (!part) continue;
    if (!part.startsWith(`${ESC}[`)) {
       
      const shown = part.replace(/[\x00-\x09\x0b-\x1f\x7f]/g, '').slice(0, MAX_PROMPT_LENGTH - length);
      length += shown.length;
      const [front, behind] = inverse ? [back ?? SCREEN, color] : [color, back];
      const seen = behind && front === ANSI_COLORS[0] ? SEGMENT_BLACK : front;
      if (shown) pieces.push({ text: shown, ...(seen ? { color: seen } : {}), ...(bold ? { bold } : {}), ...(behind ? { bg: behind } : {}) });
      continue;
    }
    if (!part.endsWith('m')) continue;
    const codes = part.slice(2, -1).split(';');
    for (let i = 0; i < codes.length; i++) {
      const n = Number(codes[i] || '0');
      if (n === 0) { color = back = undefined; bold = inverse = false; }
      else if (n === 1) bold = true;
      else if (n === 22) bold = false;
      else if (n === 7) inverse = true;
      else if (n === 27) inverse = false;
      else if (n >= 30 && n <= 37) color = ANSI_COLORS[n - 30];
      else if (n >= 90 && n <= 97) color = ANSI_COLORS[n - 82];
      else if (n === 39) color = undefined;
      else if (n >= 40 && n <= 47) back = n === 40 ? SEGMENT_BLACK : ANSI_COLORS[n - 40];
      else if (n >= 100 && n <= 107) back = ANSI_COLORS[n - 92];
      else if (n === 49) back = undefined;
      else if (n === 38 || n === 48) {
        const byNumber = codes[i + 1] === '5';
        const wanted = byNumber ? colorOf(Number(codes[i + 2])) : `rgb(${byte(codes[i + 2])}, ${byte(codes[i + 3])}, ${byte(codes[i + 4])})`;
        if (n === 38) color = wanted; else back = wanted;
        i += byNumber ? 2 : 4;
      }
    }
  }
  return pieces;
}

/** The last folder of a path: `~`, `/`, or its name. */
const lastFolder = (dir: string): string => (/^(~|\/)$/.test(dir) ? dir : dir.slice(dir.lastIndexOf('/') + 1));

export type Expand = (input: string, at: number) => { value: string; length: number } | null;

/** bash's PS1: its backslash codes, then `$X` and `$(…)`, read again for each prompt. */
export function decodeBashPrompt(ps1: string, ctx: PromptContext, expand: Expand): string {
  const codes: Record<string, () => string> = {
    u: () => ctx.user, h: () => ctx.hostname.split('.')[0], H: () => ctx.hostname,
    w: () => ctx.dir, W: () => lastFolder(ctx.dir),
    $: () => (ctx.user === 'root' ? '#' : '$'),
    t: () => strftime(ctx.now, '%H:%M:%S'), T: () => strftime(ctx.now, '%I:%M:%S'),
    A: () => strftime(ctx.now, '%H:%M'), '@': () => strftime(ctx.now, '%I:%M %p'), d: () => strftime(ctx.now, '%a %b %e'),
    n: () => '\n', r: () => '', a: () => '\x07', e: () => ESC, '[': () => '', ']': () => '', '\\': () => '\\',
    s: () => 'bash', v: () => '5.2', V: () => '5.2.21', j: () => '0', l: () => '0',
    '!': () => String(ctx.historyNumber), '#': () => String(ctx.historyNumber),
  };
  let out = '';
  for (let i = 0; i < ps1.length; i++) {
    if (ps1[i] === '\\' && i + 1 < ps1.length) {
      const octal = /^[0-7]{3}/.exec(ps1.slice(i + 1))?.[0];
      if (octal) { out += String.fromCharCode(parseInt(octal, 8) & 0x7f); i += 3; continue; }
      const code = codes[ps1[i + 1]];
      // A code bash does not know stays as typed.
      out += code ? code() : ps1.slice(i, i + 2);
      i++;
      continue;
    }
    const found = ps1[i] === '$' || ps1[i] === '`' ? expand(ps1, i) : null;
    if (found) { out += found.value; i += found.length - 1; continue; }
    out += ps1[i];
  }
  return out;
}

function zshColor(name: string, behind = false): string {
  const layer = behind ? 48 : 38;
  const hex = /^#([0-9a-f]{2})([0-9a-f]{2})([0-9a-f]{2})$/i.exec(name);
  if (hex) return `${ESC}[${layer};2;${hex.slice(1).map((h) => parseInt(h, 16)).join(';')}m`;
  const n = /^\d{1,3}$/.test(name) ? Number(name) : COLOR_NAMES.indexOf(name);
  return n >= 0 && n <= 255 ? `${ESC}[${layer};5;${n}m` : `${ESC}[${layer + 1}m`;
}

/** `$fg[cyan]`, `$bg[blue]`, `$fg_bold[red]`: the colours many Oh My Zsh themes use. */
const ZSH_ARRAYS = /\$\{?(fg|bg)(_bold|_no_bold)?\[(\w+)\]\}?|\$\{?reset_color\b\}?/g;

/** A prompt under Oh My Zsh: its colours, its Git part, then `$X` and `$(…)`. The percent codes come after. */
export function expandZshPrompt(prompt: string, git: string, expand: Expand): string {
  const text = prompt.replace(ZSH_ARRAYS, (_, layer: string | undefined, weight: string | undefined, color: string) => {
    if (!layer) return `${ESC}[00m`;
    const n = COLOR_NAMES.indexOf(color);
    return n < 0 ? '' : `${ESC}[${weight === '_bold' ? '01;' : weight ? '00;' : ''}${(layer === 'fg' ? 30 : 40) + n}m`;
  });
  let out = '';
  for (let i = 0; i < text.length; i++) {
    const info = /^\$\(\s*git_prompt_info\s*\)/.exec(text.slice(i, i + 40));
    if (info) { out += git; i += info[0].length - 1; continue; }
    const found = text[i] === '$' || text[i] === '`' ? expand(text, i) : null;
    if (found) { out += found.value; i += found.length - 1; continue; }
    out += text[i];
  }
  return out;
}

/** zsh's PROMPT: its percent codes. `$X` is not read again there (option prompt_subst, off without Oh My Zsh). */
export function decodeZshPrompt(prompt: string, ctx: PromptContext): string {
  const last = (dir: string, count: string) => {
    const parts = dir.split('/').filter(Boolean);
    // `%1~` in /Users is `/Users`: the path is cut only when folders are left out.
    return Number(count) > 0 && Number(count) < parts.length ? parts.slice(-Number(count)).join('/') : dir;
  };
  return prompt.replace(
    /%(?:\{((?:[^%]|%(?!\}))*)%\}|\(\?\.([^.]*)\.([^)]*)\)|([FK])\{([^}]*)\}|(\d*)([A-Za-z~/%#*@?!.]))/g,
    (_whole: string, raw: string | undefined, ok: string | undefined, ko: string | undefined, layer: string | undefined, color: string | undefined, count = '', code: string | undefined) => {
      if (raw !== undefined) return decodeZshPrompt(raw, ctx);
      if (ok !== undefined) return decodeZshPrompt((ctx.status === 0 ? ok : ko) ?? '', ctx);
      if (layer) return zshColor(color ?? '', layer === 'K');
      switch (code) {
        case 'n': return ctx.user;
        case 'm': return ctx.hostname.split('.')[0];
        case 'M': return ctx.hostname;
        case '~': return last(ctx.dir, count);
        case '/': case 'd': return last(ctx.fullDir, count);
        case 'c': case '.': return last(ctx.dir, count || '1');
        case 'C': return last(ctx.fullDir, count || '1');
        case '#': return ctx.user === 'root' ? '#' : '%';
        case '%': return '%';
        case 'T': return strftime(ctx.now, '%H:%M').replace(/^0/, '');
        case '*': return strftime(ctx.now, '%H:%M:%S').replace(/^0/, '');
        case 't': case '@': return strftime(ctx.now, '%I:%M%p').replace(/^0/, '');
        case 'D': return strftime(ctx.now, '%y-%m-%d');
        case '?': return String(ctx.status);
        case 'h': case '!': return String(ctx.historyNumber);
        case 'j': return '0';
        case 'F': return count ? zshColor(count) : '';
        case 'f': return `${ESC}[39m`;
        case 'B': return `${ESC}[1m`;
        case 'b': return `${ESC}[22m`;
        case 'K': return count ? zshColor(count, true) : '';
        case 'k': return `${ESC}[49m`;
        case 'U': case 'u': case 'S': case 's': case 'E': return '';
        default: return '';
      }
    },
  );
}

/** ConsoleColor names (`Write-Host -ForegroundColor`) and $PSStyle.Foreground names, as colour numbers. */
const PS_COLORS: Record<string, number> = {
  black: 0, darkred: 1, darkgreen: 2, darkyellow: 3, darkblue: 4, darkmagenta: 5, darkcyan: 6, gray: 7,
  darkgray: 8, red: 9, green: 10, yellow: 11, blue: 12, magenta: 13, cyan: 14, white: 15,
};
const PS_STYLE_COLORS: Record<string, number> = Object.fromEntries([
  ...COLOR_NAMES.map((name, i) => [name, i] as const),
  ...COLOR_NAMES.map((name, i) => [`bright${name}`, 8 + i] as const),
]);

/** `(Split-Path -Leaf $PWD) + ' > '`: written as one text, `"$(Split-Path -Leaf $PWD) > "`. Any other body is left alone. */
function joinedText(body: string): string {
  const terms = /^(?:\([^()"']*\)|"[^"]*"|'[^']*')(?:\s*\+\s*(?:\([^()"']*\)|"[^"]*"|'[^']*'))+$/.test(body) ? body.match(/\([^()"']*\)|"[^"]*"|'[^']*'/g) : null;
  if (!terms) return body;
  return `"${terms.map((t) => (t[0] === '(' ? `$${t}` : t[0] === '"' ? t.slice(1, -1) : t.slice(1, -1).replace(/[$"`]/g, '`$&'))).join('')}"`;
}

/** The body of a `prompt` function with its colours written as codes, so that running it gives coloured text. */
export function psColorCodes(body: string): string {
  const style = (path: string): string => {
    const [first, second] = path.toLowerCase().split('.');
    if (first === 'reset') return `${ESC}[0m`;
    if (first === 'bold') return `${ESC}[1m`;
    if (first === 'boldoff') return `${ESC}[22m`;
    const n = first === 'foreground' ? PS_STYLE_COLORS[second ?? ''] : undefined;
    return n === undefined ? '' : colorCode(n);
  };
  return joinedText(body.trim().replace(/^return\s+/i, ''))
    // `Write-Host (…)`: the answer of the command, as text.
    .replace(/(write-host\s+)(\([^()"]*\))/gi, (_, cmd: string, call: string) => `${cmd}"$${call}"`)
    .replace(/\$\(\s*\$PSStyle\.([A-Za-z]+(?:\.[A-Za-z]+)?)\s*\)/gi, (_, path: string) => style(path))
    .replace(/`e/g, ESC)
    .replace(/`n/g, '\n')
    .replace(/(write-host\s+)(["'])((?:(?!\2).)*)\2([^;|]*?)\s-(?:foregroundcolor|fore\w*|f)\s+([A-Za-z]+)/gi, (whole, cmd: string, quote: string, text: string, rest: string, name: string) => {
      const n = PS_COLORS[name.toLowerCase()];
      return n === undefined ? whole : `${cmd}${quote}${colorCode(n)}${text}${ESC}[0m${quote}${rest}`;
    });
}
