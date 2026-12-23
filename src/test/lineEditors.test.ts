import { describe, expect, it } from 'vitest';
import { createInitialState, processCommand, type TerminalEnv } from '@/app/data/terminalEngine';
import { withOwnFiles } from '@/app/data/lessonSetup';
import real from './fixtures/lineEditors.json';

/** `sed` and `awk` against what the real ones printed (GNU sed 4.9 and mawk on Ubuntu 24.04). */

function run(line: string, env: TerminalEnv = 'linux', files: Record<string, string> = real.files) {
  let state = withOwnFiles(createInitialState(env), env, files, 'w');
  state = processCommand(state, 'cd ~/w', env).newState;
  const { lines, newState } = processCommand(state, line, env);
  const of = (type: string) => lines.filter((l) => l.type === type).map((l) => `${l.text}\n`).join('');
  return { out: of('output'), err: of('error'), note: of('info'), state: newState };
}

describe('sed and awk, compared with a real Ubuntu', () => {
  it.each(real.runs as [string, string, string, number][])('%s', (line, out, err) => {
    const here = run(line);
    expect(here.note).toBe('');
    expect(here.out).toBe(out);
    expect(here.err).toBe(err);
  });
});

describe('sed on macOS', () => {
  it('wants the ending of the copy after -i', () => {
    expect(run("sed -i 's/port/P/' site.conf", 'macos').err).toBe('sed: 1: "site.conf": unterminated substitute pattern\n');
    expect(run("sed -i '' 's/port/P/' site.conf; head -1 site.conf", 'macos').out).toBe('P=80\n');
    expect(run("sed -i.bak 's/port/P/' site.conf; head -1 site.conf.bak", 'macos').out).toBe('port=80\n');
  });
});

describe('what the terminal does not follow', () => {
  it.each(["sed 'N;s/a/b/' g.txt", "sed 'h;G' g.txt", "awk '{print > \"x\"}' g.txt", "awk 'function f(x) {return x} {print f(1)}' g.txt", "awk 'BEGIN {RS=\"\"} {print}' g.txt"])('%s: a note, no invented result', (line) => {
    const { out, err, note } = run(line);
    expect([out, err]).toEqual(['', '']);
    expect(note).toMatch(/n'est pas simulée/);
  });

  it.each(["awk 'BEGIN {while (1) i++}'", "awk 'BEGIN {s=\"a\"; while (1) s = s s}'"])('%s: stopped before the page freezes', (line) => {
    const start = Date.now();
    expect(run(line).note).toMatch(/s'arrête ici/);
    expect(Date.now() - start).toBeLessThan(5000);
  });

  it('stops a loop that prints without end', () => {
    const { out, err } = run("awk 'BEGIN {while (1) print \"aaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaa\"}'");
    expect(out).toBe('');
    expect(err).not.toBe('');
  });

  it('gives up on a pattern that would freeze the page', () => {
    const files = { 'g.txt': 'a'.repeat(5000) };
    expect(run("sed -E 's/(a+)+b/x/' g.txt", 'linux', files).note).toMatch(/pas simulée/);
    expect(run("awk '/(a|a)*b/' g.txt", 'linux', files).note).toMatch(/pas simulée/);
  });

  it('reads no property of Object as a variable or a table', () => {
    expect(run("awk 'BEGIN {print constructor, t[\"__proto__\"] + 0}'").out).toBe(' 0\n');
  });

  it('refuses to write where the learner may not', () => {
    expect(run("sudo mkdir ro; sudo cp site.conf ro; sed -i 's/a/b/' ro/site.conf").err).toMatch(/couldn't open temporary file ro\/sed\w+: Permission denied/);
  });

  it('does not exist in PowerShell', () => {
    expect(run("sed 's/a/b/' g.txt", 'windows').out).toBe('');
    expect(run("awk '{print}' g.txt", 'windows').out).toBe('');
  });
});
