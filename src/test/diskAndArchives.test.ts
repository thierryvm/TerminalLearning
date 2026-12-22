/**
 * Disk space and archives: the commands and their three lessons. Expected
 * values: GNU coreutils 9.4, GNU tar 1.35, bsdtar 3.7, Info-ZIP and PowerShell
 * 7.7, captured on 22 December 2026.
 */
import { describe, expect, it } from 'vitest';
import { getLessonById, type EnvId } from '@/app/data/curriculum';
import { homeFileContent, progressExercise } from '@/app/data/exerciseSteps';
import { createInitialState, processCommand } from '@/app/data/terminalEngine';
import { foldersToSend, fullDisk } from '@/app/data/diskSetup';
import { pack, unpack } from '@/app/data/commands/archivePack';

function run(env: EnvId, cmds: string[], state = createInitialState()) {
  let lines: string[] = [];
  let status = 0;
  for (const cmd of cmds) {
    const r = processCommand(state, cmd, env);
    state = r.newState;
    lines = r.lines.flatMap((l) => l.text.split('\n'));
    status = r.status ?? 0;
  }
  return { lines, state, status };
}
const disk = (env: EnvId) => fullDisk.apply(createInitialState(env), env);
const parcels = (env: EnvId) => foldersToSend.apply(createInitialState(env), env);

/** Plays a lesson: the step reached, and the advice after the last command. */
function play(lesson: string, env: EnvId, cmds: string[]) {
  const exercise = getLessonById('fichiers', lesson)!.exercise!;
  let state = exercise.setup?.apply(createInitialState(env), env) ?? createInitialState(env);
  let index = 0;
  let warn: string | undefined;
  for (const command of cmds) {
    const { lines, newState } = processCommand(state, command, env);
    const ctx = { command, env, lines, state: newState, prevState: state };
    state = newState;
    index = progressExercise(exercise, index, ctx).index;
    warn = exercise.steps?.[index]?.warn?.(ctx);
  }
  return { index, warn, done: index >= (exercise.steps?.length ?? 1) };
}

describe('du and df', () => {
  it('measures a folder and what it holds', () => {
    expect(run('linux', ['du -sh photos/*'], disk('linux')).lines).toEqual(['1.2G\tphotos/ete', '301M\tphotos/hiver']);
    expect(run('linux', ['du -sh nope'])).toMatchObject({ lines: ["du: cannot access 'nope': No such file or directory"], status: 1 });
  });

  it('gives the room back when the big file goes, not when it moves', () => {
    const free = (cmds: string[]) => run('linux', [...cmds, 'df -h .'], disk('linux')).lines[1].split(/\s+/)[4];
    expect(free([])).toBe('99%');
    expect(free(['mv Downloads/installateurs/jeu-demo.iso Documents'])).toBe('99%');
    expect(free(['rm Downloads/installateurs/jeu-demo.iso'])).toBe('59%');
  });

  it('adds up sizes in PowerShell', () => {
    expect(run('windows', ['(Get-ChildItem photos -Recurse | Measure-Object Length -Sum).Sum / 1MB'], disk('windows')).lines).toEqual(['1500']);
    expect(run('windows', ['Get-ChildItem photos -Recurse | Measure-Object -Property Length -Sum'], disk('windows')).lines).toEqual([
      '', 'Count             : 2', 'Average           : ', 'Sum               : 1572864000', 'Maximum           : ', 'Minimum           : ',
      'StandardDeviation : ', 'Property          : Length', '',
    ]);
  });
});

