import { describe, expect, it } from 'vitest';
import { FOLDERS, SEGMENT_STAR, STAR, pathMatcher, starSource } from '@/app/data/commands/starPattern';
import { createInitialState, processCommand } from '@/app/data/terminalEngine';

const plain = (marked: string) => marked.split(FOLDERS).join('(?:.*/)?').split(SEGMENT_STAR).join('[^/]*').split(STAR).join('.*');

/** Every text of these letters, up to this length. */
function texts(letters: string, length: number): string[] {
  let all = [''];
  let last = [''];
  for (let i = 0; i < length; i++) { last = last.flatMap((t) => [...letters].map((c) => t + c)); all = [...all, ...last]; }
  return all;
}

describe('starSource', () => {
  it.each([
    ['any letters', texts(`ab${STAR}`, 5), texts('ab', 6)],
    ['any letters but a slash', texts(`a/${SEGMENT_STAR}`, 5), texts('a/', 6)],
    ['folders and stars', texts(`a/${FOLDERS}${SEGMENT_STAR}`, 4), texts('ab/', 5)],
  ])('finds what the plain expression finds: %s', (_, patterns, names) => {
    const wrong: string[] = [];
    // FOLDERS stands at the start or after a slash, as `**/` does in `.gitignore`.
    for (const p of patterns.filter((one) => !new RegExp(`[^/]${FOLDERS}`).test(one))) {
      const [ours, theirs] = [p.includes(FOLDERS) ? pathMatcher(p) : new RegExp(`^${starSource(p)}$`), new RegExp(`^${plain(p)}$`)];
      for (const n of names) if (ours.test(n) !== theirs.test(n)) wrong.push(JSON.stringify([p, n]));
    }
    expect(wrong.slice(0, 5)).toEqual([]);
  });

  it.each([
    ['a text that grows', 'linux', `x=${'a'.repeat(480)}; x=$x$x$x; for i in {1..1000}; do y=${'${x//a/$x}'.repeat(40)}; done`],
    ['folders gone through again and again', 'linux', `ls ${'*/../'.repeat(6)}zz*`],
    ['the same in PowerShell', 'windows', `Get-ChildItem ${'*/../'.repeat(6)}zz*`],
    ['a file read that way', 'windows', `Get-Content ${'*/../'.repeat(6)}zz*`],
    ['a long list of folders', 'windows', `foreach ($i in 1..1000) { Get-ChildItem ${Array(200).fill('/').join(',')} -Recurse -Filter zz }`],
    ['many folders in .gitignore', 'linux', "git init -q; echo '**/a/**/a/**/a/**/b' > .gitignore; git status --short"],
  ] as const)('stops, or answers, before the page freezes: %s', (_, env, line) => {
    const setup = env === 'windows' ? '1..30 | ForEach-Object { New-Item "d$_" -ItemType Directory } | Out-Null' : `mkdir d{1..30}; mkdir -p ${'a/'.repeat(200)}; touch ${'a/'.repeat(200)}x`;
    const state = processCommand(createInitialState(env), setup, env).newState;
    const from = performance.now();
    processCommand(state, line, env);
    expect(performance.now() - from).toBeLessThan(2000);
  });

  const name = 'a'.repeat(120);
  const stars = `${'*a'.repeat(40)}*b`;
  it.each([
    ['linux', `ls ${stars}`], ['linux', `find . -name '${stars}'`], ['linux', `grep -r x --include='${stars}' .`],
    ['linux', `git init -q; echo '${stars}' > .gitignore; git status --short`],
    ['linux', `git init -q; echo '${'**/a'.repeat(3)}${'/**/a'.repeat(20)}/b' > .gitignore; git status --short`],
    ['windows', `Get-ChildItem ${stars}`], ['windows', `Get-ChildItem | Where-Object Name -like '${stars}'`], ['windows', `Get-Process ${stars}`],
  ] as const)('%s, a page that does not freeze: %s', (env, line) => {
    const state = processCommand(createInitialState(), env === 'windows' ? `New-Item ${name}` : `touch ${name}; mkdir -p ${'a/'.repeat(30)}; touch ${'a/'.repeat(30)}x`, env).newState;
    const from = performance.now();
    processCommand(state, line, env);
    expect(performance.now() - from).toBeLessThan(1500);
  });
});
