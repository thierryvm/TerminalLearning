/**
 * Commands the reviewers of the level 3 épreuves typed and the simulator
 * misplayed. Expected values come from git 2.43, zsh 5.9 and PowerShell 7.7,
 * on 23 December 2026.
 */
import { describe, expect, it } from 'vitest';
import { gitRepoBehindRemote } from '@/app/data/lessonSetup';
import { createInitialState, processCommand } from '@/app/data/terminalEngine';
import type { TerminalEnv, TerminalState } from '@/app/data/commands/types';

function type(env: TerminalEnv, lines: string[], state: TerminalState = createInitialState(env)) {
  let out = '';
  for (const line of lines) {
    const r = processCommand(state, line, env);
    out = r.lines.map((l) => l.text).join('\n');
    state = r.newState;
  }
  return { out, state };
}

describe('a branch rewritten on purpose', () => {
  const pushed = ['cd projets', 'git switch -c feat/x', 'echo 1 > f', 'git add f', 'git commit -m un', 'echo 2 > f', 'git commit -am deux', 'git push -u origin feat/x', 'git reset --hard HEAD~1', 'echo 3 > f', 'git commit -am trois'];
  const start = () => gitRepoBehindRemote.apply(createInitialState(), 'linux');

  it('is refused by a plain push, and replaced with --force-with-lease', () => {
    const refused = type('linux', [...pushed, 'git push'], start());
    expect(refused.out).toContain('! [rejected]        feat/x -> feat/x (non-fast-forward)');
    const forced = type('linux', ['git push --force-with-lease'], refused.state);
    expect(forced.out).toMatch(/^ \+ [0-9a-f]{7}\.\.\.[0-9a-f]{7} feat\/x -> feat\/x \(forced update\)$/m);
    expect(type('linux', ['git push'], forced.state).out).toBe('Everything up-to-date');
  });

  it('is not replaced with a lease when a colleague pushed since', () => {
    const mine = type('linux', ['cd projets', 'echo 1 > f', 'git add f', 'git commit -m un', 'git push --force-with-lease'], start());
    expect(mine.out).toContain('! [rejected]        main -> main (stale info)');
    expect(type('linux', ['git push -f'], mine.state).out).toContain('main -> main (forced update)');
  });
});

describe('writings that are not simulated say so', () => {
  it.each(['cat > f << EOF', 'diff <(sort a) <(sort b)'])('%s', (line) => {
    expect(type('linux', [line]).out).toContain("n'est pas simulée");
  });
  it.each([['echo "a << b"', 'a << b'], ["echo 'x <(y)'", 'x <(y)'], ['echo $((1 << 3))', '8']])('%s still runs', (line, out) => {
    expect(type('linux', [line]).out).toBe(out);
  });
});

describe('zsh reads ** in every subfolder, bash does not', () => {
  const files = ['mkdir -p src/pages/x src/.h', 'touch src/a.vue src/pages/b.vue src/pages/x/c.vue src/.h/d.vue e.vue'];
  it.each([
    ['echo src/**/*.vue', 'src/a.vue src/pages/b.vue src/pages/x/c.vue', 'src/pages/b.vue'],
    ['echo src/**/x', 'src/pages/x', 'src/pages/x'],
    ['echo **/**/e.vue', 'e.vue', '**/**/e.vue'],
  ])('%s', (line, zsh, bash) => {
    expect(type('macos', [...files, line]).out).toBe(zsh);
    expect(type('linux', [...files, line]).out).toBe(bash);
  });
});

describe('hostile lines', () => {
  it('stops a chain of ** in a deep tree at once', () => {
    let { state } = type('macos', []);
    for (let i = 0; i < 4; i++) state = type('macos', [`mkdir -p ${'a/'.repeat(240)}`, `cd ${'a/'.repeat(240)}`], state).state;
    state = type('macos', ['cd ~'], state).state;
    for (const word of ['**/'.repeat(150), '**/*/'.repeat(90), '**/./'.repeat(90)]) {
      const start = performance.now();
      type('macos', [`ls ${word}zz`], state);
      expect(performance.now() - start, word.slice(0, 6)).toBeLessThan(700);
    }
  });

  it('pushes to a branch named like a JavaScript property', () => {
    const { out } = type('linux', ['cd projets', 'git push --force origin main:constructor', 'git push origin constructor'], gitRepoBehindRemote.apply(createInitialState(), 'linux'));
    expect(out).toContain('src refspec constructor does not match any');
  });
});

describe('Set-Content -NoNewline', () => {
  it('gives back the file Get-Content -Raw read', () => {
    const { out } = type('windows', ["Set-Content f.txt 'a'", "Add-Content f.txt 'b'", '$t = Get-Content f.txt -Raw', 'Set-Content g.txt $t -NoNewline', '(Get-Content g.txt).Count']);
    expect(out).toBe('2');
  });
});
