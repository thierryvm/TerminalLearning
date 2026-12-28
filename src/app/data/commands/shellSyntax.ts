import type { TerminalEnv } from './types';
import { blockEnd } from './shellBlocks';
import { substitutionEnd } from './shellExpand';

/**
 * Shell syntax of one command line: lists (`;`, `&&`, `||`), pipelines (`|`)
 * and redirections (`>`, `>>`, `2>`, `2>&1`, `&>`, `<`, PowerShell `*>`).
 * Pure parsing — nothing is executed here. Quotes protect every operator, so
 * `grep "a|b" f` or `git commit -m "x > y"` stay single commands.
 */

export type Fd = 1 | 2;

export type Redirect =
  /**
   * `>`, `>>`, `2>`, `&>` (fd 'both'): send a stream to a file. `target` has its
   * outer quotes removed; `raw` is the word as typed, for bash to expand.
   */
  | { kind: 'file'; fd: Fd | 'both'; append: boolean; target: string; raw: string }
  /** `2>&1`, `>&2`: point `fd` wherever `to` currently points. */
  | { kind: 'dup'; fd: Fd; to: Fd };

export interface Stage {
  /** The command without its redirections, quotes kept for the argument parser. */
  text: string;
  redirects: Redirect[];
  /** `< file`: read standard input from a file. */
  stdinFile?: string;
  /** The `< file` word as typed. */
  stdinRaw?: string;
  /** `<<< "texte"`: the word as typed. */
  stdinText?: string;
}

export interface ListItem {
  /** Operator that joins this pipeline to the previous one (`null` for the first). */
  op: ';' | '&&' | '||' | null;
  stages: Stage[];
}

export type ParseResult = { ok: true; list: ListItem[] } | { ok: false; error: string };

type Token =
  | { t: 'word'; raw: string }
  /** `at`: where the operator stands in the line. */
  | { t: 'op'; op: '|' | '||' | '&&' | ';' | '&'; at?: number }
  | { t: 'redir'; fd: Fd | 'both'; append: boolean; dupTo?: Fd; inFile?: boolean; inText?: boolean };

const OPERATOR_CHARS = new Set(['|', ';', '&', '<', '>']);

