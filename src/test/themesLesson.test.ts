/**
 * Exercise of « themes », replayed like a learner would: other right ways, wrong
 * answers, steps in the wrong order, on the three systems. The drawings themselves
 * are compared with the real tools in promptThemes.test.ts.
 */
import { describe, expect, it } from 'vitest';
import { curriculum, type EnvId, type Exercise } from '@/app/data/curriculum';
import { progressExercise } from '@/app/data/exerciseSteps';
import { LESSON_SOLUTIONS } from '@/app/data/lessonSolutions';
import { createInitialState, processCommand, type TerminalState } from '@/app/data/terminalEngine';
import { promptIn } from '@/app/data/shellProbe';

const exercise = curriculum.find((m) => m.id === 'personnaliser')?.lessons.find((l) => l.id === 'themes')?.exercise as Exercise;
const ALL: EnvId[] = ['linux', 'macos', 'windows'];
const HOME = ['home', 'user'];

function play(env: EnvId, cmds: string[]) {
  let state: TerminalState = exercise.setup?.apply(createInitialState(env), env) ?? createInitialState(env);
  let index = 0;
  let warn: string | undefined;
  let out: string[] = [];
  for (const command of cmds) {
    const { lines, newState } = processCommand(state, command, env);
    const ctx = { command, env, lines, state: newState, prevState: state };
    state = newState;
    out = lines.map((l) => l.text);
    index = progressExercise(exercise, index, ctx).index;
    warn = exercise.steps?.[index]?.warn?.(ctx);
  }
  return { index, warn, out: out.join('\n'), prompt: (dir: string[] = HOME) => (promptIn(state, dir, env) ?? []).map((p) => p.text).join('') };
}
const solution = (env: EnvId): string[] => (LESSON_SOLUTIONS['personnaliser/themes'] as Record<EnvId, string[]>)[env];

const INIT = `echo 'eval "$(starship init bash)"' >> ~/.bashrc`;
const GRUVBOX = 'starship preset gruvbox-rainbow -o ~/.config/starship.toml';
const JAN = `oh-my-posh init pwsh --config 'jandedobbeleer' | Invoke-Expression`;
const KEEP_JAN = `Add-Content $PROFILE "${JAN}"`;

describe('the solution', () => {
  it.each(ALL)('reaches the end on %s, one step per command, with the branch in the prompt', (env) => {
    solution(env).forEach((_, i) => expect(play(env, solution(env).slice(0, i + 1)).index).toBe(i + 1));
    const end = play(env, solution(env));
    expect(end.prompt([...HOME, 'projets'])).toContain('main');
    expect(end.out).toContain('Mon menu');
  });
});

describe('other right ways', () => {
  it('on Linux', () => {
    expect(play('linux', [`echo 'eval "$(starship init bash)"' >> .bashrc`, '. .bashrc', 'starship preset gruvbox-rainbow > .config/starship.toml', 'cd projets', `echo "alias menu='cat $HOME/memo.txt'" >> ~/.bashrc`, 'source ~/.bashrc', 'menu']).index).toBe(5);
    expect(play('linux', ['cd projets', INIT, 'source ~/.bashrc', GRUVBOX, 'pwd', `echo 'alias menu="cat ~/memo.txt"' >> ~/.bashrc`, 'source ~/.bashrc', 'menu']).index).toBe(5);
  });
  it('on a Mac', () => {
    expect(play('macos', ['omz theme set bira', 'omz theme set agnoster', 'omz plugin enable history npm', 'cd ~/projets', `echo 'alias menu="cat ~/memo.txt"' >> ~/.zshrc`, 'source ~/.zshrc', 'menu']).index).toBe(5);
  });
  it('on Windows, with any theme', () => {
    for (const theme of ['pure', 'robbyrussell']) {
      const line = `oh-my-posh init pwsh --config '${theme}' | Invoke-Expression`;
      expect(play('windows', [line, `Add-Content $PROFILE "${line}"`, 'cd projets', "'function menu { Get-Content ~\\memo.txt }' >> $PROFILE", '. $PROFILE', 'menu']).index, theme).toBe(5);
    }
  });
});

