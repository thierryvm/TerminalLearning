import { describe, expect, it } from 'vitest';
import { createInitialState, processCommand } from '../app/data/terminalEngine';
import type { DirectoryNode, FileNode, TerminalEnv, TerminalState } from '../app/data/commands/types';

/**
 * Loops, conditions and functions of bash and zsh (commands/shellBlocks.ts, runBlocks.ts).
 * Every expected output was printed by a real shell on 23 December 2026, in a folder
 * holding two empty files, a.txt and b.txt: GNU bash 5.2 and zsh 5.9 (`-ic`, Ubuntu 24.04).
 */
function inFolder(env: TerminalEnv): TerminalState {
  let state = createInitialState(env);
  for (const line of ['mkdir w', 'cd w', 'touch a.txt b.txt']) state = processCommand(state, line, env).newState;
  return state;
}
const run = (line: string, env: TerminalEnv = 'linux', state = inFolder(env)): string[] =>
  processCommand(state, line, env).lines.flatMap((l) => l.text.split('\n'));

describe('bash', () => {
  it.each<[string, string[]]>([
    ["for f in *.txt; do mv \"$f\" \"${f%.txt}.md\"; done; ls | cat", ["a.md", "b.md"]],
    ["n=1; for f in *.txt; do mv \"$f\" \"vacances-$n.txt\"; n=$((n+1)); done; ls | cat", ["vacances-1.txt", "vacances-2.txt"]],
    ["for f in *.txt; do mv \"$f\" \"2026-$f\"; done; ls | cat", ["2026-a.txt", "2026-b.txt"]],
    ["if ! grep -q zz a.txt; then echo absent; fi", ["absent"]],
    ["! true; echo $?", ["1"]],
    ["! false && echo oui", ["oui"]],
    ["X=$(for i in 1 2 3; do echo $i; done); echo $X", ["1 2 3"]],
    ["for i in {1..3}; do for j in x y; do echo -n \"$i$j \"; done; echo; done", ["1x 1y ", "2x 2y ", "3x 3y "]],
    ["total=0; for n in 4 5 6; do total=$((total+n)); done; echo \"Total : $total\"", ["Total : 15"]],
    ["[ -d nope ] || { echo \"pas de dossier\"; mkdir nope; }; ls -d nope", ["pas de dossier", "nope"]],
    ["printf 'nom,ville\\nAda,Liège\\nBob,Namur\\n' > c.csv; while IFS=, read -r nom ville; do echo \"$ville: $nom\"; done < c.csv", ["ville: nom", "Liège: Ada", "Namur: Bob"]],
    ["printf '#!/bin/bash\\nif [ $# -eq 0 ]; then\\n  echo \"Usage : $0 fichier\"\\n  exit 1\\nfi\\nif [ -f \"$1\" ]; then\\n  echo \"$1 existe\"\\nelse\\n  echo \"$1 manque\"\\nfi\\n' > v.sh; bash v.sh; echo $?; bash v.sh a.txt; bash v.sh zz", ["Usage : v.sh fichier", "1", "a.txt existe", "zz manque"]],
    ["printf 'dire() {\\n  echo \"Bonjour $1\"\\n}\\n\\ndire Ada\\ndire \"Bob et Eve\"\\n' > d.sh; bash d.sh", ["Bonjour Ada", "Bonjour Bob et Eve"]],
    ["printf 'while read -r l; do\\n  echo \"- $l\"\\ndone\\n' > r.sh; printf 'a\\nb\\n' | bash r.sh", ["- a", "- b"]],
    ["printf 'f() { return 2; }\\nf\\necho $?\\nf || echo rate\\n' > g.sh; bash g.sh", ["2", "rate"]],
    ["for f in a.txt zz; do if [ -f \"$f\" ]; then echo \"$f ok\"; else echo \"$f ko\"; fi; done | sort -r", ["zz ko", "a.txt ok"]],
    ["i=5; until [ $i -eq 0 ]; do echo -n \"$i \"; i=$((i-1)); done; echo go", ["5 4 3 2 1 go"]],
    ["for f in *.txt; do [ \"$f\" = a.txt ] && continue; echo \"$f\"; done", ["b.txt"]],
    ["f() { echo \"$@\" | wc -w; }; f a \"b c\" d", ["4"]],
    ["g() { for x in \"$@\"; do echo \"<$x>\"; done; }; g a \"b c\"; g", ["<a>", "<b c>"]],
    ["for f in a.txt; do cp \"$f\" \"$f.bak\" && echo \"copie de $f\"; done; ls *.bak", ["copie de a.txt", "a.txt.bak"]],
    ["if [ 1 -gt 2 ]; then echo a; elif [ 3 -gt 2 ]; then echo b; fi", ["b"]],
    ["if [ \"$USERX\" = \"\" ]; then echo vide; fi", ["vide"]],
    ["for w in un \"deux trois\" 'q$t'; do echo \"[$w]\"; done", ["[un]", "[deux trois]", "[q$t]"]],
    ["for f in *.txt; do echo \"$f\"; done | while read -r x; do echo \"x=$x\"; done", ["x=a.txt", "x=b.txt"]],
    ["if true; then echo a; fi && echo b || echo c", ["a", "b"]],
    ["while true; do echo a; break; done; echo $?", ["a", "0"]],
    ["for i in 1 2; do echo $i; done 2>/dev/null | tail -n 1", ["2"]],
    ["echo for if done; echo \"if x; then\"", ["for if done", "if x; then"]],
    ["for d in x y; do mkdir -p \"$d/z\"; touch \"$d/z/f\"; done; ls x/z y/z | cat", ["x/z:", "f", "", "y/z:", "f"]],
    ["f() { g2; }; g2() { echo ici; }; f", ["ici"]],
    ["local_x=2; echo $local_x", ["2"]],
    ["for i in 1 2 3; do echo $i; [ $i -eq 2 ] && exit; done | cat", ["1", "2"]],
    ["printf 'for i in 1 2 3; do\\n [ $i -eq 2 ] && exit 5\\n echo $i\\ndone\\necho non\\n' > e.sh; bash e.sh; echo $?", ["1", "5"]],
    ["printf 'echo \"$1\"\\nshift\\necho \"$1 $#\"\\n' > sh.sh; bash sh.sh a b c", ["a", "b 2"]],
    ["printf 'echo un # note\\nif true; then # c\\n  # rien\\n  echo \"a # b\"\\nfi # fin\\n' > k.sh; bash k.sh", ["un", "a # b"]],
    ["{ echo a; }; { echo b; echo c; } > o; cat o", ["a", "b", "c"]],
    ["printf 'set -e\\nif grep -q zz a.txt; then echo x; fi\\ncat zz 2>/dev/null || echo rattrape\\ncat zz 2>/dev/null\\necho non\\n' > se.sh; bash se.sh; echo $?", ["rattrape", "1"]],
    ["for f in \"a b\" c; do touch \"$f\"; done; for f in *; do echo \"[$f]\"; done", ["[a b]", "[a.txt]", "[b.txt]", "[c]"]],
    ["a=1; f() { a=2; local b=3; }; f; echo \"$a [$b]\"", ["2 []"]],
    ["if [[ -f a.txt && -f b.txt ]]; then echo deux; fi", ["deux"]],
    ["X=$(printf 'a\\nb'); echo \"$X\"; echo $X", ["a", "b", "a b"]],
    ["X=\"un  deux\"; Y=$X; echo \"$Y\"", ["un  deux"]],
    ["if [[ -f zz || -f a.txt && -f b.txt ]]; then echo ok; fi", ["ok"]],
    ["[[ -f a.txt && ! -f zz ]] && echo oui", ["oui"]],
    ["[[ a.txt == *.txt && 3 -gt 2 ]] && echo oui", ["oui"]],
    ["X=5; for f in a; do X=6; done; echo $X", ["6"]],
    ["echo a | while read -r l; do X=9; done; echo \"[$X]\"", ["[]"]],
    ["f() { cat; }; for i in 1 2; do f < a.txt; done; echo fin", ["fin"]],
    ["for i in 1 2; do nope 2>/dev/null; done; echo $?", ["127"]],
    ["f() { local n=$1; if [ $n -gt 0 ]; then echo $n; f $((n-1)); fi; }; f 3", ["3", "2", "1"]],
    ["for f in *.zip; do [ -e \"$f\" ] || continue; echo x; done; echo $?", ["0"]],
    ["for f in a.txt; do echo \"$f\" >> log; done; for f in b.txt; do echo \"$f\" >> log; done; cat log", ["a.txt", "b.txt"]],
    ["printf 'a b c\\n' | while read x y; do echo \"$x-$y\"; done", ["a-b c"]],
    ["for f in a.txt b.txt; do n=$(echo \"$f\" | wc -c); echo \"$f $n\"; done", ["a.txt 6", "b.txt 6"]],
  ])('%s', (line, expected) => expect(run(line)).toEqual(expected));
});

