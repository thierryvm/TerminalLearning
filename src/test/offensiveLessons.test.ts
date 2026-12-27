/**
 * Engine and exercises behind encoder-hacher-chiffrer and elevation-privileges.
 * Expected values: GNU coreutils 9.4, perl's shasum 6.04 and PowerShell 7.6,
 * captured on 21 December 2026; icacls follows Microsoft's documented output.
 */
import { describe, expect, it } from 'vitest';
import { curriculum, type EnvId, type Exercise } from '@/app/data/curriculum';
import { progressExercise } from '@/app/data/exerciseSteps';
import { createInitialState, processCommand, type TerminalState } from '@/app/data/terminalEngine';

function run(env: EnvId, cmds: string[], start: TerminalState = createInitialState()) {
  let state = start;
  let last = processCommand(state, 'pwd', env);
  for (const c of cmds) { last = processCommand(state, c, env); state = last.newState; }
  return { texts: last.lines.map((l) => l.text), types: last.lines.map((l) => l.type), status: last.status, state };
}

const exerciseOf = (id: string): Exercise => {
  const found = curriculum.find((m) => m.id === 'securite-offensive')?.lessons.find((l) => l.id === id)?.exercise;
  if (!found) throw new Error(id);
  return found;
};

/** Plays an exercise: the step reached after each command, and the last advice. */
function play(id: string, env: EnvId, cmds: string[]) {
  const exercise = exerciseOf(id);
  let state = exercise.setup ? exercise.setup.apply(createInitialState(env), env) : createInitialState(env);
  let index = 0;
  let warn: string | undefined;
  for (const command of cmds) {
    const { lines, newState } = processCommand(state, command, env);
    const ctx = { command, env, lines, state: newState, prevState: state };
    state = newState;
    index = progressExercise(exercise, index, ctx).index;
    warn = exercise.steps?.[index]?.warn?.(ctx);
  }
  return { index, warn };
}

const HELLO = '5891b5b522d5df086d0ff0b110fbd9d21bb4fc7163af34d08286a2e846f6be03';

describe('shasum -a 256', () => {
  it('prints the same line as sha256sum, for a file and a pipe', () => {
    expect(run('macos', ['echo hello > note.txt', 'shasum -a 256 note.txt']).texts).toEqual([`${HELLO}  note.txt`]);
    expect(run('macos', ['echo hello | shasum -a 256']).texts).toEqual([`${HELLO}  -`]);
  });
  it('never prints a made-up fingerprint for another algorithm', () => {
    expect(run('macos', ['echo hello > note.txt', 'shasum note.txt']).types).toEqual(['info']);
    expect(run('macos', ['shasum -a 999 x']).texts).toEqual(['shasum: Unrecognized algorithm', 'Type shasum -h for help']);
  });
  it('reports a missing file and a folder', () => {
    expect(run('macos', ['shasum -a 256 nope Documents'])).toMatchObject({
      texts: ['shasum: nope: No such file or directory', 'shasum: Documents: Is a directory'], status: 1,
    });
  });
});

describe('sha256sum -c, captured in coreutils 9.4', () => {
  const list = ['echo a > a.txt', 'echo b > b.txt', 'sha256sum a.txt b.txt > list', 'echo c > b.txt'];
  it('says which file still matches, and warns last', () => {
    expect(run('linux', [...list, 'sha256sum -c list'])).toMatchObject({
      texts: ['a.txt: OK', 'b.txt: FAILED', 'sha256sum: WARNING: 1 computed checksum did NOT match'], types: ['output', 'output', 'error'], status: 1,
    });
    expect(run('linux', [...list, 'sha256sum --check --quiet list']).texts).toEqual(['b.txt: FAILED', 'sha256sum: WARNING: 1 computed checksum did NOT match']);
    expect(run('macos', ['echo a > a.txt', 'shasum -a 256 a.txt > list', 'shasum -a 256 -c list'])).toMatchObject({ texts: ['a.txt: OK'], status: 0 });
  });
  it('counts the lines it cannot read and the missing files', () => {
    expect(run('linux', [...list, 'echo "deadbeef zz" >> list', 'rm a.txt', 'sha256sum -c list']).texts).toEqual([
      'sha256sum: a.txt: No such file or directory', 'a.txt: FAILED open or read', 'b.txt: FAILED',
      'sha256sum: WARNING: 1 line is improperly formatted', 'sha256sum: WARNING: 1 listed file could not be read', 'sha256sum: WARNING: 1 computed checksum did NOT match',
    ]);
    expect(run('linux', ['echo x > m', 'sha256sum -c m'])).toMatchObject({ texts: ['sha256sum: m: no properly formatted checksum lines found'], status: 1 });
    expect(run('linux', ['echo hi | sha256sum -c']).texts).toEqual(["sha256sum: 'standard input': no properly formatted checksum lines found"]);
  });
});

