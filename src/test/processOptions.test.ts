import { beforeAll, describe, expect, it } from 'vitest';
import { createInitialState, processCommand, type TerminalEnv } from '@/app/data/terminalEngine';
import { loadManuals } from '@/app/data/manual/loader';

/** Expected texts read on Ubuntu 24.04 (procps-ng 4.0.4, bash 5.2, sed 4.9, mawk 1.3.4), in zsh 5.9, and in Apple's sources. */
beforeAll(() => loadManuals(['ps', 'kill', 'sed', 'awk']));

const run = (line: string, env: TerminalEnv = 'linux') => {
  const { lines, status = 0 } = processCommand(createInitialState(env), line, env);
  return { said: lines.map((l) => l.text), status };
};
const pids = (line: string, env: TerminalEnv = 'linux') => run(line, env).said.flatMap((l) => /^\s*(?:[a-z]+\s+)?(\d+) /.exec(l)?.[1] ?? []);

describe('ps', () => {
  it('alone, keeps to this terminal; -e and aux show every process', () => {
    expect(pids('ps')).toEqual(['1234', '2048', '5678']);
    expect(pids('ps -e')).toContain('1');
    expect(pids('ps aux')).toContain('1');
    expect(pids('ps -f')).not.toContain('1');
    expect(pids('ps -ef')).toContain('1');
  });

  it('reads the letters without a dash as BSD does', () => {
    expect(run('ps ax').said[0]).toBe('  PID TTY      STAT   TIME COMMAND');
    expect(pids('ps ax')).toContain('1');
    expect(pids('ps x')).not.toContain('1');
  });

  it('takes the long form, the short one and that of BSD for the same option', () => {
    for (const line of ['ps --pid 1', 'ps --pid=1']) expect(run(line).said, line).toEqual(run('ps -p 1').said);
    // Without its dash, the real ps chooses the same process and shows it the BSD way.
    expect(run('ps p 1').said[0]).toBe('  PID TTY      STAT   TIME COMMAND');
    expect(pids('ps p 1')).toEqual(['1']);
    expect(run('ps o pid,comm').said).toEqual(run('ps -o pid,comm').said);
    expect(pids('ps aux k -rss')).toEqual(pids('ps aux --sort=-rss'));
  });

  it('sorts, and hides the titles', () => {
    expect(pids('ps --sort=-rss')).toEqual(['2048', '1234', '5678']);
    expect(run('ps --no-headers').said).toEqual(run('ps').said.slice(1));
    expect(run('ps aux --no-headers').said).toHaveLength(run('ps aux').said.length - 1);
  });

  it('refuses what the real one refuses, and says what is not played', () => {
    expect(run('ps -r')).toMatchObject({ status: 1, said: expect.arrayContaining(['error: unsupported SysV option', ' ps [options]']) });
    expect(run('ps z').said[0]).toBe('error: unsupported option (BSD syntax)');
    expect(run('ps --zz').said[0]).toBe('error: unknown gnu long option');
    expect(run('ps -z', 'macos').said[0]).toBe('ps: illegal option -- z');
    expect(run('ps -ef --forest').said).toEqual(["L'option --forest de ps n'est pas simulée dans ce terminal d'entraînement."]);
  });
});

describe('kill', () => {
  it('lists every signal, by the numbers of the system', () => {
    const { said } = run('kill -l');
    expect(said).toHaveLength(13);
    expect(said[0]).toBe(' 1) SIGHUP\t 2) SIGINT\t 3) SIGQUIT\t 4) SIGILL\t 5) SIGTRAP');
    expect(said[6]).toBe('31) SIGSYS\t34) SIGRTMIN\t35) SIGRTMIN+1\t36) SIGRTMIN+2\t37) SIGRTMIN+3');
    expect(said[9]).toBe('48) SIGRTMIN+14\t49) SIGRTMIN+15\t50) SIGRTMAX-14\t51) SIGRTMAX-13\t52) SIGRTMAX-12');
    expect(said[12]).toMatch(/^63\) SIGRTMAX-1\t64\) SIGRTMAX/);
    expect(run('kill -l', 'macos').said[0]).toMatch(/^HUP INT QUIT ILL TRAP ABRT EMT FPE KILL BUS /);
  });

  it('names the signal behind the status of a program', () => {
    expect(run('kill -l 137').said).toEqual(['KILL']);
    expect(run('kill -l 143').said).toEqual(['TERM']);
  });

  it('speaks as bash on Linux and as zsh on a Mac', () => {
    expect(run('kill -FOO 1').said).toEqual(['bash: kill: FOO: invalid signal specification']);
    expect(run('kill -FOO 1', 'macos').said).toEqual(['kill: unknown signal: SIGFOO', 'kill: type kill -l for a list of signals']);
    expect(run('kill', 'macos').said).toEqual(['kill: not enough arguments']);
    expect(run('kill --help').status).toBe(2);
    expect(run('kill --help', 'macos').said[0]).toBe('kill: unknown signal: SIG-HELP');
  });
});

describe('sed and awk without a program', () => {
  it('print their help on Linux, with the status of the real ones', () => {
    expect(run('sed')).toEqual({ ...run('sed --help'), status: 1 });
    expect(run('awk')).toEqual(run('awk --help'));
  });

  it('print their syntax on a Mac, and refuse the options of Linux', () => {
    expect(run('sed', 'macos')).toMatchObject({ status: 1, said: [expect.stringMatching(/^usage: sed script/), expect.stringContaining('[-f script_file]')] });
    expect(run('sed --posix p Documents/notes.txt', 'macos').said[0]).toBe('sed: illegal option -- -');
    expect(run('awk', 'macos').status).toBe(1);
  });

  it('the awk of a Mac reads on after an option it does not know', () => {
    expect(run("awk -z 'NR==1' Documents/notes.txt", 'macos').said[0]).not.toBe('awk: no program given');
    expect(run("awk -z 'NR==1' Documents/notes.txt", 'macos').said).toContain('awk: unknown option -z ignored');
    expect(run("awk -z 'NR==1' Documents/notes.txt").said).toEqual(['awk: not an option: -z']);
  });
});
