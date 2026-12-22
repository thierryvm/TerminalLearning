/**
 * The themes of Starship 1.28.1, Oh My Zsh and Oh My Posh 33.4.4, compared with
 * what the real tools print (fixtures/promptThemes.json, captured on 22 December
 * 2026: `starship prompt`, `print -P "$PROMPT"`, `oh-my-posh print primary`).
 */
import { describe, expect, it } from 'vitest';
import { ansiPieces, type PromptPiece } from '@/app/data/commands/promptStyle';
import { drawTheme, readRepo, THEMES, type PromptTool, type ThemeContext, type ThemeRepo } from '@/app/data/commands/promptThemes';
import captures from './fixtures/promptThemes.json';

const CLEAN: ThemeRepo = { branch: 'main', modified: 0, deleted: 0, untracked: 0, stagedNew: 0, stagedModified: 0, stagedDeleted: 0, remote: null };
const REPOS: Record<string, Partial<ThemeRepo>> = {
  clean: {}, sub: {}, essai: { branch: 'essai' }, mod: { modified: 1 }, staged: { stagedModified: 1 }, untracked: { untracked: 1 },
  all: { modified: 1, stagedModified: 1, untracked: 1 }, sync: { remote: { ahead: 0, behind: 0 } }, ahead: { remote: { ahead: 1, behind: 0 } },
  behind: { remote: { ahead: 0, behind: 1 } }, div: { remote: { ahead: 1, behind: 1 } },
};

function contextOf(place: string): ThemeContext {
  const base = { user: 'user', hostname: 'vm', ok: !place.endsWith('-failed'), time: '22:09' };
  if (place.startsWith('home')) return { ...base, dir: '~' };
  if (!(place in REPOS)) return { ...base, dir: `~/${place}` };
  return { ...base, dir: place === 'sub' ? '~/projets/src' : '~/projets', repoDir: '~/projets', repo: { ...CLEAN, ...REPOS[place] } };
}

/** What the eye sees: neighbours of the same look joined; a space without background has no colour. */
function look(raw: string): PromptPiece[] {
  const joined: PromptPiece[] = [];
  const pieces = ansiPieces(raw).flatMap((p) => (p.bg ? [p] : p.text.split(/( +)/).filter(Boolean).map((text) => (text.trim() ? { ...p, text } : { text }))));
  for (const piece of pieces) {
    const last = joined[joined.length - 1];
    if (last && last.color === piece.color && last.bg === piece.bg && last.bold === piece.bold) last.text += piece.text;
    else joined.push({ ...piece });
  }
  return joined;
}

describe('prompt themes, against the real tools', () => {
  it.each(Object.entries(captures as Record<string, string>))('%s', (key, real) => {
    const [tool, theme, ...place] = key.split('/');
    expect(look(drawTheme(tool as PromptTool, theme, contextOf(place.join('/'))))).toEqual(look(real));
  });
  it('covers every theme', () => {
    const seen = new Set(Object.keys(captures).map((k) => k.split('/').slice(0, 2).join('/')));
    expect(Object.entries(THEMES).flatMap(([tool, list]) => Object.keys(list).map((n) => `${tool}/${n}`)).filter((k) => !seen.has(k))).toEqual([]);
  });
  it('gives the default theme for an unknown name, even one JavaScript knows', () => {
    const c = contextOf('home');
    for (const name of ['nope', 'constructor', '__proto__']) expect(drawTheme('posh', name, c)).toBe(drawTheme('posh', 'default', c));
  });
});

describe('readRepo', () => {
  it('reads `git status --porcelain --branch`', () => {
    expect(readRepo(['## main...origin/main [ahead 2, behind 1]', 'MM a.txt', 'A  b', ' D c', '?? d'])).toEqual({
      branch: 'main', modified: 1, deleted: 1, untracked: 1, stagedNew: 1, stagedModified: 1, stagedDeleted: 0, remote: { ahead: 2, behind: 1 },
    });
    expect(readRepo(['## No commits yet on essai'])?.branch).toBe('essai');
    expect(readRepo(['fatal: not a git repository'])).toBeUndefined();
  });
});
