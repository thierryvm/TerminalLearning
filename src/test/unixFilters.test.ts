import { describe, expect, it } from 'vitest';
import { createInitialState, processCommand, type TerminalEnv } from '@/app/data/terminalEngine';

/**
 * The options of `sort`, `uniq`, `chmod`, `tee` and `find` that arrived with
 * their manuals. Every Linux answer was read on a real Ubuntu 24.04 (coreutils
 * 9.4, findutils 4.9, en_US.UTF-8) on 27 December 2026; those of macOS come
 * from Apple's sources (text_cmds-199, shell_cmds-329, file_cmds-479).
 */
const play = (lines: string[], env: TerminalEnv = 'linux') => {
  let state = createInitialState(env);
  let result = processCommand(state, 'pwd', env);
  for (const line of lines) { result = processCommand(state, line, env); state = result.newState; }
  return { said: result.lines.map((l) => l.text), status: result.status ?? 0 };
};
const SUITE = "printf 'a x\\na x\\nA x\\nb x\\nc y\\nb x\\n' > suite.txt";

describe('sort', () => {
  it('sorts versions, months and every kind of number', () => {
    expect(play(["printf 'app-1.10.tar\\napp-1.9.tar\\napp-1.9b.tar\\n.x\\napp-01.8.tar\\n' > v", 'sort -V v']).said).toEqual(['.x', 'app-01.8.tar', 'app-1.9.tar', 'app-1.9b.tar', 'app-1.10.tar']);
    expect(play(["printf 'mars 3\\nJan 2\\ndec 1\\nzz\\nFeb 9\\n' > m", 'sort -M m']).said).toEqual(['zz', 'Jan 2', 'Feb 9', 'mars 3', 'dec 1']);
    expect(play(["printf '1e3\\n20\\nabc\\n-5\\n1.5e2\\n' > g", 'sort -g g']).said).toEqual(['abc', '-5', '20', '1.5e2', '1e3']);
    expect(play(["printf '10\\n9\\n' > n", 'sort --sort=numeric n']).said).toEqual(['9', '10']);
  });

  it('-C checks without a word, and a wrong word is refused with the right ones', () => {
    expect(play([SUITE, 'sort -C suite.txt'])).toEqual({ said: [], status: 1 });
    expect(play([SUITE, 'sort --check=quiet suite.txt'])).toEqual({ said: [], status: 1 });
    expect(play([SUITE, 'sort --check=zz suite.txt']).said).toEqual(['sort: invalid argument ‘zz’ for ‘--check’', 'Valid arguments are:', '  - ‘quiet’, ‘silent’', '  - ‘diagnose-first’', "Try 'sort --help' for more information."]);
    expect(play([SUITE, 'sort -c suite.txt autre'])).toEqual({ said: ["sort: extra operand 'autre' not allowed with -c"], status: 2 });
  });
});

describe('uniq', () => {
  it.each([
    ['uniq -f 1 suite.txt', ['a x', 'c y', 'b x']],
    ['uniq -s 1 suite.txt', ['a x', 'c y', 'b x']],
    ['uniq -w 1 suite.txt', ['a x', 'A x', 'b x', 'c y', 'b x']],
    ['uniq --group suite.txt', ['a x', 'a x', '', 'A x', '', 'b x', '', 'c y', '', 'b x']],
    ['uniq --group=both suite.txt', ['', 'a x', 'a x', '', 'A x', '', 'b x', '', 'c y', '', 'b x', '']],
    ['uniq --group=append suite.txt', ['a x', 'a x', '', 'A x', '', 'b x', '', 'c y', '', 'b x', '']],
    ['uniq --all-repeated=prepend suite.txt', ['', 'a x', 'a x']],
    ['uniq -cD suite.txt', ['uniq: printing all duplicated lines and repeat counts is meaningless', "Try 'uniq --help' for more information."]],
    ['uniq -f x suite.txt', ['uniq: x: invalid number of fields to skip']],
  ])('%s', (line, said) => {
    expect(play([SUITE, line]).said).toEqual(said);
  });
});

