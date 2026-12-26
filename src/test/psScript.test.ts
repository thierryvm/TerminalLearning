import { describe, expect, it } from 'vitest';
import { createInitialState, processCommand, type TerminalState } from '@/app/data/terminalEngine';
import captures from './fixtures/powershellScripts.json';
import sessions from './fixtures/powershellSessions.json';

/**
 * PowerShell's loops, conditions, functions and values. The captures come from
 * pwsh 7.7.1 (blank lines left out), one new folder per line; never from the engine.
 */

const start = (setup: string[]): TerminalState => setup.reduce((s, c) => processCommand(s, c, 'windows').newState, createInitialState('windows'));
const shown = (state: TerminalState, cmd: string): string[] =>
  processCommand(state, cmd, 'windows').lines.flatMap((l) => l.text.split('\n')).map((t) => t.trimEnd()).filter(Boolean);
const files = (b: string, ...more: string[]) => ['mkdir w', 'cd w', ...more, 'Set-ExecutionPolicy RemoteSigned -Scope CurrentUser', "Set-Content a.txt 'x'", `Set-Content b.txt '${b}'`, "Set-Content n.txt 'un'", "Add-Content n.txt 'deux'"];

const SETUPS = { simple: files('y'), folder: files('bonjour', 'mkdir s'), files: files('bonjour') };

describe.each(Object.keys(SETUPS) as (keyof typeof SETUPS)[])('like pwsh 7.7.1: %s', (kind) => {
  const state = start(SETUPS[kind]);
  it.each(captures[kind].map(({ cmd, out }) => [cmd, out] as const))('%s', (cmd, out) => expect(shown(state, cmd)).toEqual(out));
});

describe('like pwsh 7.7.1: lines typed one after the other', () => {
  const state = start(['mkdir w', 'cd w', 'Set-ExecutionPolicy RemoteSigned -Scope CurrentUser', "Set-Content a.txt 'x'", "Set-Content b.txt 'bonjour'", "Set-Content n.txt 'un'", "Add-Content n.txt 'deux'", "Add-Content n.txt 'trois'", 'mkdir sous', "Set-Content sous/c.txt 'c'"]);
  it.each(sessions.map((s) => [s.map((l) => l.cmd).join(' ⏎ ').slice(0, 90), s] as const))('%s', (_, session) => {
    let s = state;
    for (const { cmd, out } of session) {
      expect(shown(s, cmd), cmd).toEqual(out);
      s = processCommand(s, cmd, 'windows').newState;
    }
  });
});

describe('what the simulator says of itself', () => {
  const state = start(SETUPS.files);
  const last = (cmd: string) => shown(state, cmd).slice(-1)[0];

  it('an unfinished line runs nothing', () => {
    expect(last('New-Item z.txt; foreach ($i in 1..3) { $i')).toContain("n'est pas finie");
    expect(processCommand(state, 'New-Item z.txt; if ($true) {', 'windows').newState.root).toEqual(state.root);
  });
  it.each(["switch (1) { 1 { 'a' } }", 'try { 1 } catch { 2 }', "('a'..'c').Count", '[math]::Sqrt(4)', 'foreach ($p in Get-Process) { $p.StartTime }'])('never invents: %s', (cmd) => {
    expect(processCommand(state, cmd, 'windows').lines.some((l) => l.type === 'output')).toBe(false);
  });
});

describe('limits', () => {
  const state = start(SETUPS.files);
  const timed = (cmd: string) => { const t = Date.now(); const r = processCommand(state, cmd, 'windows'); return { ms: Date.now() - t, ...r }; };

  it.each([
    'while ($true) { }',
    'while ($true) { "x" }',
    'do { $i++ } while ($true)',
    'for (;;) { 1 }',
    'for ($i = 0; $i -ge 0; $i++) { }',
    'while ($true) { while ($true) { continue } }',
    'function Again { Again }; Again',
    'function Again { Again; Again }; Again',
    'foreach ($i in 1..99999999) { $i }',
    '1..99999999 | ForEach-Object { $_ }',
    '$t = "aaaaaaaaaa"; while ($true) { $t = $t + $t }',
    '$t = @(1); while ($true) { $t += $t }',
    '$t = "x" * 999999999; $t.Length',
    `${'('.repeat(3000)}1${')'.repeat(3000)}`,
    `${'if ($true) { '.repeat(3000)}1${' }'.repeat(3000)}`,
    `$x = ${'!'.repeat(5000)}$true`,
    `"${'a'.repeat(5000)}" -match "(a+)+$b"`,
    `"${'a'.repeat(5000)}" -like "${'*a'.repeat(200)}b"`,
    `('a' * 40 + 'b') -match '(a|a)*$'`,
    `('a' * 9999) -match '.*.*.*.*.*b'`,
    `foreach ($i in 1..9999) { $z = ("a" * 9999) -replace "a+b", "c" }`,
    '$x = 1..9999; foreach ($i in 1..1000) { $z = $x -contains 0 }',
  ])('%.60s stops quickly and leaves a working terminal', (cmd) => {
    const { ms, newState, lines } = timed(cmd);
    expect(ms).toBeLessThan(3000);
    expect(lines.length).toBeLessThan(25_000);
    expect(shown(newState, '"encore " + 1')).toEqual(['encore 1']);
  });

  it('names of JavaScript objects are plain names', () => {
    for (const name of ['constructor', '__proto__', 'prototype', 'toString', 'hasOwnProperty']) {
      expect(shown(state, `$${name}`), name).toEqual(shown(state, '$jamais'));
      expect(shown(state, `$${name} = 5; $${name} + 1`), name).toEqual(['6']);
      expect(processCommand(state, `$f = Get-Item a.txt; $f.${name}`, 'windows').lines.every((l) => l.type !== 'output'), name).toBe(true);
      // `.ToString()` is a real one: it gives the text back.
      expect(processCommand(state, `'a'.${name}()`, 'windows').lines.filter((l) => l.type === 'output').map((l) => l.text), name).toEqual(name === 'toString' ? ['a'] : []);
      expect(shown(state, `function ${name} { 'moi' }; ${name}`), name).toEqual(['moi']);
    }
    expect(({} as Record<string, unknown>).polluted).toBeUndefined();
  });
});