/** Split into words and operators; quoted text is copied verbatim, quotes included. */
function tokenize(line: string, env: TerminalEnv): { tokens: Token[] } | { error: string } {
  const tokens: Token[] = [];
  const escape = env === 'windows' ? '`' : '\\';
  let word = '';
  let quote = '';
  // PowerShell: `(… | …).Count` is one expression; its pipe does not split the line.
  let depth = 0;
  const flush = () => {
    if (word) tokens.push({ t: 'word', raw: word });
    word = '';
  };

  for (let i = 0; i < line.length; i++) {
    const ch = line[i];
    const next = line[i + 1];

    // `for … done`, `if … fi`, `f() { … }`: one piece, whatever it holds. So is `[[ a && b ]]`.
    if (env !== 'windows' && !word && !quote && ch !== ' ' && ch !== '\t' && (!tokens.length || tokens[tokens.length - 1].t === 'op')) {
      const close = /^\[\[\s/.test(line.slice(i, i + 3)) ? line.slice(i).search(/\s\]\](?=$|[\s;|&])/) : -1;
      const end = close > 0 ? i + close + 3 : blockEnd(line, i, env);
      if (end > i) {
        tokens.push({ t: 'word', raw: line.slice(i, end) });
        i = end - 1;
        continue;
      }
    }

    // `$(…)` (and bash's backticks) is one piece of a word, its own quotes and pipes included.
    if (quote !== "'" && (ch === '$' || (ch === '`' && env !== 'windows'))) {
      const end = substitutionEnd(line, i);
      if (end > 0) {
        word += line.slice(i, end + 1);
        i = end;
        continue;
      }
    }

    if (quote) {
      // In bash, `\"` and `\\` inside double quotes do not end the string (`echo "say \"hi\""`).
      if (quote === '"' && escape === '\\' && ch === '\\' && (next === '"' || next === '\\')) {
        word += ch + next;
        i++;
        continue;
      }
      word += ch;
      if (ch === quote) quote = '';
      continue;
    }
    if (ch === '"' || ch === "'") {
      quote = ch;
      word += ch;
      continue;
    }
    if (env === 'windows') {
      // `@{ Id=1; Level=2 }` is one value too: its `;` does not end the command.
      if (ch === '(' || (ch === '{' && (depth > 0 || line[i - 1] === '@'))) depth++;
      else if ((ch === ')' || ch === '}') && depth > 0) depth--;
      else if (depth > 0 && OPERATOR_CHARS.has(ch)) {
        word += ch;
        continue;
      }
    }
    // An escaped operator is a literal character (`find … -exec rm {} \;`, `> mon\ fichier`).
    if (ch === escape && next !== undefined && (OPERATOR_CHARS.has(next) || next === '"' || next === "'" || (next === ' ' && env !== 'windows'))) {
      word += ch + next;
      i++;
      continue;
    }
    if (ch === ' ' || ch === '\t') {
      flush();
      continue;
    }

    // Redirections that start with an fd number or `&` / `*` — only at a word boundary,
    // so `a2>f` stays `a2` + `>f` like in bash.
    if (!word) {
      const m = /^(&>>|&>|\*>>|\*>&1|\*>|[12]?>>|[12]?>&[12]|[12]?>|<<<|<)/.exec(line.slice(i));
      if (m) {
        const op = m[1];
        i += op.length - 1;
        // `ls >| f`: writes even over a protected file. Files are never protected that way here.
        if (env !== 'windows' && /^[12]?>$/.test(op) && line[i + 1] === '|') i++;
        if (op === '<<<' && env !== 'windows') { tokens.push({ t: 'redir', fd: 1, append: false, inText: true }); continue; }
        if (op.startsWith('<') && env === 'windows') return { error: "The '<' operator is reserved for future use." };
        if (op === '<') tokens.push({ t: 'redir', fd: 1, append: false, inFile: true });
        else if (op === '*>&1') tokens.push({ t: 'redir', fd: 2, append: false, dupTo: 1 });
        else if (op.startsWith('&') || op.startsWith('*')) tokens.push({ t: 'redir', fd: 'both', append: op.endsWith('>>') });
        else {
          const fd: Fd = op.startsWith('2') ? 2 : 1;
          const dup = /&([12])$/.exec(op);
          if (dup) tokens.push({ t: 'redir', fd, append: false, dupTo: Number(dup[1]) as Fd });
          else tokens.push({ t: 'redir', fd, append: op.endsWith('>>') });
        }
        continue;
      }
    } else if (ch === '>' || ch === '<') {
      // `echo hi>f`: the redirection ends the current word.
      flush();
      i--;
      continue;
    }

    // PowerShell: `&` calls what follows (`& "C:\outil.exe"`), or ends a job (psJobs.ts reads it).
    if (ch === '&' && next !== '&' && env === 'windows') {
      word += ch;
      continue;
    }
    if (ch === '|' || ch === ';' || ch === '&') {
      flush();
      const at = i;
      if (ch === '|' && next === '|') { tokens.push({ t: 'op', op: '||', at }); i++; }
      // `a |& b` is `a 2>&1 | b`.
      else if (ch === '|' && next === '&' && env !== 'windows') { tokens.push({ t: 'redir', fd: 2, append: false, dupTo: 1 }, { t: 'op', op: '|' }); i++; }
      else if (ch === '&' && next === '&') { tokens.push({ t: 'op', op: '&&', at }); i++; }
      else tokens.push({ t: 'op', op: ch, at });
      continue;
    }
    word += ch;
  }
  if (quote) return { error: `unexpected EOF while looking for matching \`${quote}'` };
  flush();
  return { tokens };
}

/** A piece of a line, as typed, and the operator before it. */
export interface ListPart { op: ';' | '&&' | '||' | '&' | null; text: string }

/** The line cut at `;`, `&&`, `||` and `&`, each piece as it was typed; null when it cannot be read. */
export function splitList(line: string, env: TerminalEnv): ListPart[] | null {
  const tok = tokenize(line, env);
  if ('error' in tok) return null;
  const parts: ListPart[] = [];
  let from = 0;
  let op: ListPart['op'] = null;
  for (const token of tok.tokens) {
    if (token.t !== 'op' || token.op === '|' || token.at === undefined) continue;
    parts.push({ op, text: line.slice(from, token.at).trim() });
    op = token.op;
    from = token.at + token.op.length;
  }
  return [...parts, { op, text: line.slice(from).trim() }];
}

/** `a && b & c`: what goes to the background and what stays; null when the line has no `&`. */
export function splitBackground(line: string, env: TerminalEnv): { text: string; background: boolean }[] | { near: string } | null {
  const parts = line.includes('&') ? splitList(line, env) : null;
  if (!parts?.some((p) => p.op === '&')) return null;
  const groups: { text: string; background: boolean }[] = [];
  let text = '';
  for (const [i, part] of parts.entries()) {
    const next = parts[i + 1]?.op;
    if (!part.text && (next || part.op !== '&')) return { near: next ?? 'newline' };
    text = text ? `${text} ${part.op} ${part.text}` : part.text;
    if (next !== '&' && !(next === ';' && parts.slice(i + 1).some((p) => p.op === '&')) && next) continue;
    if (text) groups.push({ text, background: next === '&' });
    text = '';
  }
  return groups;
}

