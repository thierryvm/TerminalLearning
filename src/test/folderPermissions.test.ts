/**
 * Rights on folders, `umask`, and the inheritance of Windows, then the lesson
 * droits-dossiers played with wrong answers. The expected lines were captured on
 * 26 December 2026: GNU bash 5.2 and coreutils 9.4 run by a regular account, and
 * `icacls` on Windows 11. The macOS lines come from the BSD sources, not a Mac.
 */
import { describe, expect, it } from 'vitest';
import { curriculum, type EnvId } from '@/app/data/curriculum';
import { progressExercise } from '@/app/data/exerciseSteps';
import { createInitialState, processCommand } from '@/app/data/terminalEngine';

const START = ['mkdir coffre', 'echo secret > coffre/a.txt'];
/** What the last command prints, after the others. */
function last(commands: string[], env: EnvId = 'linux'): string[] {
  let state = createInitialState(env);
  let lines: string[] = [];
  for (const command of commands) {
    const result = processCommand(state, command, env);
    state = result.newState;
    lines = result.lines.map((l) => l.text);
  }
  return lines;
}

describe('a folder without x', () => {
  it.each([
    ['ls coffre', ['a.txt']],
    ['ls -l coffre', ["ls: cannot access 'coffre/a.txt': Permission denied", 'total 0', '-????????? ? ? ? ?            ? a.txt']],
    ['ls coffre/a.txt', ["ls: cannot access 'coffre/a.txt': Permission denied"]],
    ['cat coffre/a.txt', ['cat: coffre/a.txt: Permission denied']],
    ['cd coffre', ['bash: cd: coffre: Permission denied']],
    ['touch coffre/b', ["touch: cannot touch 'coffre/b': Permission denied"]],
    ['rm coffre/a.txt', ["rm: cannot remove 'coffre/a.txt': Permission denied"]],
    ['rm -f coffre/a.txt', ["rm: cannot remove 'coffre/a.txt': Permission denied"]],
    ['rm coffre/rien', ["rm: cannot remove 'coffre/rien': Permission denied"]],
    ['cp coffre/a.txt z', ["cp: cannot stat 'coffre/a.txt': Permission denied"]],
    ['mv coffre/a.txt z', ["mv: cannot stat 'coffre/a.txt': Permission denied"]],
    ['chmod 644 coffre/a.txt', ["chmod: cannot access 'coffre/a.txt': Permission denied"]],
    ['echo x > coffre/a.txt', ['bash: coffre/a.txt: Permission denied']],
    ['grep secret coffre/a.txt', ['grep: coffre/a.txt: Permission denied']],
    ['grep -r secret coffre', ['grep: coffre/a.txt: Permission denied']],
    ['cat < coffre/a.txt', ['bash: coffre/a.txt: Permission denied']],
    ['bash coffre/a.txt', ['bash: coffre/a.txt: Permission denied']],
    ['./coffre/a.txt', ['bash: ./coffre/a.txt: Permission denied']],
    ['source coffre/a.txt', ['bash: coffre/a.txt: Permission denied']],
    ['test -f coffre/a.txt && echo oui || echo non', ['non']],
    ['du coffre', ["du: cannot access 'coffre/a.txt': Permission denied", '4\tcoffre']],
    ['cp -r coffre z', ["cp: cannot stat 'coffre/a.txt': Permission denied"]],
    ['ls -lR coffre', ['coffre:', "ls: cannot access 'coffre/a.txt': Permission denied", 'total 0', '-????????? ? ? ? ?            ? a.txt']],
  ])('%s', (command, expected) => {
    expect(last([...START, 'chmod 600 coffre', command])).toEqual(expected);
  });

  it('shuts the folders inside too', () => {
    const inside = ['mkdir -p club/sous', 'touch club/p.txt', 'chmod 600 club'];
    expect(last([...inside, 'cd club/sous'])).toEqual(['bash: cd: club/sous: Permission denied']);
    expect(last([...inside, 'rmdir club/sous'])).toEqual(["rmdir: failed to remove 'club/sous': Permission denied"]);
    expect(last([...inside, 'find club -name "*.txt"'])).toEqual(['club/p.txt', 'find: ‘club/sous’: Permission denied']);
    expect(last([...inside, 'tar -cf a.tar club'])).toEqual(expect.arrayContaining(['tar: club/p.txt: Cannot stat: Permission denied', 'tar: club/sous: Cannot stat: Permission denied']));
    expect(last([...inside, 'ls -lR club']).pop()).toBe("ls: cannot open directory 'club/sous': Permission denied");
  });

  it('is not confused with a file on the way', () => {
    for (const command of ['cat Documents/notes.txt/x', 'ls Documents/notes.txt/x', 'rm Documents/notes.txt/x', 'mkdir -p Documents/notes.txt/x']) {
      expect(last([command]).join('\n')).not.toMatch(/Permission denied/);
    }
  });

  it('changes nothing in the folder', () => {
    expect(last([...START, 'chmod 600 coffre', 'rm -f coffre/a.txt', 'echo x > coffre/a.txt', 'chmod 700 coffre', 'cat coffre/a.txt'])).toEqual(['secret']);
  });

  it('opens a file by its name when only r is missing', () => {
    expect(last([...START, 'chmod 300 coffre', 'ls coffre'])).toEqual(["ls: cannot open directory 'coffre': Permission denied"]);
    expect(last([...START, 'chmod 300 coffre', 'cat coffre/a.txt'])).toEqual(['secret']);
  });

  it('uses the words of macOS', () => {
    expect(last([...START, 'chmod 600 coffre', 'rm coffre/a.txt'], 'macos')).toEqual(['rm: coffre/a.txt: Permission denied']);
    expect(last([...START, 'chmod 600 coffre', 'touch coffre/b'], 'macos')).toEqual(['touch: coffre/b: Permission denied']);
  });
});

