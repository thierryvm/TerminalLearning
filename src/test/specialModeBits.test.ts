import { describe, it, expect } from 'vitest';
import { processCommand, createInitialState } from '../app/data/terminalEngine';
import type { TerminalState } from '../app/data/terminalEngine';

/**
 * setuid, setgid and the sticky bit, in chmod, ls and find -perm.
 * Every expected value was captured in a real shell on 20 December 2026:
 * GNU coreutils 9.4 (chmod, ls) and GNU findutils 4.9.0 (find), Ubuntu 24.04, umask 0022.
 */
const run = (cmds: string[]) => {
  let state: TerminalState = createInitialState();
  let last = processCommand(state, 'true', 'linux');
  for (const c of cmds) { last = processCommand(state, c, 'linux'); state = last.newState; }
  return { texts: last.lines.map((l) => l.text), status: last.status, state };
};

/** The permission column of `ls -ld <path>` after each chmod of `steps`. */
const modesAfter = (setup: string[], path: string, steps: string[]) => {
  const out: string[] = [];
  const cmds = [...setup];
  for (const step of steps) {
    cmds.push(`chmod ${step} ${path}`);
    out.push(run([...cmds, `ls -ld ${path}`]).texts[0].slice(0, 10));
  }
  return out;
};

describe('special mode bits (GNU coreutils 9.4, findutils 4.9.0)', () => {
  it('shows setuid, setgid and sticky in the execute slots, upper case without x', () => {
    expect(modesAfter(['touch a'], 'a', ['4755', '2755', '4644', '7755', '1754'])).toEqual([
      '-rwsr-xr-x', '-rwxr-sr-x', '-rwSr--r--', '-rwsr-sr-t', '-rwxr-xr-T',
    ]);
  });

  it('applies symbolic s and t as GNU chmod does on a file', () => {
    expect(modesAfter(['touch a'], 'a', [
      '6755', 'u=rwx', '6755', 'g=rx', '755', '+s', 'a-s', '+t', 'u+t', '-t', 'g+t', 'o+s', 'a=rx', 'u+s,g+x', '7', '644', 'u+X',
    ])).toEqual([
      '-rwsr-sr-x', '-rwxr-sr-x', '-rwsr-sr-x', '-rwsr-xr-x', '-rwxr-xr-x', '-rwsr-sr-x', '-rwxr-xr-x', '-rwxr-xr-t',
      '-rwxr-xr-t', '-rwxr-xr-x', '-rwxr-xr-x', '-rwxr-xr-x', '-r-xr-xr-x', '-r-sr-xr-x', '-------rwx', '-rw-r--r--', '-rw-r--r--',
    ]);
  });

  it('keeps a folder\'s setuid and setgid through a short octal mode, clears them with 00755', () => {
    expect(modesAfter(['mkdir dd'], 'dd', [
      '2755', '4755', '755', '1777', '755', '00755', '2755', 'u=rwx', 'g=rx', 'g-s',
      '1777', 'o=rwx', '7777', '=rwx', '00777', '+t', 'u=rwx',
    ])).toEqual([
      'drwxr-sr-x', 'drwsr-sr-x', 'drwsr-sr-x', 'drwsrwsrwt', 'drwsr-sr-x', 'drwxr-xr-x', 'drwxr-sr-x', 'drwxr-sr-x', 'drwxr-sr-x', 'drwxr-xr-x',
      'drwxrwxrwt', 'drwxrwxrwx', 'drwsrwsrwt', 'drwsr-sr-x', 'drwxrwxrwx', 'drwxrwxrwt', 'drwxrwxrwt',
    ]);
  });

  it('lets the umask trim a mode without a class, and warns when it keeps a bit', () => {
    expect(run(['touch e', 'chmod 666 e', 'chmod -w e']).texts).toEqual(['chmod: e: new permissions are r--rw-rw-, not r--r--r--']);
    expect(run(['touch e', 'chmod 666 e', 'chmod -w e']).status).toBe(1);
    expect(modesAfter(['touch e'], 'e', ['666', '-w', '444', '+w', '777', '=r', '000', '+rwx'])).toEqual([
      '-rw-rw-rw-', '-r--rw-rw-', '-r--r--r--', '-rw-r--r--', '-rwxrwxrwx', '-r--r--r--', '----------', '-rwxr-xr-x',
    ]);
    expect(run(['touch e', 'chmod 444 e', 'chmod +w e']).texts).toEqual([]);
  });

  it('sets the sticky bit for o and all only, and warns only for a mode that starts with -', () => {
    expect(modesAfter(['touch a'], 'a', ['755', 'u+t', 'g+t', 'o+t'])).toEqual(['-rwxr-xr-x', '-rwxr-xr-x', '-rwxr-xr-x', '-rwxr-xr-t']);
    expect(run(['touch f', 'chmod 666 f', 'chmod a+r,-w f'])).toMatchObject({ texts: [], status: 0 });
    expect(run(['touch f', 'chmod 666 f', 'chmod -w,a+r f']).texts).toEqual(['chmod: f: new permissions are r--rw-rw-, not r--r--r--']);
    expect(modesAfter(['touch f'], 'f', ['666', 'a+r,-w', '666', 'g-w,-w'])).toEqual(['-rw-rw-rw-', '-r--rw-rw-', '-rw-rw-rw-', '-r--r--rw-']);
  });

  it('rejects modes GNU chmod rejects', () => {
    for (const mode of ['9755', 'u+z', '47555']) {
      expect(run(['touch a', `chmod ${mode} a`]).texts).toEqual([
        `chmod: invalid mode: '${mode}'`,
        "Try 'chmod --help' for more information.",
      ]);
    }
  });

  it('classifies a setuid program as executable, not a setuid bit alone', () => {
    expect(run(['touch a c d', 'chmod 4755 a', 'chmod 4644 c', 'chmod 7755 d', 'ls -F a c d']).texts.join(' ')).toMatch(/^a\*\s+c\s+d\*$/);
  });

  describe('find -perm, -user, -group', () => {
    const lab = ['mkdir lab', 'cd lab', 'touch a b c d', 'mkdir dd', 'chmod 4755 a', 'chmod 2755 b', 'chmod 4644 c', 'chmod 7755 d'];
    const found = (test: string) => run([...lab, `find . ${test}`]).texts;

    it('matches every bit (-MODE), any bit (/MODE) or the exact mode', () => {
      expect(found('-perm -4000')).toEqual(['./a', './c', './d']);
      expect(found('-perm /6000')).toEqual(['./a', './b', './c', './d']);
      expect(found('-perm 4755')).toEqual(['./a']);
      expect(found('-perm -1000')).toEqual(['./d']);
    });

    it('reads a symbolic mode', () => {
      expect(found('-perm -u=s')).toEqual(['./a', './c', './d']);
      expect(found('-perm /u=s,g=s')).toEqual(['./a', './b', './c', './d']);
      expect(found('-perm -o+w')).toEqual([]);
      expect(found('-perm u=rwx')).toEqual([]);
    });

    it('rejects a mode GNU find rejects', () => {
      for (const mode of ['xyz', '+4000', '-9000']) {
        expect(run([...lab, `find . -perm ${mode}`])).toMatchObject({ texts: [`find: invalid mode '${mode}'`], status: 1 });
      }
      expect(run([...lab, 'find . -perm']).texts).toEqual(["find: missing argument to `-perm'"]);
    });

    it('filters on the owner and the group', () => {
      expect(run([...lab, 'sudo touch r', 'find . -user root']).texts).toEqual(['./r']);
      expect(run([...lab, 'find . -user user -type d']).texts).toEqual(['.', './dd']);
      expect(run([...lab, 'find . -user zorg'])).toMatchObject({ texts: ["find: 'zorg' is not the name of a known user"], status: 1 });
      expect(run([...lab, 'find . -group nogrp'])).toMatchObject({ texts: ["find: 'nogrp' is not the name of an existing group"], status: 1 });
      expect(run([...lab, "find . -user ''"]).texts).toEqual(['find: The argument to -user should not be empty']);
      expect(run([...lab, "find . -group ''"]).texts).toEqual(['find: argument to -group is empty, but should be a group name']);
    });
  });
});
