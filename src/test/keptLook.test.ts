/**
 * « Garder ce look »: the prompt made in « Personnaliser son terminal », drawn
 * over the other lessons. It must look the same there, stay readable, and leave
 * no trace in the state the exercises and the server read.
 */
import { afterEach, describe, expect, it } from 'vitest';
import { curriculum, type EnvId } from '@/app/data/curriculum';
import { legible, pieceContrast } from '@/app/data/commands/keptLook';
import { parseLook, type TerminalLook } from '@/app/data/commands/lookShape';
import type { PromptPiece } from '@/app/data/commands/promptStyle';
import { withAccount } from '@/app/data/commands/account';
import { LESSON_SOLUTIONS } from '@/app/data/lessonSolutions';
import { createInitialState, customPrompt, keptPrompt, lookOf, processCommand, type TerminalState } from '@/app/data/terminalEngine';
import { DRAWING_KEY, LOOK_KEY, drawKept, forgetLooks, keepLook, takeOffFrozenLook, wearLook } from '@/app/lib/terminalLook';

const ALL: EnvId[] = ['linux', 'macos', 'windows'];
const lessons = curriculum.flatMap((m) => m.lessons.map((l) => ({ key: `${m.id}/${l.id}`, module: m.id, setup: l.exercise?.setup })));
const start = (key: string, env: EnvId): TerminalState => {
  const setup = lessons.find((l) => l.key === key)?.setup;
  return setup ? setup.apply(createInitialState(env), env) : createInitialState(env);
};
const type = (state: TerminalState, env: EnvId, ...cmds: string[]): TerminalState => cmds.reduce((s, c) => processCommand(s, c, env).newState, state);
const text = (pieces: PromptPiece[] | null | undefined): string | undefined => pieces?.map((p) => p.text).join('');
const made = (lesson: string, env: EnvId): TerminalState =>
  type(start(`personnaliser/${lesson}`, env), env, ...(LESSON_SOLUTIONS[`personnaliser/${lesson}`] as Record<EnvId, string[]>)[env]);
const MAKERS = ['invite', 'themes', 'theme-perso'];
const cases = ALL.flatMap((env) => MAKERS.map((lesson) => [env, lesson] as const));
/** Letters and signs: the edges of a theme's segments are not read. */
const read = (pieces: PromptPiece[] | null) => (pieces ?? []).filter((p) => /[^\s\ue0b0\ue0b4\ue0b6]/.test(p.text));

describe('a look made in the module', () => {
  it.each(cases)('is the same in another lesson (%s, %s), aliases left behind', (env, lesson) => {
    const state = made(lesson, env);
    const look = lookOf(state, env);
    expect(look).not.toBeNull();
    const elsewhere = createInitialState(env);
    const before = JSON.stringify(elsewhere);
    const there = { ...elsewhere, cwd: ['home', 'user', 'Documents'] };
    // Outside the repository in both: the branch shows where there is one.
    expect(text(keptPrompt(there, env, look!))).toBe(text(customPrompt({ ...state, cwd: there.cwd, git: undefined, lastStatus: there.lastStatus }, env)));
    expect(JSON.stringify(elsewhere)).toBe(before);
    expect(JSON.stringify(look)).not.toMatch(/alias/i);
  });

  it.each(cases)('is drawn and readable in every other lesson (%s, %s)', (env, lesson) => {
    const look = lookOf(made(lesson, env), env)!;
    for (const { key, module } of lessons) {
      if (module === 'personnaliser') continue;
      const pieces = keptPrompt(start(key, env), env, look);
      expect(pieces, key).not.toBeNull();
      for (const piece of read(pieces)) expect(pieceContrast(piece), `${key}: ${piece.text}`).toBeGreaterThanOrEqual(4.5);
    }
  });

  it('carries the name of the signed-in learner', () => {
    const look = lookOf(type(createInitialState(), 'linux', "PS1='\\u \\w > '"), 'linux')!;
    expect(text(keptPrompt(withAccount(createInitialState(), 'thierry'), 'linux', look))).toBe('thierry ~ > ');
  });

  it('takes the variables the prompt reads with it, and refuses what cannot follow', () => {
    const own = lookOf(type(createInitialState(), 'linux', "sep='::'", 'autre=1', "PS1='\\W $sep '"), 'linux');
    expect(own).toEqual({ vars: { PS1: '\\W $sep ', sep: '::' } });
    expect(text(keptPrompt(createInitialState(), 'linux', own!))).toBe('~ :: ');
    expect(lookOf(type(createInitialState('windows'), 'windows', 'function ici { "la" }', 'function prompt { "$(ici) > " }'), 'windows')).toBeNull();
    expect(lookOf(createInitialState(), 'linux')).toBeNull();
  });

  it('refuses a prompt that reads a file or a function made here, keeps exported variables and their colours', () => {
    const look = (env: EnvId, ...cmds: string[]) => lookOf(type(createInitialState(env), env, ...cmds), env);
    expect(look('linux', 'echo Salut > ~/b.txt', "PS1='$(cat ~/b.txt) > '")).toBeNull();
    expect(look('linux', 'f() { echo hi; }', "PS1='$(f) > '")).toBeNull();
    expect(look('windows', 'Set-Content ~/b.txt Salut', 'function prompt { "$(Get-Content ~/b.txt) > " }')).toBeNull();
    const coloured = look('linux', "export C=$'\\e[31m'", "PS1='$C\\w > '");
    expect(keptPrompt(createInitialState(), 'linux', coloured!)?.[0].color).toBe('#ff7b72');
    // The usual variables of the session are not copied.
    expect(look('linux', "PS1='$USER > '")).toEqual({ vars: { PS1: '$USER > ' } });
  });

  it('never changes a lesson, even with a command in it', () => {
    const state = createInitialState();
    keptPrompt(state, 'linux', { vars: { PS1: '$(touch piege) > ' } });
    expect(processCommand(state, 'ls', 'linux').lines.map((l) => l.text).join()).not.toContain('piege');
  });
});

