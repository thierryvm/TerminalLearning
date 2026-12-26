/**
 * Exercises of « Scripts & automatisation », replayed like a learner would:
 * other right ways, wrong answers, steps in the wrong order, on the three systems.
 */
import { describe, expect, it } from 'vitest';
import { curriculum, type EnvId, type Exercise } from '@/app/data/curriculum';
import { progressExercise } from '@/app/data/exerciseSteps';
import { createInitialState, processCommand } from '@/app/data/terminalEngine';

const exerciseOf = (id: string): Exercise => {
  const found = curriculum.find((m) => m.id === 'scripts')?.lessons.find((l) => l.id === id)?.exercise;
  if (!found) throw new Error(id);
  return found;
};

/** Plays an exercise: the step reached after the commands, the last advice, the last lines shown. */
function play(id: string, env: EnvId, cmds: string[]) {
  const exercise = exerciseOf(id);
  let state = exercise.setup!.apply(createInitialState(env), env);
  let index = 0;
  let warn: string | undefined;
  let shown: string[] = [];
  for (const command of cmds) {
    const { lines, newState } = processCommand(state, command, env);
    const ctx = { command, env, lines, state: newState, prevState: state };
    state = newState;
    shown = lines.map((l) => l.text);
    index = progressExercise(exercise, index, ctx).index;
    warn = exercise.steps?.[index]?.warn?.(ctx);
  }
  return { index, warn, shown };
}
const UNIX: EnvId[] = ['linux', 'macos'];

describe('conditions', () => {
  const ID = 'conditions';
  const GOOD = `echo 'if [ -f sauvegarde.zip ]; then echo OK; else echo ABSENT; fi' > verifier.sh`;
  it.each(UNIX)('accepts other scripts and other ways to run them [%s]', (env) => {
    expect(play(ID, env, [GOOD, 'chmod +x verifier.sh', './verifier.sh', 'touch sauvegarde.zip', './verifier.sh']).index).toBe(5);
    expect(play(ID, env, [`echo '[ -e sauvegarde.zip ] && echo OK || echo ABSENT' > verifier.sh`, 'bash verifier.sh', 'echo x > sauvegarde.zip', 'bash ./verifier.sh']).index).toBe(5);
    expect(play(ID, env, [`echo 'if [ ! -f sauvegarde.zip ]; then echo ABSENT; else echo OK; fi' > verifier.sh`, 'bash verifier.sh', 'touch sauvegarde.zip', 'bash verifier.sh']).index).toBe(5);
  });
  it('accepts the other way round in PowerShell', () => {
    expect(play(ID, 'windows', [`Set-Content verifier.ps1 'if (-not (Test-Path sauvegarde.zip)) { "ABSENT" } else { "OK" }'`, './verifier.ps1', 'ni sauvegarde.zip', '& .\\verifier.ps1']).index).toBe(5);
  });
  it('refuses a typed answer, half a script, and swapped answers', () => {
    expect(play(ID, 'linux', [GOOD, 'echo ABSENT']).index).toBe(2);
    expect(play(ID, 'linux', [GOOD, 'cat verifier.sh']).index).toBe(2);
    const half = play(ID, 'linux', [`echo 'if [ -f sauvegarde.zip ]; then echo OK; fi' > verifier.sh`]);
    expect(half.index).toBe(0);
    expect(half.warn).toContain('ABSENT');
    expect(play(ID, 'linux', [`echo 'if [ -f sauvegarde.zip ]; then echo ABSENT; else echo OK; fi' > verifier.sh`, 'bash verifier.sh']).warn).toContain('inversées');
  });
  it.each(UNIX)('starts with the question at the prompt [%s]', (env) => {
    expect(play(ID, env, ['if [ -f sauvegarde.zip ]; then echo OK; else echo ABSENT; fi']).index).toBe(1);
    expect(play(ID, env, ['[ -f sauvegarde.zip ] && echo OK || echo ABSENT']).index).toBe(1);
    expect(play(ID, env, ['echo ABSENT']).index).toBe(0);
    expect(play(ID, env, ['echo "sauvegarde.zip [ OK ABSENT"']).index).toBe(0);
    const swapped = play(ID, env, ['[ -f sauvegarde.zip ] && echo ABSENT || echo OK']);
    expect(swapped.index).toBe(0);
    expect(swapped.warn).toContain('inversées');
  });
  it('shows the way out when the file was made too early', () => {
    const early = play(ID, 'linux', ['touch sauvegarde.zip', GOOD, 'bash verifier.sh']);
    expect(early.index).toBe(2);
    expect(early.warn).toContain('supprimez-le');
    expect(play(ID, 'linux', ['touch sauvegarde.zip', GOOD, 'rm sauvegarde.zip', 'bash verifier.sh', 'touch sauvegarde.zip', 'bash verifier.sh']).index).toBe(5);
  });
});