describe('zsh, where it differs from bash', () => {
  it.each<[string, string[]]>([
    ["X=$(for i in 1 2 3; do echo $i; done); echo $X", ["1", "2", "3"]],
    ["X=$(printf 'a\\nb'); echo \"$X\"; echo $X", ["a", "b", "a", "b"]],
    ["echo a | while read -r l; do X=9; done; echo \"[$X]\"", ["[9]"]],
    ["for f in *.zip; do [ -e \"$f\" ] || continue; echo x; done; echo $?", ["zsh: no matches found: *.zip"]],
  ])('%s', (line, expected) => expect(run(line, 'macos')).toEqual(expected));
});

/** Runs a script written over several lines, as an editor would save it. */
function script(content: string, call: string, env: TerminalEnv = 'linux'): string[] {
  const state = processCommand(inFolder(env), 'touch s.sh', env).newState;
  const root: DirectoryNode = structuredClone(state.root);
  let folder = root;
  for (const name of state.cwd) folder = folder.children[name] as DirectoryNode;
  (folder.children['s.sh'] as FileNode).content = content;
  return run(call, env, { ...state, root });
}

describe('scripts written over several lines', () => {
  const ARGS = '#!/bin/bash\nfor f in "$@"; do\n  # c\n  echo "<$f>" # d\ndone\necho "$#" "$*"; shift; echo "$1"';
  it('"$@" keeps each argument whole, comments are skipped', () => {
    expect(script(ARGS, 'bash s.sh "a b" c')).toEqual(['<a b>', '<c>', '2 a b c', 'c']);
  });
  it('runs what precedes a mistake, then names it with its line, like bash', () => {
    expect(script('echo a\nif true; then\n echo b', 'bash s.sh; echo $?')).toEqual(['a', 's.sh: line 4: syntax error: unexpected end of file', '2']);
    expect(script('echo a\nfor f in 1; do\n echo b\nfi', 'bash s.sh; echo $?')).toEqual(['a', "s.sh: line 4: syntax error near unexpected token `fi'", "s.sh: line 4: `fi'", '2']);
    expect(script('echo a\nfor f in 1; do\n echo b\nfi', 'zsh s.sh', 'macos')).toEqual(['a', "s.sh:4: parse error near `fi'"]);
  });
  it('set -e stops at a failure, not at a condition', () => {
    expect(script('set -e\nfalse && echo x\necho ok\nif false; then echo z; fi\nfor i in 1 2; do false; echo $i; done\necho no', 'bash s.sh; echo $?')).toEqual(['ok', '1']);
  });
});

