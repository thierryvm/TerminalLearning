import { psSplit } from './psSyntax';
import { PS_COMPARISONS, psCompare, psCompute, psMath } from './psOperators';
import { psClosing } from './psSyntax';
import { joinedTexts, PsError, PsNotSimulated, isPsOpaque, psIndex, psList, psMethod, psNumberOf, psProperty, psText, psTruth, psUnlist, type PsValue } from './psValue';

/** What the engine lends to work out an expression. */
export interface PsHost {
  /** A variable, by its lower-case name without `$`; undefined when it was never set. */
  variable: (name: string) => PsValue | undefined;
  env: (name: string) => string | undefined;
  /** Runs `Get-ChildItem *.txt`, or several statements, and gives what they send out. */
  command: (text: string) => PsValue[];
}

/** Whether the text is a command (`Test-Path a.txt`), not an expression (`$i + 1`, `'a', 'b'`). */
export const isPsCommand = (text: string): boolean => /^(?:[A-Za-z_?%][\w-]*(?:\.exe)?(?=\s|$|[|;])|[.&](?=[\s\\/]))/.test(text.trim());

/** Texts with several values inside: `"tour $i"`, `"$($f.BaseName).md"`. */
function quotedText(inner: string, host: PsHost): string {
  let out = '';
  for (let i = 0; i < inner.length; i++) {
    const c = inner[i];
    if (c === '`' && i + 1 < inner.length) { i++; out += ({ n: '\n', t: '\t', 0: '\0' } as Record<string, string>)[inner[i]] ?? inner[i]; continue; }
    if (c === '"') { out += '"'; i++; continue; }
    if (c === '$') {
      if (inner[i + 1] === '(') {
        const end = psClosing(inner, i + 1);
        if (end < 0) throw new PsNotSimulated();
        out = joinedTexts([out, joinedTexts(host.command(inner.slice(i + 2, end)).map(psText), ' ')], '');
        i = end;
        continue;
      }
      const m = /^\$(?:env:([A-Za-z_]\w*)|([A-Za-z_]\w*)|\{([A-Za-z_]\w*)\})/i.exec(inner.slice(i));
      if (m) {
        // `"$i: x"`: PowerShell reads `$i:` as the start of a name like `$env:PATH`.
        if (m[2] && inner[i + m[0].length] === ':') {
          if (/\w/.test(inner[i + m[0].length + 1] ?? '')) throw new PsNotSimulated();
          throw new PsError("Variable reference is not valid. ':' was not followed by a valid variable name character. Consider using ${} to delimit the name.", 'ParserError');
        }
        out = joinedTexts([out, m[1] ? host.env(m[1]) ?? '' : psText(host.variable((m[2] ?? m[3]).toLowerCase()) ?? null)], '');
        i += m[0].length - 1;
        continue;
      }
    }
    out += c;
  }
  return out;
}

const UNITS: Record<string, number> = { kb: 1024, mb: 1024 ** 2, gb: 1024 ** 3 };
const MAX_DEPTH = 40;

class Evaluator {
  private i = 0;
  constructor(private readonly src: string, private readonly host: PsHost, private readonly depth: number) {
    if (depth > MAX_DEPTH) throw new PsNotSimulated();
  }

  whole(): PsValue {
    const v = this.logic();
    this.space();
    if (this.i < this.src.length) throw new PsNotSimulated();
    return v;
  }

  private space(): void { while (/\s/.test(this.src[this.i] ?? '')) this.i++; }
  private take(pattern: RegExp): RegExpExecArray | null {
    this.space();
    const m = pattern.exec(this.src.slice(this.i));
    if (m) this.i += m[0].length;
    return m;
  }

  private logic(): PsValue {
    let v = this.comparison();
    for (;;) {
      const m = this.take(/^-(and|or|xor)(?![\w-])/i);
      if (!m) return v;
      const op = m[1].toLowerCase();
      const left = psTruth(v);
      // `$x -ne $null -and $x.StartsWith('a')`: the right side is left alone when the left one decides.
      if (op !== 'xor' && left === (op === 'or')) { this.skipSide(); v = left; continue; }
      const right = psTruth(this.comparison());
      v = op === 'and' ? left && right : op === 'or' ? left || right : left !== right;
    }
  }