describe('always readable', () => {
  const draw = (PS1: string) => keptPrompt(createInitialState(), 'linux', { vars: { PS1 } });
  it('lightens or darkens a colour that cannot be read, and keeps the others', () => {
    for (const ps1 of ['\\e[38;5;16mnoir > ', '\\e[38;2;13;17;23mfond > ', '\\e[7mx > ', '\\e[31;41mrouge > ', '\\e[48;5;231mblanc > ', '\\e[30;47mgris > ']) {
      for (const piece of read(draw(ps1))) expect(pieceContrast(piece), ps1).toBeGreaterThanOrEqual(4.5);
    }
    expect(draw('\\e[32mok > ')).toEqual([{ text: 'ok > ', color: '#3fb950' }]);
  });
  it('gives the original prompt back when there is nothing to see, or too much', () => {
    expect(draw('')).toBeNull();
    expect(draw('   ')).toBeNull();
    expect(draw('\\n\\n\\n\\n\\n> ')).toBeNull();
    expect(draw('\\e[38;5;16m\ue0b0 ')).toBeNull();
    expect(draw('\\n\\w\\n> ')).not.toBeNull();
  });
  it('drops the characters that turn the text around', () => {
    expect(text(legible([{ text: 'a\u202e > ' }]))).toBe('a > ');
  });
});

describe('what the browser stored', () => {
  afterEach(forgetLooks);
  it('is read only in its exact shape', () => {
    for (const bad of [null, 3, 'x', [], {}, { vars: {} }, { vars: { 'a b': 'x' } }, { vars: { PS1: 4 } }, { prompt: 'x'.repeat(9000) }]) expect(parseLook(bad)).toBeNull();
    const look: TerminalLook = { vars: { PS1: '> ' } };
    expect(parseLook(JSON.parse(JSON.stringify(look)))).toEqual(look);
  });
  it('never breaks a lesson, whatever it holds', () => {
    for (const env of ALL) for (const body of ['$((', '`', '${', '"', '{', '\\', '<# oh-my-posh x #>', 'prompt', '%{', '$('.repeat(500)]) {
      expect(() => keptPrompt(createInitialState(env), env, { prompt: body }), body).not.toThrow();
      expect(() => keptPrompt(createInitialState(env), env, { vars: { PS1: body, PROMPT: body } }), body).not.toThrow();
      expect(() => keptPrompt(createInitialState(env), env, { starship: body }), body).not.toThrow();
    }
  });
  it('takes off a look that froze the page, and only that one', () => {
    keepLook('linux', { vars: { PS1: 'a > ' } });
    keepLook('macos', { vars: { PROMPT: 'b > ' } });
    localStorage.setItem(DRAWING_KEY, 'linux');
    takeOffFrozenLook();
    const kept = JSON.parse(localStorage.getItem(LOOK_KEY)!);
    expect([kept.linux.on, kept.macos.on]).toEqual([false, true]);
    drawKept('macos', () => expect(localStorage.getItem(DRAWING_KEY)).toBe('macos'));
    expect(localStorage.getItem(DRAWING_KEY)).toBeNull();
  });
  it('keeps one look per system, and takes it off without forgetting it', () => {
    keepLook('linux', { vars: { PS1: 'a > ' } });
    keepLook('windows', { prompt: '"b > "' });
    wearLook('linux', false);
    expect(JSON.parse(localStorage.getItem(LOOK_KEY)!)).toEqual({
      linux: { on: false, look: { vars: { PS1: 'a > ' } } }, windows: { on: true, look: { prompt: '"b > "' } },
    });
    forgetLooks();
    expect(localStorage.getItem(LOOK_KEY)).toBeNull();
  });
});
