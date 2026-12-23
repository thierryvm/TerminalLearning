import { describe, expect, it } from 'vitest';
import { createInitialState, processCommand, type TerminalEnv, type TerminalState } from '../app/data/terminalEngine';
import { localizeTerminalLine } from '../app/i18n/terminal';

/**
 * Shell behaviour the simulator used to get wrong WITHOUT SAYING SO: `$?`,
 * `$(…)`, an ignored `grep` option… Every expected value was printed by a real
 * shell on 21 December 2026: GNU bash 5.2 with coreutils 9.4 and grep 3.11
 * (Ubuntu 24.04), and zsh 5.9 in an interactive session for the macOS terminal.
 */

function session(env: TerminalEnv = 'linux') {
  let state: TerminalState = createInitialState();
  return (line: string): string[] => {
    const r = processCommand(state, line, env);
    state = r.newState;
    return r.lines.map((l) => l.text);
  };
}
const bash = (line: string) => session()(line);
const zsh = (line: string) => session('macos')(line);
const table = (run: (line: string) => string[], cases: [string, string[]][]) => it.each(cases)('%s', (line, expected) => expect(run(line)).toEqual(expected));

const NOTES = 'Documents/notes.txt';

describe('exit status', () => {
  table(bash, [
    ['false; echo $?', ['1']],
    ['true && echo ok || echo ko', ['ok']],
    ['ls nope 2>/dev/null; echo $?', ['2']],
    ['nope 2>/dev/null; echo $?', ['127']],
    ['> f; echo $?', ['0']],
    ['D=$(false); echo $?', ['1']],
  ]);
  it('survives from one line to the next', () => {
    const run = session();
    run('ls nope');
    expect(run('echo $?')).toEqual(['2']);
    expect(run('echo $?')).toEqual(['0']);
  });
});

describe('variables', () => {
  table(bash, [
    ['X=5; echo $X', ['5']],
    ['X=5 echo "$X-"', ['-']],
    ['X="a   b"; echo $X "$X" \'$X\' ${X}c', ['a b a   b $X a bc']],
    ['A=1 B=2; echo $A$B', ['12']],
    ['N=3; N+=4; echo $N', ['34']],
    ['X=5; env | grep ^X', []],
    ['X=5; unset X; echo "[$X]"', ['[]']],
    ['echo ${#HOME} ${NOPE:-defaut} ${HOME:+oui} ${NOPE:+non}', ['10 defaut oui']],
    ["X=5; echo 'echo [$X]' > a.sh; bash a.sh", ['[]']],
    ["X=5; export X; echo 'echo [$X]' > a.sh; bash a.sh", ['[5]']],
  ]);
  it('says that ${VAR/old/new} is missing instead of printing it', () => {
    expect(bash('echo ${HOME/user/x}')[0]).toContain("n'est pas simulée");
  });
  it('X=5 cmd leaves no variable behind', () => {
    const run = session();
    run('X=5 env');
    expect(run('echo "[$X]"')).toEqual(['[]']);
    expect(run('PATH=/tmp true; echo $PATH')[0]).toContain('/usr/bin');
  });
});

