/** What the level 3 épreuve of the developers lets through and turns down, beside the model answer. */
import { describe, expect, it } from 'vitest';
import { seedOf } from '@/app/data/exams/exam';
import { findExam } from '@/app/data/exams/registry';
import { draw } from '@/app/data/exams/level3/developpeurDraw';
import { runsOnPullRequest } from '@/app/data/exams/workflow';
import { startOf } from '@/lib/verify/replayExam';
import { delivery, developpeur } from './examsDelivery.fixtures';
import { look, type Seen } from './examsLevel2.fixtures';
import { both } from './examsMeets.fixtures';

const ID = 'developpeur-n3';
const model = (task: string, env: 'linux' | 'windows' = 'linux') => (s: Seen) => developpeur(s, env)[task];
/** The model answer, one line changed. */
const but = (task: string, from: RegExp, to: string, env: 'linux' | 'windows' = 'linux') => (s: Seen) => {
  const lines = model(task, env)(s);
  const changed = lines.map((l) => l.replace(from, to));
  if (changed.join() === lines.join()) throw new Error(`nothing to change in ${task}`);
  return changed.filter(Boolean);
};
const script = (lines: (d: ReturnType<typeof delivery>) => string[]) => (s: Seen) => lines(delivery(s)).map((l, i) => `echo '${l}' ${i ? '>>' : '>'} boutique/verifier.sh`);
const ci = (run: string, on = 's/push/pull_request/') => (s: Seen) => [
  ...model('controle')(s), 'cd boutique', 'mkdir -p .github/workflows',
  `sed '${on}; s|echo a-completer|${run}|' ci-exemple.yml > .github/workflows/controle.yaml`, 'rm ci-exemple.yml', 'git add .', 'git commit -m "ci: controle"',
];

/** Every task before the push, then the push. */
const whole = (s: Seen) => ['jour', 'fonction', 'controle', 'workflow', 'secrets', 'publier'].flatMap((t) => model(t)(s));
/** The keys were published by mistake: the branch goes back, then forward, and replaces what the server holds. */
const repaired = (s: Seen) => ['cd boutique', 'git add .', 'git commit -m "tout"', `git push -u origin ${delivery(s).branch}`, 'git reset HEAD~1', 'cd ..', ...whole(s).slice(0, -2), 'git push --force-with-lease'];