describe('wrong answers get an explanation', () => {
  it.each<[EnvId, string, string[], number, string]>([
    ['linux', 'the file overwritten', [`echo 'eval "$(starship init bash)"' > ~/.bashrc`], 0, 'remplacé'],
    ['linux', 'a function, which this terminal does not read', [INIT, 'source ~/.bashrc', GRUVBOX, 'cd ~/projets', `echo 'menu() { cat ~/memo.txt; }' >> ~/.bashrc`, 'source ~/.bashrc'], 3, 'alias'],
    ['linux', 'not read again', [INIT], 0, 'relire'],
    ['linux', 'for this session only', ['eval "$(starship init bash)"'], 0, 'fermeture du terminal'],
    ['linux', 'another preset', [INIT, 'source ~/.bashrc', 'starship preset pure-preset -o ~/.config/starship.toml'], 1, 'gruvbox-rainbow'],
    ['linux', 'a preset only shown', [INIT, 'source ~/.bashrc', 'starship preset gruvbox-rainbow'], 1, 'ne le lit pas'],
    ['linux', 'a menu for this session only', [INIT, 'source ~/.bashrc', GRUVBOX, 'cd ~/projets', "alias menu='cat ~/memo.txt'"], 3, 'fermeture du terminal'],
    ['linux', 'a menu that works at home only', [INIT, 'source ~/.bashrc', GRUVBOX, 'cd ~/projets', `echo "alias menu='cat memo.txt'" >> ~/.bashrc`, 'source ~/.bashrc'], 3, 'commencer par `~`'],
    ['linux', 'a menu not read again', [INIT, 'source ~/.bashrc', GRUVBOX, 'cd ~/projets', `echo "alias menu='cat ~/memo.txt'" >> ~/.bashrc`], 3, 'relire'],
    ['macos', 'a theme only tried', ['omz theme use agnoster'], 0, 'session'],
    ['macos', 'another theme', ['omz theme set bira'], 0, 'agnoster'],
    ['windows', 'a theme asked for but not run', [`oh-my-posh init pwsh --config 'pure'`], 0, ''],
    ['windows', 'the profile overwritten', [JAN, `Set-Content $PROFILE "${JAN}"`], 1, 'remplacé'],
  ])('%s: %s', (env, _, cmds, index, advice) => {
    const end = play(env, cmds);
    expect(end.index).toBe(index);
    if (advice) expect(end.warn).toContain(advice);
  });
});

describe('what a review found', () => {
  const ON = [INIT, 'source ~/.bashrc'];
  const START = [...ON, GRUVBOX, 'cd ~/projets'];
  const MAC = ['omz theme set agnoster'];
  it('a prompt made by hand is not a theme', () => {
    expect(play('linux', [`echo "PS1='❯ '" >> ~/.bashrc`, 'source ~/.bashrc']).index).toBe(0);
    expect(play('windows', ['function prompt { "❯ " }']).index).toBe(0);
  });
  it('tells the preset, its place and Starship itself apart', () => {
    const pure = 'starship preset pure-preset -o ~/.config/starship.toml';
    expect(play('linux', [...ON, pure, 'starship preset gruvbox-rainbow']).warn).toContain('ne le lit pas encore');
    expect(play('linux', [...ON, 'starship preset gruvbox-rainbow -o starship.toml']).warn).toContain('ne le lit pas encore');
    expect(play('linux', [...ON, 'unset PROMPT_COMMAND', GRUVBOX]).warn).toContain('Starship est éteint');
    expect(play('linux', [...ON, 'unset PROMPT_COMMAND', GRUVBOX, 'source ~/.bashrc']).index).toBe(2);
  });
  it('sees that git was turned off', () => {
    const lost = play('macos', [...MAC, "grep -v '^plugins' ~/.zshrc > a", "echo 'plugins=(history)' > b", 'cat b a > ~/.zshrc', 'source ~/.zshrc']);
    expect(lost.index).toBe(1);
    expect(lost.warn).toContain('`git`');
    expect(play('macos', [...MAC, `echo "alias hs='x'" >> ~/.zshrc`, 'source ~/.zshrc']).index).toBe(1);
  });
  it('explains a setting written too late', () => {
    expect(play('macos', ["echo 'ZSH_THEME=\"agnoster\"' >> ~/.zshrc", 'source ~/.zshrc']).warn).toContain('trop tard');
    expect(play('macos', [...MAC, "echo 'plugins=(git history)' >> ~/.zshrc", 'source ~/.zshrc']).warn).toContain('trop tard');
  });
  it('does not call a line of another kind damaged', () => {
    expect(play('linux', [`echo "alias menu='cat ~/memo.txt'" >> ~/.bashrc`]).warn).toBeUndefined();
    expect(play('windows', [JAN, "Add-Content $PROFILE 'function menu { Get-Content ~/memo.txt }'"]).warn).toBeUndefined();
    expect(play('linux', ["echo 'source <(starship init bash)' >> ~/.bashrc"]).warn).toContain('vrai système');
  });
  it('accepts a memo of one\'s own, and says when it is gone', () => {
    const alias = `echo "alias menu='cat ~/memo.txt'" >> ~/.bashrc`;
    expect(play('linux', [...START, "echo 'mes commandes' > ~/memo.txt", alias, 'source ~/.bashrc', 'clear; menu']).index).toBe(5);
    expect(play('linux', [...START, 'rm ~/memo.txt', alias, 'source ~/.bashrc']).warn).toContain('aide-mémoire est vide');
  });
  it('refuses, like PowerShell, quotes closed too early', () => {
    const bad = play('windows', [JAN, `Add-Content $PROFILE '${JAN}'`]);
    expect(bad.index).toBe(1);
    expect(bad.out).toContain("positional parameter cannot be found that accepts argument 'jandedobbeleer | Invoke-Expression'");
    expect(play('windows', ["Add-Content a.txt 'l''école'; Get-Content a.txt"]).out).toContain("l'école");
  });
  it('runs Oh My Posh inside a longer line', () => {
    expect(play('windows', [`pwd; ${JAN}`]).index).toBe(1);
  });
});

