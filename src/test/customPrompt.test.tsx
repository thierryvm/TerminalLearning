/**
 * The learner's own prompt and PowerShell shortcuts. Expected values captured in
 * bash 5.2, zsh 5.9 and PowerShell 7.7 (22 December 2026).
 */
import { render } from '@testing-library/react';
import { describe, expect, it } from 'vitest';
import { PromptText } from '@/app/components/PromptText';
import type { EnvId } from '@/app/data/curriculum';
import { ansiPieces, type PromptPiece } from '@/app/data/commands/promptStyle';
import { createInitialState, customPrompt, processCommand, type TerminalState } from '@/app/data/terminalEngine';

function run(env: EnvId, ...cmds: string[]) {
  let state: TerminalState = createInitialState();
  let texts: string[] = [];
  for (const c of cmds) {
    const r = processCommand(state, c, env);
    state = r.newState;
    texts = r.lines.map((l) => l.text);
  }
  return { state, texts, prompt: customPrompt(state, env) };
}
const text = (pieces: PromptPiece[] | null): string | undefined => pieces?.map((p) => p.text).join('');

describe('bash: PS1', () => {
  it('leaves the usual prompt alone until PS1 is set, and again after unset', () => {
    expect(run('linux', 'ls').prompt).toBeNull();
    expect(run('linux', "PS1='a> '", 'unset PS1').prompt).toBeNull();
  });
  it('replaces the codes', () => {
    expect(text(run('linux', "PS1='\\u@\\h \\w \\W \\$ '", 'cd projets').prompt)).toBe('user@terminal-lab ~/projets projets $ ');
    expect(text(run('linux', "PS1='$? > '", 'false').prompt)).toBe('1 > ');
    expect(text(run('linux', "PS1='$(whoami) > '").prompt)).toBe('user > ');
  });
  it('colours only what stands between the codes', () => {
    expect(run('linux', "PS1='\\[\\e[32m\\]\\W\\[\\e[0m\\] > '").prompt).toEqual([{ text: '~', color: '#3fb950' }, { text: ' > ' }]);
  });
  it('changes nothing in the state when the prompt runs a command', () => {
    const { state } = run('linux', "PS1='$(touch piege) > '");
    customPrompt(state, 'linux');
    expect(processCommand(state, 'ls', 'linux').lines.map((l) => l.text).join()).not.toContain('piege');
  });
  it('survives a broken prompt', () => {
    expect(text(run('linux', "PS1='$((1/0)) '").prompt)).toBe('$((1/0)) ');
    expect(text(run('linux', `PS1='${'x'.repeat(900)}'`).prompt)?.length).toBe(200);
  });
});

describe('bash: cutting a value and $\'…\'', () => {
  it('prints what bash 5.2 prints', () => {
    const print = (...c: string[]) => run('linux', ...c).texts;
    expect(print('f=a/b/c.tar.gz', 'echo ${f##*/} ${f#*/} ${f%.gz} ${f%%.*} ${f%/*} ${f%%/*} ${f#a} ${f#z*}')).toEqual(['c.tar.gz b/c.tar.gz a/b/c.tar a/b/c a/b a /b/c.tar.gz a/b/c.tar.gz']);
    expect(print("echo $'a\\tb\\x41c\\W'")).toEqual(["a\tbAc\\W"]);
    expect(print("alias x = 'ls'")).toEqual(['bash: alias: x: not found', 'bash: alias: =: not found', 'bash: alias: ls: not found']);
  });
});

describe('zsh: PROMPT', () => {
  it('replaces the codes, and PS1 is the same variable', () => {
    expect(text(run('macos', "PROMPT='%n@%m %~ %1~ %# '", 'cd projets').prompt)).toBe('user@terminal-lab ~/projets projets % ');
    expect(text(run('macos', "PROMPT='%/ %C %. > '", 'cd projets').prompt)).toBe('/Users/user/projets projets projets > ');
    expect(text(run('macos', "PROMPT='a > '", "PS1='b > '").prompt)).toBe('b > ');
  });
  it('knows colour names and numbers, and ignores any other', () => {
    expect(run('macos', "PROMPT='%F{green}%1~%f > '").prompt).toEqual([{ text: '~', color: '#3fb950' }, { text: ' > ' }]);
    expect(run('macos', "PROMPT='%F{url(evil)}a%f'").prompt).toEqual([{ text: 'a' }]);
  });
});

describe('PowerShell: function prompt', () => {
  it('shows what the function returns', () => {
    expect(text(run('windows', 'function prompt { "$(Split-Path -Leaf $PWD) > " }', 'cd projets').prompt)).toBe('projets > ');
    expect(run('windows', 'function prompt { "$($PSStyle.Foreground.Green)x$($PSStyle.Reset) > " }').prompt).toEqual([{ text: 'x', color: '#3fb950' }, { text: ' > ' }]);
  });
  it('shows PS> when the function fails, even if it calls itself', () => {
    expect(text(run('windows', 'function prompt { inconnu }').prompt)).toBe('PS>');
    expect(text(run('windows', 'function prompt { prompt; prompt }').prompt)).toBe('PS>');
  });
});