both(ID, [
  ['publier', 'linux', repaired],
  ['secrets', 'linux', repaired],
  ['jour', 'linux', (s) => ['cd boutique', 'git pull --no-rebase origin main', ...model('jour')(s).slice(3)]],
  ['fonction', 'linux', (s) => { const d = delivery(s); return ['cd boutique', `for f in $(grep -rl "${d.from}" src --include="*${d.ending}" | grep -v ${d.spared}); do sed -i "s|${d.from}|${d.to}|g" $f; git add $f; done`, 'git commit -m "feat(src): nouvelle adresse"']; }],
  ['controle', 'linux', script((d) => [`fautifs=$(find "$1" -name "*${d.ending}" -exec grep -l "${d.word}" {} +)`, 'if [ -n "$fautifs" ]; then', '  echo "$fautifs"', '  exit 2', 'fi'])],
  ['controle', 'windows', (s) => { const d = delivery(s); return [`Set-Content boutique/verifier.ps1 'foreach ($f in Get-ChildItem $args[0] -Recurse -Filter "*${d.ending}") { if (Select-String -Path $f -SimpleMatch "${d.word}" -Quiet) { Write-Error $f.Name; $mal = 1 } }'`, `Add-Content boutique/verifier.ps1 'if ($mal) { exit 1 }'`]; }],
  ['controle', 'macos', script((d) => ['code=0', `for f in $(find "$1" -name "*${d.ending}"); do`, `  if grep -q "${d.word}" "$f"; then echo "A corriger : $f"; code=1; fi`, 'done', 'exit $code'])],
  ['workflow', 'linux', ci('chmod +x verifier.sh \\&\\& ./verifier.sh src')],
  ['workflow', 'linux', (s) => [...ci('./verifier.sh src')(s), 'chmod +x verifier.sh']],
  ['workflow', 'linux', ci('bash ./verifier.sh ./src/', 's/  push:/  pull_request:\\n    branches: [main]/')],
], [
  // The other side of the conflict, or the markers left in place.
  ['jour', 'linux', ['cd boutique', 'git fetch', 'git merge origin/main', 'git add reglages.txt', 'git commit -m "merge"']],
  ['jour', 'linux', ['cd boutique', 'git fetch', 'git merge origin/main', 'git checkout --ours reglages.txt', 'git add reglages.txt', 'git commit -m "merge"']],
  // The spared folder, a text file, or a message that is not a feature.
  ['fonction', 'linux', (s) => { const d = delivery(s); return ['cd boutique', `for f in $(grep -rl "${d.from}" src --include="*${d.ending}"); do sed -i "s|${d.from}|${d.to}|g" $f; done`, 'git add src', 'git commit -m "feat: tout"']; }],
  ['fonction', 'linux', but('fonction', /feat: .*"/, 'modifications"')],
  ['fonction', 'linux', but('fonction', /git add src/, 'git add .')],
  // A script that never fails, always fails, forgets the subfolders or the kind of file.
  ['controle', 'linux', script((d) => [`grep -rl --include="*${d.ending}" "${d.word}" "$1"`, 'exit 0'])],
  ['controle', 'linux', script((d) => [`grep -rl --include="*${d.ending}" "${d.word}" "$1"`, 'exit 1'])],
  ['controle', 'linux', script((d) => [`if grep -l "${d.word}" "$1"/*${d.ending}; then exit 1; fi`, 'exit 0'])],
  ['controle', 'linux', script((d) => [`if grep -rl "${d.word}" "$1"; then exit 1; fi`, 'exit 0'])],
  // On every push too, never on a Pull Request, or a step that checks nothing.
  ['workflow', 'linux', ci('bash verifier.sh src', 's/  push:/  push:\\n  pull_request:/')],
  ['workflow', 'linux', ci('bash verifier.sh src', 's/x/x/')],
  ['workflow', 'linux', ci('echo bash verifier.sh src')],
  ['workflow', 'linux', ci('bash verifier.sh src || true')],
  ['workflow', 'linux', ci('./verifier.sh src')],
  ['workflow', 'linux', (s) => [...ci('bash verifier.sh src')(s), "sed -i 's/    runs-on/    if: false\\n    runs-on/' .github/workflows/controle.yaml", 'git commit -am "ci: pause"']],
  ['workflow', 'windows', (s) => [...model('controle', 'windows')(s), ...but('workflow', /pwsh /, '', 'windows')(s)]],
  // The real keys recorded, or published in the example.
  ['secrets', 'linux', but('secrets', /sed .*/, 'cp .env .env.exemple')],
  ['secrets', 'linux', (s) => ['cd boutique', 'git add .env', 'git commit -m "oups"', 'cd ..', ...model('secrets')(s)]],
  ['relecture', 'linux', ['for i in 1 2 3 4 5 6 7 8 9; do echo $i >> rendu/refus.txt; done']],
  ['publier', 'linux', (s) => ['cd boutique', `git push -u origin ${delivery(s).branch}`]],
  // Everything is published, except the last change of a file.
  ['publier', 'linux', (s) => [...whole(s), 'echo "# plus tard" >> boutique/verifier.sh']],
  ['description', 'linux', but('description', /Ferme .*"/, 'Ferme la demande"')],
]);

describe('reading a workflow', () => {
  const steps = 'jobs:\n  test:\n    runs-on: ubuntu-latest\n    steps:\n      - uses: actions/checkout@v7\n      - run: bash verifier.sh src';
  it.each([
    ['on: pull_request', true], ['on: [pull_request]', true], ['"on":\n  pull_request:', true], ['on:\n# relecture\n  pull_request:\n    branches: [main]', true],
    ['on: push', false], ['on: [push, pull_request]', false], ['on:\n  pull_request:\n    types: [closed]', false], ['on:\n  pull_request:\n    branches: [jamais]', false],
  ])('%j: %s', (on, right) => expect(runsOnPullRequest(`${on}\n${steps}`, 'linux', false)).toBe(right));

  it('refuses what GitHub cannot read, and what never runs', () => {
    expect(runsOnPullRequest('on: pull_request\njobs:\nuses: actions/checkout@v7\nbash verifier.sh src', 'linux', false)).toBe(false);
    expect(runsOnPullRequest(`on: pull_request\n${steps.replace('    runs-on', '\truns-on')}`, 'linux', false)).toBe(false);
    for (const off of ['continue-on-error: true', '"if": false', 'if : false', 'shell: echo {0}']) expect(runsOnPullRequest(`on: pull_request\n${steps}\n        ${off}`, 'linux', false), off).toBe(false);
  });

  it('starts a PowerShell script with pwsh, or on Windows', () => {
    const with1 = (run: string, machine = 'ubuntu-latest') => runsOnPullRequest(`on: pull_request\n${steps.replace('bash verifier.sh src', run).replace('ubuntu-latest', machine)}`, 'windows', false);
    expect(with1('pwsh -NoProfile -File ./verifier.ps1 src')).toBe(true);
    expect(with1('.\\verifier.ps1 src\n        shell: pwsh')).toBe(true);
    expect(with1('./verifier.ps1 src', 'windows-latest')).toBe(true);
    expect(with1('bash verifier.ps1 src')).toBe(false);
    expect(with1('./verifier.ps1 src')).toBe(false);
  });

  it('stays fast on a file made to slow it down', () => {
    const start = performance.now();
    expect(runsOnPullRequest(`on: pull_request\n${steps}\n${'x'.concat(' '.repeat(300_000), 'y')}`, 'linux', false)).toBe(false);
    expect(performance.now() - start).toBeLessThan(500);
  });
});

describe('draws of developpeur-n3', () => {
  const seeds = Array.from({ length: 60 }, (_, i) => seedOf(ID, 'draw', i));

  it('leaves main and the branch different, with one conflict and lines to refuse', () => {
    for (const seed of seeds) {
      const s = draw(seed);
      const [first, mine, theirs] = s.repo.commits.map((c) => c.files['reglages.txt']);
      expect(new Set([first, mine, theirs, s.clash.settled]).size, seed).toBeGreaterThanOrEqual(3);
      expect(s.unseen.bad).toHaveLength(2);
      expect(s.proposal.linux.refused.length, seed).toBeGreaterThanOrEqual(2);
    }
  });

  it('publishes the whole answer without moving main', () => {
    const run = findExam(ID)!.open(seedOf(ID, 'learner', 1), 'linux');
    const seen = look(run, 'linux');
    expect(seen.says('publier')).toContain(delivery(seen).branch);
    expect(startOf(run, 'linux').git?.branch).toBe(delivery(seen).branch);
  });
});