describe('a folder without w', () => {
  it('keeps its files, but lets them be written', () => {
    expect(last([...START, 'chmod 500 coffre', 'rm coffre/a.txt'])).toEqual(["rm: cannot remove 'coffre/a.txt': Permission denied"]);
    expect(last([...START, 'chmod 500 coffre', 'echo x > coffre/a.txt', 'cat coffre/a.txt'])).toEqual(['x']);
  });
});

describe('chmod -R', () => {
  it('closes the folder first, then fails on what it holds', () => {
    expect(last([...START, 'chmod -R 644 coffre'])).toEqual(["chmod: cannot access 'coffre/a.txt': Permission denied"]);
    expect(last([...START, 'chmod -R 311 coffre'])).toEqual(["chmod: cannot read directory 'coffre': Permission denied"]);
  });
  it('X repairs folders and leaves files alone', () => {
    const after = last([...START, 'chmod -R 644 coffre', 'chmod -R u=rwX,go=rX coffre', 'ls -l coffre']);
    expect(after[1]).toMatch(/^-rw-r--r--/);
  });
});

describe('rm -r', () => {
  const FULL = ['mkdir -p club/sous', 'echo a > club/planning.txt', 'echo c > club/sous/c.txt'];
  const no = (...paths: string[]) => paths.map((p) => `rm: cannot remove '${p}': Permission denied`);
  it.each([
    ['chmod 644 club', 'rm -rf club', no('club/sous', 'club/planning.txt'), ['planning.txt', 'sous', 'sous/c.txt']],
    ['chmod 000 club', 'rm -r club', no('club'), ['planning.txt', 'sous', 'sous/c.txt']],
    ['chmod 300 club', 'rm -r club', no('club'), ['planning.txt', 'sous', 'sous/c.txt']],
    // The folder below is emptied, then cannot be taken out of its parent.
    ['chmod 555 club', 'rm -r club', no('club/sous', 'club/planning.txt'), ['planning.txt', 'sous']],
    ['chmod 555 club/sous', 'rm -rfv club', [...no('club/sous/c.txt'), "removed 'club/planning.txt'"], ['sous', 'sous/c.txt']],
  ])('%s, then %s: keeps what it may not remove', (close, command, printed, kept) => {
    expect(last([...FULL, close, command]).sort()).toEqual([...printed].sort());
    expect(last([...FULL, close, command, 'chmod 755 club club/sous', 'find club -mindepth 1']).sort()).toEqual(kept.map((k) => `club/${k}`).sort());
    expect(last([...FULL, close, command, 'echo $?'])).toEqual(['1']);
  });
  it('removes an empty folder whatever its rights, and all of it for root', () => {
    expect(last(['mkdir v', 'chmod 000 v', 'rm -r v', 'ls -d v'])).toEqual(["ls: cannot access 'v': No such file or directory"]);
    expect(last([...FULL, 'chmod 000 club', 'sudo rm -rf club', 'ls -d club'])).toEqual(["ls: cannot access 'club': No such file or directory"]);
  });
  it('does not say it removed something when it removed nothing', () => {
    expect(last([...FULL, 'chmod 000 club', 'rm -ri club'])).toEqual(no('club'));
  });
  it('says what it removes, the folder last', () => {
    expect(last(['mkdir w', 'echo a > w/a', 'rm -rv w'])).toEqual(["removed 'w/a'", "removed directory 'w'"]);
  });
});