describe('boucles', () => {
  const ID = 'boucles';
  const LIST = 'for f in *.conf; do echo "Backup $f"; done';
  it.each(UNIX)('accepts other lists and names [%s]', (env) => {
    expect(play(ID, env, ['for x in *.conf; do echo "Backup : $x"; done', 'for x in *.conf; do cp "$x" "${x}.bak"; done', 'mkdir semaine-{1..4}']).index).toBe(3);
    expect(play(ID, env, [LIST, 'for f in *.conf; do cp "$f" "$f.bak"; done', 'for n in 1 2 3 4; do mkdir semaine-$n; done']).index).toBe(3);
  });
  it('accepts the pipeline in PowerShell', () => {
    expect(play(ID, 'windows', ['Get-ChildItem *.conf | ForEach-Object { "Backup $($_.Name)" }', 'Get-ChildItem *.conf | ForEach-Object { Copy-Item $_.Name "$($_.Name).bak" }', '1..4 | ForEach-Object { mkdir "semaine-$_" }']).index).toBe(3);
  });
  it('explains the missing quotes, the wrong list and the bare name', () => {
    const quotes = play(ID, 'linux', [LIST, 'for f in *.conf; do cp $f $f.bak; done']);
    expect(quotes.index).toBe(1);
    expect(quotes.warn).toContain('guillemets');
    expect(play(ID, 'linux', ['for f in *; do echo "Backup $f"; done']).warn).toContain('.conf');
    expect(play(ID, 'linux', ['for f in *.conf; do echo "Backup f"; done']).warn).toContain('`$`');
    expect(play(ID, 'linux', ['for f in "*.conf"; do echo "Backup $f"; done']).warn).toContain('étoile');
  });
  it('sees a settings file lost on the way', () => {
    expect(play(ID, 'linux', [LIST, 'for f in *.conf; do mv "$f" "$f.bak"; done']).warn).toContain('Réinitialiser');
  });
});