describe('PowerShell: Get-FileHash and base64', () => {
  it('prints the table, with the full path', () => {
    expect(run('windows', ['echo hello > note.txt', 'Get-FileHash note.txt']).texts).toEqual([
      '',
      'Algorithm       Hash                                                                   Path',
      '---------       ----                                                                   ----',
      `SHA256          ${HELLO.toUpperCase()}       C:\\Users\\user\\note.txt`,
      '',
      '',
    ]);
  });
  it('gives the fingerprint alone with .Hash', () => {
    expect(run('windows', ['echo hello > note.txt', '(Get-FileHash -Path note.txt -Algorithm SHA256).Hash']).texts).toEqual([HELLO.toUpperCase()]);
  });
  it('compares, lowers and lists several files', () => {
    const files = ['echo hello > a.txt', 'echo hello > b.txt'];
    expect(run('windows', [...files, `(Get-FileHash a.txt).Hash -eq "${HELLO}"`]).texts).toEqual(['True']);
    expect(run('windows', [...files, '(Get-FileHash a.txt).Hash -eq "abc"']).texts).toEqual(['False']);
    expect(run('windows', [...files, '(Get-FileHash a.txt).Hash.ToLower()']).texts).toEqual([HELLO]);
    expect(run('windows', [...files, 'Get-FileHash a.txt, b.txt']).texts.filter((t) => t.startsWith('SHA256'))).toHaveLength(2);
  });
  it('refuses a missing file, and an algorithm it does not know', () => {
    expect(run('windows', ['Get-FileHash nope.txt'])).toMatchObject({
      texts: ["Get-FileHash: Cannot find path 'C:\\Users\\user\\nope.txt' because it does not exist."], status: 1,
    });
    expect(run('windows', ['Get-FileHash nope.txt -Algorithm SHA3']).texts[0]).toContain('does not belong to the set "SHA1,SHA256,SHA384,SHA512,MD5"');
    expect(run('windows', ['Get-FileHash nope.txt -Algorithm MD5']).types).toEqual(['info']);
  });
  it('decodes and encodes base64 with .NET', () => {
    expect(run('windows', ['[Text.Encoding]::UTF8.GetString([Convert]::FromBase64String("U29sZWlsMjAyNg=="))']).texts).toEqual(['Soleil2026']);
    expect(run('windows', ["[System.Convert]::ToBase64String([System.Text.Encoding]::UTF8.GetBytes('Soleil2026'))"]).texts).toEqual(['U29sZWlsMjAyNg==']);
    expect(run('windows', ['[Convert]::FromBase64String("aGk=")']).texts).toEqual(['104', '105']);
    expect(run('windows', ['[Convert]::FromBase64String("abc")'])).toMatchObject({ types: ['error'], status: 1 });
    // .NET refuses padding in the middle, where GNU base64 goes on.
    expect(run('windows', ['[Convert]::FromBase64String("QQ==QQ==")']).types).toEqual(['error']);
  });
});

describe('icacls', () => {
  const start = exerciseOf('elevation-privileges').setup?.apply(createInitialState(), 'windows');
  const SCRIPT = 'C:\\ProgramData\\Backup\\backup.ps1';
  it('shows the right given to Users, and takes it away', () => {
    expect(run('windows', [`icacls ${SCRIPT}`], start).texts.slice(0, 2)).toEqual([
      `${SCRIPT} BUILTIN\\Users:(M)`,
      `${' '.repeat(SCRIPT.length)} NT AUTHORITY\\SYSTEM:(I)(F)`,
    ]);
    for (const who of ['Users', 'BUILTIN\\Users', '*S-1-5-32-545']) {
      const closed = run('windows', [`icacls ${SCRIPT} /remove:g ${who}`, `icacls ${SCRIPT}`], start).texts;
      expect(closed.join('\n')).not.toContain('(M)');
      expect(closed.join('\n')).toContain('BUILTIN\\Users:(I)(RX)');
    }
  });
  it('gives the right back, and never claims a change it does not make', () => {
    expect(run('windows', [`icacls ${SCRIPT} /remove Users`, `icacls ${SCRIPT} /grant "Users:(M)"`, `icacls ${SCRIPT}`], start).texts[0]).toContain('Users:(M)');
    expect(run('windows', [`icacls ${SCRIPT} /setintegritylevel high`], start).types).toEqual(['info']);
  });
  it('keeps the tree whole on the root and on inherited names', () => {
    expect(Object.keys(run('windows', ['icacls C:\\ /grant Users:M']).state.root.children)).not.toContain('undefined');
    for (const cmd of ['icacls constructor', 'Get-FileHash __proto__', 'Get-Content constructor']) {
      expect(run('windows', [cmd]).types[0], cmd).toBe('error');
    }
    expect(run('linux', ['cat constructor']).texts).toEqual(['cat: constructor: No such file or directory']);
  });
  it('agrees with Get-Acl', () => {
    expect(run('windows', [`Get-Acl ${SCRIPT}`], start).texts.join()).toContain('Users:(M)');
  });
  it('fails on a file that does not exist', () => {
    expect(run('windows', ['icacls nope.txt']).texts).toEqual([
      'nope.txt: The system cannot find the file specified.',
      'Successfully processed 0 files; Failed processing 1 files',
    ]);
  });
});