describe('chmod', () => {
  it('-v tells every file, -c only those that change, -f hides the errors', () => {
    expect(play(['touch a', 'chmod -v 700 a']).said).toEqual(["mode of 'a' changed from 0644 (rw-r--r--) to 0700 (rwx------)"]);
    expect(play(['touch a', 'chmod 700 a', 'chmod --verbose 700 a']).said).toEqual(["mode of 'a' retained as 0700 (rwx------)"]);
    expect(play(['touch a', 'chmod 700 a', 'chmod -c 700 a']).said).toEqual([]);
    expect(play(['chmod -v 600 rien'])).toEqual({ said: ["chmod: cannot access 'rien': No such file or directory", "'rien' could not be accessed"], status: 1 });
    expect(play(['chmod -f 600 rien'])).toEqual({ said: [], status: 1 });
  });

  it('copies the permissions of another class, and refuses an option it does not have', () => {
    for (const [mode, perm] of [['g=u', 'rwxrwx---'], ['o=g', 'rwxr-xr-x'], ['u=g,o=', 'r-xr-x---'], ['a=o', '---------']]) {
      expect(play(['touch a', 'chmod 750 a', `chmod ${mode} a`, 'ls -l a']).said[0], mode).toMatch(new RegExp(`^-${perm} `));
    }
    expect(play(['touch a', 'chmod --zut 600 a']).said[0]).toBe("chmod: unrecognized option '--zut'");
    expect(play(['touch a', 'chmod -q 600 a']).said[0]).toBe("chmod: invalid option -- 'q'");
  });
});

it('tee names the file it cannot write, and still shows the text', () => {
  expect(play(['mkdir d', 'echo a | tee d'])).toEqual({ said: ['tee: d: Is a directory', 'a'], status: 1 });
  expect(play(['echo a | tee -Z']).said).toEqual(["tee: invalid option -- 'Z'", "Try 'tee --help' for more information."]);
});

it('find warns about a pattern without quotes', () => {
  expect(play(['mkdir z', 'cd z', 'touch a.txt b.txt', 'find . -name *.txt']).said).toEqual(["find: paths must precede expression: `b.txt'", "find: possible unquoted pattern after predicate `-name'?"]);
});

describe('on a Mac', () => {
  it('turns a file around with tail -r, which Linux does not have', () => {
    expect(play(["printf '1\\n2\\n3\\n' > n", 'tail -r n'], 'macos').said).toEqual(['3', '2', '1']);
    expect(play(["printf '1\\n2\\n3\\n' > n", 'tail -r -n 2 n'], 'macos').said).toEqual(['3', '2']);
    expect(play(["printf '1\\n2\\n3\\n' > n", 'tail -r n']).said[0]).toBe("tail: invalid option -- 'r'");
  });

  it.each([
    ['cut --complement -c 1 n', ['cut: illegal option -- -', 'usage: cut -b list [-n] [file ...]']],
    ['uniq -w 1 n', ['uniq: illegal option -- w', 'usage: uniq [-cdiu] [-D[septype]] [-f fields] [-s chars] [input [output]]']],
    ['uniq --group n', ["uniq: unrecognized option `--group'"]],
    ['head -q n', ['head: illegal option -- q', 'usage: head [-n lines | -c bytes] [file ...]']],
    ['chmod -c 600 n', ['chmod: illegal option -- c']],
    ['chmod 9 n', ['chmod: Invalid file mode: 9']],
    ['find . -readable', ['find: -readable: unknown primary or operator']],
  ])('%s: refused, as there', (line, said) => {
    const result = play(['touch n', line], 'macos');
    expect(result.said.slice(0, said.length)).toEqual(said);
    expect(result.status).toBe(1);
  });
});