export function parseCommandLine(line: string, env: TerminalEnv): ParseResult {
  const tok = tokenize(line, env);
  if ('error' in tok) return { ok: false, error: tok.error };
  const { tokens } = tok;

  const list: ListItem[] = [];
  let stages: Stage[] = [];
  let words: string[] = [];
  let redirects: Redirect[] = [];
  let stdinFile: string | undefined;
  let stdinRaw: string | undefined;
  let stdinText: string | undefined;
  let pendingOp: ListItem['op'] = null;

  const endStage = (next: string): string | null => {
    // `> vide.txt` alone is a command: it creates the file, or empties it.
    if (words.length === 0 && (redirects.length === 0 || env === 'windows')) return `syntax error near unexpected token \`${next}'`;
    stages.push({ text: words.join(' '), redirects, ...(stdinText !== undefined ? { stdinText } : stdinFile !== undefined ? { stdinFile, stdinRaw } : {}) });
    words = [];
    redirects = [];
    stdinFile = undefined;
    stdinRaw = undefined;
    stdinText = undefined;
    return null;
  };

  for (let i = 0; i < tokens.length; i++) {
    const tk = tokens[i];
    if (tk.t === 'word') {
      words.push(tk.raw);
    } else if (tk.t === 'redir') {
      if (tk.dupTo !== undefined) {
        redirects.push({ kind: 'dup', fd: tk.fd as Fd, to: tk.dupTo });
        continue;
      }
      const target = tokens[i + 1];
      if (!target || target.t !== 'word') {
        return { ok: false, error: `syntax error near unexpected token \`${target && target.t === 'op' ? target.op : 'newline'}'` };
      }
      i++;
      const path = unquote(target.raw);
      // The last of `<` and `<<<` wins.
      if (tk.inText) { stdinText = target.raw; stdinFile = undefined; }
      else if (tk.inFile) { stdinFile = path; stdinRaw = target.raw; stdinText = undefined; }
      else redirects.push({ kind: 'file', fd: tk.fd, append: tk.append, target: path, raw: target.raw });
    } else if (tk.op === '|') {
      const err = endStage('|');
      if (err) return { ok: false, error: err };
    } else {
      const err = endStage(tk.op);
      if (err) return { ok: false, error: err };
      list.push({ op: pendingOp, stages });
      stages = [];
      // Where nothing goes to the background (a script, a `$(…)`), `a & b` runs one after the other.
      pendingOp = tk.op === '&' ? ';' : tk.op;
    }
  }
  if (words.length === 0 && (redirects.length === 0 || env === 'windows')) {
    // A list may end with `;` (`ls;`), not with `|`, `&&` or `||`.
    if (stages.length === 0 && pendingOp === ';') return { ok: true, list };
    return { ok: false, error: 'syntax error near unexpected token `newline\'' };
  }
  endStage('newline');
  list.push({ op: pendingOp, stages });
  return { ok: true, list };
}

function unquote(raw: string): string {
  const q = raw[0];
  return (q === '"' || q === "'") && raw.endsWith(q) && raw.length >= 2 ? raw.slice(1, -1) : raw;
}

/** True when the line needs the shell layer at all (fast path for plain commands). */
export function isPlainCommand(list: ListItem[]): boolean {
  return list.length === 1 && list[0].stages.length === 1
    && list[0].stages[0].redirects.length === 0 && list[0].stages[0].stdinFile === undefined && list[0].stages[0].stdinText === undefined;
}

/** `/dev/null` (Unix) and `$null` / `NUL` (PowerShell) swallow what is written to them. */
export function isNullDevice(target: string, env: TerminalEnv): boolean {
  if (env === 'windows') return /^(\$null|nul)$/i.test(target);
  return target === '/dev/null';
}

/**
 * The line without its comment. In bash and PowerShell a `#` that starts a word,
 * outside quotes, begins a comment that runs to the end of the line
 * (`chmod +x script.sh   # rendre exécutable`); `a#b`, `"#1"` and `$#` stay text.
 * Interactive zsh does not do this (`interactivecomments` is off by default:
 * `echo a # b` prints `a # b`), so the macOS line is returned unchanged.
 */
export function stripComment(line: string, env: TerminalEnv): string {
  if (env === 'macos') return line;
  const escape = env === 'windows' ? '`' : '\\';
  // A word starts after unescaped whitespace or an operator (`echo c;#d` runs `echo c`).
  const wordBreak = env === 'windows' ? ' \t;|&(){}' : ' \t;|&()<>';
  let quote = '';
  let escaped = false;
  for (let i = 0; i < line.length; i++) {
    const ch = line[i];
    const prevEscaped = escaped;
    escaped = false;
    if (quote !== "'" && (ch === '$' || (ch === '`' && env !== 'windows'))) {
      const end = substitutionEnd(line, i);
      if (end > 0) { i = end; continue; }
    }
    if (quote) {
      if (quote === '"' && ch === escape) { i++; continue; }
      if (ch === quote) quote = '';
      continue;
    }
    if (ch === escape) { i++; escaped = true; continue; }
    if (ch === '"' || ch === "'") { quote = ch; continue; }
    if (ch === '#' && (i === 0 || (!prevEscaped && wordBreak.includes(line[i - 1])))) {
      // PowerShell `<# … #>` is a block comment, not a line comment.
      if (env === 'windows' && line[i - 1] === '<') continue;
      return line.slice(0, i).trimEnd();
    }
  }
  return line;
}