  /** Goes past what stands before the next `-and`, `-or`, or the end, without working it out. */
  private skipSide(): void {
    for (; this.i < this.src.length; this.i++) {
      const c = this.src[this.i];
      if (/^\s-(?:and|or|xor)(?![\w-])/i.test(this.src.slice(this.i, this.i + 6)) || (c === ',' && !this.commas)) return;
      if (!/["'([{]/.test(c)) continue;
      const end = psClosing(this.src, this.i);
      if (end < 0) throw new PsNotSimulated();
      this.i = end;
    }
  }

  private comparison(): PsValue {
    let v = this.sum();
    for (;;) {
      const m = /^\s*-([a-z]+)(?![\w-])/i.exec(this.src.slice(this.i));
      const op = m?.[1].toLowerCase() ?? '';
      if (!m || !(PS_COMPARISONS.has(op) || (/^[ci]/.test(op) && PS_COMPARISONS.has(op.slice(1))))) return v;
      this.i += m[0].length;
      v = psCompare(PS_COMPARISONS.has(op) || op[0] === 'c' ? op : op.slice(1), v, this.sum());
    }
  }

  private sum(): PsValue {
    let v = this.product();
    for (;;) {
      const m = this.take(/^[+-](?![A-Za-z])/);
      if (!m) return v;
      v = psCompute(m[0], v, this.product());
    }
  }

  private product(): PsValue {
    let v = this.formatted();
    for (;;) {
      const m = this.take(/^[*/%]/);
      if (!m) return v;
      v = psCompute(m[0], v, this.formatted());
    }
  }

  private formatted(): PsValue {
    let v = this.range();
    while (this.take(/^-f(?![\w-])/i)) v = psCompute('f', v, this.range());
    return v;
  }

  private range(): PsValue {
    const v = this.list();
    return this.take(/^\.\./) ? psCompute('..', v, this.list()) : v;
  }

  /** Off inside the brackets of a method, where a comma stands between two arguments. */
  private commas = true;

  private list(): PsValue {
    const first = this.unary();
    if (!this.commas || !this.take(/^,/)) return first;
    const values = [first];
    do values.push(this.unary()); while (this.take(/^,/));
    return values;
  }

  private unary(): PsValue {
    if (++this.unaries > 200) throw new PsNotSimulated();
    if (this.take(/^(?:!|-not(?![\w-]))/i)) return !psTruth(this.unary());
    if (this.take(/^-(?=[\d$(.])/)) return -psNumberOf(this.unary());
    const cast = this.take(/^\[(int|string|double|bool)\]/i)?.[1].toLowerCase();
    if (!cast) return this.postfix(this.primary());
    const v = this.unary();
    if (cast === 'string') return psText(v);
    if (cast === 'bool') return psTruth(v);
    const n = psNumberOf(v, cast === 'int' ? 'System.Int32' : 'System.Double');
    if (cast === 'double') return n;
    // `[int]` rounds halves to the even number.
    const floor = Math.floor(n);
    return n - floor === 0.5 ? floor + (floor % 2 === 0 ? 0 : 1) : Math.round(n);
  }
  private unaries = 0;

  private primary(): PsValue {
    this.space();
    const c = this.src[this.i];
    const number = this.take(/^(\d+(?:\.\d+)?)(kb|mb|gb)?(?![\w])/i);
    if (number) return Number(number[1]) * (number[2] ? UNITS[number[2].toLowerCase()] : 1);
    if (c === "'" || c === '"') {
      const inner = this.bracket();
      return c === "'" ? inner.replace(/''/g, "'") : quotedText(inner, this.host);
    }
    if (c === '(') return this.parenthesis();
    const maths = this.take(/^\[(?:system\.)?math\]::([A-Za-z]\w*)(?=\()/i);
    if (maths) return psMath(maths[1], new Evaluator(this.bracket(), this.host, this.depth + 1).args());
    if (this.take(/^[@$](?=\()/)) {
      const inner = this.bracket();
      const values = this.host.command(inner);
      return c === '@' ? values : psUnlist(values);
    }
    const env = this.take(/^\$env:([A-Za-z_]\w*)/i);
    if (env) return this.host.env(env[1]) ?? null;
    const name = this.take(/^\$(?:([A-Za-z_]\w*)|\{([A-Za-z_]\w*)\})(?![\w:])/);
    if (!name) throw new PsNotSimulated();
    const key = (name[1] ?? name[2]).toLowerCase();
    if (key === 'true' || key === 'false') return key === 'true';
    return key === 'null' ? null : this.host.variable(key) ?? null;
  }

  private bracket(): string {
    const end = psClosing(this.src, this.i);
    if (end < 0) throw new PsNotSimulated();
    const inner = this.src.slice(this.i + 1, end);
    this.i = end + 1;
    return inner;
  }

  private parenthesis(): PsValue {
    const inner = this.bracket();
    return isPsCommand(inner) || /\|/.test(inner) ? psUnlist(this.host.command(inner)) : new Evaluator(inner, this.host, this.depth + 1).whole();
  }

  /** `.Name`, `.ToUpper()`, `[0]`: glued to what they read. */
  private postfix(value: PsValue): PsValue {
    let v = value;
    for (;;) {
      const member = /^\.([A-Za-z]\w*)/.exec(this.src.slice(this.i));
      if (member) {
        this.i += member[0].length;
        if (this.src[this.i] !== '(') { v = psProperty(v, member[1]); continue; }
        const inner = this.bracket();
        v = psMethod(v, member[1], inner.trim() ? new Evaluator(inner, this.host, this.depth + 1).args() : []);
      } else if (this.src[this.i] === '[') {
        v = psIndex(v, new Evaluator(this.bracket(), this.host, this.depth + 1).whole());
      } else return v;
    }
  }

  private args(): PsValue[] {
    this.commas = false;
    const found = [this.logic()];
    while (this.take(/^,/)) found.push(this.logic());
    this.space();
    if (this.i < this.src.length) throw new PsNotSimulated();
    return found;
  }
}

/** Works out `$i + 1`, `$f.Length -gt 100`, `'a', 'b'`; throws `PsNotSimulated` or `PsError`. */
export function psEvaluate(text: string, host: PsHost): PsValue {
  return isPsCommand(text) ? psUnlist(host.command(text)) : new Evaluator(text, host, 0).whole();
}

/** The values `foreach` goes through. */
export function psEach(text: string, host: PsHost): PsValue[] {
  const values = psList(psEvaluate(psSplit(text, '|').length > 1 ? `(${text})` : text, host));
  if (values.some((v) => isPsOpaque(v) && !v.one)) throw new PsNotSimulated();
  return values;
}
export { PsError };
