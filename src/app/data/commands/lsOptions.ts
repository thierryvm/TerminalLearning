import { getopt, type OptionSpec, type TextToolResult } from './textTools';

const flag = (key: string) => ({ key, valued: false });

/**
 * `-t`, `-u`, `-c` sort by date: every file of the simulator has the same one,
 * so they keep the order of the names, like a real `ls` between equal dates.
 */
const LS_SPEC: OptionSpec = {
  flags: 'aAldrFp1RShtucCxGLHkNqv',
  valued: '',
  unsupported: 'bBfDgimnoQsTUwIXZ',
  long: {
    all: flag('a'), 'almost-all': flag('A'), directory: flag('d'), reverse: flag('r'), classify: flag('F'),
    recursive: flag('R'), 'human-readable': flag('h'), 'no-group': flag('G'),
  },
  unsupportedLong: ['ignore', 'hide', 'inode', 'size', 'sort', 'time', 'time-style', 'format', 'width', 'quote-name', 'numeric-uid-gid', 'group-directories-first', 'full-time', 'si', 'author', 'escape', 'indicator-style', 'zero', 'hyperlink', 'dereference', 'context', 'block-size', 'literal', 'file-type'],
};

/** `ls` arguments as GNU ls 9.4 reads them: bundled letters (`-la`), long names, `--` before operands. */
export function listOptions(args: string[]): { opts: Set<string>; paths: string[] } | TextToolResult {
  // The simulator already colours names as `--color=auto` does.
  const parsed = getopt('ls', args.filter((a) => !/^--col(?:or?)?(=\w+)?$/.test(a)).map((a) => (a === '--indicator-style=slash' ? '-p' : a === '--sort=size' ? '-S' : a)), LS_SPEC);
  if ('status' in parsed) return parsed;
  return { opts: new Set(parsed.options.map((o) => o.key)), paths: parsed.operands };
}

/** A size as `ls -h` writes it: rounded up, one decimal under 10 (`4.0K`, `12K`). */
export function humanSize(bytes: number): string {
  let value = bytes;
  let unit = 0;
  while (value >= 1024 && unit < 4) { value /= 1024; unit++; }
  if (unit === 0) return String(bytes);
  const shown = value < 10 ? (Math.ceil(value * 10) / 10).toFixed(1) : String(Math.ceil(value));
  return `${shown}${'KMGT'[unit - 1]}`;
}