describe('umask', () => {
  it.each<[EnvId, string[], string[]]>([
    ['linux', ['umask'], ['0022']],
    ['macos', ['umask'], ['022']],
    ['linux', ['umask -S'], ['u=rwx,g=rx,o=rx']],
    ['linux', ['umask -S 027'], ['u=rwx,g=rx,o=']],
    ['linux', ['umask u=rwx,go=', 'umask'], ['0077']],
    ['linux', ['umask -p'], ['umask 0022']],
    ['linux', ['umask -p -S'], ['umask -S u=rwx,g=rx,o=rx']],
    ['linux', ['umask -pS'], ['umask -S u=rwx,g=rx,o=rx']],
    ['linux', ['umask -- 027', 'umask'], ['0027']],
    ['linux', ['umask -rw'], ['bash: umask: -r: invalid option', 'umask: usage: umask [-p] [-S] [mode]']],
    ['linux', ['umask -r'], ['bash: umask: -r: invalid option', 'umask: usage: umask [-p] [-S] [mode]']],
    ['linux', ['umask 0800'], ['bash: umask: 0800: octal number out of range']],
  ])('[%s] %j', (env, commands, expected) => expect(last(commands, env)).toEqual(expected));

  it('is taken away from new files and folders, not from old ones', () => {
    expect(last([...START, 'umask 027', 'mkdir neuf', 'ls -ld neuf coffre']).map((l) => l.slice(0, 10))).toEqual(['drwxr-xr-x', 'drwxr-x---']);
    expect(last([...START, 'umask 027', 'touch p', 'ls -l p'])[0]).toMatch(/^-rw-r-----/);
    expect(last(['umask 077', 'echo x > p', 'ls -l p'])[0]).toMatch(/^-rw-------/);
  });
  it('is a word of the shell: no program carries its name', () => {
    expect(last(['which umask'])).toEqual([]);
    expect(last(['command -v umask'])).toEqual(['umask']);
  });

  it('is not a PowerShell command', () => expect(last(['umask'], 'windows').join('\n')).toMatch(/absente de PowerShell/));
});