describe('$(…), $((…)) and braces', () => {
  table(bash, [
    ['echo "Il y a $(ls Documents | wc -l) fichiers"', ['Il y a 2 fichiers']],
    ['echo `pwd`', ['/home/user']],
    ['echo $(echo "a   b") "$(echo "a   b")"', ['a b a   b']],
    ['echo "$(head -n 2 Documents/notes.txt)"', ['Mes notes importantes', 'Tâches du jour:']],
    ['echo $(echo $(echo deep))', ['deep']],
    ['D=$(ls nope); echo $?', ["ls: cannot access 'nope': No such file or directory", '2']],
    ['echo $((1+2*3)) $((7/2)) $((7%3)) $((2**10)) $((1<2)) $(( (1+2)*3 )) $((-7/2))', ['7 3 1 1024 1 9 -3']],
    ['N=4; echo $((N*2)) $(($N+1))', ['8 5']],
    ['echo $((1/0)); echo apres', ['bash: 1/0: division by 0 (error token is "0")']],
    ['echo a{1..3}b {3..1} {01..03} {a..c} {1..10..3}', ['a1b a2b a3b 3 2 1 01 02 03 a b c 1 4 7 10']],
    ['echo {a} {} {a,b "{a,b}" x{,y}', ['{a} {} {a,b {a,b} x xy']],
    ['mkdir -p site/{css,js}; ls site | cat', ['css', 'js']],
  ]);
  it('runs a command once, even when the engine reads its words twice', () => {
    expect(bash('echo x | mkdir $(ls nope)')).toEqual(["ls: cannot access 'nope': No such file or directory", 'mkdir: missing operand']);
  });
  it('stops nesting, huge lists and huge numbers instead of freezing', () => {
    const deep = `${'$(echo '.repeat(30)}x${')'.repeat(30)}`;
    expect(bash(`echo ${deep}`)[0]).toContain('imbriqués');
    expect(bash('echo {1..999999999}')[0]).toContain('1000');
    expect(bash('echo {1..100}{1..100}')[0]).toContain('1000');
    expect(bash('echo $((2**200))')[0]).toContain('grands nombres');
    expect(bash(`echo $((${'('.repeat(5000)}1${')'.repeat(5000)}))`)[0]).toContain('syntax error');
    expect(bash('X=X; echo $((X))')[0]).toContain('recursion');
  });
});

describe('echo and printf', () => {
  table(bash, [
    ['echo -n hi | wc -c', ['2']],
    ['echo -n hi | base64', ['aGk=']],
    ['echo -n hi | sha256sum', ['8f434346648f6b96df89dda901c5176b10a6d83961dd3c1ac88b59b2dc327aa4  -']],
    ['echo aGk= | base64 -d | sha256sum', ['8f434346648f6b96df89dda901c5176b10a6d83961dd3c1ac88b59b2dc327aa4  -']],
    ['echo -e "a\\tb\\nc"', ['a\tb', 'c']],
    ['echo "a\\tb"', ['a\\tb']],
    ['echo -x hi', ['-x hi']],
    ['printf "%s-%d\\n" x 5 y 6', ['x-5', 'y-6']],
    ['printf "%05.2f|%-5s|%5s|%x|%o|%c|%%\\n" 3.14159 ab cd 255 8 hello', ['03.14|ab   |   cd|ff|10|h|%']],
    ['printf "%d\\n" abc', ['bash: printf: abc: invalid number', '0']],
    ['printf "abc" | wc -c', ['3']],
  ]);
  table(zsh, [
    ['echo "a\\nb"', ['a', 'b']],
    ['echo -E "a\\nb"', ['a\\nb']],
    ['echo - hi', ['hi']],
  ]);
  it('a huge width does not flood the page', () => {
    expect(bash('printf "%999999999d" 1')[0].length).toBeLessThanOrEqual(500);
  });
});

describe('grep', () => {
  table(bash, [
    ['echo "a|b" | grep "a|b"', ['a|b']],
    [`grep "Mes|Fin" ${NOTES}`, []],
    [`grep -E "Mes|Fin" ${NOTES}`, ['Mes notes importantes', 'Fin du fichier']],
    [`grep "Mes\\|Fin" ${NOTES}`, ['Mes notes importantes', 'Fin du fichier']],
    ['echo "a+b" | grep "a+b"', ['a+b']],
    [`grep '\\d' ${NOTES} | head -n 1`, ['Tâches du jour:']],
    [`grep -P '\\d' ${NOTES} | wc -l`, ['3']],
    [`grep -on 'er' ${NOTES}`, ['4:er', '5:er', '5:er', '6:er']],
    [`grep -m 1 a ${NOTES}`, ['Mes notes importantes']],
    [`grep -n -A1 "[13]\\." ${NOTES}`, ['3:1. Apprendre les commandes bash', '4-2. Pratiquer la navigation', '5:3. Maîtriser les permissions', '6-Fin du fichier']],
    [`grep -A0 "[13]\\." ${NOTES}`, ['1. Apprendre les commandes bash', '--', '3. Maîtriser les permissions']],
    [`grep -e Mes -e Fin ${NOTES}`, ['Mes notes importantes', 'Fin du fichier']],
    [`grep -H Mes ${NOTES}`, ['Documents/notes.txt:Mes notes importantes']],
    ['grep -r Mes', ['Documents/notes.txt:Mes notes importantes', 'projets/README.md:# Mes Projets']],
    [`grep -q Mes ${NOTES}; echo $?`, ['0']],
    ['grep -s x nope; echo $?', ['2']],
    [`grep "a\\(" ${NOTES}`, ['grep: Unmatched ( or \\(']],
    [`grep "[z-a]" ${NOTES}`, ['grep: Invalid range end']],
    [`grep "\\(.\\)\\1" ${NOTES}`, ['1. Apprendre les commandes bash', '3. Maîtriser les permissions']],
    ['echo "aab" | grep -E "a**b"', ['aab']],
    ['echo "été là" | grep -o "\\w*"', ['été', 'là']],
    [`grep -k a ${NOTES}`, ["grep: invalid option -- 'k'", 'Usage: grep [OPTION]... PATTERNS [FILE]...', "Try 'grep --help' for more information."]],
  ]);
  it('Select-String keeps reading .NET expressions', () => {
    expect(session('windows')(`Select-String "Mes|Fin" ${NOTES}`)).toHaveLength(2);
  });
});

