/**
 * What two reviews of sed, awk and the CSV commands found on 23 December 2026.
 * Expected values: GNU sed 4.9, mawk 1.3.4, PowerShell 7.7.1.
 */
import { describe, expect, it } from 'vitest';
import type { EnvId } from '@/app/data/curriculum';
import { createInitialState, processCommand } from '@/app/data/terminalEngine';

function run(env: EnvId, cmds: string[]): string[] {
  let state = createInitialState(env);
  let shown: string[] = [];
  for (const c of cmds) { const r = processCommand(state, c, env); state = r.newState; shown = r.lines.map((l) => l.text); }
  return shown;
}
const linux = (...cmds: string[]) => run('linux', cmds);
const windows = (...cmds: string[]) => run('windows', cmds);
const A30 = 'a'.repeat(30);
const GROW = 'i=0;s="a";while(i++<19)s=s s;';

describe('no line can freeze the page', () => {
  it.each([
    ...['length(s)', 'x=substr(s,1,1)', 'toupper(s)=="b"', '$0=s', 'x=s+0', 's<s'].map((e) => `awk 'BEGIN{${GROW} while(j++<100000) ${e}}'`),
    `awk 'BEGIN{FS="a";${GROW} while(j++<100000) $0=s}'`,
    "awk 'BEGIN{while(j++<100000){NF=0;NF=10000}}'",
    "awk 'BEGIN{while(i++<100000)t[i];while(j++<100000)for(k in t)break}'",
    "awk 'BEGIN{$10000=1; while(j++<100000) $1=j}'",
  ])('%s', (command) => {
    const start = performance.now();
    expect(linux(command).join(' ')).toContain('travaille trop longtemps');
    expect(performance.now() - start).toBeLessThan(5000);
  }, 10_000);
  it.each([`echo ${A30} | awk '/(a|a){28}b/'`, `echo ${A30} | awk '/${'(a|a)'.repeat(26)}b/'`, `echo ${A30} | sed -E 's/(a|a){26}b/x/'`, `echo ${A30} | grep -E '(a|a){26}b'`, `echo ${A30} | grep -E '(a+)+b'`])('refuses the pattern of %s', (command) => {
    const start = performance.now();
    expect(linux(command)).toHaveLength(1);
    expect(performance.now() - start).toBeLessThan(500);
  });
  it('still takes ordinary patterns', () => {
    expect(linux(`echo "tel 04 12 34 56 78 du bureau" | sed -E 's/([0-9]{2} ){4}[0-9]{2}/X/'`)).toEqual(['tel X du bureau']);
    expect(linux(`echo "le rouge et le vert, le bleu" | grep -oE '(rouge|vert|bleu)'`)).toEqual(['rouge', 'vert', 'bleu']);
    expect(windows(`'${A30}' -match '(a|a){22}b'`).join()).toContain('pas simulée');
  });
  it('reads an address, or the columns of a long line', () => {
    const log = `Failed password from 192.168.1.20 port 22 ${'x'.repeat(200)}`;
    const ip = '[0-9]+\\.[0-9]+\\.[0-9]+\\.[0-9]+';
    expect(linux(`echo "${log}" | grep -oE "${ip}"`)).toEqual(['192.168.1.20']);
    expect(linux(`echo "${log}" | grep -oE "([0-9]{1,3}\\.){3}[0-9]{1,3}"`)).toEqual(['192.168.1.20']);
    expect(linux(`echo "${log}" | sed -E 's/.*from (${ip}).*/\\1/'`)).toEqual(['192.168.1.20']);
    expect(linux(`echo "a;b;c;d;${'x'.repeat(200)}" | sed 's/^\\([^;]*\\);\\([^;]*\\);\\([^;]*\\);.*/\\3 \\1/'`)).toEqual(['c a']);
  });
  it('prints a long list at once', () => {
    const start = performance.now();
    expect(windows('1..900 | ForEach-Object { "ligne $_" }')).toHaveLength(900);
    expect(performance.now() - start).toBeLessThan(2000);
  });
});

describe('no line throws', () => {
  it.each([`awk 'BEGIN{printf "%c", log(-1)}'`, `awk 'BEGIN{print ${'1+'.repeat(3000)}1}'`, `echo a | sed '${'{'.repeat(4000)}p'`])('%.40s', (c) => expect(linux(c).length).toBeGreaterThan(0));
  it.each(['$(if (1) )', '$(foreach ($l in 1))', '(Get-Content v.csv; foreach )'])('%s', (c) => expect(windows(c).length).toBeGreaterThan(0));
  it('sed -i: a copy that cannot be made', () => {
    expect(linux('echo a > g.txt', "sed -i.bak/x 's/a/b/' g.txt")).toEqual(['sed: cannot rename g.txt: No such file or directory']);
    expect(linux('echo a > g.txt', 'mkdir g.txt.bak', 'echo zz > g.txt.bak/k', "sed -i.bak 's/a/b/' g.txt")).toEqual(['sed: cannot rename g.txt: Is a directory']);
    expect(linux('echo a > g.txt', 'mkdir g.txt.bak', 'echo zz > g.txt.bak/k', "sed -i.bak 's/a/b/' g.txt", 'cat g.txt.bak/k g.txt')).toEqual(['zz', 'a']);
  });
});

