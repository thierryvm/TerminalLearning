import type { FSNode } from './types';

/** What `test` asks about a path: the node there, and whether the learner may read, write or run it. */
export interface TestFiles {
  node: (path: string) => FSNode | null | undefined;
  allowed: (node: FSNode, right: 'r' | 'w' | 'x') => boolean;
}

const COMPARE: Record<string, (a: number, b: number) => boolean> = {
  '-eq': (a, b) => a === b, '-ne': (a, b) => a !== b, '-lt': (a, b) => a < b,
  '-le': (a, b) => a <= b, '-gt': (a, b) => a > b, '-ge': (a, b) => a >= b,
};

/**
 * `[ -f notes.txt ]`, `test "$A" = b`: the answer is the exit status (0 yes,
 * 1 no, 2 wrong use). `error` is worded as bash words it, after `bash: [: `;
 * `zshError` as interactive zsh 5.9 prints the whole line.
 */
export function runTest(args: string[], files: TestFiles): { status: number; error?: string; zshError?: string } {
  if (args[0] === '!' && args.length > 1) {
    const r = runTest(args.slice(1), files);
    return r.error ? r : { status: r.status ? 0 : 1 };
  }
  const join = args.findIndex((a) => a === '-o' || a === '||');
  const both = args.findIndex((a) => a === '-a' || a === '&&');
  const at = join > 0 ? join : both;
  if (at > 0 && at < args.length - 1 && args.length > 3) {
    const [l, r] = [runTest(args.slice(0, at), files), runTest(args.slice(at + 1), files)];
    if (l.error || r.error) return l.error ? l : r;
    return { status: (join > 0 ? !l.status || !r.status : !l.status && !r.status) ? 0 : 1 };
  }
  const answer = (yes: boolean) => ({ status: yes ? 0 : 1 });
  if (args.length <= 1) return answer(Boolean(args[0]));
  if (args.length === 2) {
    const [op, value] = args;
    if (op === '-z') return answer(value === '');
    if (op === '-n') return answer(value !== '');
    if (!/^-[defrswxhL]$/.test(op)) return { status: 2, error: `${op}: unary operator expected` };
    const node = value === '' ? null : files.node(value);
    if (!node || op === '-h' || op === '-L') return answer(false);
    if (op === '-d') return answer(node.type === 'directory');
    if (op === '-f') return answer(node.type === 'file');
    if (op === '-s') return answer(node.type === 'directory' || node.content !== '');
    return answer(op === '-e' || files.allowed(node, op[1] as 'r' | 'w' | 'x'));
  }
  if (args.length === 3) {
    const [a, op, b] = args;
    if (op === '=' || op === '==') return answer(a === b);
    if (op === '!=') return answer(a !== b);
    if (!Object.prototype.hasOwnProperty.call(COMPARE, op)) return { status: 2, error: `${op}: binary operator expected` };
    const wrong = [a, b].find((n) => !/^\s*[+-]?\d+\s*$/.test(n));
    if (wrong !== undefined) return { status: 2, error: `${wrong}: integer expression expected`, zshError: `[: integer expression expected: ${wrong}` };
    return answer(COMPARE[op](Number(a), Number(b)));
  }
  return { status: 2, error: 'too many arguments', zshError: `zsh: condition expected: ${args[0]}` };
}