describe('tar, zip and unzip', () => {
  it('gives back the very same files', () => {
    const { state } = run('linux', ['tar -czf d.tar.gz Documents', 'mkdir copie', 'tar -xzf d.tar.gz -C copie']);
    expect(homeFileContent(state, 'copie', 'Documents', 'notes.txt')).toBe(homeFileContent(state, 'Documents', 'notes.txt'));
    expect(run('linux', ['zip -r d Documents', 'unzip d -d copie', 'cat copie/Documents/notes.txt']).lines).toEqual(run('linux', ['cat Documents/notes.txt']).lines);
  });

  it.each<[EnvId, string, string[], number]>([
    ['linux', 'tar -czf a.tgz', ['tar: Cowardly refusing to create an empty archive', "Try 'tar --help' or 'tar --usage' for more information."], 2],
    ['linux', 'tar -xzf none.tgz', ['tar (child): none.tgz: Cannot open: No such file or directory', 'tar (child): Error is not recoverable: exiting now', 'tar: Child returned status 2', 'tar: Error is not recoverable: exiting now'], 2],
    ['linux', 'tar -tf Documents/notes.txt', ['tar: This does not look like a tar archive', 'tar: Exiting with failure status due to previous errors'], 2],
    ['macos', 'tar -xzf none.tgz', ["tar: Error opening archive: Failed to open 'none.tgz'"], 1],
    ['linux', 'zip -r n.zip nope', ['\tzip warning: name not matched: nope', '', 'zip error: Nothing to do! (n.zip)'], 12],
    ['linux', 'unzip nope.zip', ['unzip:  cannot find or open nope.zip, nope.zip.zip or nope.zip.ZIP.'], 9],
    ['windows', 'Expand-Archive nope', ["Expand-Archive: The path 'nope' either does not exist or is not a valid file system path."], 1],
  ])('[%s] %s', (env, cmd, lines, status) => {
    expect(run(env, [cmd])).toMatchObject({ lines, status });
  });

  it('never overwrites with unzip or Compress-Archive unless asked', () => {
    const { lines, state } = run('linux', ['zip -r d Documents', 'echo neuf > Documents/notes.txt', 'unzip d']);
    expect(lines).toContain('replace Documents/notes.txt? [y]es, [n]o, [A]ll, [N]one, [r]ename: ');
    expect(homeFileContent(state, 'Documents', 'notes.txt')).toBe('neuf');
    expect(run('windows', ['Compress-Archive Documents d.zip', 'Compress-Archive Documents d.zip']).lines[0]).toContain('already exists');
  });

  it('cannot leave the target folder nor read what the account cannot', () => {
    const forged = (name: string) => pack('gz', [{ name, content: 'x', permissions: '-rw-r--r--', owner: 'root', group: 'root' }], true);
    for (const name of ['../evil', '/etc/evil', 'a/../../evil', '']) expect(unpack(forged(name))).toBeNull();
    expect(unpack('<<12 bytes>>zip:bm90IGpzb24=')).toBeNull();
    const { lines } = run('linux', ['sudo chmod 000 Documents/notes.txt', 'sudo chown root Documents/notes.txt', 'tar -czf d.tgz Documents', 'tar -tzf d.tgz']);
    expect(lines).toEqual(['Documents/', 'Documents/rapport.md']);
  });

  it('packs a very deep tree and stops at too many patterns', () => {
    let state = createInitialState();
    for (let i = 0; i < 25; i++) state = run('linux', [`mkdir -p ${Array(100).fill('d').join('/')}`, `cd ${Array(100).fill('d').join('/')}`], state).state;
    expect(run('linux', ['cd', 'tar -czf /tmp/deep.tgz d', 'zip -qr /tmp/deep.zip d', 'du -sh d'], state).status).toBe(0);
    expect(run('linux', ["tar -cf r.tar --exclude='*'{0..99}'*x' *"]).lines[0]).toContain('--exclude');
  });

  it('warns that a late --exclude has no effect', () => {
    const { lines, status } = run('linux', ["tar -czf h.tgz Documents --exclude='*.md'"]);
    expect(lines.slice(1)).toEqual(["tar: --exclude '*.md' has no effect", 'tar: Exiting with failure status due to previous errors']);
    expect(status).toBe(2);
  });

  it('keeps names such as constructor or __proto__ as plain files', () => {
    const { state } = run('linux', ['mkdir d', 'echo a > d/constructor', 'echo b > d/__proto__', 'tar -czf d.tgz d', 'rm -r d', 'tar -xzf d.tgz']);
    expect(run('linux', ['cat d/constructor'], state).lines).toEqual(['a']);
  });
});