describe('set -e, streams and pipes around blocks (bash 5.2, 23 December 2026)', () => {
  it.each<[string, string, string[]]>([
    ['a test that fails at the end of a loop', 'set -e\nfor i in 1 2; do\n  [ $i = 5 ] && echo cinq\ndone\necho fin', ['fin', '0']],
    ['a test that fails at the end of an if', 'set -e\nif true; then [ -f zz ] && echo oui; fi\necho fin', ['fin', '0']],
    ['the same test at the end of a function', 'set -e\nf() { [ -f zz ] && echo oui; }\nf\necho fin', ['1']],
    ['a function before ||', 'set -e\nf() {\n false\n echo dans\n}\nf || echo rattrape\nf\necho non', ['dans', '1']],
    ['a function after !', 'set -e\nf() {\n false\n echo dans\n}\n! f\necho fin', ['dans', 'fin', '0']],
  ])('set -e: %s', (_, content, expected) => expect(script(content, 'bash s.sh; echo $?')).toEqual(expected));

  it.each<[string, string[]]>([
    ['f() { echo err >&2; }; f 2>/dev/null', []],
    ['f() { echo err >&2; }; f | wc -l', ['err', '0']],
    ['f() { echo err >&2; echo out; }; x=$(f 2>/dev/null); echo "[$x]"', ['[out]']],
    ['f() { echo err >&2; echo out; }; f > o 2> e; cat e', ['err']],
    ['f() { ls zz 2>&1; }; f | wc -l', ['1']],
    ["printf 'a\\nb' | while read l; do echo $l; done", ['a']],
    ['f() { grep a; }; ls | f', ['a.txt']],
    ['f() { sort -r | head -n 1; }; ls | f', ['b.txt']],
  ])('%s', (line, expected) => expect(run(line)).toEqual(expected));
});