describe('arguments', () => {
  const ID = 'arguments';
  const GUARD = `echo 'if [ ! -f "$1" ]; then echo "STOP"; exit 1; fi' > archiver.sh`;
  const COPY = `echo 'cp "$1" archives/' >> archiver.sh`;
  it.each(UNIX)('accepts another guard, and the code on the same line [%s]', (env) => {
    expect(play(ID, env, [`echo '[ -f "$1" ] || { echo "STOP : $1"; exit 2; }' > archiver.sh`, `echo 'cp "$1" archives' >> archiver.sh`, 'bash archiver.sh contrat.txt', 'bash archiver.sh fantome.txt; echo $?']).index).toBe(5);
  });
  it('accepts named arguments in PowerShell', () => {
    expect(play(ID, 'windows', [
      `Set-Content archiver.ps1 'param($Fichier)'`, `Add-Content archiver.ps1 'if (-not (Test-Path $Fichier)) { "STOP"; exit 1 }'`,
      `Add-Content archiver.ps1 'Copy-Item $Fichier archives'`, '.\\archiver.ps1 contrat.txt', '.\\archiver.ps1 fantome.txt', '$LASTEXITCODE',
    ]).index).toBe(5);
  });
  it('explains double quotes, a lost guard, and a guard without exit', () => {
    expect(play(ID, 'linux', [`echo "if [ ! -f $1 ]; then echo STOP; exit 1; fi" > archiver.sh`]).warn).toContain('apostrophes');
    expect(play(ID, 'linux', [GUARD, `echo 'cp "$1" archives/' > archiver.sh`]).warn).toContain('garde a disparu');
    expect(play(ID, 'linux', [`echo 'if [ ! -f "$1" ]; then echo "STOP"; fi' > archiver.sh`]).warn).toContain('la fin');
  });
  it('wants the script to do the copy, and the code of the refusal', () => {
    expect(play(ID, 'linux', [GUARD, COPY, 'cp contrat.txt archives/']).index).toBe(2);
    expect(play(ID, 'linux', [GUARD, COPY, 'bash archiver.sh contrat.txt', 'bash archiver.sh fantome.txt', 'ls', 'echo $?']).warn).toContain('dernière commande');
    expect(play(ID, 'linux', [GUARD, COPY, 'bash archiver.sh contrat.txt', 'bash archiver.sh fantome.txt', 'ls rien', 'echo $?']).index).toBe(4);
    expect(play(ID, 'linux', [GUARD, COPY, 'bash archiver.sh contrat.txt', 'bash archiver.sh fantome.txt', 'echo 1']).index).toBe(4);
  });
});

describe('renommer', () => {
  const ID = 'renommer';
  const TRY = 'for f in *.jpeg; do echo "$f -> mariage-$f"; done';
  it.each(UNIX)('accepts another rehearsal, mv -n, and one loop for both changes [%s]', (env) => {
    expect(play(ID, env, [TRY, 'for f in *.jpeg; do mv -n "$f" "mariage-$f"; done', 'for f in *.jpeg; do mv -n "$f" "${f%.*}.jpg"; done']).index).toBe(3);
    expect(play(ID, env, [TRY, 'for f in *.jpeg; do mv "$f" "mariage-${f%.jpeg}.jpg"; done']).index).toBe(3);
  });
  it('accepts foreach in PowerShell', () => {
    expect(play(ID, 'windows', [
      'foreach ($f in Get-ChildItem *.jpeg) { "$($f.Name) devient mariage-$($f.Name)" }', 'foreach ($f in Get-ChildItem *.jpeg) { Rename-Item $f.Name "mariage-$($f.Name)" }',
      'foreach ($f in Get-ChildItem *.jpeg) { Rename-Item $f.Name "$($f.BaseName).jpg" }',
    ]).index).toBe(3);
  });
  it('sees photos overwritten, a double prefix, a double extension', () => {
    expect(play(ID, 'linux', ['for f in *.jpeg; do mv "$f" mariage-; done']).warn).toContain('écrasé');
    expect(play(ID, 'linux', ['for f in *.jpeg; do mv "$f" "mariage-$f"; done', 'for f in *.jpeg; do mv "$f" "mariage-$f"; done']).warn).toContain('deux fois');
    expect(play(ID, 'linux', [TRY, 'for f in *.jpeg; do mv "$f" "mariage-$f"; done', 'for f in *.jpeg; do mv "$f" "$f.jpg"; done']).warn).toContain('.jpeg.jpg');
  });
  it('has no dead end when the learner renames straight away', () => {
    expect(play(ID, 'linux', ['for f in *.jpeg; do mv "$f" "mariage-$f"; done']).index).toBe(2);
    expect(play(ID, 'linux', ['for f in *.jpeg; do mv "$f" "${f%.jpeg}.jpg"; done', 'for f in *.jpg; do mv "$f" "mariage-$f"; done']).index).toBe(3);
  });
  it('-WhatIf names both files and renames nothing (pwsh 7.7)', () => {
    const { shown, index } = play(ID, 'windows', ['Rename-Item IMG_01.jpeg note-1.txt -WhatIf']);
    expect(shown).toEqual(['What if: Performing the operation "Rename File" on target "Item: C:\\Users\\user\\atelier\\IMG_01.jpeg Destination: C:\\Users\\user\\atelier\\note-1.txt".']);
    expect(index).toBe(0);
  });
});