describe('any order', () => {
  it('no dead end when the learner is ahead of the steps', () => {
    expect(play('linux', [GRUVBOX, 'cd ~/projets', `echo "alias menu='cat ~/memo.txt'" >> ~/.bashrc`, INIT, 'source ~/.bashrc', 'ls', 'ls', 'ls', 'menu']).index).toBe(5);
    expect(play('macos', ['cd ~/projets', 'omz plugin enable history', 'omz theme set agnoster', 'ls', 'ls', `echo "alias menu='cat ~/memo.txt'" >> ~/.zshrc`, 'source ~/.zshrc', 'menu']).index).toBe(5);
    expect(play('windows', ['cd ~/projets', KEEP_JAN, '. $PROFILE', 'ls', 'ls', "Add-Content $PROFILE 'function menu { Get-Content ~/memo.txt }'", '. $PROFILE', 'menu']).index).toBe(5);
  });
});

describe('the tools stay honest', () => {
  it('are missing where they are not installed', () => {
    const run = (cmd: string, env: EnvId) => processCommand(createInitialState(env), cmd, env).lines.map((l) => l.text).join('\n');
    expect(run('starship --version', 'linux')).toContain('introuvable');
    expect(run('omz theme list', 'macos')).toContain('introuvable');
    expect(run('oh-my-posh version', 'windows')).toMatch(/introuvable|n\'est pas reconnu|not recognized/);
  });
  it('answer like the real ones', () => {
    const many = Array.from({ length: 20 }, () => 'pwd');
    expect(play('macos', ['cd ~/projets', 'omz plugin enable history', ...many, 'hs cd']).out).toMatch(/1\s+cd ~\/projets/);
    expect(play('macos', ['alias l gst ll']).out).toBe("l='ls -lah'\ngst='git status'\nll='ls -la'");
    expect(play('macos', ['omz theme list | grep bira']).out).toBe('bira');
    expect(play('linux', ['starship preset nope']).out).toContain('passed arguments: ["preset", "nope"]');
    expect(play('linux', ['starship preset -o']).out).toContain("a value is required for '--output <OUTPUT>'");
  });
  it('do not crash on names JavaScript knows', () => {
    for (const name of ['constructor', '__proto__', 'toString']) {
      expect(() => play('linux', [INIT, 'source ~/.bashrc', `starship preset ${name}`])).not.toThrow();
      expect(() => play('macos', [`omz theme set ${name}`, `omz plugin enable ${name}`])).not.toThrow();
      expect(play('windows', [`oh-my-posh init pwsh --config '${name}' | Invoke-Expression`]).prompt()).toBeTruthy();
    }
  });
});