describe('options that used to be ignored', () => {
  table(bash, [
    [`head -c 5 ${NOTES}`, ['Mes n']],
    [`head --lines=1 ${NOTES}`, ['Mes notes importantes']],
    [`head -n abc ${NOTES}`, ['head: invalid number of lines: ‘abc’']],
    [`cat ${NOTES} | tail -c 4`, ['ier']],
    ['ls -y', ["ls: invalid option -- 'y'", "Try 'ls --help' for more information."]],
    ['ls --foo', ["ls: unrecognized option '--foo'", "Try 'ls --help' for more information."]],
    ['ls -R Documents projets | head -n 3', ['Documents:', 'notes.txt', 'rapport.md']],
    ['ls -S Documents | cat', ['rapport.md', 'notes.txt']],
    ['touch -c neuf; ls neuf', ["ls: cannot access 'neuf': No such file or directory"]],
    ['touch nope/x y; ls y', ["touch: cannot touch 'nope/x': No such file or directory", 'y']],
    ['rm -d Documents', ["rm: cannot remove 'Documents': Directory not empty"]],
    ['mkdir -pv x/y', ["mkdir: created directory 'x'", "mkdir: created directory 'x/y'"]],
    ['mkdir -m 700 prive; ls -ld prive | cut -c1-10', ['drwx------']],
    ['mv Documents archives/; ls archives | cat', ['notes.txt', 'rapport.md']],
    [`cat ${NOTES} | cat -n | tail -n 1`, ['     6\tFin du fichier']],
    ['cd -P Documents; pwd', ['/home/user/Documents']],
  ]);
  it('rm -v names what it removes, rm -i says it does not ask', () => {
    expect(bash(`rm -v ${NOTES}`)).toEqual(["removed 'Documents/notes.txt'"]);
    expect(bash(`rm -i ${NOTES}`)[0]).toContain('ne pose pas la question');
  });
});

describe('scripts, source, test, alias', () => {
  table(bash, [
    ['> vide; ls vide', ['vide']],
    ['source nope', ['bash: nope: No such file or directory']],
    ["echo 'X=9' > a.sh; source a.sh; echo $X", ['9']],
    ["echo 'echo $1 $2 $# $0' > a.sh; bash a.sh un deux", ['un deux 2 a.sh']],
    ["echo 'exit 3' > a.sh; bash a.sh; echo $?", ['3']],
    ['projets/script.sh | head -n 1', ['Bonjour le monde !']],
    [NOTES, ['bash: Documents/notes.txt: Permission denied']],
    [`[ -f ${NOTES} ] && echo oui`, ['oui']],
    ['[ 1 -eq x ]; echo $?', ['bash: [: x: integer expression expected', '2']],
    ['[ -f a', ["bash: [: missing `]'"]],
    ["alias ll='ls -l'; alias", ["alias ll='ls -l'"]],
    ['sudo grep "a|b" Documents/notes.txt; echo $?', ['[sudo] password for user: ****', '1']],
  ]);
  it('an alias replaces the command, once, and .bashrc brings its own', () => {
    const run = session();
    run("alias ls='ls -1'");
    expect(run('ls Documents')).toEqual(['notes.txt', 'rapport.md']);
    expect(run('source ~/.bashrc')).toEqual(['/home/user/.bashrc: loaded']);
    expect(run('ll Documents')[0]).toMatch(/^total/);
  });
  it('a form of PowerShell that is missing is said once, and never run by halves', () => {
    const run = session('windows');
    expect(run("New-Item a.txt; switch (1) { 1 { New-Item b.txt } }")).toEqual([expect.stringContaining("n'est pas simulée")]);
    expect(run('Test-Path a.txt')).toEqual(['False']);
  });
});