describe('lire-une-liste', () => {
  const ID = 'lire-une-liste';
  const HELLO = 'while read -r n; do echo "Badge $n"; done < eleves.txt';
  it.each(UNIX)('accepts IFS=, a pipe and mkdir beforehand [%s]', (env) => {
    expect(play(ID, env, [
      'cat eleves.txt | while read -r e; do echo "Badge $e"; done', 'mkdir classe', 'while IFS= read -r e; do mkdir "classe/$e"; done < eleves.txt',
      `echo 'while IFS= read -r e; do mkdir -p "classe/$e"; done < "$1"' > rentree.sh`, 'bash rentree.sh nouveaux.txt',
    ]).index).toBe(4);
  });
  it('accepts ForEach-Object in PowerShell', () => {
    expect(play(ID, 'windows', [
      'Get-Content eleves.txt | ForEach-Object { "Badge $_" }', 'Get-Content eleves.txt | ForEach-Object { mkdir "classe/$_" }',
      `Set-Content rentree.ps1 'foreach ($e in Get-Content $args[0]) { New-Item -ItemType Directory "classe/$e" }'`, '.\\rentree.ps1 nouveaux.txt',
    ]).index).toBe(4);
  });
  it('explains names cut in two, and has a way back', () => {
    expect(play(ID, 'linux', ['for n in $(cat eleves.txt); do echo "Badge $n"; done']).warn).toContain('coupé en deux');
    const cut = [HELLO, 'for n in $(cat eleves.txt); do mkdir -p "classe/$n"; done'];
    expect(play(ID, 'linux', cut).warn).toContain('mot par mot');
    expect(play(ID, 'linux', [...cut, 'rm -r classe', 'while read -r n; do mkdir -p "classe/$n"; done < eleves.txt']).index).toBe(2);
  });
  it('sees the list emptied by the wrong sign, and folders out of place', () => {
    expect(play(ID, 'linux', ['while read -r n; do echo "$n"; done > eleves.txt']).warn).toContain('`<` lit');
    expect(play(ID, 'linux', [HELLO, 'while read -r n; do mkdir "$n"; done < eleves.txt']).warn).toContain('pas dans `classe`');
  });
});