describe('PowerShell: aliases and functions', () => {
  it('an alias names one command, never its arguments', () => {
    expect(run('windows', 'Set-Alias liste Get-Location', 'LISTE').texts).toEqual(run('windows', 'Get-Location').texts);
    expect(run('windows', "Set-Alias pro 'Set-Location projets'", 'pro').texts[0]).toContain('Set-Location projets: commande introuvable');
  });
  it('refuses the read-only ones, and an existing name for New-Alias', () => {
    expect(run('windows', 'Set-Alias gl Get-Date').texts[0]).toContain('alias gl is read-only or constant');
    expect(run('windows', 'New-Alias ls Get-Date').texts[0]).toContain("an alias with the name 'ls' already exists");
  });
  it('a function keeps a whole command; an alias of the same name wins', () => {
    expect(run('windows', 'function pro { Set-Location ~/projets }', 'PRO').state.cwd).toEqual(['home', 'user', 'projets']);
    expect(run('windows', 'function pwd { Set-Location projets }', 'pwd').state.cwd).toEqual(['home', 'user']);
  });
  it('reads every function of the profile', () => {
    const add = (line: string) => `Add-Content notes.ps1 '${line}'`;
    const { state } = run('windows', 'Set-ExecutionPolicy -Scope CurrentUser RemoteSigned', add('function a { cd projets }'), add('function b { cd ~ }'), '. ./notes.ps1');
    expect(Object.keys(state.psFunctions ?? {})).toEqual(['a', 'b']);
  });
  it('stops functions that multiply commands or text, typed or in the prompt', () => {
    const many = (name: string) => `${name};`.repeat(300);
    const nest = [`function c { ${many('ls')} }`, `function b { ${many('c')} }`, `function a { ${many('b')} }`];
    const start = performance.now();
    expect(run('windows', ...nest, 'a').texts.join()).toContain('s\'arrête là');
    expect(text(run('windows', ...nest, `function prompt { ${many('b')} }`).prompt)).toBe('PS>');
    const grow = (name: string, next: string) => `function ${name} { ${next} "${'$args '.repeat(150)}" }`;
    expect(run('windows', grow('a', 'b'), grow('b', 'c'), grow('c', 'echo'), `a ${'x'.repeat(200)}`).texts.join()).toContain('trop de texte');
    expect(performance.now() - start).toBeLessThan(3000);
  });
  it('finds a folder named by parameter', () => {
    expect(run('windows', 'Set-Location -Path ~/projets').state.cwd).toEqual(['home', 'user', 'projets']);
    expect(run('windows', 'Test-Path -PathType Leaf $PROFILE').texts).toEqual(['False']);
    expect(run('windows', 'Split-Path C:\\Users').texts).toEqual(['C:\\']);
  });
  it('stops a function that calls itself', () => {
    expect(run('windows', 'function x { x; x; x; x }', 'x').texts.length).toBeLessThan(100);
  });
  it('filters aliases with *, quickly whatever is typed, and does not trip on `constructor`', () => {
    expect(run('windows', 'Get-Alias gc*').texts.filter((t) => t.startsWith('Alias')).map((t) => t.split(/\s+/)[1])).toEqual(['gc', 'gci', 'gcm']);
    const slow = `Set-Alias ${'a'.repeat(500)} Get-Date`;
    const start = performance.now();
    run('windows', slow, `Get-Alias ${'a*'.repeat(40)}b`);
    expect(performance.now() - start).toBeLessThan(1000);
    expect(run('windows', 'constructor').texts[0]).toContain('constructor');
    expect(run('windows', 'constructor').texts[0]).not.toContain('native code');
  });
});

describe('on screen', () => {
  it('shows the learner\'s text as text, never as HTML', () => {
    const { container } = render(<PromptText prompt={run('linux', "PS1='<img src=x onerror=alert(1)> '").prompt ?? ''} systemColor="" />);
    expect(container.querySelector('img')).toBeNull();
    expect(container.textContent).toContain('<img src=x onerror=alert(1)>');
  });
  it('puts the cursor after the last line of a prompt on several lines', () => {
    const { container } = render(<PromptText prompt={run('linux', "PS1='\\w\\n\\$ '").prompt ?? ''} systemColor="" />);
    expect([...container.querySelectorAll('[data-prompt]')].map((n) => n.textContent)).toEqual(['~', '$ ']);
  });
  it('drops window titles and cursor moves', () => {
    expect(ansiPieces('\x1b]0;titre\x07\x1b[2Ja> ')).toEqual([{ text: 'a> ' }]);
  });
});