describe('the exercises', () => {
  it.each<[string, EnvId, string[]]>([
    ['espace-disque', 'linux', ['df -h', 'cd Downloads', 'du -sh * | sort -h', 'rm installateurs/*.iso', 'df -h']],
    ['espace-disque', 'macos', ['df -h .', 'du -h Downloads', 'rm Downloads/installateurs/jeu-demo.iso', 'df -h .']],
    ['espace-disque', 'windows', ['Get-PSDrive', 'Get-ChildItem Downloads -Recurse', 'del Downloads\\installateurs\\jeu-demo.iso', 'Get-PSDrive C']],
    ['tar', 'linux', ['tar czvf documents.tar.gz Documents', 'tar tvf documents.tar.gz', 'mkdir restauration', 'cd restauration', 'tar xf ../documents.tar.gz']],
    ['tar', 'windows', ['tar -cvzf documents.tar.gz Documents', 'tar -tf documents.tar.gz', 'mkdir restauration', 'tar -xf documents.tar.gz -C restauration']],
    ['zip', 'linux', ['zip -r affiches affiches', 'unzip -l Downloads/voyage', 'mkdir voyage', 'cd voyage', 'unzip ../Downloads/voyage.zip']],
    ['zip', 'windows', ['Compress-Archive -Path affiches -DestinationPath affiches.zip', 'tar -tvf Downloads/voyage.zip', 'Expand-Archive Downloads/voyage.zip']],
    ['espace-disque', 'linux', ['df -h', 'ls -lh Downloads/installateurs', 'rm Downloads/installateurs/jeu-demo.iso', 'df -h']],
    ['tar', 'macos', ['tar -czf documents.tar.gz Documents', 'tar -tzf *.gz', 'mkdir restauration', 'tar -x -v -f documents.tar.gz -C restauration']],
    ['zip', 'macos', ['zip -r affiches.zip affiches', 'unzip -l Downloads/*.zip', 'unzip Downloads/voyage.zip -d voyage']],
  ])('%s [%s]: another right way passes', (lesson, env, cmds) => {
    expect(play(lesson, env, cmds)).toMatchObject({ done: true });
  });

  it.each<[string, EnvId, string[], number, string]>([
    ['espace-disque', 'linux', ['df -h .', 'du -sh Downloads'], 1, 'C\'est le total'],
    ['espace-disque', 'windows', ['Get-PSDrive C', '(Get-ChildItem Downloads/musique -Recurse | Measure-Object Length -Sum).Sum'], 1, 'pas le plus lourd'],
    ['espace-disque', 'linux', ['df -h .', 'du -sh Downloads/*', 'mv Downloads/installateurs/jeu-demo.iso .'], 2, 'toujours sur le disque'],
    ['espace-disque', 'linux', ['df -h .', 'du -sh Downloads/*', 'rm -r Downloads'], 2, 'Réinitialiser'],
    ['tar', 'linux', ['tar -cfz documents.tar.gz Documents'], 0, 's\'appelle maintenant `z`'],
    ['tar', 'linux', ['tar -cf documents.tar.gz Documents'], 0, 'pas compressée'],
    ['tar', 'linux', ['tar -czf documents.tar.gz Documents', 'tar -xzf documents.tar.gz'], 1, 'a ouvert l\'archive'],
    ['zip', 'linux', ['zip affiches.zip affiches'], 0, 'vide'],
    ['zip', 'windows', ['Compress-Archive affiches\\* affiches.zip'], 0, 'sans leur dossier'],
    ['zip', 'linux', ['zip -r affiches.zip affiches', 'unzip -l Downloads/voyage.zip', 'unzip Downloads/voyage.zip'], 2, 'répandus'],
    ['espace-disque', 'linux', ['df -h .', 'du -sh Downloads/musique'], 1, 'pas le plus lourd'],
    ['espace-disque', 'linux', ['df -h .', 'du -sh Downloads/*', 'zip -r x.zip Downloads', 'rm Downloads/installateurs/jeu-demo.iso'], 2, 'dans une archive'],
    ['tar', 'linux', ['tar -czf documents.tgz Documents'], 0, 'pas sous ce nom'],
    ['tar', 'linux', ['tar -czf documents.tar.gz Documents', 'tar -v -x -f documents.tar.gz'], 1, 'a ouvert l\'archive'],
    ['tar', 'linux', ['tar -czf documents.tar.gz Documents', 'rm documents.tar.gz'], 1, 'Recréez-la'],
    ['tar', 'linux', ['tar -czf documents.tar.gz Documents', 'rm -r Documents documents.tar.gz'], 1, 'Réinitialiser'],
    ['tar', 'linux', ['tar -czf documents.tar.gz Documents', 'tar -tzf documents.tar.gz', 'touch restauration'], 2, 'c\'est un fichier'],
    ['tar', 'linux', ['tar -czf documents.tar.gz Documents', 'tar -tzf documents.tar.gz', 'mkdir restaurations'], 2, 'exactement `restauration`'],
    ['tar', 'linux', ['tar -czf documents.tar.gz Documents', 'tar -tzf documents.tar.gz', 'mkdir restauration', 'tar -xzf documents.tar.gz -C restauration Documents/notes.txt'], 3, 'en partie'],
    ['zip', 'linux', ['tar -cf affiches.zip affiches'], 0, 'son propre format'],
    ['zip', 'windows', ['Compress-Archive photos affiches.zip'], 0, 'il y manque des images'],
    ['zip', 'linux', ['zip -r affiches.zip affiches', 'unzip -l Downloads/voyage.zip', 'unzip Downloads/voyage.zip -d photos'], 2, 'pas dans `voyage`'],
  ])('%s [%s] %j: explained, not accepted', (lesson, env, cmds, index, advice) => {
    const r = play(lesson, env, cmds);
    expect(r.index).toBe(index);
    expect(r.warn).toContain(advice);
  });

  it('does not take another command for the answer', () => {
    const upTo3 = ['tar -czf documents.tar.gz Documents', 'tar -tzf documents.tar.gz', 'mkdir restauration', 'cp -r Documents restauration'];
    for (const cmd of ['tar --help', 'tar -czf autre.tgz Documents']) expect(play('tar', 'linux', [...upTo3, cmd]).done).toBe(false);
    expect(play('espace-disque', 'linux', ['df -h .', 'ls -l Downloads']).index).toBe(1);
    // Listing in detail extracts nothing: no reproach.
    expect(play('zip', 'windows', ['Compress-Archive affiches affiches.zip', 'Expand-Archive Downloads/voyage.zip -WhatIf']).warn).toBeUndefined();
  });

  it('starts from the prepared folders', () => {
    expect(run('linux', ['unzip -l Downloads/voyage.zip'], parcels('linux')).lines.slice(-1)[0]).toMatch(/3 files$/);
  });
});