describe('mission-scripts', () => {
  const ID = 'mission-scripts';
  const LIST = 'for f in *.csv; do if [ ! -f "$f.bak" ]; then echo "$f"; fi; done';
  const COPY = 'for f in *.csv; do if [ ! -f "$f.bak" ]; then cp "$f" "$f.bak"; fi; done';
  const SCRIPT = `echo 'if [ -f "$1.bak" ]; then exit 0; else exit 1; fi' > controle.sh`;
  it.each(UNIX)('accepts ||, cp -n and codes asked on their own line [%s]', (env) => {
    expect(play(ID, env, [
      'for f in *.csv; do [ -f "$f.bak" ] || echo "$f"; done', 'for f in *.csv; do cp -n "$f" "$f.bak"; done', `echo '[ -f "$1.bak" ]' > controle.sh`,
      'bash controle.sh stock.csv', 'echo $?', 'bash controle.sh paie.csv', 'echo $?',
    ]).index).toBe(5);
  });
  it('accepts copies made one by one', () => {
    expect(play(ID, 'linux', [LIST, 'cp stock.csv stock.csv.bak', 'cp "achats mars.csv" "achats mars.csv.bak"']).index).toBe(2);
  });
  it('protects the old copy, and refuses the reverse list', () => {
    expect(play(ID, 'linux', [LIST, 'for f in *.csv; do cp "$f" "$f.bak"; done']).warn).toContain('ventes');
    expect(play(ID, 'linux', [LIST, 'for f in *.csv; do cp "$f" "$f.bak"; done']).index).toBe(1);
    expect(play(ID, 'linux', ['for f in *.csv; do if [ -f "$f.bak" ]; then echo "$f"; fi; done']).warn).toContain('inverse');
    expect(play(ID, 'linux', ['ls *.csv']).index).toBe(0);
  });
  it('refuses a control that always says yes, and a code that speaks of something else', () => {
    const yes = [LIST, COPY, `echo 'echo "$1.bak"; exit 0' > controle.sh`, 'bash controle.sh stock.csv; echo $?'];
    expect(play(ID, 'linux', yes).index).toBe(4);
    expect(play(ID, 'linux', [...yes, 'bash controle.sh paie.csv; echo $?']).index).toBe(4);
    expect(play(ID, 'linux', [LIST, COPY, SCRIPT, 'ls', 'echo $?']).index).toBe(3);
    expect(play(ID, 'linux', [LIST, COPY, SCRIPT, 'bash controle.sh stock.csv', 'echo 0']).index).toBe(3);
  });
});

/** Found by a review that typed other answers (23 December 2026). */
describe('right answers once refused, wrong ones once accepted', () => {
  const GUARD = `echo 'if [ ! -f "$1" ]; then echo STOP; exit 1; fi' > archiver.sh`;
  const PS_GUARD = `Set-Content archiver.ps1 'if (-not (Test-Path $args[0])) { "STOP"; exit 1 }'`;
  const PS_COPY = `Add-Content archiver.ps1 'Copy-Item $args[0] archives'`;

  it.each(UNIX)('the mission has no dead end when the copies come first [%s]', (env) => {
    expect(play('mission-scripts', env, ['for f in *.csv; do if [ ! -f "$f.bak" ]; then cp "$f" "$f.bak"; fi; done', 'ls']).index).toBe(2);
  });
  it('the same in PowerShell', () => {
    expect(play('mission-scripts', 'windows', ['foreach ($f in Get-ChildItem *.csv) { if (-not (Test-Path "$($f.Name).bak")) { Copy-Item $f.Name "$($f.Name).bak" } }', 'ls']).index).toBe(2);
  });
  it.each(['$LASTEXITCODE', 'echo $LASTEXITCODE', 'Write-Host $LASTEXITCODE', '"$LASTEXITCODE"', '"Code : $LASTEXITCODE"'])('reads the exit code in PowerShell: %s', (ask) => {
    const end = play('arguments', 'windows', [PS_GUARD, PS_COPY, '.\\archiver.ps1 contrat.txt', '.\\archiver.ps1 fantome.txt', ask]);
    expect(end.shown.join('')).toMatch(/1$/);
    expect(end.index).toBe(5);
  });
  it.each(UNIX)('accepts a named variable, "$@", and a labelled code [%s]', (env) => {
    const named = ['echo \'fichier="$1"\' > archiver.sh', GUARD.replace('$1', '$fichier').replace('>', '>>'), 'echo \'cp "$fichier" archives/\' >> archiver.sh'];
    const all = [GUARD, 'echo \'cp "$@" archives/\' >> archiver.sh'];
    for (const script of [named, all]) {
      expect(play('arguments', env, [...script, 'bash archiver.sh contrat.txt', 'bash archiver.sh fantome.txt', 'echo "code : $?"']).index).toBe(5);
    }
  });
  it('refuses a guard that only looks for an empty name', () => {
    const empty = play('arguments', 'linux', [`echo 'if [ -z "$1" ]; then echo "STOP"; exit 1; fi' > archiver.sh`]);
    expect(empty.index).toBe(0);
    expect(empty.warn).toContain('si le fichier existe');
  });
  it.each(UNIX)('names the missing spaces, and the test for a folder [%s]', (env) => {
    const script = (test: string) => `echo 'if ${test}; then echo OK; else echo ABSENT; fi' > verifier.sh`;
    for (const bad of ['[-f sauvegarde.zip ]', '[ -f sauvegarde.zip]', '[[-f sauvegarde.zip ]]']) {
      const tried = play('conditions', env, [script(bad)]);
      expect(tried.index, bad).toBe(0);
      expect(tried.warn, bad).toContain('espace');
    }
    expect(play('conditions', env, [script('[ -d sauvegarde.zip ]')]).warn).toContain('dossier');
    expect(play('conditions', env, [script('[[ -f "sauvegarde.zip" ]]')]).index).toBe(2);
    // Brackets inside a text are not a question.
    expect(play('conditions', env, [`echo 'if [ -f sauvegarde.zip ]; then echo OK; else echo "ABSENT [!]"; fi' > verifier.sh`]).index).toBe(2);
    expect(play('arguments', env, [`echo 'if [ ! -f "$1" ]; then echo "STOP [$1]"; exit 1; fi' > archiver.sh`]).index).toBe(1);
  });
  it('explains the whole path in PowerShell, and the missing word', () => {
    expect(play('boucles', 'windows', ['foreach ($f in Get-ChildItem *.conf) { "Backup $f" }']).warn).toContain('chemin entier');
    expect(play('boucles', 'linux', ['for f in *.conf; do echo "$f"; done']).warn).toContain('Backup');
  });
  it('creates folders from a bare word that holds $_ (pwsh 7.7)', () => {
    expect(play('boucles', 'windows', ['foreach ($f in Get-ChildItem *.conf) { "Backup $($f.Name)" }', 'Get-ChildItem *.conf | ForEach-Object { Copy-Item $_.Name "$($_.Name).bak" }', '1..4 | % { md semaine-$_ }']).index).toBe(3);
  });
});