describe('icacls: what a folder gives', () => {
  const guests = (commands: string[], target: string) =>
    last([...commands, `icacls ${target}`], 'windows').find((l) => l.includes('Guests'))?.trim().replace(/^\S*\\\S* (?=BUILTIN)/, '');
  it('(OI)(CI) goes down to files and folders, marked (I)', () => {
    expect(guests(['icacls projets /grant "Guests:(OI)(CI)(RX)"'], 'projets\\script.sh')).toBe('BUILTIN\\Guests:(I)(RX)');
    expect(guests(['icacls projets /grant "Guests:(OI)(CI)(RX)"', 'mkdir projets\\sous'], 'projets\\sous')).toBe('BUILTIN\\Guests:(I)(OI)(CI)(RX)');
  });
  it('without a mark, the right stays on the folder', () =>
    expect(guests(['icacls projets /grant "Guests:(RX)"'], 'projets\\script.sh')).toBeUndefined());
  const rights = (...options: string[]) =>
    last([...options.map((o) => `icacls projets\\script.sh ${o}`), 'icacls projets\\script.sh'], 'windows').map((l) => /BUILTIN\\Guests:(\S+)/.exec(l)?.[1]).filter(Boolean);
  it.each([
    [['/grant "Guests:(M)"', '/grant "Guests:(RX)"'], ['(M)']],
    [['/grant "Guests:(M)"', '/grant:r "Guests:(R)"'], ['(R)']],
    [['/grant "Guests:(R)"', '/grant "Guests:(W)"'], ['(R,W)']],
    [['/grant "Guests:(R,W)"', '/deny "Guests:(W)"'], ['(DENY)(W)', '(R)']],
    [['/grant "Guests:(M)"', '/deny "Guests:(W)"'], ['(DENY)(W)', '(RX,D)']],
    [['/grant "Guests:(R)"', '/deny "Guests:(W)"', '/remove "Guests"'], []],
  ])('%j', (options, expected) => expect(rights(...options)).toEqual(expected));
  it('Users is a group like the others', () => {
    const users = (...options: string[]) => last([...options.map((o) => `icacls projets ${o}`), 'icacls projets'], 'windows').map((l) => /BUILTIN\\Users:(\S+)/.exec(l)?.[1]).filter(Boolean);
    expect(users('/grant "Users:(M)"')).toEqual(['(M)']);
    expect(users('/grant "Users:(M)"', '/grant:r "Users:(OI)(CI)(RX)"')).toEqual(['(OI)(CI)(RX)']);
    expect(users('/grant "Users:(M)"', '/deny "Users:(W)"')).toEqual(['(DENY)(W)', '(RX,D)']);
  });
  it('a copy receives the rights of its new folder, a moved folder keeps its own', () => {
    const made = ['icacls projets /inheritance:r /grant "Guests:(OI)(CI)(M)"'];
    expect(last([...made, 'Copy-Item projets p2 -Recurse', 'icacls p2'], 'windows').join('\n')).not.toMatch(/Guests/);
    expect(last([...made, 'Move-Item projets p2', 'icacls p2'], 'windows').join('\n')).toMatch(/Guests/);
  });
  it('a refusal goes down too, before the grants', () =>
    expect(last(['icacls projets /grant "Guests:(OI)(CI)(M)"', 'icacls projets /deny "Guests:(OI)(CI)(W)"', 'icacls projets\\script.sh'], 'windows').slice(0, 2).map((l) => l.trim().split(' ').pop()))
      .toEqual(['BUILTIN\\Guests:(I)(DENY)(W)', 'BUILTIN\\Guests:(I)(RX,D)']));
  it('a profile is closed to the other accounts', () =>
    expect(last(['icacls Documents\\notes.txt'], 'windows').slice(0, -2).map((l) => l.trim().replace('Documents\\notes.txt ', '')))
      .toEqual(['NT AUTHORITY\\SYSTEM:(I)(F)', 'BUILTIN\\Administrators:(I)(F)', 'TERMINAL-LAB\\user:(I)(F)']));
  it('without quotes, PowerShell runs the parentheses', () =>
    expect(last(['icacls projets /grant Users:(OI)(CI)(RX)'], 'windows')[0]).toMatch(/^OI: The term 'OI' is not recognized/));
  it('takeown wants /f', () => {
    expect(last(['takeown Documents\\notes.txt'], 'windows')[0]).toMatch(/^ERROR: Invalid argument/);
    expect(last(['takeown /f Documents\\notes.txt'], 'windows')[0]).toMatch(/^SUCCESS/);
  });
  it('a file created later gets it too', () =>
    expect(guests(['icacls projets /grant "Guests:(OI)(CI)(RX)"', 'Set-Content projets\\neuf.txt "a"'], 'projets\\neuf.txt')).toBe('BUILTIN\\Guests:(I)(RX)'));
});