describe('sed and awk, as the real ones', () => {
  it.each([
    ["echo 'foo bar foo' | sed -E 's/fo|foo bar/X/'", 'X foo'],
    ["echo 'bonjour monde' | sed -E 's/(b|bo|bonjour)/X/'", 'X monde'],
    [`echo 'le chat' | awk '{gsub(/l|le/,"X")}1'`, 'X chat'],
    [`awk 'BEGIN{print 2^53, 1e16}'`, '9007199254740992 10000000000000000'],
    [`awk 'BEGIN{printf "%G\\n", 1e-10}'`, '1E-10'],
    [`echo 'a;b' | cut -d';' -f1 -f2`, 'cut: only one list may be specified'],
  ])('%s', (command, expected) => expect(linux(command)[0]).toBe(expected));
  it('sed -s counts the lines of each file', () => {
    expect(linux('echo a > f.txt', 'echo b > g.txt', "sed -s -n '1p;$=' f.txt g.txt")).toEqual(['a', '1', 'b', '1']);
  });
  it('says so when it does not know', () => {
    for (const c of [`awk 'BEGIN{printf "%*d\\n",5,1}'`, `awk 'BEGIN{print "\\x41"}'`, `echo a | awk '/\\<a/'`, `echo é | awk '/^.$/'`]) expect(linux(c).join(), c).toMatch(/pas simulée/);
  });
  it('names a single =, and a table called with round brackets', () => {
    expect(linux(`echo '1;200' | awk -F';' 'NR > 0 && $2 = 100'`).join()).toContain('`==` compare');
    expect(linux(`echo 1 | awk '{ sum($1) }'`)).toEqual(['awk: line 2: function sum never defined']);
    expect(linux(`echo 1 | awk '{ t($1) += 1 }'`)).toEqual(['awk: line 1: syntax error at or near +=']);
  });
});

describe('PowerShell, as the real one', () => {
  const FILE = ["Set-Content v.csv 'client,ville'", "Add-Content v.csv 'Anna, Mons'", "Add-Content v.csv 'Bob,Namur'"];
  it('$1443 is group 1443, ${1}443 is group 1', () => {
    expect(windows("'port=8080' -replace '(port=)\\d+', '$1443'")).toEqual(['$1443']);
    expect(windows("'port=8080' -replace '(port=)\\d+', '${1}443'")).toEqual(['port=443']);
    expect(windows("'a-b' -replace '(\\w)-(\\w)', '$2-$1 $$'")).toEqual(['b-a $']);
  });
  it('drops the space after a comma, and keeps records through Tee-Object', () => {
    expect(windows(...FILE, 'Import-Csv v.csv | ForEach-Object { "[$($_.ville)]" }')).toEqual(['[Mons]', '[Namur]']);
    expect(windows(...FILE, 'Import-Csv v.csv | Tee-Object t.txt | ForEach-Object { $_.client }')).toEqual(['Anna', 'Bob']);
  });
  it('refuses to add lines without the columns of the file', () => {
    expect(windows(...FILE, 'Import-Csv v.csv | Select-Object client | Export-Csv v.csv -Append').join()).toContain('corresponds to the following column: ville');
    expect(windows(...FILE, 'Import-Csv v.csv | Select-Object ville, client | Export-Csv t.csv', 'Import-Csv v.csv | Export-Csv t.csv -Append', 'Get-Content t.csv | Select-Object -Last 1')).toEqual(['"Namur","Bob"']);
  });
  it('empties the file it reads and writes', () => {
    expect(windows(...FILE, 'Import-Csv v.csv | Export-Csv v.csv', 'Get-Content v.csv').join('')).toBe('');
    expect(windows(...FILE, "Get-Content v.csv | ForEach-Object { $_ -replace 'Mons', 'Ath' } > v.csv", 'Get-Content v.csv').join('')).toBe('');
  });
  it('explains >, = and text without columns', () => {
    expect(windows(...FILE, 'Import-Csv v.csv | Where-Object { [int]$_.client > 100 }').join()).toContain('`-gt`');
    expect(windows(...FILE, "Import-Csv v.csv | Where-Object ville = 'Mons'").join()).toContain('`-eq`');
    expect(windows(...FILE, 'Get-Content v.csv | Select-Object client, ville').join()).toContain('sans colonnes');
    expect(windows(...FILE, 'Get-Content v.csv | Measure-Object client -Sum').join()).toContain('sans colonnes');
    expect(windows(...FILE, 'Get-Content v.csv | Import-Csv').join()).toContain('ConvertFrom-Csv');
    expect(windows(...FILE, 'Import-Csv v.csv | Measure-Object client -Avg')).toEqual(["Measure-Object: A parameter cannot be found that matches parameter name 'Avg'."]);
    expect(windows(...FILE, "Import-Csv v.csv | Where-Object ville -eq 'Lille' | Group-Object ville")).toEqual([]);
  });
});