/** Expected values: pwsh 7.7.1 and zsh 5.9. */
describe('what the lessons lean on in the terminal', () => {
  const run = (env: EnvId, cmds: string[]) => {
    let state = createInitialState(env);
    if (env === 'windows') state = { ...state, executionPolicy: 'RemoteSigned' };
    let shown: string[] = [];
    for (const c of cmds) { const r = processCommand(state, c, env); state = r.newState; shown = r.lines.map((l) => l.text); }
    return shown;
  };
  it.each(['.\\s.ps1', '& .\\s.ps1', '&.\\s.ps1', 'pwsh s.ps1', 'pwsh -File .\\s.ps1'])('keeps the exit code of %s', (start) => {
    expect(run('windows', [`Set-Content s.ps1 'exit 3'`, start, '"a $LASTEXITCODE"'])).toEqual(['a 3']);
  });
  it('Test-Path: nothing is an error, an empty text is False', () => {
    const NULL = "Test-Path: Value cannot be null. (Parameter 'The provided Path argument was null or an empty collection.')";
    expect(run('windows', [`Set-Content g.ps1 'if (-not (Test-Path $args[0])) { "STOP"; exit 1 }'`, '.\\g.ps1'])).toEqual([NULL, 'STOP']);
    expect(run('windows', ['Test-Path ""'])).toEqual(['False']);
  });
  it('leaves the switches of a cmdlet alone', () => {
    expect(run('windows', ['Set-Content a.txt x', 'foreach ($x in "a.txt") { Remove-Item $x -Confirm:$false }', 'Test-Path a.txt'])).toEqual(['False']);
  });
  it('[-f x]: zsh sees a bad pattern', () => {
    expect(run('macos', ['[-f a.txt]'])).toEqual(['zsh: bad pattern: [-f']);
  });
});