describe('zsh (macOS)', () => {
  table(zsh, [
    ['cd nope', ['cd: no such file or directory: nope']],
    ['echo x > nope/f', ['zsh: no such file or directory: nope/f']],
    [`./${NOTES}`, ['zsh: permission denied: ./Documents/notes.txt']],
    ['echo *.zip; echo suite', ['zsh: no matches found: *.zip']],
    ['ls *.zip; echo suite', ['zsh: no matches found: *.zip', 'suite']],
    ['X="a b"; printf "[%s]" $X', ['[a b]']],
    ['kill 999999', ['kill: kill 999999 failed: no such process']],
    ['kill abc', ['kill: illegal pid: abc']],
    ["alias g=grep; alias g", ['g=grep']],
    // A bash script keeps bash's rules on a Mac.
    ["echo 'echo *.zip [x]' > a.sh; bash a.sh", ['*.zip [x]']],
  ]);
});

describe('PowerShell variables', () => {
  it('keeps a text or a number, and $? tells success', () => {
    const run = session('windows');
    run('$nom = "Ada"');
    expect(run('$NOM')).toEqual(['Ada']);
    expect(run('echo "Bonjour $nom"')).toEqual(['Bonjour Ada']);
    run('Get-Item nope');
    expect(run('$?')).toEqual(['False']);
  });
  it('keeps the files a command lists', () => {
    expect(session('windows')('$x = Get-ChildItem Documents; $x.Name')).toEqual(['notes.txt', 'rapport.md']);
  });
});

describe('second review', () => {
  table(bash, [
    ['echo $((-2**2)) $((0 && 1/0)) $((1 ? 2 : 1/0)) $((5000000000 & 4294967296))', ['4 0 2 4294967296']],
    ['echo ${NOPE:-"a b"}', ['a b']],
    ['X=5; printenv X; echo $?', ['1']],
    ['printf "%.0f %.2f %x\n" 2.5 0.125 -1', ['2 0.12 ffffffffffffffff']],
    ['printf "%d\n" 1e3; echo $?', ['bash: printf: 1e3: invalid number', '1', '1']],
    ['printf "%g %g\n" 1000000 0.00001234', ['1e+06 1.234e-05']],
    ['printf -v Z "a%s" b; echo $Z', ['ab']],
    ['echo -n a | head -1 | wc -c', ['1']],
    ["printf 'a\\nb' | cat -E", ['a$', 'b']],
    ['echo -n a; echo b', ['ab']],
    ['echo $(echo {1..1000}) | wc -w', ['1000']],
    ['X=$(touch f); ls f', ['f']],
    ['[[ notes.txt == *.txt ]] && echo oui || echo non', ['oui']],
    ['[[ $NOPE = a ]]; echo $?', ['1']],
    [`grep "[:upper:]" ${NOTES}; echo $?`, ['grep: character class syntax is [[:space:]], not [:space:]', '2']],
    ["printf 'echo a; exit 4; echo b\\n' > s.sh; bash s.sh; echo $?", ['a', '4']],
    ["printf 'echo \"$1 $#\"\\n' > s.sh; source s.sh hello you; echo \"[$1]\"", ['hello 2', '[]']],
    ['mkdir __proto__; touch constructor; ls -d __proto__ constructor', ['constructor  __proto__']],
    ['cat constructor', ['cat: constructor: No such file or directory']],
  ]);
  it('never runs the body of a false condition placed after another command', () => {
    const run = session();
    expect(run('X=1; if [ $X -eq 2 ]; then rm -r Documents; fi')).toEqual([]);
    expect(run('echo $(if false; then rm -r Documents; fi)')).toEqual(['']);
    expect(run('ls -d Documents')).toEqual(['Documents']);
  });
  it('an alias may hold a pipeline or a redirection, and sudo ignores it', () => {
    const run = session();
    run("alias p='echo a; echo b' save='echo hi > out' pwd='echo alias'");
    expect(run('p | wc -l')).toEqual(['a', '1']);
    run('save');
    expect(run('cat out')).toEqual(['hi']);
    expect(run('sudo pwd')).toContain('/home/user');
    expect(run('pwd')).toEqual(['alias']);
  });
  it('refuses what would freeze the page, and the learner can go on', () => {
    const run = session();
    for (const c of 'abcdefghi') run(`touch ${c}{1..1000}`);
    expect(run('echo *{,}{,}{,}{,}{,}{,}{,}{,}{,} | wc -c')[0]).toContain('mots pour une commande');
    expect(run('touch j{1..1000}')[0]).toContain('fichiers et dossiers');
    expect(run('rm a*')).toEqual([]);
    expect(run('touch j{1..1000}')).toEqual([]);
  });
  it('reads a file of 150,000 lines', () => {
    const run = session();
    run("printf '1\\n%.0s' {1..1000} > a; cat a a a a a a a a a a > b");
    run('cat b b b b b b b b b b > c');
    run('cat c >> d');
    run('cat b b b b b >> d');
    expect(run('head -n 999999 d | wc -l')).toEqual(['150000']);
    expect(run('wc -L d')).toEqual(['1 d']);
  });
  it('PowerShell: a backtick keeps the dollar', () => {
    expect(session('windows')('$n = 5; echo "`$n vaut $n"')).toEqual(['$n vaut 5']);
  });
  it('zsh counts 010 as ten and refuses [ a == b ]', () => {
    expect(zsh('echo $((010))')).toEqual(['10']);
    expect(zsh('[ a == a ]')).toEqual(['zsh: = not found']);
  });
});