describe('encoder-hacher-chiffrer: out-of-order play', () => {
  const id = 'encoder-hacher-chiffrer';
  it('does not take the typed answer for a decoding', () => {
    expect(play(id, 'linux', ['cat audit/config.bak', 'echo Soleil2026']).index).toBe(1);
    expect(play(id, 'linux', ['cat audit/config.bak', 'echo U29sZWlsMjAyNg== | base64']).warn).toContain('Sans `-d`');
  });
  it('still ends when the program was deleted too early', () => {
    const cmds = ['rm audit/agent.sh', 'cat audit/config.bak', 'echo U29sZWlsMjAyNg== | base64 -d', 'cat audit/agent.sh.sha256', 'ls audit'];
    expect(play(id, 'linux', [...cmds, 'ls audit']).index).toBe(5);
  });
  it('does not take a new name for a deletion', () => {
    const seen = ['cat audit/config.bak', 'echo U29sZWlsMjAyNg== | base64 -d', 'cat audit/agent.sh.sha256', 'sha256sum audit/agent.sh'];
    expect(play(id, 'linux', [...seen, 'mv audit/agent.sh audit/ok.sh'])).toMatchObject({ index: 4, warn: expect.stringContaining('sous ce nom') });
    expect(play(id, 'linux', [...seen, 'mv audit/agent.sh audit/ok.sh', 'rm audit/ok.sh']).index).toBe(5);
    expect(play(id, 'linux', [...seen.slice(0, 3), 'rm -r audit']).warn).toContain('Réinitialiser');
    expect(play(id, 'linux', [...seen.slice(0, 2), 'sha256sum audit/agent.sh > audit/agent.sh.sha256']).warn).toContain('remplacé');
    expect(play(id, 'linux', ['echo DB_PASS=U29s']).index).toBe(0);
  });
  it('says what to do when the evidence is gone', () => {
    expect(play(id, 'linux', ['rm -r audit']).warn).toContain('Réinitialiser');
    expect(play(id, 'linux', ['cat audit/config.bak', 'echo U29sZWlsMjAyNg== | base64 -d', 'cat audit/agent.sh.sha256', 'sha256sum audit/agent.sh.sha256']).warn).toContain('empreinte de l\'empreinte');
  });
});

describe('elevation-privileges: out-of-order play', () => {
  const id = 'elevation-privileges';
  const S = '/usr/local/bin/backup.sh';
  it('does not close the flaw without sudo, nor with a mode that stops the backup', () => {
    const seen = ['cat /etc/crontab', `ls -l ${S}`];
    expect(play(id, 'linux', [...seen, `chmod 755 ${S}`])).toMatchObject({ index: 2, warn: expect.stringContaining('sudo') });
    expect(play(id, 'linux', [...seen, `sudo chmod 666 ${S}`])).toMatchObject({ index: 2, warn: expect.stringContaining('écrire') });
    expect(play(id, 'linux', [...seen, `sudo chmod 644 ${S}`])).toMatchObject({ index: 2, warn: expect.stringContaining('exécutable') });
    expect(play(id, 'linux', [...seen, `sudo chmod go-w ${S}`, `ls -l ${S}`]).index).toBe(4);
  });
  it('counts the group as well, and refuses the SUID bit', () => {
    const seen = ['cat /etc/crontab', `ls -l ${S}`];
    expect(play(id, 'macos', ['cat /Library/LaunchDaemons/example.boulangerie.backup.plist', `ls -l ${S}`, `sudo chmod 775 ${S}`])).toMatchObject({ index: 2, warn: expect.stringContaining('écrire') });
    expect(play(id, 'linux', [...seen, `sudo chmod 4755 ${S}`])).toMatchObject({ index: 2, warn: expect.stringContaining('SUID') });
  });
  it('does not count a typed answer, and says when the task is gone', () => {
    expect(play(id, 'windows', ['echo S-1-5-18']).index).toBe(0);
    expect(play(id, 'linux', ['sudo rm /etc/crontab']).warn).toContain('Réinitialiser');
  });
  it('stops the learner who writes in the script', () => {
    expect(play(id, 'linux', ['cat /etc/crontab', `echo id >> ${S}`])).toMatchObject({ index: 1, warn: expect.stringContaining('incident') });
  });
  it('gives the script back to root', () => {
    expect(play(id, 'linux', ['cat /etc/crontab', `sudo chown user ${S}`]).warn).toContain('sudo chown root');
  });
  it('ends when the flaw was closed first', () => {
    expect(play(id, 'linux', [`sudo chmod 755 ${S}`, 'cat /etc/crontab', `ls -l ${S}`, `ls -l ${S}`, `ls -l ${S}`]).index).toBe(4);
  });
  it('points from crontab -l to the system tasks', () => {
    expect(play(id, 'linux', ['crontab -l']).warn).toContain('/etc/crontab');
    expect(play(id, 'macos', ['crontab -l']).warn).toContain('/Library/LaunchDaemons');
  });
});