describe('limits of the simulator', () => {
  it.each(['while true; do true; done', 'while true; do echo a; done', 'until false; do for i in 1 2; do touch f$i; done; done', 'f() { while true; do x=1; done; }; f'])('stops %s, and says why once', (line) => {
    const out = run(line);
    expect(out.filter((l) => l.includes('arrête la boucle après'))).toHaveLength(1);
    expect(out.length).toBeLessThan(1100);
  });
  it('a loop without end stops the whole line, and the next line works', () => {
    const after = processCommand(inFolder('linux'), 'while true; do true; done; echo suite');
    expect(after.lines).toHaveLength(1);
    expect(run('for i in 1 2; do echo $i; done', 'linux', after.newState)).toEqual(['1', '2']);
  });
  it('a function that calls itself without end is stopped', () => {
    expect(run('f() { f; }; f').join()).toContain('trop de fonctions imbriquées');
  });
  it.each<TerminalEnv>(['linux', 'macos'])('deep blocks in a recursive function do not exhaust the stack (%s)', (env) => {
    for (const [open, close] of [['{ ', '; }'], ['if true; then ', '; fi']]) {
      const line = `f() { ${open.repeat(18)}f${close.repeat(18)}; }; f`;
      expect(run(line, env).join()).toContain("s'arrête là");
      expect(script(`${line}\nbash s.sh`, 'bash s.sh', env).join()).toContain("s'arrête là");
    }
  });
  it.each(['if (( 3 > 2 )); then echo grand; fi; ls', '(( 3 > 10 )); ls', 'for i in 1; do ((i++)); done', '(cd /; pwd)', 'while read a; do echo $a; done <<< "un"'])('says that %s is not simulated, and runs nothing', (line) => {
    const { lines, newState } = processCommand(inFolder('linux'), line);
    expect(lines.map((l) => l.type)).toEqual(['info']);
    expect(run('ls', 'linux', newState)).toEqual(['a.txt  b.txt']);
  });
  it('stops a loop that prints without end', () => {
    const start = Date.now();
    const out = run('for i in {1..100}; do touch $i; done; for i in {1..800}; do find /; done');
    expect(out.length).toBeLessThan(25_000);
    expect(out[out.length - 1]).toContain('plus de 20000 lignes');
    expect(Date.now() - start).toBeLessThan(4000);
  });
  it('a file cannot grow without end', () => {
    expect(run('echo aaaaaaaaaa > x; for i in {1..50}; do cat x x > y; mv y x; done').join()).toContain("s'arrête là");
  });
  it('nothing runs when part of the line is not simulated', () => {
    const { lines, newState } = processCommand(inFolder('linux'), 'rm a.txt; for f in b.txt; do case $f in b*) rm $f;; esac; done');
    expect(lines).toHaveLength(1);
    expect(run('ls', 'linux', newState)).toEqual(['a.txt  b.txt']);
  });
  it('hostile nesting is refused quickly', () => {
    const start = Date.now();
    expect(run(`${'{ '.repeat(2000)}echo a`)).toHaveLength(1);
    expect(run(`${'if '.repeat(1500)}`)).toHaveLength(1);
    expect(Date.now() - start).toBeLessThan(2000);
  });
  it('names of Object are ordinary words and functions', () => {
    expect(run('constructor() { echo moi; }; constructor; for toString in a; do echo $toString; done')).toEqual(['moi', 'a']);
  });
});

it('a loop is one line of the history', () => {
  const { newState } = processCommand(inFolder('linux'), 'for i in 1 2; do echo $i; done');
  expect(newState.commandHistory.slice(-1)).toEqual(['for i in 1 2; do echo $i; done']);
});