describe('PowerShell is not bash (PowerShell 7.6)', () => {
  const ps = (line: string) => session('windows')(line);
  it.each(['grep a f', 'head f', 'tail f', 'wc -l f', 'touch f', 'chmod +x f', 'printenv', 'export A=1', 'source f', 'top', 'jobs', 'crontab -l'])('%s is not found, and the equivalent is given', (line) => {
    const r = processCommand(createInitialState(), line, 'windows');
    expect(r.status).toBe(127);
    expect(r.lines[r.lines.length - 1].text).toContain('PowerShell');
    expect(localizeTerminalLine(r.lines[r.lines.length - 1].text)).toContain('is a Unix command');
  });
  it('also after a pipe', () => {
    expect(ps('Get-Content Documents\\notes.txt | grep a')[0]).toContain('grep: commande introuvable');
  });
  it.each([
    ['Write-Output a b', ['a', 'b']],
    ['echo "a b" c', ['a b', 'c']],
    ['Write-Host a b', ['a b']],
    ["echo 'it''s' \"say \"\"hi\"\"\"", ["it's", 'say "hi"']],
    ['Get-Content < a.txt', ["ParserError: The '<' operator is reserved for future use."]],
  ])('%s', (line, expected) => expect(ps(line)).toEqual(expected));
  it('-WhatIf names the file and keeps it', () => {
    const run = session('windows');
    expect(run('Remove-Item Documents\\notes.txt -WhatIf')).toEqual(['What if: Performing the operation "Remove File" on target "C:\\Users\\user\\Documents\\notes.txt".']);
    expect(run('Get-ChildItem Documents').join(' ')).toContain('notes.txt');
  });
});

it('every new note has its English version', () => {
  const notes = ['echo ${HOME/user/x}', 'case a in a) ls;; esac', 'for i in 1; do ls', 'while true; do true; done', 'read nom', '[[ a < b ]]', 'echo $((i++))', 'echo {1..5000}', `tail -f ${NOTES}`, `rm -i ${NOTES}`, 'echo $((2**99))'];
  for (const line of notes) {
    const note = processCommand(createInitialState(), line).lines.find((l) => l.type === 'info');
    expect(note, line).toBeDefined();
    expect(localizeTerminalLine(note!.text), line).not.toBe(note!.text);
  }
});