describe('the lesson on folders', () => {
  const exercise = curriculum.find((m) => m.id === 'permissions')!.lessons.find((l) => l.id === 'droits-dossiers')!.exercise!;
  function play(env: EnvId, commands: string[]) {
    let state = exercise.setup!.apply(createInitialState(env), env);
    let step = 0;
    let said = '';
    for (const command of commands) {
      const { lines, newState } = processCommand(state, command, env);
      const progress = progressExercise(exercise, step, { command, env, lines, state: newState, prevState: state });
      state = newState;
      step = progress.index;
      said = progress.messages.map((m) => m.text).join('\n');
    }
    return { step, said };
  }
  const LOOK = 'ls -ld club';
  const SEE = 'icacls club';
  it.each<[EnvId, string[], number, RegExp?]>([
    // Other right answers.
    ['linux', ['ls -ld club/', 'chmod u=rwx,g=rx,o= club', 'cat club/planning.txt'], 3],
    ['macos', [LOOK, 'chmod 0750 club', 'cat club/planning.txt'], 3],
    ['linux', ['ls -l', 'chmod 750 club', 'cd club && cat planning.txt'], 3],
    ['windows', [SEE, 'icacls club /grant "BUILTIN\\Users:(CI)(OI)RX"', 'icacls club\\planning.txt'], 3],
    // Wrong answers, each with its own word of help.
    ['linux', ['ls -l club'], 0, /la porte est fermée/],
    ['linux', ['cat club/planning.txt'], 0, /la porte est fermée/],
    ['linux', [LOOK, 'chmod 644 club/planning.txt'], 1],
    ['linux', [LOOK, 'chmod 777 club'], 1, /Le groupe peut maintenant créer et effacer/],
    ['linux', [LOOK, 'chmod 755 club'], 1, /troisième chiffre/],
    ['linux', [LOOK, 'chmod 740 club'], 1, /voir la liste \(4\) et entrer \(1\)/],
    ['linux', [LOOK, 'chmod 650 club'], 1, /pas tous les droits sur votre propre dossier/],
    ['linux', [LOOK, 'chmod 750 club', 'rm -r club'], 2, /Réinitialiser/],
    ['windows', [SEE, 'icacls club /grant "Users:(RX)"'], 1, /s'arrête au dossier/],
    ['windows', [SEE, 'icacls club /grant "Users:(OI)(CI)(M)"'], 1, /C'est trop/],
    ['windows', [SEE, 'icacls club /grant "Users:(OI)(CI)(M)"', 'icacls club /grant "Users:(OI)(CI)(RX)"'], 1, /retirez d'abord/],
    ['windows', [SEE, 'icacls club /grant "Users:(OI)(CI)(M)"', 'icacls club /remove "Users"', 'icacls club /grant "Users:(OI)(CI)(RX)"'], 2],
    ['windows', [SEE, 'icacls club /grant "Users:(OI)(CI)(RX)"', 'icacls club\\planning.txt /inheritance:r', 'icacls club\\planning.txt'], 2, /héritage est coupé/],
    ['windows', [SEE, 'icacls club /grant Users:(OI)(CI)(RX)'], 1, /Sans guillemets/],
    ['linux', [LOOK, 'chmod 750 clubs'], 1, /vérifiez le nom du dossier/],
    ['windows', [SEE, 'icacls club\\planning.txt /grant "Users:(RX)"'], 1],
  ])('[%s] %j', (env, commands, step, says) => {
    const got = play(env, commands);
    expect(got.step, got.said).toBe(step);
    if (says) expect(got.said).toMatch(says);
  });
});
