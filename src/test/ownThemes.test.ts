/**
 * A theme the learner made, compared with what the real tools print
 * (fixtures/ownThemes.json, captured on 22 December 2026): `starship config`
 * then `starship prompt` 1.28.1, `oh-my-posh print primary` 33.4.4 on an
 * exported file with other colours, `print -P "$PROMPT"` under Oh My Zsh.
 */
import { describe, expect, it } from 'vitest';
import { ansiPieces, type PromptPiece } from '@/app/data/commands/promptStyle';
import { createInitialState, customPrompt, processCommand, type TerminalState } from '@/app/data/terminalEngine';
import { themePerso } from '@/app/data/modules/themePerso';
import type { EnvId } from '@/app/data/curriculum';
import captures from './fixtures/ownThemes.json';

/** What the eye sees: neighbours of the same look joined; a space without background has no colour. */
function look(pieces: PromptPiece[]): PromptPiece[] {
  const joined: PromptPiece[] = [];
  for (const piece of pieces.flatMap((p) => (p.bg ? [p] : p.text.split(/( +)/).filter(Boolean).map((text) => (text.trim() ? { ...p, text } : { text }))))) {
    const last = joined[joined.length - 1];
    if (last && last.color === piece.color && last.bg === piece.bg && last.bold === piece.bold) last.text += piece.text;
    else joined.push({ ...piece });
  }
  return joined;
}

const run = (state: TerminalState, env: EnvId, ...lines: string[]): TerminalState =>
  lines.reduce((s, line) => processCommand(s, line, env).newState, state);
const start = (env: EnvId): TerminalState => themePerso.exercise!.setup!.apply(createInitialState(env), env);

/** The places of the captures: a repository with one commit, then a changed file, then a new one too. */
const PLACES: Record<string, string[]> = {
  home: ['cd ~'], clean: ['cd ~/projets'], sub: ['mkdir -p ~/projets/src', 'cd ~/projets/src'], failed: ['cd ~/projets', 'cd /nulle-part'],
  mod: ['cd ~/projets', 'echo encore >> README.md'], 'untracked+mod': ['cd ~/projets', 'echo encore >> README.md', 'echo n > nouveau.txt'],
};
const shown = (state: TerminalState, env: EnvId, place: string) => look(customPrompt(run(state, env, ...PLACES[place]), env) ?? []);
const quoted = (text: string): string => `'${text.replace(/'/g, `'\\''`)}'`;

describe('starship config, against Starship 1.28.1', () => {
  for (const [name, { commands, file, prompts }] of Object.entries(captures.starship)) {
    const made = () => run(start('linux'), 'linux', ...commands.map(([key, value]) => `starship config ${key} ${quoted(value)}`));
    it(`${name}: the same file`, () => {
      const lines = processCommand(made(), 'cat ~/.config/starship.toml', 'linux').lines.map((l) => l.text).join('\n');
      expect(`${lines.trimEnd()}\n`).toBe(file);
    });
    it.each(Object.entries(prompts as Record<string, string>).filter(([place]) => place in PLACES))(`${name}: %s`, (place, real) => {
      expect(shown(made(), 'linux', place)).toEqual(look(ansiPieces(real)));
    });
  }
});

describe('Oh My Posh theme files, against 33.4.4', () => {
  for (const [name, { theme, subs, prompts }] of Object.entries(captures.posh)) {
    const made = () => run(start('windows'), 'windows', `oh-my-posh config export --config ${theme} --output ~/essai.omp.json`,
      `(Get-Content ~/essai.omp.json) ${subs.map(([from, to]) => `-replace '${from}', '${to}'`).join(' ')} | Set-Content ~/essai.omp.json`,
      'oh-my-posh init pwsh --config ~/essai.omp.json | Invoke-Expression');
    it.each(Object.entries(prompts as Record<string, string>))(`${name}: %s`, (place, real) => {
      expect(shown(made(), 'windows', place)).toEqual(look(ansiPieces(real.replace('~/projets', '~\\projets'))));
    });
  }
});

describe('a theme of one’s own under Oh My Zsh', () => {
  for (const [name, { lines, prompts }] of Object.entries(captures.omz)) {
    const made = () => run(start('macos'), 'macos', ...lines.map((l, i) => `echo ${quoted(l)} ${i ? '>>' : '>'} ~/.oh-my-zsh/custom/themes/moi.zsh-theme`), 'omz theme set moi');
    it.each(Object.entries(prompts as Record<string, string>))(`${name}: %s`, (place, real) => {
      expect(shown(made(), 'macos', place)).toEqual(look(ansiPieces(real)));
    });
  }
});
