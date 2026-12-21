/**
 * The instruction gives a goal: every honest way of reaching it completes the
 * exercise, and what only looks like it does not (exerciseResults.ts).
 */
import { describe, it, expect } from 'vitest';
import { getLessonById, type EnvId } from '../app/data/curriculum';
import { replayExercise } from '../lib/verify/replayExercise';

const passes = (key: string, env: EnvId, commands: string[]): boolean => {
  const [moduleId, lessonId] = key.split('/');
  return replayExercise(getLessonById(moduleId, lessonId)!.exercise!, env, commands).ok;
};

describe('one-command exercises: other ways of reaching the result', () => {
  it.each<[string, EnvId, string[]]>([
    ['navigation/cd', 'linux', ['cd projets', 'cd ../documents']],
    ['fichiers/mkdir', 'linux', ['mkdir -v test']],
    ['fichiers/touch', 'linux', ['echo "" > memo.txt']],
    ['navigation/ls-la', 'linux', ['ls -la ~']],
    ['navigation/command-anatomy', 'windows', ['Get-ChildItem -?']],
    ['fichiers/find', 'windows', ['Get-ChildItem -Recurse -Filter *.md', 'Get-ChildItem -Recurse -Directory', 'Get-ChildItem -Recurse -Filter .env']],
    ['lecture/cat', 'linux', ['cd documents', 'cat -n notes.txt']],
    ['lecture/wc', 'windows', ['Get-Content documents/rapport.md | Measure-Object']],
    ['variables/env-vars', 'linux', ['GREETING=Hello', 'export GREETING']],
    ['variables/env-vars', 'linux', ['export GREETING=Hello && echo $GREETING']],
    ['variables/path-variable', 'linux', ['echo "$PATH"']],
    ['variables/path-variable', 'linux', ['echo ${PATH}']],
    ['variables/path-variable', 'macos', ['printenv PATH']],
    ['variables/path-variable', 'windows', ['Write-Output $env:PATH']],
    ['variables/path-variable', 'windows', ['echo "$env:PATH"']],
    ['fichiers/cp', 'linux', ['cd documents', 'cp notes.txt notes-copy.txt']],
    ['fichiers/cp', 'windows', ['cd documents', 'Copy-Item notes.txt notes-copy.txt']],
    ['fichiers/cp', 'linux', ['cat documents/notes.txt > documents/notes-copy.txt']],
    ['fichiers/mv', 'linux', ['cd documents', 'mv rapport.md rapport-final.md']],
    ['fichiers/mv', 'windows', ['cd documents', 'Move-Item rapport.md rapport-final.md']],
    ['fichiers/rm', 'linux', ['cd documents', 'rm notes.txt']],
    ['lecture/cat', 'linux', ['cd documents', 'cat notes.txt']],
    ['lecture/cat', 'windows', ['cd documents', 'Get-Content notes.txt']],
    ['lecture/head-tail', 'linux', ['cat documents/rapport.md | head -n 3']],
    ['lecture/head-tail', 'windows', ['cd documents', 'Get-Content rapport.md -TotalCount 3']],
    ['lecture/grep', 'linux', ['cat documents/notes.txt | grep important']],
    ['lecture/grep', 'linux', ['grep -n important documents/notes.txt']],
    ['lecture/grep', 'windows', ['cd documents', 'Select-String important notes.txt']],
    ['lecture/wc', 'linux', ['cat documents/rapport.md | wc -l']],
    ['lecture/wc', 'windows', ['Get-Content documents/rapport.md | Measure-Object -Line']],
    ['variables/shell-config', 'linux', ['cat .bashrc']],
    ['variables/shell-config', 'macos', ['cat .zshrc']],
    ['variables/dotenv', 'linux', ['cd projets', 'cat ./.env']],
    ['variables/shell-history', 'windows', [
      'Get-Content (Get-PSReadLineOption).HistorySavePath', 'Remove-Item (Get-PSReadLineOption).HistorySavePath', 'Get-History',
    ]],
  ])('%s [%s] %j passes', (key, env, commands) => {
    expect(passes(key, env, commands)).toBe(true);
  });

  it.each<[string, EnvId, string[]]>([
    ['navigation/cd', 'linux', ['cd projets']],
    ['fichiers/cp', 'linux', ['touch documents/notes-copy.txt']],
    ['fichiers/mv', 'linux', ['cp documents/rapport.md documents/rapport-final.md']],
    ['fichiers/rm', 'linux', ['rm -r documents']],
    ['lecture/cat', 'linux', ['cat documents/rapport.md']],
    ['lecture/cat', 'linux', ['cat documents/notes.txt documents/rapport.md']],
    ['lecture/head-tail', 'linux', ['cat documents/rapport.md']],
    ['lecture/head-tail', 'linux', ['head -n 2 documents/rapport.md']],
    ['lecture/grep', 'linux', ['cat documents/notes.txt']],
    ['lecture/wc', 'linux', ['wc documents/rapport.md']],
    ['lecture/wc', 'linux', ['wc -l documents/notes.txt']],
    ['variables/shell-config', 'macos', ['cat ~/.bashrc']],
    ['navigation/ls', 'linux', ['ls projets']],
    ['navigation/ls-la', 'windows', ['Get-ChildItem -Hidden']],
    ['navigation/command-anatomy', 'linux', ['man pwd']],
    ['fichiers/touch', 'linux', ['echo salut > memo.txt']],
    ['fichiers/touch', 'linux', ['cp documents/notes.txt memo.txt']],
    ['fichiers/rm', 'linux', ['mv documents/notes.txt .']],
    ['fichiers/rm', 'linux', ['rm documents/notes.txt projets/README.md']],
    ['lecture/grep', 'linux', ['grep -v important documents/notes.txt']],
    ['lecture/grep', 'linux', ['grep -c important documents/notes.txt']],
    ['lecture/wc', 'linux', ['echo "wc -l rapport.md 10"']],
    ['lecture/wc', 'windows', ['echo documents/rapport.md | Measure-Object']],
    ['lecture/wc', 'windows', ['Get-Content documents/rapport.md | Select-Object -First 1 | Measure-Object -Line']],
    ['variables/env-vars', 'linux', ['export VILLE=Namur']],
    ['variables/env-vars', 'linux', ['GREETING=Hello']],
    ['variables/env-vars', 'windows', ['$env:GREETING = "hello"']],
    ['variables/path-variable', 'linux', ['echo $path']],
    ['variables/path-variable', 'linux', ['echo PATH']],
  ])('%s [%s] %j does not', (key, env, commands) => {
    expect(passes(key, env, commands)).toBe(false);
  });
});

describe('Get-Content reads a list of files', () => {
  it('prints each file in turn, with or without a space after the comma', async () => {
    const { createInitialState, processCommand } = await import('../app/data/terminalEngine');
    const run = (cmd: string) => processCommand(createInitialState(), cmd, 'windows').lines.map((l) => l.text);
    const both = [...run('Get-Content documents\\notes.txt'), ...run('Get-Content projets\\README.md')];
    expect(run('Get-Content documents\\notes.txt, projets\\README.md')).toEqual(both);
    expect(run('Get-Content documents\\notes.txt,projets\\README.md')).toEqual(both);
  });
});
