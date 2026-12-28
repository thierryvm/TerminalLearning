import { describe, it, expect } from 'vitest';
import { processCommand, getTabCompletions, createInitialState, displayPathForEnv } from '../app/data/terminalEngine';
import type { TerminalState } from '../app/data/terminalEngine';
import type { OutputLine } from '../app/data/commands/types';
import { fingerprintLine, randomart, sha256 } from '../app/data/commands/sshKeygen';
import { reconTarget } from '../app/data/lessonSetup';

// ─── Fixtures ─────────────────────────────────────────────────────────────────

function makeState(overrides: Partial<TerminalState> = {}): TerminalState {
  return {
    root: {
      type: 'directory',
      children: {},
      permissions: 'drwxr-xr-x',
      owner: 'user',
      group: 'user',
    },
    cwd: [],
    commandHistory: [],
    user: 'user',
    hostname: 'terminal-learning',
    envVars: {
      PATH: '/usr/local/bin:/usr/bin:/bin',
      HOME: '/home/user',
      USER: 'user',
      SHELL: '/bin/bash',
    },
    ...overrides,
  };
}

/** Creates each file (content = its name) in the current directory, as `echo name > name`. */
function withFiles(state: TerminalState, ...names: string[]): TerminalState {
  return names.reduce((s, name) => processCommand(s, `echo ${name} > ${name}`).newState, state);
}

// Pre-populated filesystem for filesystem-command tests
function makeStateWithFS(): TerminalState {
  return makeState({
    cwd: ['home', 'user'],
    root: {
      type: 'directory',
      children: {
        home: {
          type: 'directory',
          children: {
            user: {
              type: 'directory',
              children: {
                'test.txt': {
                  type: 'file',
                  content: 'ligne1\nligne2\nligne3\nligne4\nligne5',
                  permissions: '-rw-r--r--',
                  owner: 'user',
                  group: 'user',
                } as never,
                '.hidden': {
                  type: 'file',
                  content: 'secret',
                  permissions: '-rw-------',
                  owner: 'user',
                  group: 'user',
                } as never,
                docs: {
                  type: 'directory',
                  children: {},
                  permissions: 'drwxr-xr-x',
                  owner: 'user',
                  group: 'user',
                },
              },
              permissions: 'drwxr-xr-x',
              owner: 'user',
              group: 'user',
            },
          },
          permissions: 'drwxr-xr-x',
          owner: 'user',
          group: 'user',
        },
      },
      permissions: 'drwxr-xr-x',
      owner: 'user',
      group: 'user',
    },
  });
}

// ─── about ────────────────────────────────────────────────────────────────────

describe('about', () => {
  it('displays project info block', () => {
    const result = processCommand(makeState(), 'about');
    const text = result.lines.map((l) => l.text).join('\n');
    expect(text).toContain('Terminal Learning');
    expect(text).toContain('MIT');
    expect(text).toContain('thierryvm');
  });

  it('uses info type for all lines', () => {
    const result = processCommand(makeState(), 'about');
    expect(result.lines.every((l) => l.type === 'info')).toBe(true);
  });
});

// ─── hall-of-fame ─────────────────────────────────────────────────────────────

describe('hall-of-fame', () => {
  it('displays the contributors block', () => {
    const result = processCommand(makeState(), 'hall-of-fame');
    const text = result.lines.map((l) => l.text).join('\n');
    expect(text).toContain('Hall of Fame');
  });
});

// ─── help ─────────────────────────────────────────────────────────────────────

describe('help', () => {
  it('lists the new commands', () => {
    const result = processCommand(makeState(), 'help');
    const text = result.lines.map((l) => l.text).join('\n');
    expect(text).toContain('about');
    expect(text).toContain('hall-of-fame');
  });
});

// ─── man ────────────────────────────────────────────────────────────────────
// Backs the "Anatomie d'une commande" lesson exercise (man <cmd>) and closes
// the curriculum-validator WARNING that `man` had no engine test.

describe('man', () => {
  it('returns the ls manual page (linux)', () => {
    const result = processCommand(makeState(), 'man ls');
    const text = result.lines.map((l) => l.text).join('\n');
    expect(result.lines[0].type).not.toBe('error');
    expect(text).toContain('Liste le contenu');
  });

  it('returns the ls manual page on windows env too (simulator)', () => {
    const result = processCommand(makeState(), 'man ls', 'windows');
    expect(result.lines[0].type).not.toBe('error');
  });

  it('errors when no command name is given', () => {
    const result = processCommand(makeState(), 'man');
    expect(result.lines[0].type).toBe('error');
  });

  it('errors for a command with no manual page', () => {
    const result = processCommand(makeState(), 'man zzzznope');
    expect(result.lines[0].type).toBe('error');
    expect(result.lines[0].text).toContain('zzzznope');
  });
});

// ─── unknown command ──────────────────────────────────────────────────────────

describe('unknown command', () => {
  it('returns an error line', () => {
    const result = processCommand(makeState(), 'foobar');
    expect(result.lines[0].type).toBe('error');
    expect(result.lines[0].text).toContain('foobar');
  });
});

// ─── empty input ──────────────────────────────────────────────────────────────

describe('empty input', () => {
  it('returns no output lines', () => {
    const result = processCommand(makeState(), '');
    expect(result.lines).toHaveLength(0);
  });

  it('does not add empty string to history', () => {
    const result = processCommand(makeState(), '');
    expect(result.newState.commandHistory).toHaveLength(0);
  });
});

// ─── getTabCompletions ────────────────────────────────────────────────────────
// cwd in createInitialState() = ['home', 'user']
// children: Documents/, Downloads/, projets/, .bashrc, .profile

describe('getTabCompletions — command name (no space)', () => {
  const state = createInitialState();

  it('completes a unique prefix', () => {
    expect(getTabCompletions('pw', state)).toEqual(['pwd']);
  });

  it('returns multiple matches for ambiguous prefix', () => {
    const completions = getTabCompletions('c', state);
    expect(completions).toContain('cd');
    expect(completions).toContain('cat');
    expect(completions).toContain('chmod');
    expect(completions.length).toBeGreaterThan(2);
  });

  it('returns empty array for no match', () => {
    expect(getTabCompletions('xyz', state)).toHaveLength(0);
  });

  it('includes new commands', () => {
    expect(getTabCompletions('ab', state)).toContain('about');
    expect(getTabCompletions('hall', state)).toContain('hall-of-fame');
  });

  it('returns all commands for empty input', () => {
    expect(getTabCompletions('', state).length).toBeGreaterThan(20);
  });
});

describe('getTabCompletions — path completion (with space)', () => {
  const state = createInitialState();

  it('completes a directory in cwd with trailing slash', () => {
    expect(getTabCompletions('cd Doc', state)).toContain('cd Documents/');
  });

  it('completes a file in cwd without trailing slash', () => {
    const completions = getTabCompletions('cat .bash', state);
    expect(completions).toContain('cat .bashrc');
    expect(completions[0]).not.toMatch(/\/$/);
  });

  it('returns multiple matches for ambiguous path prefix', () => {
    // Documents/ and Downloads/ both start with 'Do'
    const completions = getTabCompletions('ls Do', state);
    expect(completions).toContain('ls Documents/');
    expect(completions).toContain('ls Downloads/');
    expect(completions.length).toBeGreaterThanOrEqual(2);
  });

  it('completes inside a subdirectory', () => {
    expect(getTabCompletions('cat Documents/n', state)).toContain('cat Documents/notes.txt');
  });

  it('lists all entries when path arg is empty', () => {
    const completions = getTabCompletions('ls ', state);
    expect(completions).toContain('ls Documents/');
    expect(completions).toContain('ls Downloads/');
    expect(completions).toContain('ls .bashrc');
  });

  it('returns empty array for non-existent parent directory', () => {
    expect(getTabCompletions('cd /nonexistent/', state)).toHaveLength(0);
  });
});

// ─── Windows PowerShell aliases ───────────────────────────────────────────────

describe('PowerShell aliases — navigation', () => {
  it('Get-Location returns current directory', () => {
    const result = processCommand(createInitialState(), 'Get-Location', 'windows');
    // The table of PowerShell 7.7, blank lines included.
    expect(result.lines.map((l) => l.text)).toEqual(['', 'Path', '----', 'C:\\Users\\user', '']);
  });

  it('gl is an alias for Get-Location', () => {
    const state = createInitialState();
    const r1 = processCommand(state, 'Get-Location', 'windows');
    const r2 = processCommand(state, 'gl', 'windows');
    expect(r1.lines[0].text).toBe(r2.lines[0].text);
  });

  it('Set-Location changes directory', () => {
    const state = createInitialState();
    const result = processCommand(state, 'Set-Location Documents', 'windows');
    expect(result.newState.cwd).toContain('Documents');
  });

  it('Get-ChildItem lists files', () => {
    const state = createInitialState();
    const result = processCommand(state, 'Get-ChildItem', 'windows');
    const text = result.lines.map((l) => l.text).join(' ');
    expect(text).toContain('Documents');
  });

  it('dir is an alias for Get-ChildItem', () => {
    const state = createInitialState();
    const r1 = processCommand(state, 'Get-ChildItem', 'windows');
    const r2 = processCommand(state, 'dir', 'windows');
    expect(r1.lines).toEqual(r2.lines);
  });
});

/**
 * Get-ChildItem as PowerShell 7.6 prints it (en-US, 1 October 2026), checked
 * on a folder laid out like the simulated home: a table per folder, folders
 * first, `.git` hidden (git marks it so), names starting with a dot visible.
 * Lengths depend on file contents, so file rows are checked by layout.
 */
describe('Get-ChildItem — the table PowerShell prints', () => {
  const run = (...cmds: string[]) => {
    let state = createInitialState();
    let lines: string[] = [];
    for (const c of cmds) {
      const r = processCommand(state, c, 'windows');
      state = r.newState;
      lines = r.lines.map((l) => l.text);
    }
    return lines;
  };
  const HEADER = ['Mode                 LastWriteTime         Length Name', '----                 -------------         ------ ----'];
  const dirRow = (name: string, mode = 'd----') => `${mode}           3/30/2026 10:00 AM                ${name}`;
  const fileRow = (name: string) => new RegExp(`^-a--- {11}3/30/2026 10:00 AM +\\d+ ${name.replace('.', '\\.')}$`);

  it('lists a folder under its Directory heading, folders first, dot files visible', () => {
    const out = run('Get-ChildItem');
    expect(out.slice(0, 8)).toEqual(['', '    Directory: C:\\Users\\user', '', ...HEADER, dirRow('Documents', 'd-r--'), dirRow('Downloads', 'd-r--'), dirRow('projets')]);
    ['.bashrc', '.profile', '.zshrc'].forEach((name, i) => expect(out[8 + i]).toMatch(fileRow(name)));
    expect(out.slice(-1)).toEqual(['']);
    // The name column starts where the header's Name does.
    expect(out[8].indexOf('.bashrc')).toBe(HEADER[0].indexOf('Name'));
  });

  it('the home folder of a new Windows account: its eleven folders, no Unix configuration file', () => {
    // Folders and `d-r--` as in real listings of new accounts (the read-only mark comes from their desktop.ini).
    const home = createInitialState('windows');
    const out = (cmd: string) => processCommand(home, cmd, 'windows').lines.map((l) => l.text);
    const own = ['Contacts', 'Desktop', 'Documents', 'Downloads', 'Favorites', 'Links', 'Music', 'Pictures'];
    expect(out('Get-ChildItem -Name')).toEqual([...own, 'projets', 'Saved Games', 'Searches', 'Videos']);
    expect(out('Get-ChildItem').slice(5, -1)).toEqual([
      ...own.map((name) => dirRow(name, 'd-r--')), dirRow('projets'), ...['Saved Games', 'Searches', 'Videos'].map((name) => dirRow(name, 'd-r--')),
    ]);
    expect(out('Get-ChildItem Documents').join('\n')).not.toContain('d-r--');
    expect(out('cat ~/.bashrc').join('\n')).toContain('does not exist');
  });

  it('Tab quotes a Windows folder whose name holds a space, and the line works', () => {
    const home = createInitialState('windows');
    expect(getTabCompletions('cd sa', home, 'windows')).toEqual(["cd 'Saved Games/'"]);
    expect(processCommand(home, "cd 'Saved Games/'", 'windows').newState.cwd).toEqual(['home', 'user', 'Saved Games']);
    expect(getTabCompletions('cd doc', home, 'windows')).toEqual(['cd Documents/']);
  });

  it('ls, dir and gci are the same cmdlet under PowerShell', () => {
    expect(run('ls')).toEqual(run('Get-ChildItem'));
    expect(run('gci projets')).toEqual(run('dir projets'));
  });

  it('hides only .git: -Force shows it, -Hidden shows only it', () => {
    const repo = (cmd: string) => run('cd projets', 'git init', cmd);
    expect(repo('Get-ChildItem').join('\n')).not.toContain('.git\n');
    expect(repo('Get-ChildItem -Force')[5]).toBe(dirRow('.git', 'd--h-'));
    expect(repo('Get-ChildItem -Hidden').slice(5)).toEqual([dirRow('.git', 'd--h-'), '']);
  });

  it('-Name prints names; -Recurse goes into each folder after listing it', () => {
    expect(run('Get-ChildItem -Name')).toEqual(['Documents', 'Downloads', 'projets', '.bashrc', '.profile', '.zshrc']);
    expect(run('Get-ChildItem -Recurse -Name').slice(6)).toEqual(['Documents\\notes.txt', 'Documents\\rapport.md', 'projets\\.env', 'projets\\README.md', 'projets\\script.sh']);
    const tables = run('Get-ChildItem -Recurse').filter((l) => l.startsWith('    Directory: '));
    // Downloads is empty: no table for it.
    expect(tables).toEqual(['    Directory: C:\\Users\\user', '    Directory: C:\\Users\\user\\Documents', '    Directory: C:\\Users\\user\\projets']);
  });

  it('-Directory, -File, a file path and a wildcard filter the rows', () => {
    expect(run('Get-ChildItem -Directory').slice(5, -1)).toEqual([dirRow('Documents', 'd-r--'), dirRow('Downloads', 'd-r--'), dirRow('projets')]);
    expect(run('Get-ChildItem -Name -File projets')).toEqual(['.env', 'README.md', 'script.sh']);
    expect(run('Get-ChildItem Documents/notes.txt')[1]).toBe('    Directory: C:\\Users\\user\\Documents');
    expect(run('Get-ChildItem -Name Documents\\*.md')).toEqual(['rapport.md']);
    expect(run('Get-ChildItem Downloads')).toEqual([]);
  });

  it('resolves shortened parameters as PowerShell does, and says why it cannot', () => {
    expect(run('gci -fo -n projets')).toEqual(['.env', 'README.md', 'script.sh']);
    expect(run('Get-ChildItem -la')).toEqual(["Get-ChildItem: A parameter cannot be found that matches parameter name 'la'."]);
    expect(run('ls -a')).toEqual(["Get-ChildItem: Parameter cannot be processed because the parameter name 'a' is ambiguous. Possible matches include: -Attributes -Directory -File -Hidden -ReadOnly -System."]);
    expect(run('ls -f')).toEqual(["Get-ChildItem: Parameter cannot be processed because the parameter name 'f' is ambiguous. Possible matches include: -Filter -Force."]);
    expect(run('ls -p')).toEqual(["Get-ChildItem: Parameter cannot be processed because the parameter name 'p' is ambiguous. Possible matches include: -Path -ProgressAction -PipelineVariable -LiteralPath."]);
    expect(run('ls -d x')).toEqual(['Get-ChildItem: Cannot bind parameter \'Depth\'. Cannot convert value "x" to type "System.UInt32". Error: "The input string \'x\' was not in a correct format."']);
    expect(run('Get-ChildItem nope')).toEqual(["Get-ChildItem: Cannot find path 'C:\\Users\\user\\nope' because it does not exist."]);
  });

  it('into a pipe, one item per line: Measure-Object counts the items', () => {
    expect(run('Get-ChildItem | Measure-Object')).toEqual([
      '',
      'Count             : 6',
      'Average           : ',
      'Sum               : ',
      'Maximum           : ',
      'Minimum           : ',
      'StandardDeviation : ',
      'Property          : ',
      '',
    ]);
  });

  it('a parameter without its value names the type PowerShell expects', () => {
    const missing = (name: string, type: string) => [`Get-ChildItem: Missing an argument for parameter '${name}'. Specify a parameter of type '${type}' and try again.`];
    expect(run('ls -Depth')).toEqual(missing('Depth', 'System.UInt32'));
    expect(run('ls -Path')).toEqual(missing('Path', 'System.String[]'));
    expect(run('ls -Filter')).toEqual(missing('Filter', 'System.String'));
    expect(run('ls -ErrorAction')).toEqual(missing('ErrorAction', 'System.Management.Automation.ActionPreference'));
    expect(run('ls -OutBuffer')).toEqual(missing('OutBuffer', 'System.Int32'));
  });

  it('-Path:value binds like -Path value', () => {
    expect(run('Get-ChildItem -Path:Documents -Name')).toEqual(['notes.txt', 'rapport.md']);
  });

  it('rm, cp and mv are Remove-Item, Copy-Item and Move-Item, with their parameters and messages', () => {
    expect(run('rm -rf Documents')).toEqual(["Remove-Item: A parameter cannot be found that matches parameter name 'rf'."]);
    expect(run('rm -f Documents/notes.txt')).toEqual(["Remove-Item: Parameter cannot be processed because the parameter name 'f' is ambiguous. Possible matches include: -Filter -Force."]);
    expect(run('cp -f a.txt c.txt')).toEqual(["Copy-Item: Parameter cannot be processed because the parameter name 'f' is ambiguous. Possible matches include: -Force -Filter."]);
    expect(run('mv -f a.txt d.txt')).toEqual(["Move-Item: Parameter cannot be processed because the parameter name 'f' is ambiguous. Possible matches include: -Force -Filter."]);
    expect(run('cp -p a.txt e.txt')).toEqual(["Copy-Item: Parameter cannot be processed because the parameter name 'p' is ambiguous. Possible matches include: -Path -PassThru -ProgressAction -PipelineVariable -LiteralPath."]);
    expect(run('cp -a Documents docs3')).toEqual(["Copy-Item: A parameter cannot be found that matches parameter name 'a'."]);
    expect(run('mv -n a.txt z.txt')).toEqual(["Move-Item: A parameter cannot be found that matches parameter name 'n'."]);
    expect(run('mv nope.txt Documents')).toEqual(["Move-Item: Cannot find path 'C:\\Users\\user\\nope.txt' because it does not exist."]);
    expect(run('cp nope.txt x.txt')).toEqual(["Copy-Item: Cannot find path 'C:\\Users\\user\\nope.txt' because it does not exist."]);
    expect(run('rm nope.txt')).toEqual(["Remove-Item: Cannot find path 'C:\\Users\\user\\nope.txt' because it does not exist."]);
    // One bare word per position: Path (and Destination); a list is written with commas.
    const two = ['Set-Content a.txt a', 'Set-Content b.txt b'];
    expect(run(...two, 'mv a.txt b.txt Documents')).toEqual(["Move-Item: A positional parameter cannot be found that accepts argument 'Documents'."]);
    expect(run(...two, 'cp a.txt b.txt Documents')).toEqual(["Copy-Item: A positional parameter cannot be found that accepts argument 'Documents'."]);
    expect(run(...two, 'rm a.txt b.txt')).toEqual(["Remove-Item: A positional parameter cannot be found that accepts argument 'b.txt'."]);
    expect(run(...two, 'mv -Path a.txt b.txt Documents')).toEqual(["Move-Item: A positional parameter cannot be found that accepts argument 'Documents'."]);
    expect(run(...two, 'rm a.txt, b.txt', 'Get-ChildItem -Name -File')).toEqual(['.bashrc', '.profile', '.zshrc']);
    expect(run(...two, 'rm -- a.txt', 'Get-ChildItem -Name -File')).toEqual(['.bashrc', '.profile', '.zshrc', 'b.txt']);
    expect(run('ls Documents *.md extra')).toEqual(["Get-ChildItem: A positional parameter cannot be found that accepts argument 'extra'."]);
    // -r is -Recurse for all three.
    expect(run('cp -r Documents docs2', 'Get-ChildItem -Name docs2')).toEqual(['notes.txt', 'rapport.md']);
    expect(run('rm -r Documents', 'Get-ChildItem -Name -Directory')).toEqual(['Downloads', 'projets']);
  });

  // pwsh 7 (20 December 2026): -Path takes wildcards, without regard to case;
  // no match = nothing done, no message; -LiteralPath keeps the `*` as a name.
  it('Move-Item, Copy-Item and Remove-Item expand the wildcards of -Path; New-Item and mkdir take a list', () => {
    const files = ['Set-Content Downloads/a.pdf a', 'Set-Content Downloads/b.PDF b', 'Set-Content Downloads/c.jpg c', 'mkdir Downloads/factures'];
    expect(run(...files, 'Move-Item Downloads/*.pdf Downloads/factures', 'Get-ChildItem -Name Downloads/factures')).toEqual(['a.pdf', 'b.PDF']);
    expect(run(...files, 'Move-Item Downloads\\*.xyz Downloads/factures')).toEqual([]);
    expect(run(...files, 'Move-Item C:\\Users\\user\\Downloads\\*.jpg Documents', 'Get-ChildItem -Name Documents')).toEqual(['c.jpg', 'notes.txt', 'rapport.md']);
    expect(run(...files, 'Copy-Item Documents/*.md Downloads', 'Get-ChildItem -Name -File Downloads')).toEqual(['a.pdf', 'b.PDF', 'c.jpg', 'rapport.md']);
    expect(run(...files, 'Remove-Item Downloads/?.jpg', 'Get-ChildItem -Name -File Downloads')).toEqual(['a.pdf', 'b.PDF']);
    expect(run('mkdir Downloads\\a, Downloads\\b', 'New-Item -ItemType File Downloads\\x.pdf,Downloads\\y.jpg', 'Get-ChildItem -Name Downloads')).toEqual(['a', 'b', 'x.pdf', 'y.jpg']);
    expect(run(...files, 'Move-Item -LiteralPath Downloads/*.pdf Documents')).toEqual(["Move-Item: Cannot find path 'C:\\Users\\user\\Downloads\\*.pdf' because it does not exist."]);
  });

  it('Remove-Item deletes an empty folder without -Recurse, and does not pretend to ask for a full one', () => {
    expect(run('mkdir vide', 'rm vide', 'Get-ChildItem -Name -Directory')).toEqual(['Documents', 'Downloads', 'projets']);
    const full = processCommand(createInitialState(), 'Remove-Item Documents', 'windows');
    expect(full.lines.map((l) => l.type)).toEqual(['info']);
    expect(processCommand(full.newState, 'Get-ChildItem -Name Documents', 'windows').lines.map((l) => l.text)).toEqual(['notes.txt', 'rapport.md']);
  });

  it('Copy-Item copies a folder without -Recurse, empty', () => {
    expect(run('Copy-Item Documents vide', 'Get-ChildItem -Name vide')).toEqual([]);
    expect(run('Copy-Item Documents vide', 'Get-ChildItem -Name -Directory')).toEqual(['Documents', 'Downloads', 'projets', 'vide']);
    // Several at once: each folder arrives empty, each file whole.
    expect(run('mkdir la', 'Copy-Item Documents, projets, Documents\\notes.txt la', 'Get-ChildItem -Recurse -Name la').sort()).toEqual(['Documents', 'notes.txt', 'projets']);
  });

  // New-Item also prints the item it made; that table is not simulated yet, so only the absence of an error is checked.
  it('-Force: New-Item replaces a file with an empty one, and accepts a folder that exists', () => {
    const errorsOf = (...cmds: string[]) => {
      let state = createInitialState();
      let errors: string[] = [];
      for (const c of cmds) {
        const r = processCommand(state, c, 'windows');
        state = r.newState;
        errors = r.lines.filter((l) => l.type === 'error').map((l) => l.text);
      }
      return errors;
    };
    expect(errorsOf('Set-Content a.txt hello', 'New-Item -Force a.txt')).toEqual([]);
    expect(run('Set-Content a.txt hello', 'New-Item -Force a.txt', 'Get-ChildItem a.txt').slice(-2)).toEqual(['-a---           3/30/2026 10:00 AM              0 a.txt', '']);
    expect(errorsOf('New-Item -ItemType Directory -Force projets')).toEqual([]);
    expect(errorsOf('mkdir -Force projets')).toEqual([]);
  });

  it('file cmdlets fail with PowerShell 7.6 messages, not GNU ones (en-US, 1 October 2026)', () => {
    const before = ['Set-Content ci.yml "name: CI"', 'Set-Content a.txt "a"', 'New-Item -ItemType Directory docs'];
    expect(run(...before, 'New-Item -ItemType Directory docs')).toEqual(['New-Item: An item with the specified name C:\\Users\\user\\docs already exists.']);
    expect(run(...before, 'mkdir docs')).toEqual(['New-Item: An item with the specified name C:\\Users\\user\\docs already exists.']);
    expect(run(...before, 'New-Item a.txt')).toEqual(["New-Item: The file 'C:\\Users\\user\\a.txt' already exists."]);
    expect(run(...before, 'New-Item -ItemType File nope/x.txt')).toEqual(["New-Item: Could not find a part of the path 'C:\\Users\\user\\nope\\x.txt'."]);
    expect(run(...before, 'Move-Item ci.yml gh/workflows/')).toEqual(['Move-Item: Could not find a part of the path.']);
    expect(run(...before, 'Move-Item nofile.yml docs')).toEqual(["Move-Item: Cannot find path 'C:\\Users\\user\\nofile.yml' because it does not exist."]);
    expect(run(...before, 'Copy-Item nofile.txt docs')).toEqual(["Copy-Item: Cannot find path 'C:\\Users\\user\\nofile.txt' because it does not exist."]);
    expect(run(...before, 'Remove-Item nofile.txt')).toEqual(["Remove-Item: Cannot find path 'C:\\Users\\user\\nofile.txt' because it does not exist."]);
    expect(run('cd nope')).toEqual(["Set-Location: Cannot find path 'C:\\Users\\user\\nope' because it does not exist."]);
  });

  it('Move-Item refuses to overwrite a file without -Force, and renames to a missing dir/', () => {
    const before = ['Set-Content ci.yml "name: CI"', 'Set-Content a.txt "a"', 'New-Item -ItemType Directory docs'];
    expect(run(...before, 'Move-Item ci.yml a.txt')).toEqual(['Move-Item: Cannot create a file when that file already exists.']);
    expect(run(...before, 'Move-Item ci.yml a.txt -Force', 'Get-Content a.txt')).toEqual(['name: CI']);
    // docs exists, docs/sub does not: the file becomes docs\sub (PowerShell 7.6).
    expect(run(...before, 'Move-Item ci.yml docs/sub/', 'Get-ChildItem -Name -File docs')).toEqual(['sub']);
  });

  it('ls on Linux and macOS is still GNU / BSD ls', () => {
    expect(processCommand(createInitialState(), 'ls', 'linux').lines.map((l) => l.text)).toEqual(['Documents  Downloads  projets']);
  });
});

describe('PowerShell aliases — file operations', () => {
  it('Get-Content reads a file', () => {
    const state = createInitialState();
    const result = processCommand(state, 'Get-Content Documents/notes.txt', 'windows');
    expect(result.lines.some((l) => l.text.includes('Mes notes'))).toBe(true);
  });

  it('gc is an alias for Get-Content', () => {
    const state = createInitialState();
    const r1 = processCommand(state, 'Get-Content Documents/notes.txt', 'windows');
    const r2 = processCommand(state, 'gc Documents/notes.txt', 'windows');
    expect(r1.lines).toEqual(r2.lines);
  });

  it('New-Item creates a file', () => {
    const state = createInitialState();
    const result = processCommand(state, 'New-Item -ItemType File -Name test.txt', 'windows');
    expect(result.lines[0]?.type).not.toBe('error');
    // File should now exist
    const check = processCommand(result.newState, 'Get-Content test.txt', 'windows');
    expect(check.lines[0]?.type).not.toBe('error');
  });

  it('New-Item creates a directory', () => {
    const state = createInitialState();
    const result = processCommand(state, 'New-Item -ItemType Directory -Name newfolder', 'windows');
    expect(result.lines[0]?.type).not.toBe('error');
    const check = processCommand(result.newState, 'Get-ChildItem', 'windows');
    expect(check.lines.map((l) => l.text).join(' ')).toContain('newfolder');
  });

  it('Copy-Item copies a file', () => {
    const state = createInitialState();
    const result = processCommand(state, 'Copy-Item Documents/notes.txt Documents/notes-bak.txt', 'windows');
    expect(result.lines[0]?.type).not.toBe('error');
  });

  it('Remove-Item deletes a file', () => {
    const state = createInitialState();
    const after = processCommand(state, 'Remove-Item Documents/notes.txt', 'windows');
    expect(after.lines[0]?.type).not.toBe('error');
    const check = processCommand(after.newState, 'Get-Content Documents/notes.txt', 'windows');
    expect(check.lines[0]?.type).toBe('error');
  });

  it('del is an alias for Remove-Item', () => {
    const state = createInitialState();
    const result = processCommand(state, 'del Documents/notes.txt', 'windows');
    expect(result.lines[0]?.type).not.toBe('error');
  });
});

describe('PowerShell aliases — processes & search', () => {
  it('Get-Process returns process list', () => {
    const state = createInitialState();
    const result = processCommand(state, 'Get-Process', 'windows');
    expect(result.lines.some((l) => l.text.includes('ProcessName') || l.text.includes('pwsh'))).toBe(true);
  });

  // Real messages of PowerShell 7 and taskkill; a successful Stop-Process prints nothing.
  it('Stop-Process and taskkill really stop the process', () => {
    for (const command of ['Stop-Process -Name node', 'Stop-Process -Id 2048 -Force', 'Stop-Process -Force -Name node', 'kill 2048', 'Get-Process node | Stop-Process']) {
      const stopped = processCommand(createInitialState(), command, 'windows');
      expect(stopped.lines, command).toEqual([]);
      const after = processCommand(stopped.newState, 'Get-Process', 'windows').lines.map((l) => l.text).join('\n');
      expect(after, command).not.toMatch(/node/);
      expect(after, command).toMatch(/WindowsTerminal/);
    }
    for (const [command, sentence] of [
      ['taskkill /PID 2048 /F', 'SUCCESS: The process with PID 2048 has been terminated.'],
      ['taskkill /F /IM node.exe', 'SUCCESS: The process "node.exe" with PID 2048 has been terminated.'],
    ] as const) {
      const stopped = processCommand(createInitialState(), command, 'windows');
      expect(stopped.lines[0].text).toBe(sentence);
      expect(processCommand(stopped.newState, 'tasklist', 'windows').lines.map((l) => l.text).join('\n')).not.toMatch(/node\.exe/);
    }
  });

  it('Get-Process and Stop-Process read -Id, -Name, lists and wildcards; kill is an alias, piped too', () => {
    const text = (command: string) => processCommand(createInitialState(), command, 'windows').lines.map((l) => l.text).join('\n');
    expect(text('Get-Process -Id 2048')).toMatch(/2048 +1 node/);
    expect(text('Get-Process -Name node')).toMatch(/2048 +1 node/);
    expect(text('Get-Process n*')).toMatch(/2048 +1 node/);
    expect(text('Get-Process node,pwsh')).toMatch(/2048 +1 node[\s\S]*5678 +1 pwsh/);
    expect(text('Get-Process -Id 9999')).toBe('Get-Process: Cannot find a process with the process identifier 9999.');
    for (const command of ['Get-Process node | kill', 'gps node | spps', 'Stop-Process -Id 2048,9998', 'Stop-Process -Name n*']) {
      const after = processCommand(processCommand(createInitialState(), command, 'windows').newState, 'Get-Process', 'windows');
      expect(after.lines.map((l) => l.text).join('\n'), command).not.toMatch(/node/);
    }
    // Not a Get-Process table: nothing to stop (tasklist rows used to give the PID « 8 » of « 8 K »).
    expect(text('tasklist | Stop-Process')).toBe('');
    // Without a parameter name Stop-Process expects an Id, and taskkill nothing at all.
    expect(processCommand(createInitialState(), 'Stop-Process node', 'windows').lines[0].type).toBe('error');
    expect(processCommand(createInitialState(), 'taskkill 2048', 'windows').lines[0].text).toBe('ERROR: Invalid syntax. Neither /FI nor /PID nor /IM were specified.');
  });

  it('Stop-Process on a missing process is an error, and a switch is never the target', () => {
    const state = createInitialState();
    expect(processCommand(state, 'Stop-Process -Id 9999', 'windows').lines[0].text).toBe('Stop-Process: Cannot find a process with the process identifier 9999.');
    expect(processCommand(state, 'Stop-Process -Name zz', 'windows').lines[0].text).toBe('Stop-Process: Cannot find a process with the name "zz". Verify the process name and call the cmdlet again.');
    expect(processCommand(state, 'taskkill /PID 9999', 'windows').lines[0].text).toBe('ERROR: The process "9999" not found.');
    expect(processCommand(state, 'Get-Process zz', 'windows').lines[0].type).toBe('error');
    expect(processCommand(state, 'Stop-Process -Force', 'windows').lines[0].type).toBe('error');
    // The terminal the learner types in stays.
    const self = processCommand(state, 'Stop-Process -Name pwsh', 'windows');
    expect(self.lines[0].type).toBe('info');
    expect(self.newState.processes).toBeUndefined();
  });

  it('Select-String searches in files', () => {
    const state = createInitialState();
    const result = processCommand(state, 'Select-String "notes" Documents/notes.txt', 'windows');
    expect(result.lines.length).toBeGreaterThan(0);
  });

  it('cls clears the terminal', () => {
    const state = createInitialState();
    const result = processCommand(state, 'cls', 'windows');
    expect(result.clear).toBe(true);
  });
});

describe('macOS-specific commands', () => {
  it('open simulates opening a file', () => {
    const state = createInitialState();
    const result = processCommand(state, 'open Documents/notes.txt');
    expect(result.lines[0].type).toBe('success');
  });

  it('brew install simulates package install', () => {
    const state = createInitialState('macos');
    const result = processCommand(state, 'brew install tree', 'macos');
    expect(result.lines.some((l) => l.text.includes('tree'))).toBe(true);
    expect(result.newState.lastStatus ?? 0).toBe(0);
    expect(processCommand(result.newState, 'brew list', 'macos').lines[0].text).toContain('tree');
  });

  it('brew list shows installed packages', () => {
    const state = createInitialState('macos');
    const result = processCommand(state, 'brew list', 'macos');
    expect(result.lines[0].text).toContain('git');
  });

  it('is a Mac program: Ubuntu does not have it', () => {
    expect(processCommand(createInitialState(), 'brew list', 'linux').lines[0].text).toContain('commande introuvable');
  });
});

describe('PowerShell names in bash and zsh', () => {
  it.each(['Get-ChildItem', 'Set-Location Documents', 'Get-Process', 'gci', 'sls a b', 'winget list', 'cls', 'ls | Where-Object { $_ }'])('%s is not found', (line) => {
    for (const env of ['linux', 'macos'] as const) {
      const result = processCommand(createInitialState(env), line, env);
      expect(result.lines.map((l) => l.text).join('\n'), env).toContain('commande introuvable');
    }
  });

  it('keeps apt-get, dir and ssh-keygen, which Unix knows', () => {
    for (const line of ['apt-get update', 'dir', 'ssh-keygen -t ed25519']) {
      expect(processCommand(createInitialState(), line, 'linux').lines.map((l) => l.text).join('\n')).not.toContain('commande introuvable');
    }
  });
});

describe('Windows package manager', () => {
  it('winget install simulates package install', () => {
    const state = createInitialState('windows');
    const result = processCommand(state, 'winget install vim.vim', 'windows');
    expect(result.lines.some((l) => l.text.includes('Vim'))).toBe(true);
    expect(processCommand(result.newState, 'winget list', 'windows').lines.some((l) => l.text.includes('vim.vim'))).toBe(true);
  });

  it('winget says when a program is already there', () => {
    const result = processCommand(createInitialState('windows'), 'winget install git', 'windows');
    expect(result.lines[0].text).toContain('already installed');
  });

  it('winget list shows installed packages', () => {
    const state = createInitialState();
    const result = processCommand(state, 'winget list', 'windows');
    expect(result.lines.some((l) => l.text.includes('Git'))).toBe(true);
  });
});

// ─── help — contextual (env-aware) ───────────────────────────────────────────

describe('help — no args, env-specific command list', () => {
  it('linux: contains bash commands', () => {
    const state = makeState();
    const text = processCommand(state, 'help', 'linux').lines.map((l) => l.text).join('\n');
    expect(text).toContain('pwd');
    expect(text).toContain('grep');
    expect(text).toContain('chmod');
    expect(text).toContain('uname');
  });

  it('windows: contains PowerShell commands', () => {
    const state = makeState();
    const text = processCommand(state, 'help', 'windows').lines.map((l) => l.text).join('\n');
    expect(text).toContain('Get-Location');
    expect(text).toContain('Get-ChildItem');
    expect(text).toContain('winget');
    expect(text).not.toContain('uname');
  });

  it('macos: contains macOS-specific commands', () => {
    const state = makeState();
    const text = processCommand(state, 'help', 'macos').lines.map((l) => l.text).join('\n');
    expect(text).toContain('brew');
    expect(text).toContain('open');
    expect(text).toContain('pbcopy');
    expect(text).not.toContain('uname -a\n');
  });
});

// ─── help — Tip section (THI-39: "apprendre à apprendre") ────────────────────

describe('help — Tip section per environment', () => {
  it('linux: tip mentions man and --help', () => {
    const state = makeState();
    const text = processCommand(state, 'help', 'linux').lines.map((l) => l.text).join('\n');
    expect(text).toContain('man <commande>');
    expect(text).toContain('--help');
  });

  it('linux: tip mentions whatis and apropos', () => {
    const state = makeState();
    const text = processCommand(state, 'help', 'linux').lines.map((l) => l.text).join('\n');
    expect(text).toContain('whatis');
    expect(text).toContain('apropos');
  });

  it('macos: tip mentions man and --help', () => {
    const state = makeState();
    const text = processCommand(state, 'help', 'macos').lines.map((l) => l.text).join('\n');
    expect(text).toContain('man <commande>');
    expect(text).toContain('--help');
  });

  it('macos: tip mentions whatis and apropos', () => {
    const state = makeState();
    const text = processCommand(state, 'help', 'macos').lines.map((l) => l.text).join('\n');
    expect(text).toContain('whatis');
    expect(text).toContain('apropos');
  });

  it('windows: tip mentions Get-Help and -?', () => {
    const state = makeState();
    const text = processCommand(state, 'help', 'windows').lines.map((l) => l.text).join('\n');
    expect(text).toContain('Get-Help');
    expect(text).toContain('-?');
  });

  it('windows: tip mentions Get-Command and Get-Member', () => {
    const state = makeState();
    const text = processCommand(state, 'help', 'windows').lines.map((l) => l.text).join('\n');
    expect(text).toContain('Get-Command');
    expect(text).toContain('Get-Member');
  });

  it('linux and windows tips are different', () => {
    const state = makeState();
    const linuxText = processCommand(state, 'help', 'linux').lines.map((l) => l.text).join('\n');
    const windowsText = processCommand(state, 'help', 'windows').lines.map((l) => l.text).join('\n');
    expect(linuxText).not.toContain('Get-Help');
    expect(windowsText).not.toContain('apropos');
  });

  it('tip section separator is present in all envs', () => {
    const state = makeState();
    for (const env of ['linux', 'macos', 'windows'] as const) {
      const text = processCommand(state, 'help', env).lines.map((l) => l.text).join('\n');
      expect(text).toContain('💡');
    }
  });
});

describe('help <cmd> — targeted contextual help', () => {
  it('returns synopsis and description for a known command', () => {
    const state = makeState();
    const result = processCommand(state, 'help ls', 'linux');
    const text = result.lines.map((l) => l.text).join('\n');
    expect(text).toContain('ls');
    expect(text).toContain('-l');
    expect(text).toContain('-a');
  });

  it('returns linux examples for linux env', () => {
    const state = makeState();
    const text = processCommand(state, 'help ls', 'linux').lines.map((l) => l.text).join('\n');
    // `ls -la` is the answer of an exercise: the help shows another one.
    expect(text).toContain('ls -lh');
  });

  it('returns windows examples for windows env', () => {
    const state = makeState();
    const text = processCommand(state, 'help ls', 'windows').lines.map((l) => l.text).join('\n');
    expect(text).toContain('Get-ChildItem');
  });

  it('resolves PowerShell alias to correct help entry', () => {
    const state = makeState();
    const r1 = processCommand(state, 'help ls', 'windows');
    const r2 = processCommand(state, 'help get-childitem', 'windows');
    const r3 = processCommand(state, 'help dir', 'windows');
    const t1 = r1.lines.map((l) => l.text).join('\n');
    const t2 = r2.lines.map((l) => l.text).join('\n');
    const t3 = r3.lines.map((l) => l.text).join('\n');
    expect(t1).toContain('Get-ChildItem');
    expect(t2).toContain('Get-ChildItem');
    expect(t3).toContain('Get-ChildItem');
  });

  it('returns error for unknown command', () => {
    const state = makeState();
    const result = processCommand(state, 'help unknowncmd', 'linux');
    expect(result.lines[0].type).toBe('error');
    expect(result.lines[0].text).toContain('unknowncmd');
  });

  it('resolves rm aliases (del, erase, remove-item)', () => {
    const state = makeState();
    ['del', 'erase', 'remove-item', 'ri'].forEach((alias) => {
      const text = processCommand(state, `help ${alias}`, 'windows').lines.map((l) => l.text).join('\n');
      expect(text).toContain('Remove-Item');
    });
  });
});

describe('man — delegates to contextual help', () => {
  it('man ls returns help for ls', () => {
    const state = makeState();
    const text = processCommand(state, 'man ls', 'linux').lines.map((l) => l.text).join('\n');
    expect(text).toContain('ls');
    expect(text).toContain('-l');
  });

  it('man grep returns grep help', () => {
    const state = makeState();
    const text = processCommand(state, 'man grep', 'linux').lines.map((l) => l.text).join('\n');
    expect(text).toContain('grep');
    expect(text).toContain('-n');
    expect(text).toContain('-i');
  });

  it('man without args returns error', () => {
    const state = makeState();
    const result = processCommand(state, 'man');
    expect(result.lines[0].type).toBe('error');
  });

  it('man on unknown command returns error', () => {
    const state = makeState();
    const result = processCommand(state, 'man notacommand');
    expect(result.lines[0].type).toBe('error');
  });
});

// ─── uname — env-aware ───────────────────────────────────────────────────────

// ─── displayPathForEnv — terminal profile ────────────────────────────────────

describe('displayPathForEnv — path formatting per env', () => {
  const home = ['home', 'user'];
  const deep = ['home', 'user', 'Documents'];
  const root = ['tmp'];

  it('linux home → ~', () => {
    expect(displayPathForEnv(home, 'linux')).toBe('~');
  });

  it('linux subdir → ~/Documents', () => {
    expect(displayPathForEnv(deep, 'linux')).toBe('~/Documents');
  });

  it('linux non-home → /tmp', () => {
    expect(displayPathForEnv(root, 'linux')).toBe('/tmp');
  });

  it('macos home → ~ (same as linux)', () => {
    expect(displayPathForEnv(home, 'macos')).toBe('~');
  });

  it('macos subdir → ~/Documents', () => {
    expect(displayPathForEnv(deep, 'macos')).toBe('~/Documents');
  });

  it('windows home → C:\\Users\\user', () => {
    expect(displayPathForEnv(home, 'windows')).toBe('C:\\Users\\user');
  });

  it('windows subdir → C:\\Users\\user\\Documents', () => {
    expect(displayPathForEnv(deep, 'windows')).toBe('C:\\Users\\user\\Documents');
  });

  it('windows non-home → C:\\tmp', () => {
    expect(displayPathForEnv(root, 'windows')).toBe('C:\\tmp');
  });
});

describe('pwd — env-aware path output', () => {
  // A real pwd prints the absolute path; only the prompt shortens it to ~ (THI-353).
  it('linux → /home/user for home directory', () => {
    const state = createInitialState();
    const result = processCommand(state, 'pwd', 'linux');
    expect(result.lines[0].text).toBe('/home/user');
  });

  it('macos → /Users/user for home directory', () => {
    const state = createInitialState();
    const result = processCommand(state, 'pwd', 'macos');
    expect(result.lines[0].text).toBe('/Users/user');
  });

  it('windows → C:\\Users\\user for home directory', () => {
    const state = createInitialState();
    const result = processCommand(state, 'pwd', 'windows');
    expect(result.lines[3].text).toBe('C:\\Users\\user');
  });

  it('windows after cd → shows Windows-style path', () => {
    const state = createInitialState();
    const after = processCommand(state, 'cd Documents', 'windows');
    const result = processCommand(after.newState, 'pwd', 'windows');
    expect(result.lines[3].text).toBe('C:\\Users\\user\\Documents');
  });

  it('Get-Location on windows → Windows-style path', () => {
    const state = createInitialState();
    const result = processCommand(state, 'Get-Location', 'windows');
    expect(result.lines[3].text).toBe('C:\\Users\\user');
  });

  it('gl alias on windows → Windows-style path', () => {
    const state = createInitialState();
    const result = processCommand(state, 'gl', 'windows');
    expect(result.lines[3].text).toBe('C:\\Users\\user');
  });
});

describe('uname — env-aware', () => {
  it('linux: returns Linux', () => {
    const state = makeState();
    expect(processCommand(state, 'uname', 'linux').lines[0].text).toBe('Linux');
  });

  it('linux -a: returns full Linux info', () => {
    const state = makeState();
    const text = processCommand(state, 'uname -a', 'linux').lines[0].text;
    expect(text).toContain('Linux');
    expect(text).toContain('GNU/Linux');
  });

  it('macos: returns Darwin', () => {
    const state = makeState();
    expect(processCommand(state, 'uname', 'macos').lines[0].text).toBe('Darwin');
  });

  it('macos -a: returns Darwin kernel info', () => {
    const state = makeState();
    const text = processCommand(state, 'uname -a', 'macos').lines[0].text;
    expect(text).toContain('Darwin');
  });

  it('windows: returns error (not available)', () => {
    const state = makeState();
    const result = processCommand(state, 'uname', 'windows');
    expect(result.lines[0].type).toBe('error');
  });
});

// ─── Module 7: Variables & Scripts — engine commands ─────────────────────────

describe('export — set environment variable', () => {
  it('export VAR=value sets the variable', () => {
    const state = makeState();
    const result = processCommand(state, 'export GREETING=Hello', 'linux');
    expect(result.newState.envVars['GREETING']).toBe('Hello');
  });

  it('export with quotes strips them', () => {
    const state = makeState();
    const result = processCommand(state, 'export NODE_ENV="production"', 'linux');
    expect(result.newState.envVars['NODE_ENV']).toBe('production');
  });

  it('export with no args lists all variables', () => {
    const state = makeState();
    const result = processCommand(state, 'export', 'linux');
    const text = result.lines.map((l) => l.text).join('\n');
    expect(text).toContain('PATH');
  });

  it('export with invalid name returns error', () => {
    const state = makeState();
    const result = processCommand(state, 'export 1INVALID=val', 'linux');
    expect(result.lines[0].type).toBe('error');
  });

  it('export does not exist in PowerShell: not found, with the equivalent', () => {
    const state = makeState();
    const result = processCommand(state, 'export GREETING=Hello', 'windows');
    expect(result.status).toBe(127);
    expect(result.lines.map((l) => l.type)).toEqual(['error', 'info']);
    expect(result.lines[1].text).toContain('$env:');
  });
});

describe('env — list environment variables', () => {
  it('env lists all KEY=value pairs', () => {
    const state = makeState();
    const result = processCommand(state, 'env', 'linux');
    const text = result.lines.map((l) => l.text).join('\n');
    expect(text).toContain('PATH=');
    expect(text).toContain('USER=user');
  });

  it('env output has one line per variable', () => {
    const state = makeState();
    const result = processCommand(state, 'env', 'linux');
    expect(result.lines.length).toBeGreaterThan(0);
    result.lines.forEach((l) => expect(l.text).toContain('='));
  });
});

describe('printenv — print specific variables', () => {
  it('printenv PATH returns its value', () => {
    const state = makeState();
    const result = processCommand(state, 'printenv PATH', 'linux');
    expect(result.lines[0].text).toBe('/usr/local/bin:/usr/bin:/bin');
  });

  it('printenv with no args lists all variables', () => {
    const state = makeState();
    const result = processCommand(state, 'printenv', 'linux');
    expect(result.lines.length).toBeGreaterThan(0);
  });

  it('printenv UNDEFINED returns no output lines', () => {
    const state = makeState();
    const result = processCommand(state, 'printenv UNDEFINED_VAR_XYZ', 'linux');
    expect(result.lines.length).toBe(0);
  });
});

describe('echo — $VAR interpolation', () => {
  it('echo $PATH expands to the PATH value', () => {
    const state = makeState();
    const result = processCommand(state, 'echo $PATH', 'linux');
    expect(result.lines[0].text).toBe('/usr/local/bin:/usr/bin:/bin');
  });

  it('echo $USER returns username', () => {
    const state = makeState();
    const result = processCommand(state, 'echo $USER', 'linux');
    expect(result.lines[0].text).toBe('user');
  });

  it('echo $env:PATH (PowerShell) expands to PATH value', () => {
    const state = makeState();
    const result = processCommand(state, 'echo $env:PATH', 'windows');
    expect(result.lines[0].text).toBe('/usr/local/bin:/usr/bin:/bin');
  });

  it('echo $UNDEFINED returns empty string', () => {
    const state = makeState();
    const result = processCommand(state, 'echo $UNDEFINED_XYZ', 'linux');
    expect(result.lines[0].text).toBe('');
  });
});

describe('source — reload config file', () => {
  it('source ~/.bashrc returns success', () => {
    const state = makeState();
    const result = processCommand(state, 'source ~/.bashrc', 'linux');
    expect(result.lines[0].type).toBe('success');
    expect(result.lines[0].text).toContain('loaded');
  });

  it('. ~/.profile (dot operator) returns success', () => {
    const state = makeState();
    const result = processCommand(state, '. ~/.profile', 'linux');
    expect(result.lines[0].type).toBe('success');
  });
});

describe('crontab — task scheduling', () => {
  it('crontab -l lists scheduled tasks', () => {
    const state = makeState();
    const result = processCommand(state, 'crontab -l', 'linux');
    expect(result.lines.length).toBeGreaterThan(0);
    const text = result.lines.map((l) => l.text).join('\n');
    expect(text).toContain('tâches');
  });

  it('crontab -e returns info about editor', () => {
    const state = makeState();
    const result = processCommand(state, 'crontab -e', 'linux');
    expect(result.lines[0].type).toBe('info');
  });

  it('crontab -r returns success', () => {
    const state = makeState();
    const result = processCommand(state, 'crontab -r', 'linux');
    expect(result.lines[0].type).toBe('success');
  });

  it('crontab without args returns error', () => {
    const state = makeState();
    const result = processCommand(state, 'crontab', 'linux');
    expect(result.lines[0].type).toBe('error');
  });
});

describe('PowerShell $env: variable handling', () => {
  it('$env:VAR = "value" sets a variable', () => {
    const state = makeState();
    const result = processCommand(state, '$env:GREETING = "Hello"', 'windows');
    expect(result.newState.envVars['GREETING']).toBe('Hello');
    // Real PowerShell 7 prints nothing for an assignment (0 bytes, checked 26/09/2026);
    // the simulator used to print a success line the real shell never shows.
    expect(result.lines).toEqual([]);
  });

  it('$env:PATH reads the PATH variable', () => {
    const state = makeState();
    const result = processCommand(state, '$env:PATH', 'windows');
    expect(result.lines[0].text).toBe('/usr/local/bin:/usr/bin:/bin');
  });

  it('$env:UNDEFINED returns error', () => {
    const state = makeState();
    const result = processCommand(state, '$env:UNDEFINED_XYZ', 'windows');
    expect(result.lines[0].type).toBe('error');
  });
});

describe('Get-ChildItem Env: — PowerShell env listing', () => {
  it('Get-ChildItem Env: lists all env variables', () => {
    const state = makeState();
    const result = processCommand(state, 'Get-ChildItem Env:', 'windows');
    const text = result.lines.map((l) => l.text).join('\n');
    expect(text).toContain('PATH');
    expect(text).toContain('USER');
  });
});

// ─── Module 4: Permissions — new commands ─────────────────────────────────────

// Expected messages: GNU coreutils 9 as a non-root user (captured on 14 December 2026).
describe('chown / chgrp — change file ownership', () => {
  const run = (commands: string[], env: 'linux' | 'macos' = 'linux') => {
    let state = createInitialState();
    let lines: OutputLine[] = [];
    for (const command of commands) {
      const out = processCommand(state, command, env);
      state = out.newState;
      lines = out.lines;
    }
    return { state, lines, text: lines.map((l) => l.text).join('\n') };
  };
  const errorsOnly = (lines: OutputLine[]) => lines.filter((l) => l.type === 'error').map((l) => l.text);

  it('without sudo, giving a file to someone else is refused and nothing changes', () => {
    const r = run(['chown alice Documents/notes.txt']);
    expect(errorsOnly(r.lines)).toEqual(["chown: changing ownership of 'Documents/notes.txt': Operation not permitted"]);
    expect(run(['chown alice Documents/notes.txt', 'ls -l Documents/notes.txt']).text).toMatch(/ user user /);
    expect(errorsOnly(run(['chgrp devs Documents/notes.txt']).lines)).toEqual(["chgrp: changing group of 'Documents/notes.txt': Operation not permitted"]);
  });

  it('with sudo the owner and the group really change, silently', () => {
    expect(errorsOnly(run(['sudo chown alice:devs Documents/notes.txt']).lines)).toEqual([]);
    expect(run(['sudo chown alice:devs Documents/notes.txt']).lines.filter((l) => l.type !== 'info')).toEqual([]);
    expect(run(['sudo chown alice:devs Documents/notes.txt', 'ls -l Documents/notes.txt']).text).toMatch(/ alice devs /);
    expect(run(['sudo chown alice Documents/notes.txt', 'ls -l Documents/notes.txt']).text).toMatch(/ alice user /);
    expect(run(['sudo chown :devs Documents/notes.txt', 'ls -l Documents/notes.txt']).text).toMatch(/ user devs /);
    expect(run(['sudo chgrp devs Documents/notes.txt', 'ls -l Documents/notes.txt']).text).toMatch(/ user devs /);
  });

  it('-R reaches the files of a directory', () => {
    expect(run(['sudo chown -R alice Documents', 'ls -l Documents/notes.txt']).text).toMatch(/ alice user /);
    expect(run(['sudo chown alice Documents', 'ls -l Documents/notes.txt']).text).toMatch(/ user user /);
  });

  it('a change that changes nothing is allowed without sudo', () => {
    expect(run(['chown user Documents/notes.txt']).lines).toEqual([]);
    expect(run(['chown user:user Documents/notes.txt']).lines).toEqual([]);
  });

  it('reports a missing file, an unknown account and a missing operand', () => {
    expect(run(['chown root nope.txt']).text).toBe("chown: cannot access 'nope.txt': No such file or directory");
    expect(run(['chown bobxyz Documents/notes.txt']).text).toBe("chown: invalid user: 'bobxyz'");
    expect(run(['chgrp zzgrp Documents/notes.txt']).text).toBe("chgrp: invalid group: 'zzgrp'");
    const help = (tool: string) => `\nTry '${tool} --help' for more information.`;
    expect(run(['chown']).text).toBe(`chown: missing operand${help('chown')}`);
    expect(run(['chown root']).text).toBe(`chown: missing operand after 'root'${help('chown')}`);
    expect(run(['chgrp root']).text).toBe(`chgrp: missing operand after 'root'${help('chgrp')}`);
    expect(run(['chown -Z user Documents/notes.txt']).text).toBe(`chown: invalid option -- 'Z'${help('chown')}`);
    expect(run(['chown ghost:user Documents/notes.txt']).text).toBe("chown: invalid user: 'ghost:user'");
    expect(run(['chown user:ghost Documents/notes.txt']).text).toBe("chown: invalid group: 'user:ghost'");
    expect(run(['chown :devs Documents/notes.txt']).text).toBe("chown: changing group of 'Documents/notes.txt': Operation not permitted");
  });

  it('-R without sudo names every entry it could not change, content first', () => {
    const r = run(['mkdir -p d/sub', 'touch d/sub/g.txt', 'chown -R alice d']);
    expect(errorsOnly(r.lines)).toEqual([
      "chown: changing ownership of 'd/sub/g.txt': Operation not permitted",
      "chown: changing ownership of 'd/sub': Operation not permitted",
      "chown: changing ownership of 'd': Operation not permitted",
    ]);
  });

  it('what sudo creates belongs to root, a copy belongs to whoever copies', () => {
    expect(run(['sudo touch Documents/admin.txt', 'ls -l Documents/admin.txt']).text).toMatch(/ root root /);
    expect(run(['sudo mkdir secret', 'ls -ld secret']).text).toMatch(/ root root /);
    expect(run(['sudo chown root Documents/notes.txt', 'cp Documents/notes.txt copie.txt', 'ls -l copie.txt']).text).toMatch(/ user user /);
    // The redirection is opened by the learner's shell, not by root: the classic `sudo echo >` trap.
    expect(run(['sudo chown root Documents/notes.txt', 'sudo echo x > Documents/notes.txt']).text).toBe('bash: Documents/notes.txt: Permission denied');
    expect(run(['sudo chown root Documents/notes.txt', 'chmod 600 Documents/notes.txt']).text).toBe("chmod: changing permissions of 'Documents/notes.txt': Operation not permitted");
    expect(run(['sudo chown root Documents/notes.txt', 'sudo chmod 600 Documents/notes.txt']).lines.filter((l) => l.type === 'error')).toEqual([]);
  });

  it('macOS words its refusals the BSD way', () => {
    expect(run(['chown root Documents/notes.txt'], 'macos').text).toBe('chown: Documents/notes.txt: Operation not permitted');
    expect(run(['chown root nope.txt'], 'macos').text).toBe('chown: nope.txt: No such file or directory');
  });

  it('chown on windows returns info (not available)', () => {
    const result = processCommand(makeState(), 'chown alice file.txt', 'windows');
    expect(result.lines[0].type).toBe('info');
  });
});

describe('sudo — privilege elevation', () => {
  it('sudo whoami runs the command', () => {
    const state = makeState();
    const result = processCommand(state, 'sudo whoami', 'linux');
    expect(result.lines.length).toBeGreaterThan(0);
  });

  it('sudo -l lists authorized commands', () => {
    const state = makeState();
    const result = processCommand(state, 'sudo -l', 'linux');
    const text = result.lines.map((l) => l.text).join('\n');
    expect(text).toContain('user');
  });

  it('sudo -i opens root shell', () => {
    const state = makeState();
    const result = processCommand(state, 'sudo -i', 'linux');
    // The first sudo shows the password prompt before the root shell.
    expect(result.lines.some((l) => l.text.includes('root@'))).toBe(true);
  });

  it('sudo without args returns error', () => {
    const state = makeState();
    const result = processCommand(state, 'sudo', 'linux');
    expect(result.lines[0].type).toBe('error');
  });

  it('sudo on windows returns info (not available)', () => {
    const state = makeState();
    const result = processCommand(state, 'sudo apt update', 'windows');
    expect(result.lines[0].type).toBe('info');
  });
});

describe('get-acl / icacls — Windows ACL', () => {
  it('Get-Acl returns permissions table', () => {
    const state = makeStateWithFS();
    const result = processCommand(state, 'Get-Acl test.txt', 'windows');
    expect(result.lines.length).toBeGreaterThan(0);
    const text = result.lines.map((l) => l.text).join('\n');
    expect(text).toContain('SYSTEM');
  });

  it('icacls returns permissions table', () => {
    const result = processCommand(makeStateWithFS(), 'icacls test.txt', 'windows');
    expect(result.lines.map((l) => l.text).join('\n')).toContain('SYSTEM');
  });

  it('a missing file has no ACL to show', () => {
    const acl = processCommand(makeStateWithFS(), 'Get-Acl nope.txt', 'windows').lines;
    expect(acl).toEqual([{ text: "Get-Acl: Cannot find path 'C:\\Users\\user\\nope.txt' because it does not exist.", type: 'error' }]);
    expect(processCommand(makeStateWithFS(), 'icacls nope.txt', 'windows').lines[0])
      .toEqual({ text: 'nope.txt: The system cannot find the file specified.', type: 'error' });
  });

  it('exists on Windows only', () => {
    expect(processCommand(makeStateWithFS(), 'icacls test.txt', 'linux').lines[0].type).toBe('error');
    expect(processCommand(makeStateWithFS(), 'Get-Acl test.txt', 'macos').lines[0].type).toBe('error');
  });

  it('icacls without args returns error', () => {
    const state = makeState();
    const result = processCommand(state, 'icacls', 'windows');
    expect(result.lines[0].type).toBe('error');
  });
});

// ─── Module 5: Processus — new commands ──────────────────────────────────────

describe('top / htop — process monitoring', () => {
  it('top returns process table', () => {
    const state = makeState();
    const result = processCommand(state, 'top', 'linux');
    const text = result.lines.map((l) => l.text).join('\n');
    expect(text).toContain('PID');
    expect(text).toContain('CPU');
  });

  it('htop is also handled', () => {
    const state = makeState();
    const result = processCommand(state, 'htop', 'linux');
    expect(result.lines.length).toBeGreaterThan(0);
  });

  it('top works on macos', () => {
    const state = makeState();
    const result = processCommand(state, 'top', 'macos');
    expect(result.lines.length).toBeGreaterThan(0);
  });
});

describe('jobs — background job listing', () => {
  it('jobs returns info about no background jobs', () => {
    const state = makeState();
    const result = processCommand(state, 'jobs', 'linux');
    expect(result.lines[0].type).toBe('info');
  });
});

describe('bg / fg — foreground/background', () => {
  it('fg returns error (no job)', () => {
    const state = makeState();
    const result = processCommand(state, 'fg %1', 'linux');
    expect(result.lines[0].type).toBe('error');
  });

  it('bg returns error (no job)', () => {
    const state = makeState();
    const result = processCommand(state, 'bg %1', 'linux');
    expect(result.lines[0].type).toBe('error');
  });
});

describe('Get-Job — PowerShell background jobs', () => {
  it('Get-Job returns job table', () => {
    const state = makeState();
    const result = processCommand(state, 'Get-Job', 'windows');
    expect(result.lines.length).toBeGreaterThan(0);
  });
});

// ─── Module 6: Redirection — new commands ────────────────────────────────────

describe('tee — split output to file', () => {
  it('ls | tee file.txt returns info', () => {
    const state = makeState();
    // tee is invoked as standalone (pipe handling is separate)
    const result = processCommand(state, 'tee liste.txt', 'linux');
    expect(result.lines[0].type).toBe('info');
    expect(result.lines[0].text).toContain('liste.txt');
  });

  it('tee with nothing to copy says how to use it (the real one waits for the keyboard)', () => {
    const state = makeState();
    const result = processCommand(state, 'tee', 'linux');
    expect(result.lines[0]).toEqual({ text: 'tee copie ce qui arrive par un pipe. Par exemple : ls | tee liste.txt', type: 'info' });
  });

  it('Tee-Object is also handled (PowerShell)', () => {
    const state = makeState();
    const result = processCommand(state, 'Tee-Object -FilePath liste.txt', 'windows');
    expect(result.lines.length).toBeGreaterThan(0);
  });
});

// ─── Module 8 — Réseau & SSH ──────────────────────────────────────────────────

describe('ping', () => {
  it('returns ping statistics for a hostname', () => {
    const result = processCommand(makeState(), 'ping google.com', 'linux');
    const text = result.lines.map((l) => l.text).join('\n');
    expect(text).toContain('google.com');
    expect(text).toContain('packet loss');
  });

  it('last line has success type', () => {
    const result = processCommand(makeState(), 'ping google.com', 'linux');
    expect(result.lines[result.lines.length - 1].type).toBe('success');
  });

  it('works on windows env', () => {
    const result = processCommand(makeState(), 'ping 8.8.8.8', 'windows');
    expect(result.lines.length).toBeGreaterThan(0);
    expect(result.lines[result.lines.length - 1].type).toBe('success');
  });

  it('returns error when no host provided', () => {
    const result = processCommand(makeState(), 'ping', 'linux');
    expect(result.lines[0].type).toBe('error');
    expect(result.lines[0].text).toContain('Usage');
  });

  it('ignores flags and uses hostname', () => {
    const result = processCommand(makeState(), 'ping -c 4 google.com', 'linux');
    const text = result.lines.map((l) => l.text).join('\n');
    expect(text).toContain('google.com');
  });
});

describe('curl', () => {
  it('returns JSON output for a GET request', () => {
    const result = processCommand(makeState(), 'curl https://api.github.com', 'linux');
    const text = result.lines.map((l) => l.text).join('\n');
    expect(text).toContain('status');
  });

  it('returns HTTP headers with -I flag', () => {
    const result = processCommand(makeState(), 'curl -I https://example.com', 'linux');
    const text = result.lines.map((l) => l.text).join('\n');
    expect(text).toContain('HTTP/2 200');
    expect(text).toContain('content-type');
  });

  it('returns error when no URL provided', () => {
    const result = processCommand(makeState(), 'curl', 'linux');
    expect(result.lines[0].type).toBe('error');
  });

  it('works on macos env', () => {
    const result = processCommand(makeState(), 'curl https://api.github.com', 'macos');
    expect(result.lines.length).toBeGreaterThan(0);
  });

  it('works on windows env', () => {
    const result = processCommand(makeState(), 'curl https://api.github.com', 'windows');
    expect(result.lines.length).toBeGreaterThan(0);
  });
});

describe('wget', () => {
  it('simulates file download with success', () => {
    const result = processCommand(makeState(), 'wget https://example.com/fichier.zip', 'linux');
    const text = result.lines.map((l) => l.text).join('\n');
    expect(text).toContain('fichier.zip');
    expect(text).toContain('saved');
  });

  it('last download line has success type', () => {
    const result = processCommand(makeState(), 'wget https://example.com/file.tar.gz', 'linux');
    expect(result.lines[result.lines.length - 1].type).toBe('success');
  });

  it('returns error when no URL provided', () => {
    const result = processCommand(makeState(), 'wget', 'linux');
    expect(result.lines[0].type).toBe('error');
  });

  it('works on macos env', () => {
    const result = processCommand(makeState(), 'wget https://example.com/file.zip', 'macos');
    expect(result.lines.length).toBeGreaterThan(0);
  });

  it('works on windows env', () => {
    const result = processCommand(makeState(), 'wget https://example.com/file.zip', 'windows');
    expect(result.lines.length).toBeGreaterThan(0);
  });
});

describe('invoke-webrequest / iwr', () => {
  it('returns StatusCode 200 for a basic request', () => {
    const result = processCommand(makeState(), 'Invoke-WebRequest -Uri https://example.com', 'windows');
    const text = result.lines.map((l) => l.text).join('\n');
    expect(text).toContain('200');
  });

  it('saves to file when -OutFile is specified', () => {
    const result = processCommand(makeState(), 'Invoke-WebRequest -Uri https://example.com/file.zip -OutFile file.zip', 'windows');
    // PowerShell 7 prints nothing here: the file is what tells.
    expect(result.lines).toEqual([]);
    const listed = processCommand(result.newState, 'Test-Path file.zip', 'windows');
    expect(listed.lines.map((l) => l.text).join('\n')).toContain('True');
  });

  it('iwr alias works identically', () => {
    const result = processCommand(makeState(), 'iwr https://example.com', 'windows');
    const text = result.lines.map((l) => l.text).join('\n');
    expect(text).toContain('200');
  });

  it('returns error when no URL provided', () => {
    const result = processCommand(makeState(), 'Invoke-WebRequest', 'windows');
    expect(result.lines[0].type).toBe('error');
  });
});

describe('nslookup', () => {
  it('resolves a hostname and returns IP', () => {
    const result = processCommand(makeState(), 'nslookup google.com', 'linux');
    const text = result.lines.map((l) => l.text).join('\n');
    expect(text).toContain('google.com');
    expect(text).toContain('142.250.74.46');
  });

  it('shows DNS server used', () => {
    const result = processCommand(makeState(), 'nslookup google.com', 'linux');
    const text = result.lines.map((l) => l.text).join('\n');
    expect(text).toContain('8.8.8.8');
  });

  it('returns error when no host provided', () => {
    const result = processCommand(makeState(), 'nslookup', 'linux');
    expect(result.lines[0].type).toBe('error');
  });

  it('works on windows env', () => {
    const result = processCommand(makeState(), 'nslookup google.com', 'windows');
    expect(result.lines.length).toBeGreaterThan(0);
  });
});

describe('dig', () => {
  it('returns DNS answer section', () => {
    const result = processCommand(makeState(), 'dig google.com', 'linux');
    const text = result.lines.map((l) => l.text).join('\n');
    expect(text).toContain('ANSWER SECTION');
    expect(text).toContain('google.com');
  });

  it('returns error when no host provided', () => {
    const result = processCommand(makeState(), 'dig', 'linux');
    expect(result.lines[0].type).toBe('error');
  });

  it('works on macos env', () => {
    const result = processCommand(makeState(), 'dig example.com', 'macos');
    const text = result.lines.map((l) => l.text).join('\n');
    expect(text).toContain('example.com');
  });
});

describe('resolve-dnsname', () => {
  it('returns tabular DNS result on windows', () => {
    const result = processCommand(makeState(), 'Resolve-DnsName google.com', 'windows');
    const text = result.lines.map((l) => l.text).join('\n');
    expect(text).toContain('google.com');
    expect(text).toContain('IPAddress');
  });

  it('returns error when no host provided', () => {
    const result = processCommand(makeState(), 'Resolve-DnsName', 'windows');
    expect(result.lines[0].type).toBe('error');
  });
});

describe('ssh', () => {
  it('simulates connection to a remote host', () => {
    const result = processCommand(makeState(), 'ssh user@serveur.example.com', 'linux');
    const text = result.lines.map((l) => l.text).join('\n');
    expect(text).toContain('user@serveur.example.com');
  });

  it('returns error when no target provided', () => {
    const result = processCommand(makeState(), 'ssh', 'linux');
    expect(result.lines[0].type).toBe('error');
  });

  it('works on windows env', () => {
    const result = processCommand(makeState(), 'ssh user@host.com', 'windows');
    expect(result.lines.length).toBeGreaterThan(0);
  });
});

// Expected values from OpenSSH 10.5 (ssh-keygen, run in a sandbox on 29 September 2026).
describe('ssh-keygen', () => {
  const text = (r: { lines: { text: string }[] }) => r.lines.map((l) => l.text);

  it('generates ed25519 by default and writes the key pair in a new ~/.ssh', () => {
    const r = processCommand(createInitialState(), 'ssh-keygen', 'linux');
    expect(text(r).slice(0, 7)).toEqual([
      'Generating public/private ed25519 key pair.',
      'Enter file in which to save the key (/home/user/.ssh/id_ed25519): ',
      "Created directory '/home/user/.ssh'.",
      'Enter passphrase for "/home/user/.ssh/id_ed25519" (empty for no passphrase): ',
      'Enter same passphrase again: ',
      'Your identification has been saved in /home/user/.ssh/id_ed25519',
      'Your public key has been saved in /home/user/.ssh/id_ed25519.pub',
    ]);
    expect(text(r)[7]).toBe('The key fingerprint is:');
    expect(text(r)[8]).toMatch(/^SHA256:[A-Za-z0-9+/]{43} user@terminal-lab$/);
    expect(text(r)[10]).toBe('+--[ED25519 256]--+');
    expect(text(r)[text(r).length - 1]).toBe('+----[SHA256]-----+');
    const ls = text(processCommand(r.newState, 'ls -la ~/.ssh', 'linux')).join('\n');
    expect(ls).toMatch(/-rw------- .* id_ed25519\n/);
    expect(ls).toMatch(/-rw-r--r-- .* id_ed25519\.pub/);
  });

  it('puts the -C comment at the end of the public key, with the real ed25519 header', () => {
    const s = processCommand(createInitialState(), 'ssh-keygen -t ed25519 -C "moi@exemple.com"', 'linux').newState;
    const pub = text(processCommand(s, 'cat ~/.ssh/id_ed25519.pub', 'linux'));
    expect(pub).toHaveLength(1);
    expect(pub[0]).toMatch(/^ssh-ed25519 AAAAC3NzaC1lZDI1NTE5AAAAI[A-Za-z0-9+/]{43} moi@exemple\.com$/);
    const key = text(processCommand(s, 'cat ~/.ssh/id_ed25519', 'linux'));
    expect(key[0]).toBe('-----BEGIN OPENSSH PRIVATE KEY-----');
    expect(key[key.length - 1]).toBe('-----END OPENSSH PRIVATE KEY-----');
  });

  it('does not recreate ~/.ssh and asks before overwriting an existing key', () => {
    const s = processCommand(createInitialState(), 'ssh-keygen', 'linux').newState;
    const again = text(processCommand(s, 'ssh-keygen', 'linux'));
    expect(again.join('\n')).not.toContain('Created directory');
    expect(again).toContain('/home/user/.ssh/id_ed25519 already exists.');
  });

  it('draws the randomart header for rsa and ecdsa', () => {
    expect(text(processCommand(createInitialState(), 'ssh-keygen -t rsa', 'linux'))).toContain('+---[RSA 3072]----+');
    expect(text(processCommand(createInitialState(), 'ssh-keygen -t ecdsa', 'linux'))).toContain('+---[ECDSA 256]---+');
  });

  it('skips the prompts that -f and -N answer, and fails when the folder is missing', () => {
    const ok = text(processCommand(createInitialState(), 'ssh-keygen -f cle -N ""', 'linux'));
    expect(ok.slice(0, 3)).toEqual([
      'Generating public/private ed25519 key pair.',
      'Your identification has been saved in cle',
      'Your public key has been saved in cle.pub',
    ]);
    const r = processCommand(createInitialState(), 'ssh-keygen -f nulle/part/cle -N ""', 'linux');
    expect(text(r)).toEqual(['Generating public/private ed25519 key pair.', 'Saving key "nulle/part/cle" failed: No such file or directory']);
    expect(r.status).toBe(1);
  });

  // Robustness, not fidelity: the lessons always have a home folder.
  it('fails cleanly when there is no home folder', () => {
    const r = processCommand(makeState(), 'ssh-keygen -N ""', 'linux');
    expect(r.lines[r.lines.length - 1].text).toBe('Saving key "/home/user/.ssh/id_ed25519" failed: No such file or directory');
    expect(r.status).toBe(1);
  });

  it('rejects an unknown key type with status 255', () => {
    const r = processCommand(createInitialState(), 'ssh-keygen -t foo', 'linux');
    expect(text(r)).toEqual(['unknown key type foo']);
    expect(r.status).toBe(255);
  });

  it('writes under C:\\Users\\user\\.ssh on Windows, readable with $env:USERPROFILE', () => {
    const r = processCommand(createInitialState(), 'ssh-keygen', 'windows');
    expect(text(r)[1]).toBe('Enter file in which to save the key (C:\\Users\\user/.ssh/id_ed25519): ');
    const pub = text(processCommand(r.newState, 'Get-Content $env:USERPROFILE\\.ssh\\id_ed25519.pub', 'windows'));
    expect(pub[0]).toMatch(/^ssh-ed25519 AAAA/);
  });
});

describe('ssh-keygen fingerprints', () => {
  it('computes the SHA-256 fingerprint OpenSSH printed for real keys', () => {
    // Throwaway keys made by OpenSSH 10.5 in a sandbox; `ssh-keygen -lf` printed these lines.
    expect(fingerprintLine('ssh-ed25519 AAAAC3NzaC1lZDI1NTE5AAAAIOhycLPlOl7K1dDP8tI8UIrXGAgLUqt6VqYxhJHD8aP/ moi@exemple.com'))
      .toBe('256 SHA256:g9Z14JyNSnPMymEmRjYmBkQEOKHyRJ35HCgji2CdeJU moi@exemple.com (ED25519)');
    expect(fingerprintLine('ecdsa-sha2-nistp256 AAAAE2VjZHNhLXNoYTItbmlzdHAyNTYAAAAIbmlzdHAyNTYAAABBBAW2x7icM6dWkJDcPIR1SN1BVH5lfMKMyshwt2hy4ceHsQnZ2DFcubEU9lyu1vZPaxAeN6qMELpyb73hOa+GDF0= thier@Extractor'))
      .toBe('256 SHA256:1JR7ARFLcDIftBLDgOB3IiJ3LYkm1YOD8mb659xfs6o thier@Extractor (ECDSA)');
    expect(fingerprintLine('bonjour')).toBeNull();
  });

  it('sha256 matches the FIPS 180-4 test vector', () => {
    const hex = (b: number[]) => b.map((x) => x.toString(16).padStart(2, '0')).join('');
    expect(hex(sha256(Array.from('abc', (c) => c.charCodeAt(0))))).toBe('ba7816bf8f01cfea414140de5dae2223b00361a396177a9cb410ff61f20015ad');
  });
});

describe('ssh-keygen randomart', () => {
  it('matches the art OpenSSH drew for a real fingerprint', () => {
    // `ssh-keygen -t ed25519` printed this fingerprint and art (OpenSSH 10.5).
    const fp = Array.from(atob('g9Z14JyNSnPMymEmRjYmBkQEOKHyRJ35HCgji2CdeJU='), (c) => c.charCodeAt(0));
    expect(randomart(fp, 'ED25519 256')).toEqual([
      '+--[ED25519 256]--+',
      '|+*Oo==*   .      |',
      '|*+o==E.. = =     |',
      '|*+oo oo.* X o    |',
      '|+o   .oO B .     |',
      '|  .   o S        |',
      '|     .   .       |',
      '|                 |',
      '|                 |',
      '|                 |',
      '+----[SHA256]-----+',
    ]);
  });
});

describe('scp', () => {
  it('simulates file transfer success', () => {
    const result = processCommand(createInitialState(), 'scp Documents/notes.txt user@serveur.example.com:/home/user/', 'linux');
    expect(result.lines[0].type).toBe('success');
    expect(result.lines[0].text).toContain('100%');
  });

  it('returns error when fewer than 2 args', () => {
    const result = processCommand(makeState(), 'scp fichier.txt', 'linux');
    expect(result.lines[0].type).toBe('error');
  });

  it('works on macos env', () => {
    const result = processCommand(createInitialState(), 'scp Documents/notes.txt user@host:/tmp/', 'macos');
    expect(result.lines[0].type).toBe('success');
  });

  it('works on windows env', () => {
    const result = processCommand(createInitialState(), 'scp Documents/notes.txt user@host:/tmp/', 'windows');
    expect(result.lines[0].type).toBe('success');
  });
});

// ─── ls ───────────────────────────────────────────────────────────────────────

describe('ls', () => {
  it('returns single empty line on empty directory', () => {
    const result = processCommand(makeState(), 'ls');
    expect(result.lines).toHaveLength(1);
    expect(result.lines[0].text).toBe('');
  });

  it('lists files and directories', () => {
    const result = processCommand(makeStateWithFS(), 'ls');
    const text = result.lines[0].text;
    // Plain ls marks nothing (no trailing /); ls -F does (THI-353).
    expect(text).toContain('docs');
    expect(text).not.toContain('docs/');
    expect(text).toContain('test.txt');
  });

  it('-a flag shows hidden files', () => {
    const result = processCommand(makeStateWithFS(), 'ls -a');
    const text = result.lines[0].text;
    expect(text).toContain('.hidden');
    expect(text).toContain('.');
  });

  it('-l flag shows long format with total line', () => {
    const result = processCommand(makeStateWithFS(), 'ls -l');
    expect(result.lines.length).toBeGreaterThan(1);
    expect(result.lines[0].text).toMatch(/^total/);
  });

  it('returns error for non-existent path', () => {
    const result = processCommand(makeState(), 'ls /nonexistent');
    expect(result.lines[0].type).toBe('error');
    expect(result.lines[0].text).toContain('No such file or directory');
  });
});

// ─── cd ───────────────────────────────────────────────────────────────────────

describe('cd', () => {
  it('changes cwd to existing directory', () => {
    const result = processCommand(makeStateWithFS(), 'cd docs');
    expect(result.newState.cwd).toEqual(['home', 'user', 'docs']);
    expect(result.lines).toHaveLength(0);
  });

  it('cd with no args goes to home', () => {
    const result = processCommand(makeStateWithFS(), 'cd');
    expect(result.newState.cwd).toEqual(['home', 'user']);
  });

  it('cd ~ goes to home', () => {
    const result = processCommand(makeStateWithFS(), 'cd ~');
    expect(result.newState.cwd).toEqual(['home', 'user']);
  });

  it('returns error for non-existent directory', () => {
    const result = processCommand(makeStateWithFS(), 'cd /nonexistent');
    expect(result.lines[0].type).toBe('error');
    expect(result.lines[0].text).toContain('No such file or directory');
  });

  it('returns error when target is a file', () => {
    const result = processCommand(makeStateWithFS(), 'cd test.txt');
    expect(result.lines[0].type).toBe('error');
    expect(result.lines[0].text).toContain('Not a directory');
  });
});

// ─── mkdir ────────────────────────────────────────────────────────────────────

describe('mkdir', () => {
  it('creates a new directory', () => {
    const result = processCommand(makeStateWithFS(), 'mkdir newdir');
    expect(result.lines).toHaveLength(0);
    expect(result.newState.root).toBeDefined();
  });

  it('returns error when no operand given', () => {
    const result = processCommand(makeState(), 'mkdir');
    expect(result.lines[0].type).toBe('error');
    expect(result.lines[0].text).toContain('missing operand');
  });

  it('returns error when directory already exists', () => {
    const result = processCommand(makeStateWithFS(), 'mkdir docs');
    expect(result.lines[0].type).toBe('error');
    expect(result.lines[0].text).toContain('File exists');
  });

  it('-p creates parent directories', () => {
    const result = processCommand(makeStateWithFS(), 'mkdir -p a/b/c');
    expect(result.lines).toHaveLength(0);
    expect(result.newState.root).toBeDefined();
  });
});

// ─── touch ────────────────────────────────────────────────────────────────────

describe('touch', () => {
  it('creates a new file', () => {
    const result = processCommand(makeStateWithFS(), 'touch newfile.txt');
    expect(result.lines).toHaveLength(0);
    expect(result.newState.root).toBeDefined();
  });

  it('returns error when no operand given', () => {
    const result = processCommand(makeState(), 'touch');
    expect(result.lines[0].type).toBe('error');
    expect(result.lines[0].text).toContain('missing file operand');
  });

  it('is idempotent on existing file (no error)', () => {
    const result = processCommand(makeStateWithFS(), 'touch test.txt');
    expect(result.lines).toHaveLength(0);
  });

  it('returns error for non-existent parent directory', () => {
    const result = processCommand(makeStateWithFS(), 'touch /nodir/file.txt');
    expect(result.lines[0].type).toBe('error');
    expect(result.lines[0].text).toContain('No such file or directory');
  });
});

// ─── cat ──────────────────────────────────────────────────────────────────────

describe('cat', () => {
  it('displays file content', () => {
    const result = processCommand(makeStateWithFS(), 'cat test.txt');
    const texts = result.lines.map((l) => l.text);
    expect(texts).toContain('ligne1');
    expect(texts).toContain('ligne5');
  });

  it('says it waits for the keyboard when no operand given', () => {
    const result = processCommand(makeState(), 'cat');
    // The real cat waits for the keyboard, without an error.
    expect(result.lines[0].type).toBe('info');
    expect(result.lines[0].text).toContain('cat attend du texte');
  });

  it('returns error for non-existent file', () => {
    const result = processCommand(makeStateWithFS(), 'cat nope.txt');
    expect(result.lines[0].type).toBe('error');
    expect(result.lines[0].text).toContain('No such file or directory');
  });

  it('returns error when target is a directory', () => {
    const result = processCommand(makeStateWithFS(), 'cat docs');
    expect(result.lines[0].type).toBe('error');
    expect(result.lines[0].text).toContain('Is a directory');
  });
});

// ─── rm ───────────────────────────────────────────────────────────────────────

describe('rm', () => {
  it('removes a file', () => {
    const result = processCommand(makeStateWithFS(), 'rm test.txt');
    expect(result.lines).toHaveLength(0);
    expect(result.newState.root).toBeDefined();
  });

  it('returns error when no operand given', () => {
    const result = processCommand(makeState(), 'rm');
    expect(result.lines[0].type).toBe('error');
    expect(result.lines[0].text).toContain('missing operand');
  });

  it('returns error for non-existent file', () => {
    const result = processCommand(makeStateWithFS(), 'rm nope.txt');
    expect(result.lines[0].type).toBe('error');
    expect(result.lines[0].text).toContain('No such file or directory');
  });

  it('returns error for directory without -r', () => {
    const result = processCommand(makeStateWithFS(), 'rm docs');
    expect(result.lines[0].type).toBe('error');
    expect(result.lines[0].text).toContain('Is a directory');
  });

  it('-r removes a directory', () => {
    const result = processCommand(makeStateWithFS(), 'rm -r docs');
    expect(result.lines).toHaveLength(0);
    expect(result.newState.root).toBeDefined();
  });
});

// ─── cp ───────────────────────────────────────────────────────────────────────

describe('cp', () => {
  it('copies a file to a new destination', () => {
    const result = processCommand(makeStateWithFS(), 'cp test.txt copy.txt');
    expect(result.lines).toHaveLength(0);
    expect(result.newState.root).toBeDefined();
  });

  it('returns error when destination is missing', () => {
    const result = processCommand(makeStateWithFS(), 'cp test.txt');
    expect(result.lines[0].type).toBe('error');
    expect(result.lines[0].text).toContain('missing destination');
  });

  it('returns error for non-existent source', () => {
    const result = processCommand(makeStateWithFS(), 'cp nope.txt dst.txt');
    expect(result.lines[0].type).toBe('error');
    expect(result.lines[0].text).toContain('No such file or directory');
  });

  it('returns error for directory source without -r', () => {
    const result = processCommand(makeStateWithFS(), 'cp docs docs2');
    expect(result.lines[0].type).toBe('error');
    expect(result.lines[0].text).toContain('-r not specified');
  });

  it('-r copies a directory', () => {
    const result = processCommand(makeStateWithFS(), 'cp -r docs docs2');
    expect(result.lines).toHaveLength(0);
    expect(result.newState.root).toBeDefined();
  });
});

// ─── mv ───────────────────────────────────────────────────────────────────────

describe('mv', () => {
  it('moves (renames) a file', () => {
    const result = processCommand(makeStateWithFS(), 'mv test.txt renamed.txt');
    expect(result.lines).toHaveLength(0);
    expect(result.newState.root).toBeDefined();
  });

  it('returns error when destination is missing', () => {
    const result = processCommand(makeStateWithFS(), 'mv test.txt');
    expect(result.lines[0].type).toBe('error');
    expect(result.lines[0].text).toContain('missing destination');
  });

  it('returns error for non-existent source', () => {
    const result = processCommand(makeStateWithFS(), 'mv nope.txt dst.txt');
    expect(result.lines[0].type).toBe('error');
    expect(result.lines[0].text).toContain('No such file or directory');
  });
});

// ─── Windows paths ────────────────────────────────────────────────────────────
// PowerShell accepts `\` and `/` as separators and drive paths; the simulated
// /home is C:\Users. Bash treats `\` as an escape, so Linux must not accept them.

describe('Windows paths in PowerShell', () => {
  const run = (env: 'linux' | 'windows', ...cmds: string[]) => {
    let state = createInitialState(env);
    let lines: string[] = [];
    for (const c of cmds) {
      const r = processCommand(state, c, env);
      state = r.newState;
      lines = r.lines.map((l) => l.text);
    }
    return lines;
  };

  it('accepts backslash separators and .\\', () => {
    expect(run('windows', 'Get-Content Documents\\notes.txt')[0]).toBe('Mes notes importantes');
    expect(run('windows', 'cat .\\Documents\\rapport.md')[0]).toBe('# Rapport Mensuel');
    expect(run('windows', 'cd Documents\\', 'pwd')[3]).toBe('C:\\Users\\user\\Documents');
  });

  it('accepts drive paths, C:\\Users is the parent of the home', () => {
    expect(run('windows', 'ls -Name C:\\Users\\user\\projets')).toEqual(['.env', 'README.md', 'script.sh']);
    expect(run('windows', 'cd C:\\Users\\user\\Downloads', 'pwd')[3]).toBe('C:\\Users\\user\\Downloads');
    expect(run('windows', 'cd ..', 'pwd')[3]).toBe('C:\\Users');
    expect(run('windows', 'cd \\', 'pwd')[3]).toBe('C:\\');
  });

  it('mkdir creates missing parent folders, like New-Item -ItemType Directory', () => {
    expect(run('windows', 'mkdir archives\\2025', 'ls -Name archives')).toEqual(['2025']);
    expect(run('linux', 'mkdir archives/2025')[0]).toContain('No such file or directory');
  });

  it('New-Item takes the path after -ItemType Directory, and creates its parents (PowerShell 7, 1 October 2026)', () => {
    expect(run('windows', 'New-Item -ItemType Directory .github/workflows', 'ls -Name .github')).toEqual(['workflows']);
    expect(run('windows', 'New-Item -ItemType Directory .github\\workflows', 'ls -Name .github')).toEqual(['workflows']);
    expect(run('windows', 'New-Item -ItemType Directory .github\\workflows', 'ls -Name')).not.toContain('Directory');
    expect(run('windows', 'New-Item -Path archives -Name 2025 -ItemType Directory', 'ls -Name archives')).toEqual(['2025']);
  });

  it('Tab completes after a backslash on Windows, keeping the backslash', () => {
    const state = createInitialState();
    expect(getTabCompletions('cat Documents\\n', state, 'windows')).toEqual(['cat Documents\\notes.txt']);
    expect(getTabCompletions('cd C:\\Users\\user\\doc', state, 'windows')).toEqual(['cd C:\\Users\\user\\Documents\\']);
    expect(getTabCompletions('cat Documents\\n', state, 'linux')).toEqual([]);
  });

  it('C:\\ shows Users (never the internal home) for ls, cd and Tab', () => {
    expect(run('windows', 'ls -Name C:\\')).toEqual(['tmp', 'Users']);
    expect(run('windows', 'cd \\', 'cd users', 'pwd')[3]).toBe('C:\\Users');
    expect(getTabCompletions('cd C:\\U', createInitialState(), 'windows')).toEqual(['cd C:\\Users\\']);
    expect(run('linux', 'ls /')).toEqual(['etc  home  root  tmp']);
  });

  it('Copy-Item and Move-Item read -Path / -Destination in any order', () => {
    expect(run('windows', 'Copy-Item -Destination Downloads -Path Documents/notes.txt', 'ls -Name Downloads')).toEqual(['notes.txt']);
    expect(run('windows', 'Move-Item -Destination projets Documents/rapport.md', 'ls -Name projets')).toEqual(['.env', 'rapport.md', 'README.md', 'script.sh']);
  });

  it('bash does not treat a backslash as a separator', () => {
    expect(run('linux', 'cat Documents\\notes.txt')[0]).toContain('No such file or directory');
  });
});

// ─── cp / mv — GNU coreutils semantics ───────────────────────────────────────
// Expected values are what GNU cp/mv print and do, not what the engine used to do:
// a destination that is an existing directory receives the source INSIDE it.

describe('cp / mv — destination directory (GNU semantics)', () => {
  function session(env: 'linux' | 'windows', ...cmds: string[]) {
    let state = createInitialState();
    for (const c of cmds) state = processCommand(state, c, env).newState;
    return { out: (c: string) => processCommand(state, c, env).lines.map((l) => l.text) };
  }

  it('mv file . moves it into the current directory — the home is not replaced', () => {
    const { out } = session('linux', 'mv Documents/notes.txt .');
    expect(out('ls')).toEqual(['Documents  Downloads  notes.txt  projets']);
    expect(out('ls Documents')).toEqual(['rapport.md']);
  });

  it('mv into an existing directory keeps the name', () => {
    const { out } = session('linux', 'mv Documents/notes.txt projets');
    expect(out('ls projets')).toEqual(['notes.txt  README.md  script.sh']);
    expect(out('ls -F')).toEqual(['Documents/  Downloads/  projets/']);
  });

  it('a trailing slash names a directory: missing or a file, GNU says why (coreutils 8.32, 1 October 2026)', () => {
    const { out } = session('linux');
    expect(out('mv Documents/notes.txt manquant/')).toEqual(["mv: cannot move 'Documents/notes.txt' to 'manquant/': Not a directory"]);
    expect(out('cp Documents/notes.txt manquant/')).toEqual(["cp: cannot create regular file 'manquant/': Not a directory"]);
    expect(out('mv Documents/notes.txt Documents/rapport.md/')).toEqual(["mv: failed to access 'Documents/rapport.md/': Not a directory"]);
    expect(out('cp Documents/notes.txt Documents/rapport.md/')).toEqual(["cp: failed to access 'Documents/rapport.md/': Not a directory"]);
  });

  it('mv several files needs a directory as last argument', () => {
    const { out } = session('linux', 'mv Documents/notes.txt Documents/rapport.md Downloads');
    expect(out('ls Downloads')).toEqual(['notes.txt  rapport.md']);
    expect(out('mv projets/README.md projets/script.sh nouveau.txt')).toEqual(["mv: target 'nouveau.txt' is not a directory"]);
  });

  it('mv refuses to put a directory inside itself', () => {
    const { out } = session('linux');
    expect(out('mv Documents Documents/archive')).toEqual(["mv: cannot move 'Documents' to a subdirectory of itself, 'Documents/archive'"]);
  });

  it('mv of a directory you stand in takes you along', () => {
    const { out } = session('linux', 'cd Documents', 'mv ../Documents ../docs');
    expect(out('pwd')).toEqual(['/home/user/docs']);
    expect(out('ls')).toEqual(['notes.txt  rapport.md']);
  });

  it('mv . is refused, like the kernel does', () => {
    const { out } = session('linux');
    expect(out('mv . ailleurs')).toEqual(["mv: cannot move '.' to 'ailleurs': Device or resource busy"]);
  });

  it('mv -v reports the rename; unknown options are rejected', () => {
    const { out } = session('linux');
    expect(out('mv -v Documents/notes.txt Documents/mes-notes.txt')).toEqual(["renamed 'Documents/notes.txt' -> 'Documents/mes-notes.txt'"]);
    expect(out('mv -z a b')).toEqual(["mv: invalid option -- 'z'", "Try 'mv --help' for more information."]);
  });

  it('mv onto the same place is "the same file"', () => {
    const { out } = session('linux');
    expect(out('mv Documents/notes.txt Documents')).toEqual(["mv: 'Documents/notes.txt' and 'Documents/notes.txt' are the same file"]);
  });

  it('cp file dir copies inside the directory, the directory survives', () => {
    const { out } = session('linux', 'cp projets/script.sh Downloads');
    expect(out('ls -F')).toEqual(['Documents/  Downloads/  projets/']);
    expect(out('ls Downloads')).toEqual(['script.sh']);
    expect(out('ls projets')).toEqual(['README.md  script.sh']);
  });

  it('cp -r dir existing-dir/ creates existing-dir/dir', () => {
    const { out } = session('linux', 'cp -r Documents projets/');
    expect(out('ls projets')).toEqual(['Documents  README.md  script.sh']);
    expect(out('ls projets/Documents')).toEqual(['notes.txt  rapport.md']);
  });

  it('cp -r dir new-name creates a copy under the new name', () => {
    const { out } = session('linux', 'cp -r Documents sauvegarde');
    expect(out('ls sauvegarde')).toEqual(['notes.txt  rapport.md']);
    expect(out('ls Documents')).toEqual(['notes.txt  rapport.md']);
  });

  it('cp refuses to copy a directory into itself', () => {
    const { out } = session('linux');
    expect(out('cp -r Documents Documents/copie')).toEqual(["cp: cannot copy a directory, 'Documents', into itself, 'Documents/copie'"]);
  });

  it('cp -i never overwrites in the simulator, and says so', () => {
    const { out } = session('linux', 'cp projets/script.sh Downloads');
    const lines = out('cp -i Documents/notes.txt Downloads/script.sh');
    expect(lines[0]).toBe("cp: overwrite 'Downloads/script.sh'? n");
  });

  it('cp -rn into an existing directory keeps files already there, at any depth', () => {
    const setup = ['mkdir backup', 'cp -r Documents backup', 'echo modifié > Documents/notes.txt'];
    const kept = session('linux', ...setup, 'cp -rn Documents backup');
    expect(kept.out('cat backup/Documents/notes.txt')[0]).toBe('Mes notes importantes');
    const replaced = session('linux', ...setup, 'cp -r Documents backup');
    expect(replaced.out('cat backup/Documents/notes.txt')).toEqual(['modifié']);
  });

  it('cp a file onto an existing directory name inside the target is refused', () => {
    const { out } = session('linux', 'mkdir -p boite/notes.txt');
    expect(out('cp Documents/notes.txt boite')).toEqual(["cp: cannot overwrite directory 'boite/notes.txt' with non-directory"]);
  });

  it('Remove-Item -Recurse removes a folder with its content', () => {
    const { out } = session('windows', 'mkdir archives', 'Remove-Item -Recurse archives');
    expect(out('ls -Name -Directory')).toEqual(['Documents', 'Downloads', 'projets']);
  });

  it('Move-Item and Copy-Item -Recurse follow the same rules on Windows', () => {
    const { out } = session('windows', 'Move-Item Documents/notes.txt projets', 'Copy-Item -Recurse Documents Downloads');
    expect(out('ls projets').join('\n')).toContain('notes.txt');
    expect(out('ls Downloads').join('\n')).toContain('Documents');
    expect(out('ls').join('\n')).toContain('projets');
  });
});

// ─── grep ─────────────────────────────────────────────────────────────────────

describe('grep', () => {
  it('returns matching lines', () => {
    const result = processCommand(makeStateWithFS(), 'grep ligne1 test.txt');
    expect(result.lines).toHaveLength(1);
    expect(result.lines[0].text).toContain('ligne1');
  });

  it('returns empty when no match', () => {
    const result = processCommand(makeStateWithFS(), 'grep zzz test.txt');
    expect(result.lines).toHaveLength(0);
  });

  it('-n flag shows line numbers', () => {
    const result = processCommand(makeStateWithFS(), 'grep -n ligne test.txt');
    expect(result.lines[0].text).toMatch(/^\d+:/);
  });

  it('-i flag is case-insensitive', () => {
    const result = processCommand(makeStateWithFS(), 'grep -i LIGNE1 test.txt');
    expect(result.lines).toHaveLength(1);
    expect(result.lines[0].text).toContain('ligne1');
  });

  it('returns error without a pattern, a note without a file', () => {
    const result = processCommand(makeStateWithFS(), 'grep');
    expect(result.lines[0].type).toBe('error');
    expect(processCommand(makeStateWithFS(), 'grep pattern').lines[0].text).toContain('grep attend du texte');
  });

  it('returns error for non-existent file', () => {
    const result = processCommand(makeStateWithFS(), 'grep foo nope.txt');
    expect(result.lines[0].type).toBe('error');
    expect(result.lines[0].text).toContain('No such file or directory');
  });

  it('returns error when target is a directory', () => {
    const result = processCommand(makeStateWithFS(), 'grep foo docs');
    expect(result.lines[0].type).toBe('error');
    expect(result.lines[0].text).toContain('Is a directory');
  });

  it('returns error for invalid regular expression', () => {
    // [unclosed is an invalid regex (unclosed character class)
    const result = processCommand(makeStateWithFS(), 'grep [unclosed test.txt');
    expect(result.lines[0].type).toBe('error');
    expect(result.lines[0].text).toBe('grep: Unmatched [, [^, [:, [., or [=');
  });

  it('returns error for pattern exceeding 200 characters', () => {
    const longPattern = 'a'.repeat(201);
    const result = processCommand(makeStateWithFS(), `grep ${longPattern} test.txt`);
    expect(result.lines[0].type).toBe('error');
    expect(result.lines[0].text).toContain('pattern too long');
  });
});

// ─── head ─────────────────────────────────────────────────────────────────────

describe('head', () => {
  it('returns first 10 lines by default', () => {
    const result = processCommand(makeStateWithFS(), 'head test.txt');
    // test.txt has 5 lines — all returned
    expect(result.lines).toHaveLength(5);
    expect(result.lines[0].text).toBe('ligne1');
  });

  it('-n limits the number of lines', () => {
    const result = processCommand(makeStateWithFS(), 'head -n 2 test.txt');
    expect(result.lines).toHaveLength(2);
    expect(result.lines[1].text).toBe('ligne2');
  });

  it('says it waits for the keyboard when no operand given', () => {
    const result = processCommand(makeState(), 'head');
    // The real head waits for the keyboard, without an error.
    expect(result.lines[0].type).toBe('info');
    expect(result.lines[0].text).toContain('head attend du texte');
  });

  it('returns error for non-existent file', () => {
    const result = processCommand(makeStateWithFS(), 'head nope.txt');
    expect(result.lines[0].type).toBe('error');
    expect(result.lines[0].text).toContain('No such file or directory');
  });
});

// ─── tail ─────────────────────────────────────────────────────────────────────

describe('tail', () => {
  it('returns last 10 lines by default', () => {
    const result = processCommand(makeStateWithFS(), 'tail test.txt');
    expect(result.lines).toHaveLength(5);
    expect(result.lines[4].text).toBe('ligne5');
  });

  it('-n limits the number of lines from the end', () => {
    const result = processCommand(makeStateWithFS(), 'tail -n 2 test.txt');
    expect(result.lines).toHaveLength(2);
    expect(result.lines[0].text).toBe('ligne4');
    expect(result.lines[1].text).toBe('ligne5');
  });

  it('says it waits for the keyboard when no operand given', () => {
    const result = processCommand(makeState(), 'tail');
    // The real tail waits for the keyboard, without an error.
    expect(result.lines[0].type).toBe('info');
    expect(result.lines[0].text).toContain('tail attend du texte');
  });

  it('returns error for non-existent file', () => {
    const result = processCommand(makeStateWithFS(), 'tail nope.txt');
    expect(result.lines[0].type).toBe('error');
    expect(result.lines[0].text).toContain('No such file or directory');
  });
});

// ─── wc ───────────────────────────────────────────────────────────────────────

describe('wc', () => {
  it('shows lines, words and chars by default', () => {
    const result = processCommand(makeStateWithFS(), 'wc test.txt');
    expect(result.lines[0].text).toContain('test.txt');
    // Should have at least 3 numbers
    expect(result.lines[0].text).toMatch(/\d+.*\d+.*\d+/);
  });

  it('-l shows only line count', () => {
    const result = processCommand(makeStateWithFS(), 'wc -l test.txt');
    expect(result.lines[0].text).toContain('5');
    expect(result.lines[0].text).toContain('test.txt');
  });

  it('-w shows only word count', () => {
    const result = processCommand(makeStateWithFS(), 'wc -w test.txt');
    expect(result.lines[0].text).toContain('test.txt');
  });

  it('-c shows only char count', () => {
    const result = processCommand(makeStateWithFS(), 'wc -c test.txt');
    expect(result.lines[0].text).toContain('test.txt');
  });

  it('with neither a file nor a pipe, says what to give it (the real wc waits for the keyboard)', () => {
    // Until 2 October 2026 this printed "wc: missing file operand", which no real wc says.
    const result = processCommand(makeState(), 'wc');
    expect(result.lines.map((l) => l.type)).toEqual(['info']);
  });
});

// ─── chmod ────────────────────────────────────────────────────────────────────

describe('chmod', () => {
  // A real chmod prints nothing when it succeeds: the proof is in `ls -l`.
  it('chmod 755 changes permissions, silently', () => {
    const result = processCommand(makeStateWithFS(), 'chmod 755 test.txt');
    expect(result.lines).toEqual([]);
    expect(processCommand(result.newState, 'ls -l test.txt').lines[0].text).toMatch(/^-rwxr-xr-x /);
  });

  it('chmod +x adds execute bit', () => {
    const result = processCommand(makeStateWithFS(), 'chmod +x test.txt');
    expect(result.lines).toEqual([]);
    expect(processCommand(result.newState, 'ls -l test.txt').lines[0].text).toMatch(/^-rwxr-xr-x /);
  });

  it('chmod -R reaches the content, and a four-digit mode is a mode', () => {
    const dir = processCommand(createInitialState(), 'chmod -R 700 Documents', 'linux');
    expect(dir.lines).toEqual([]);
    expect(processCommand(dir.newState, 'ls -l Documents/notes.txt', 'linux').lines[0].text).toMatch(/^-rwx------ /);
    const four = processCommand(createInitialState(), 'chmod 0600 Documents/notes.txt', 'linux');
    expect(four.lines).toEqual([]);
    expect(processCommand(four.newState, 'ls -l Documents/notes.txt', 'linux').lines[0].text).toMatch(/^-rw------- /);
  });

  it('returns error when fewer than 2 operands', () => {
    const result = processCommand(makeState(), 'chmod 755');
    expect(result.lines[0].type).toBe('error');
    expect(result.lines[0].text).toContain('missing operand');
  });

  it('returns error for non-existent file', () => {
    const result = processCommand(makeStateWithFS(), 'chmod 644 nope.txt');
    expect(result.lines[0].type).toBe('error');
    expect(result.lines[0].text).toContain('No such file or directory');
  });
});

// ─── ps ───────────────────────────────────────────────────────────────────────

describe('ps', () => {
  it('shows process list with PID header', () => {
    const result = processCommand(makeState(), 'ps');
    const text = result.lines.map((l) => l.text).join('\n');
    expect(text).toContain('PID');
    expect(text).toContain('bash');
  });

  it('ps aux shows extended format with USER column', () => {
    const result = processCommand(makeState(), 'ps aux');
    const text = result.lines.map((l) => l.text).join('\n');
    expect(text).toContain('USER');
    expect(text).toContain('root');
  });

  it('all lines have output type', () => {
    const result = processCommand(makeState(), 'ps');
    expect(result.lines.every((l) => l.type === 'output')).toBe(true);
  });
});

// ─── kill ─────────────────────────────────────────────────────────────────────

// Expected messages: GNU bash 5.2 and procps as a non-root user (captured on 14 December 2026).
describe('kill / killall — the process really stops', () => {
  const ps = (state: TerminalState) => processCommand(state, 'ps').lines.map((l) => l.text).join('\n');

  it('kill PID removes the process from ps and prints nothing', () => {
    for (const command of ['kill 2048', 'kill -9 2048', 'kill -15 2048', 'kill -TERM 2048', 'kill -s KILL 2048', 'killall node', 'killall -9 node']) {
      const result = processCommand(makeState(), command);
      expect(result.lines, command).toEqual([]);
      expect(ps(result.newState), command).not.toMatch(/node/);
      expect(ps(result.newState), command).toMatch(/bash/);
    }
  });

  it('a second kill finds nothing', () => {
    const once = processCommand(makeState(), 'kill 2048').newState;
    expect(processCommand(once, 'kill 2048').lines[0].text).toBe('bash: kill: (2048) - No such process');
    expect(processCommand(once, 'killall node').lines[0].text).toBe('node: no process found');
  });

  it('a signal that does not end the process leaves it running', () => {
    for (const command of ['kill -0 2048', 'kill -STOP 2048', 'kill -CONT 2048', 'kill -s STOP 2048']) {
      const result = processCommand(makeState(), command);
      expect(result.lines, command).toEqual([]);
      expect(ps(result.newState), command).toMatch(/node/);
    }
  });

  it('every signal that ends a process by default ends it', () => {
    for (const command of ['kill -1 2048', 'kill -HUP 2048', 'kill -USR1 2048', 'kill -6 2048', 'kill -ABRT 2048', 'kill -n 9 2048', 'kill -- 2048', 'kill -9 -- 2048']) {
      const result = processCommand(makeState(), command);
      expect(result.lines, command).toEqual([]);
      expect(ps(result.newState), command).not.toMatch(/node/);
    }
  });

  it('keeps the signal as typed in its refusals, and answers kill -l like bash', () => {
    expect(processCommand(makeState(), 'kill -FOO 2048').lines[0].text).toBe('bash: kill: FOO: invalid signal specification');
    expect(processCommand(makeState(), 'kill -s').lines[0].text).toBe('bash: kill: -s: option requires an argument');
    expect(processCommand(makeState(), 'kill -s 2048').lines[0].text).toBe('bash: kill: 2048: invalid signal specification');
    expect(processCommand(makeState(), 'killall -FOO node').lines[0].text).toBe('FOO: unknown signal; killall -l lists signals.');
    expect(processCommand(makeState(), 'kill -l 9').lines[0].text).toBe('KILL');
    expect(processCommand(makeState(), 'kill -l TERM').lines[0].text).toBe('15');
    expect(processCommand(makeState(), 'kill -l 99').lines[0].text).toBe('bash: kill: 99: invalid signal specification');
  });

  it('a kill inside a pipeline is kept, whatever its place', () => {
    expect(ps(processCommand(makeState(), 'kill 2048 | cat').newState)).not.toMatch(/node/);
    const win = processCommand(createInitialState(), 'Stop-Process -Id 2048 | Out-Null', 'windows').newState;
    expect(processCommand(win, 'Get-Process', 'windows').lines.map((l) => l.text).join('\n')).not.toMatch(/node/);
  });

  it('killall on a process of root: the refusal, then nothing found', () => {
    expect(processCommand(makeState(), 'killall init').lines.map((l) => l.text)).toEqual(['init(1): Operation not permitted', 'init: no process found']);
  });

  it('reports a missing process, a process of root, a word and a missing operand', () => {
    expect(processCommand(makeState(), 'kill 999999').lines[0].text).toBe('bash: kill: (999999) - No such process');
    expect(processCommand(makeState(), 'kill 1').lines[0].text).toBe('bash: kill: (1) - Operation not permitted');
    expect(processCommand(makeState(), 'kill abc').lines[0].text).toBe('bash: kill: abc: arguments must be process or job IDs');
    expect(processCommand(makeState(), 'kill').lines[0].text).toContain('kill: usage: kill [-s sigspec | -n signum | -sigspec] pid | jobspec');
    expect(processCommand(makeState(), 'killall zzznope').lines[0].text).toBe('zzznope: no process found');
    expect(processCommand(makeState(), 'kill %1').lines[0].text).toBe('bash: kill: %1: no such job');
  });

  it('the shell the learner types in survives', () => {
    const result = processCommand(makeState(), 'kill -9 1234');
    expect(result.lines[0].type).toBe('info');
    expect(ps(result.newState)).toMatch(/bash/);
  });
});

// ─── gh (GitHub CLI) ──────────────────────────────────────────────────────────

describe('gh', () => {
  it('says what it does not play and where to get it, without a red error', () => {
    const r = processCommand(makeState(), 'gh issue list');
    expect(r.status).toBe(1);
    expect(r.lines).toHaveLength(1);
    expect(r.lines[0].type).toBe('info');
    expect(r.lines[0].text).toContain("Ce terminal n'en joue que les Pull Requests");
    expect(r.lines[0].text).toContain('https://cli.github.com');
  });
});

// ─── git (Modules 9 & 10) ─────────────────────────────────────────────────────

describe('git', () => {
  // ── git --version ────────────────────────────────────────────────────────────
  it('git --version returns version string', () => {
    const r = processCommand(makeState(), 'git --version');
    expect(r.lines[0].text).toContain('git version');
  });

  // ── git init ─────────────────────────────────────────────────────────────────
  it('git init initialises a new repository', () => {
    const r = processCommand(makeState(), 'git init');
    expect(r.lines[0].type).toBe('success');
    expect(r.lines[0].text).toContain('Initialized empty Git repository');
    expect(r.newState.git?.initialized).toBe(true);
    expect(r.newState.git?.branch).toBe('main');
  });

  it('git init on an already-initialised repo says Reinitialized', () => {
    const s = makeState({ git: { initialized: true, branch: 'main', branches: ['main'], stagedFiles: [], commits: [], remotes: {} } });
    const r = processCommand(s, 'git init');
    expect(r.lines[0].text).toContain('Reinitialized');
  });

  // ── git status ───────────────────────────────────────────────────────────────
  it('git status without init returns fatal error', () => {
    const r = processCommand(makeState(), 'git status');
    expect(r.lines[0].type).toBe('error');
    expect(r.lines[0].text).toContain('not a git repository');
  });

  it('git status on empty repo shows No commits yet', () => {
    const after = processCommand(makeState(), 'git init');
    const r = processCommand(after.newState, 'git status');
    expect(r.lines.some((l) => l.text.includes('No commits yet'))).toBe(true);
  });

  it('git status shows staged files', () => {
    let s = processCommand(makeState(), 'git init').newState;
    s = withFiles(s, 'fichier.txt');
    s = processCommand(s, 'git add fichier.txt').newState;
    const r = processCommand(s, 'git status');
    expect(r.lines.some((l) => l.text.includes('fichier.txt'))).toBe(true);
  });

  // ── git add ───────────────────────────────────────────────────────────────────
  it('git add without repo returns fatal error', () => {
    const r = processCommand(makeState(), 'git add .');
    expect(r.lines[0].type).toBe('error');
  });

  it('git add . stages files in current directory', () => {
    const s = makeState({
      root: {
        type: 'directory',
        children: { 'index.html': { type: 'file', content: '', permissions: '-rw-r--r--', owner: 'user', group: 'user', size: 0 } },
        permissions: 'drwxr-xr-x', owner: 'user', group: 'user',
      },
      git: { initialized: true, branch: 'main', branches: ['main'], stagedFiles: [], commits: [], remotes: {} },
    });
    const r = processCommand(s, 'git add .');
    expect(r.newState.git?.stagedFiles).toContain('index.html');
  });

  it('git add <file> stages a specific file', () => {
    const s = withFiles(makeState({ git: { initialized: true, branch: 'main', branches: ['main'], stagedFiles: [], commits: [], remotes: {} } }), 'README.md');
    const r = processCommand(s, 'git add README.md');
    expect(r.newState.git?.stagedFiles).toContain('README.md');
  });

  it('git add without args returns error', () => {
    const s = makeState({ git: { initialized: true, branch: 'main', branches: ['main'], stagedFiles: [], commits: [], remotes: {} } });
    const r = processCommand(s, 'git add');
    expect(r.lines[0].type).toBe('error');
  });

  // ── git commit ────────────────────────────────────────────────────────────────
  it('git commit without repo returns fatal error', () => {
    const r = processCommand(makeState(), 'git commit -m "test"');
    expect(r.lines[0].type).toBe('error');
  });

  it('git commit -m creates a commit and clears staging', () => {
    let s = processCommand(makeState(), 'git init').newState;
    s = withFiles(s, 'mon-fichier.txt');
    s = processCommand(s, 'git add mon-fichier.txt').newState;
    const r = processCommand(s, 'git commit -m "feat: initial commit"');
    expect(r.lines[0].type).toBe('success');
    expect(r.lines[0].text).toContain('feat: initial commit');
    expect(r.newState.git?.commits).toHaveLength(1);
    expect(r.newState.git?.stagedFiles).toHaveLength(0);
  });

  it('git commit without -m explains that the editor is not simulated, and records nothing', () => {
    const s = withFiles(makeState({ git: { initialized: true, branch: 'main', branches: ['main'], stagedFiles: ['a.txt'], commits: [], remotes: {} } }), 'a.txt');
    const r = processCommand(s, 'git commit');
    expect(r.lines[0].type).toBe('info');
    expect(r.lines[0].text).toContain('git commit -m');
    expect(r.status).toBe(1);
    expect(r.newState.git?.commits).toHaveLength(0);
  });

  // Git 2.56: with something staged, an empty -m aborts (exit 1).
  it('git commit -m "" aborts on the empty message', () => {
    const s = withFiles(makeState({ git: { initialized: true, branch: 'main', branches: ['main'], stagedFiles: ['a.txt'], commits: [], remotes: {} } }), 'a.txt');
    const r = processCommand(s, 'git commit -m ""');
    expect(r.lines).toEqual([{ text: 'Aborting commit due to empty commit message.', type: 'error' }]);
    expect(r.status).toBe(1);
  });

  // Expected values from git in a sandbox (29 September 2026): both cases exit 1.
  it('git commit with nothing staged in a new repository prints the initial-commit status', () => {
    const s = makeState({ git: { initialized: true, branch: 'main', branches: ['main'], stagedFiles: [], commits: [], remotes: {} } });
    const r = processCommand(s, 'git commit -m "empty"');
    expect(r.lines.map((l) => l.text)).toEqual([
      'On branch main', '', 'Initial commit', '', 'nothing to commit (create/copy files and use "git add" to track)',
    ]);
    expect(r.status).toBe(1);
  });

  it('git commit with nothing staged after a commit says the tree is clean', () => {
    const commit = { hash: 'a1b2c3d', message: 'first', author: 'user', date: '2026-09-29' };
    const s = makeState({ git: { initialized: true, branch: 'main', branches: ['main'], stagedFiles: [], commits: [commit], remotes: {} } });
    const r = processCommand(s, 'git commit -m "empty"');
    expect(r.lines.map((l) => [l.text, l.type])).toEqual([['On branch main', 'output'], ['nothing to commit, working tree clean', 'output']]);
    expect(r.status).toBe(1);
  });

  // ── git log ───────────────────────────────────────────────────────────────────
  it('git log without commits returns fatal error', () => {
    const s = makeState({ git: { initialized: true, branch: 'main', branches: ['main'], stagedFiles: [], commits: [], remotes: {} } });
    const r = processCommand(s, 'git log');
    expect(r.lines[0].type).toBe('error');
  });

  it('git log shows commit history', () => {
    const s = makeState({
      git: {
        initialized: true, branch: 'main', branches: ['main'], stagedFiles: [],
        commits: [{ hash: 'abc1234', message: 'feat: add feature', author: 'user', date: '2026-04-11' }],
        remotes: {},
      },
    });
    const r = processCommand(s, 'git log');
    expect(r.lines.some((l) => l.text.includes('feat: add feature'))).toBe(true);
  });

  it('git log --oneline shows compact format', () => {
    const s = makeState({
      git: {
        initialized: true, branch: 'main', branches: ['main'], stagedFiles: [],
        commits: [{ hash: 'abc1234', message: 'feat: add feature', author: 'user', date: '2026-04-11' }],
        remotes: {},
      },
    });
    const r = processCommand(s, 'git log --oneline');
    expect(r.lines).toHaveLength(1);
    expect(r.lines[0].text).toContain('abc1234');
  });

  // ── git branch ────────────────────────────────────────────────────────────────
  // Branches name commits: these tests start from a repository with one commit.
  // Exact messages are checked against Git 2.56 in gitBranches.test.ts.
  const committed = () => {
    let s = withFiles(processCommand(makeState(), 'git init').newState, 'README.md');
    s = processCommand(s, 'git add README.md').newState;
    return processCommand(s, 'git commit -m "base"').newState;
  };

  it('git branch lists branches with asterisk on current', () => {
    const s = processCommand(committed(), 'git branch feature/x').newState;
    const r = processCommand(s, 'git branch');
    expect(r.lines.map((l) => l.text)).toEqual(['  feature/x', '* main']);
  });

  it('git branch <name> creates a new branch, silently', () => {
    const r = processCommand(committed(), 'git branch feature/login');
    expect(r.lines).toEqual([]);
    expect(r.newState.git?.branches).toContain('feature/login');
    expect(r.newState.git?.branch).toBe('main'); // does not switch
  });

  it('git branch -d removes a merged branch', () => {
    const s = processCommand(committed(), 'git branch feature/login').newState;
    const r = processCommand(s, 'git branch -d feature/login');
    expect(r.newState.git?.branches).not.toContain('feature/login');
  });

  it('git branch -d current branch returns error', () => {
    const r = processCommand(committed(), 'git branch -d main');
    expect(r.lines[0].type).toBe('error');
    expect(r.status).toBe(1);
  });

  // ── git checkout ──────────────────────────────────────────────────────────────
  it('git checkout -b creates and switches to new branch', () => {
    const r = processCommand(committed(), 'git checkout -b feature/cart');
    expect(r.newState.git?.branch).toBe('feature/cart');
    expect(r.newState.git?.branches).toContain('feature/cart');
    expect(r.lines[0].type).toBe('success');
  });

  it('git checkout switches to existing branch', () => {
    const s = processCommand(committed(), 'git branch develop').newState;
    const r = processCommand(s, 'git checkout develop');
    expect(r.newState.git?.branch).toBe('develop');
  });

  it('git checkout non-existent branch returns error', () => {
    const r = processCommand(committed(), 'git checkout non-existent');
    expect(r.lines[0].type).toBe('error');
  });

  it('git checkout -b on existing branch returns error', () => {
    const r = processCommand(committed(), 'git checkout -b main');
    expect(r.lines[0].type).toBe('error');
    expect(r.status).toBe(128);
  });

  // ── git switch (modern) ───────────────────────────────────────────────────────
  it('git switch -c creates and switches to new branch', () => {
    const s = makeState({ git: { initialized: true, branch: 'main', branches: ['main'], stagedFiles: [], commits: [], remotes: {} } });
    const r = processCommand(s, 'git switch -c feature/payments');
    expect(r.newState.git?.branch).toBe('feature/payments');
    expect(r.lines[0].type).toBe('success');
  });

  // ── git merge ─────────────────────────────────────────────────────────────────
  /** main and feature/login each gained a commit on a different file. */
  const diverged = () => {
    let s = processCommand(committed(), 'git switch -c feature/login').newState;
    s = processCommand(withFiles(s, 'login.html'), 'git add login.html').newState;
    s = processCommand(s, 'git commit -m "feat: login"').newState;
    s = processCommand(s, 'git switch main').newState;
    s = processCommand(withFiles(s, 'home.html'), 'git add home.html').newState;
    return processCommand(s, 'git commit -m "feat: home"').newState;
  };

  it('git merge of a diverged branch creates a merge commit', () => {
    const r = processCommand(diverged(), 'git merge feature/login');
    expect(r.lines[0].text).toBe("Merge made by the 'ort' strategy.");
    expect(r.newState.git?.commits[0].message).toBe("Merge branch 'feature/login'");
    expect(r.newState.git?.commits[0].parents).toHaveLength(2);
    expect(processCommand(r.newState, 'ls').lines[0].text).toContain('login.html');
  });

  it('git merge of the current branch is already up to date', () => {
    const r = processCommand(committed(), 'git merge main');
    expect(r.lines[0].text).toBe('Already up to date.');
  });

  it('git merge non-existent branch returns error', () => {
    const r = processCommand(committed(), 'git merge ghost-branch');
    expect(r.lines[0].type).toBe('error');
    expect(r.status).toBe(1);
  });

  it('git merge --no-ff <branch> creates a merge commit even when a fast-forward is possible', () => {
    let s = processCommand(committed(), 'git switch -c feature/panier').newState;
    s = processCommand(withFiles(s, 'panier.html'), 'git add panier.html').newState;
    s = processCommand(s, 'git commit -m "feat: panier"').newState;
    s = processCommand(s, 'git switch main').newState;
    const r = processCommand(s, 'git merge --no-ff feature/panier');
    expect(r.lines[0].text).toBe("Merge made by the 'ort' strategy.");
    expect(r.newState.git?.commits[0].message).toBe("Merge branch 'feature/panier'");
  });

  // ── git remote ────────────────────────────────────────────────────────────────
  it('git remote -v shows configured remotes', () => {
    const s = makeState({ git: { initialized: true, branch: 'main', branches: ['main'], stagedFiles: [], commits: [], remotes: { origin: 'https://github.com/user/repo.git' } } });
    const r = processCommand(s, 'git remote -v');
    expect(r.lines.some((l) => l.text.includes('origin'))).toBe(true);
    expect(r.lines.some((l) => l.text.includes('github.com'))).toBe(true);
  });

  it('git remote add adds a new remote', () => {
    const s = makeState({ git: { initialized: true, branch: 'main', branches: ['main'], stagedFiles: [], commits: [], remotes: {} } });
    const r = processCommand(s, 'git remote add origin https://github.com/user/repo.git');
    expect(r.newState.git?.remotes['origin']).toBe('https://github.com/user/repo.git');
  });

  it('git remote add duplicate remote returns error', () => {
    const s = makeState({ git: { initialized: true, branch: 'main', branches: ['main'], stagedFiles: [], commits: [], remotes: { origin: 'https://x.com/r.git' } } });
    const r = processCommand(s, 'git remote add origin https://github.com/y.git');
    expect(r.lines[0].type).toBe('error');
    expect(r.lines[0].text).toContain('already exists');
  });

  it('git remote remove deletes a remote', () => {
    const s = makeState({ git: { initialized: true, branch: 'main', branches: ['main'], stagedFiles: [], commits: [], remotes: { origin: 'https://github.com/u/r.git' } } });
    const r = processCommand(s, 'git remote remove origin');
    expect(r.newState.git?.remotes['origin']).toBeUndefined();
  });

  // ── git push ──────────────────────────────────────────────────────────────────
  it('git push without remote returns fatal error', () => {
    const s = makeState({ git: { initialized: true, branch: 'main', branches: ['main'], stagedFiles: [], commits: [{ hash: 'abc', message: 'test', author: 'user', date: '2026-04-11' }], remotes: {} } });
    const r = processCommand(s, 'git push');
    expect(r.lines[0].type).toBe('error');
    expect(r.lines[0].text).toContain('fatal');
  });

  // Expected outputs from git 2.56 pushing to a local bare repository (1 October 2026).
  it('git push -u to a remote that already has the commit: up to date, and tracking set', () => {
    const s = makeState({
      git: {
        initialized: true, branch: 'main', branches: ['main'],
        stagedFiles: [],
        commits: [{ hash: 'abc1234', message: 'feat: x', author: 'user', date: '2026-04-11' }],
        remotes: { origin: 'https://github.com/user/repo.git' },
      },
    });
    const r = processCommand(s, 'git push -u origin main');
    expect(r.lines.map((l) => l.text)).toEqual(['Everything up-to-date', "branch 'main' set up to track 'origin/main'."]);
    expect(r.newState.git?.upstream).toEqual({ main: 'origin/main' });
  });

  // ── git pull ──────────────────────────────────────────────────────────────────
  it('git pull without remote returns error', () => {
    const s = makeState({ git: { initialized: true, branch: 'main', branches: ['main'], stagedFiles: [], commits: [], remotes: {} } });
    const r = processCommand(s, 'git pull');
    expect(r.lines[0].type).toBe('error');
  });

  it('git pull on a branch that tracks nothing explains how to set it (git names the remote)', () => {
    const s = makeState({ git: { initialized: true, branch: 'main', branches: ['main'], stagedFiles: [], commits: [], remotes: { origin: 'https://github.com/u/r.git' } } });
    const r = processCommand(s, 'git pull');
    expect(r.status).toBe(1);
    expect(r.lines.map((l) => l.text)).toEqual([
      'There is no tracking information for the current branch.',
      'Please specify which branch you want to merge with.',
      'See git-pull(1) for details.',
      '',
      '    git pull <remote> <branch>',
      '',
      'If you wish to set tracking information for this branch you can do so with:',
      '',
      '    git branch --set-upstream-to=origin/<branch> main',
      '',
    ]);
  });

  it('git pull --rebase asks which branch to rebase against when nothing is tracked', () => {
    const s = makeState({ git: { initialized: true, branch: 'main', branches: ['main'], stagedFiles: [], commits: [], remotes: { origin: 'https://github.com/u/r.git' } } });
    const r = processCommand(s, 'git pull --rebase');
    expect(r.status).toBe(1);
    expect(r.lines[1].text).toBe('Please specify which branch you want to rebase against.');
  });

  // ── git fetch ─────────────────────────────────────────────────────────────────
  it('git fetch without configured remote returns error', () => {
    const s = makeState({ git: { initialized: true, branch: 'main', branches: ['main'], stagedFiles: [], commits: [], remotes: {} } });
    const r = processCommand(s, 'git fetch origin');
    expect(r.lines[0].type).toBe('error');
  });

  it('git fetch with nothing new on the remote prints nothing', () => {
    const s = makeState({ git: { initialized: true, branch: 'main', branches: ['main'], stagedFiles: [], commits: [], remotes: { origin: 'https://github.com/u/r.git' } } });
    const r = processCommand(s, 'git fetch origin');
    expect(r.lines).toEqual([]);
  });

  // ── git clone ─────────────────────────────────────────────────────────────────
  it('git clone initialises a repo with remote and initial commit', () => {
    const r = processCommand(makeState(), 'git clone https://github.com/user/projet.git');
    expect(r.lines.some((l) => l.text.includes('Cloning into'))).toBe(true);
    expect(r.newState.git?.initialized).toBe(true);
    expect(r.newState.git?.remotes['origin']).toBe('https://github.com/user/projet.git');
    expect(r.newState.git?.commits).toHaveLength(1);
  });

  it('git clone without URL returns error', () => {
    const r = processCommand(makeState(), 'git clone');
    expect(r.lines[0].type).toBe('error');
  });

  // ── git diff ──────────────────────────────────────────────────────────────────
  it('git diff shows the unstaged change of a tracked file, and nothing once it is staged', () => {
    let s = withFiles(processCommand(makeState(), 'git init').newState, 'fichier.txt');
    s = processCommand(processCommand(s, 'git add fichier.txt').newState, 'git commit -m "base"').newState;
    s = processCommand(s, 'echo autre > fichier.txt').newState;
    expect(processCommand(s, 'git diff').lines.map((l) => l.text)).toContain('+autre');
    s = processCommand(s, 'git add fichier.txt').newState;
    expect(processCommand(s, 'git diff').lines).toEqual([]);
  });

  // ── git stash ─────────────────────────────────────────────────────────────────
  it('git stash puts changes aside and git stash pop brings them back', () => {
    let s = withFiles(processCommand(makeState(), 'git init').newState, 'a.txt');
    s = processCommand(processCommand(s, 'git add a.txt').newState, 'git commit -m "base"').newState;
    s = processCommand(s, 'echo change > a.txt').newState;
    s = processCommand(s, 'git add a.txt').newState;
    const stash = processCommand(s, 'git stash');
    expect(stash.lines[0].text).toBe(`Saved working directory and index state WIP on main: ${s.git!.commits[0].hash.slice(0, 7)} base`);
    expect(stash.newState.git?.stagedFiles).toHaveLength(0);
    expect(processCommand(stash.newState, 'cat a.txt').lines[0].text).toBe('a.txt');
    const pop = processCommand(stash.newState, 'git stash pop');
    expect(processCommand(pop.newState, 'cat a.txt').lines[0].text).toBe('change');
    expect(pop.lines[pop.lines.length - 1].text).toMatch(/^Dropped refs\/stash@\{0\} \([0-9a-f]{40}\)$/);
  });

  // ── git config ───────────────────────────────────────────────────────────────
  it('git config --list shows configuration', () => {
    const r = processCommand(makeState(), 'git config --list');
    expect(r.lines.some((l) => l.text.includes('user.name'))).toBe(true);
  });

  // ── git help ─────────────────────────────────────────────────────────────────
  it('git help lists available commands', () => {
    const r = processCommand(makeState(), 'git help');
    expect(r.lines.some((l) => l.text.includes('init'))).toBe(true);
    expect(r.lines.some((l) => l.text.includes('commit'))).toBe(true);
  });

  // ── git rebase (THI-305) ──────────────────────────────────────────────────────
  it('git rebase without init returns fatal error', () => {
    const r = processCommand(makeState(), 'git rebase main');
    expect(r.lines[0].text).toContain('not a git repository');
  });

  it('git rebase <branch> replays the commits on top of it (linear history)', () => {
    let s = withFiles(processCommand(makeState(), 'git init').newState, 'a');
    s = processCommand(processCommand(s, 'git add a').newState, 'git commit -m "a"').newState;
    s = processCommand(s, 'git switch -c feature').newState;
    s = processCommand(processCommand(withFiles(s, 'f'), 'git add f').newState, 'git commit -m "f"').newState;
    s = processCommand(s, 'git switch main').newState;
    s = processCommand(processCommand(withFiles(s, 'm'), 'git add m').newState, 'git commit -m "m"').newState;
    s = processCommand(s, 'git switch feature').newState;
    const r = processCommand(s, 'git rebase main');
    expect(r.lines.map((l) => l.text)).toEqual(['Successfully rebased and updated refs/heads/feature.']);
    expect(r.newState.git!.commits.map((c) => c.message)).toEqual(['f', 'm', 'a']);
  });

  it('git rebase on the same branch is up to date', () => {
    let s = withFiles(processCommand(makeState(), 'git init').newState, 'a');
    s = processCommand(processCommand(s, 'git add a').newState, 'git commit -m "a"').newState;
    const r = processCommand(s, 'git rebase main');
    expect(r.lines[0].text).toBe('Current branch main is up to date.');
  });

  it('git rebase -i opens an editor in git: the terminal says it is not simulated, without an error', () => {
    // HEAD~3 needs three commits below HEAD: four commits in all.
    let s = processCommand(makeState(), 'git init').newState;
    for (const f of ['a', 'b', 'c', 'd']) {
      s = processCommand(withFiles(s, f), `git add ${f}`).newState;
      s = processCommand(s, `git commit -m "${f}"`).newState;
    }
    const r = processCommand(s, 'git rebase -i HEAD~3');
    expect(r.lines.some((l) => l.type === 'info' && l.text.toLowerCase().includes('rebase interactif'))).toBe(true);
    expect(r.lines.some((l) => l.type === 'error')).toBe(false);
  });

  it('git rebase -i HEAD~N beyond the history is refused, as git does', () => {
    // Real git 2.x, with 0 or 1 commit: "fatal: invalid upstream 'HEAD~3'" (exit 128).
    let s = processCommand(makeState(), 'git init').newState;
    expect(processCommand(s, 'git rebase -i HEAD~3').lines).toEqual([{ text: "fatal: invalid upstream 'HEAD~3'", type: 'error' }]);
    s = processCommand(processCommand(withFiles(s, 'a'), 'git add a').newState, 'git commit -m "a"').newState;
    expect(processCommand(s, 'git rebase -i HEAD~3').lines[0].text).toBe("fatal: invalid upstream 'HEAD~3'");
  });

  it('git rebase invalid upstream returns error', () => {
    const s = processCommand(makeState(), 'git init').newState;
    const r = processCommand(s, 'git rebase nope');
    expect(r.lines[0].text).toContain('invalid upstream');
  });

  // ── git cherry-pick (THI-305) ─────────────────────────────────────────────────
  it('git cherry-pick without a ref returns usage (repo has commits)', () => {
    let s = withFiles(processCommand(makeState(), 'git init').newState, 'mon-fichier.txt');
    s = processCommand(s, 'git add mon-fichier.txt').newState;
    s = processCommand(s, 'git commit -m "base"').newState;
    const r = processCommand(s, 'git cherry-pick');
    expect(r.lines[0].text).toBe('usage: git cherry-pick [--edit] [-n] [-m <parent-number>] [-s] [-x] [--ff]');
    expect(r.status).toBe(129);
  });

  // Git 2.56: options are checked before the repository, so an empty one gets the usage too.
  it('git cherry-pick without a ref on a repo with no commits returns usage', () => {
    const s = processCommand(makeState(), 'git init').newState;
    const r = processCommand(s, 'git cherry-pick');
    expect(r.lines[0].text).toMatch(/^usage: git cherry-pick/);
    expect(r.status).toBe(129);
  });

  it('git cherry-pick a bad revision returns fatal', () => {
    let s = withFiles(processCommand(makeState(), 'git init').newState, 'mon-fichier.txt');
    s = processCommand(s, 'git add mon-fichier.txt').newState;
    s = processCommand(s, 'git commit -m "first"').newState;
    const r = processCommand(s, 'git cherry-pick deadbee');
    expect(r.lines[0].text).toContain("bad revision");
  });

  it('git cherry-pick <hash> re-applies a commit of another branch on the current one', () => {
    let s = withFiles(processCommand(makeState(), 'git init').newState, 'mon-fichier.txt');
    s = processCommand(s, 'git add mon-fichier.txt').newState;
    s = processCommand(s, 'git commit -m "feat: base"').newState;
    s = processCommand(s, 'git switch -c fix').newState;
    s = processCommand(processCommand(withFiles(s, 'fix.txt'), 'git add fix.txt').newState, 'git commit -m "fix: x"').newState;
    const { hash } = s.git!.commits[0];
    s = processCommand(s, 'git switch main').newState;
    const before = s.git!.commits.length;
    const r = processCommand(s, `git cherry-pick ${hash}`);
    expect(r.newState.git!.commits.length).toBe(before + 1);
    expect(r.lines[0].text).toMatch(/^\[main [0-9a-f]{7}\] fix: x$/);
    expect(processCommand(r.newState, 'ls').lines[0].text).toContain('fix.txt');
  });

  // ── unknown git subcommand ────────────────────────────────────────────────────
  it('unknown git subcommand returns error', () => {
    const r = processCommand(makeState(), 'git foobar');
    expect(r.lines[0].type).toBe('error');
    expect(r.lines[0].text).toContain('foobar');
  });

  // ── full workflow integration ─────────────────────────────────────────────────
  it('full git workflow: init → add → commit → branch → push', () => {
    let s = processCommand(makeState(), 'git init').newState;
    s = processCommand(withFiles(s, 'README.md'), 'git add README.md').newState;
    s = processCommand(s, 'git commit -m "chore: initial commit"').newState;
    s = processCommand(s, 'git checkout -b feature/auth').newState;
    s = processCommand(withFiles(s, 'auth.ts'), 'git add auth.ts').newState;
    s = processCommand(s, 'git commit -m "feat: add auth"').newState;
    s = processCommand(s, 'git remote add origin https://github.com/user/repo.git').newState;
    const push = processCommand(s, 'git push -u origin feature/auth');
    // GitHub answers a new branch with the link to open a pull request; then git's own report.
    expect(push.lines.map((l) => l.text)).toEqual([
      'remote: ',
      "remote: Create a pull request for 'feature/auth' on GitHub by visiting:",
      'remote:      https://github.com/user/repo/pull/new/feature/auth',
      'remote: ',
      'To https://github.com/user/repo.git',
      ' * [new branch]      feature/auth -> feature/auth',
      "branch 'feature/auth' set up to track 'origin/feature/auth'.",
    ]);
    expect(s.git?.commits).toHaveLength(2);
    expect(s.git?.branch).toBe('feature/auth');
  });
});

// ─── Module 11 — L'IA comme outil dev ─────────────────────────────────────────

describe('ai-help', () => {
  it('ai-help without args returns overview', () => {
    const r = processCommand(makeState(), 'ai-help');
    expect(r.lines.some((l) => l.text.includes('ai-help'))).toBe(true);
    expect(r.lines.some((l) => l.text.includes('capabilities'))).toBe(true);
  });

  it('ai-help with unknown subcommand returns overview', () => {
    const r = processCommand(makeState(), 'ai-help foobar');
    expect(r.lines.some((l) => l.text.includes('ai-help'))).toBe(true);
  });

  it('ai-help capabilities lists what AI can do', () => {
    const r = processCommand(makeState(), 'ai-help capabilities');
    expect(r.lines.some((l) => l.text.includes('BIEN'))).toBe(true);
  });

  it('ai-help limits lists what AI cannot do', () => {
    const r = processCommand(makeState(), 'ai-help limits');
    expect(r.lines.some((l) => l.text.includes('SAIT PAS FAIRE'))).toBe(true);
  });

  it('ai-help prompts shows prompt guide', () => {
    const r = processCommand(makeState(), 'ai-help prompts');
    expect(r.lines.some((l) => l.text.includes('RÈGLE'))).toBe(true);
    expect(r.lines.some((l) => l.text.includes('Bon'))).toBe(true);
  });

  it('ai-help context shows advanced prompt guide', () => {
    const r = processCommand(makeState(), 'ai-help context');
    expect(r.lines.some((l) => l.text.includes('TECHNIQUE'))).toBe(true);
  });

  it('ai-help validate shows validation checklist', () => {
    const r = processCommand(makeState(), 'ai-help validate');
    expect(r.lines.some((l) => l.text.includes('checklist') || l.text.includes('COMMIT'))).toBe(true);
  });

  it('ai-help debug shows debug workflow', () => {
    const r = processCommand(makeState(), 'ai-help debug');
    expect(r.lines.some((l) => l.text.includes('debug') || l.text.includes('DEBUG'))).toBe(true);
  });

  it('ai-help security shows security rules', () => {
    const r = processCommand(makeState(), 'ai-help security');
    expect(r.lines.some((l) => l.text.includes('JAMAIS'))).toBe(true);
  });

  it('ai-help claude-cli shows Claude Code commands', () => {
    const r = processCommand(makeState(), 'ai-help claude-cli');
    expect(r.lines.some((l) => l.text.includes('claude'))).toBe(true);
  });

  it('ai-help careers shows career-specific usage', () => {
    const r = processCommand(makeState(), 'ai-help careers');
    expect(r.lines.some((l) => l.text.includes('DEVOPS') || l.text.includes('DevOps'))).toBe(true);
  });

  it('ai-help careers covers the eight career paths and points to /parcours', () => {
    const text = processCommand(makeState(), 'ai-help careers').lines.map((l) => l.text).join('\n');
    for (const header of [
      'DÉVELOPPEUR·SE', 'ADMIN SYSTÈME ET DEVOPS', 'DATA ET SCIENCES', 'CYBERSÉCURITÉ (DÉFENSIVE)', 'HACKING ÉTHIQUE',
      'SUPPORT INFORMATIQUE', 'CRÉATIFS ET BUREAUTIQUE', 'ÉTUDES EN INFORMATIQUE',
    ]) {
      expect(text).toContain(header);
    }
    expect(text).toContain('/parcours');
  });

  it('ai-help careers keeps every line inside the box', () => {
    const lines = processCommand(makeState(), 'ai-help careers').lines;
    const width = lines[0].text.length;
    for (const l of lines) expect(l.text.length).toBe(width);
  });

  it('ai-help senior shows senior mindset', () => {
    const r = processCommand(makeState(), 'ai-help senior');
    expect(r.lines.some((l) => l.text.includes('amplifie') || l.text.includes('JUNIOR'))).toBe(true);
  });

  it('ai-help workflow shows full deployment cycle', () => {
    const r = processCommand(makeState(), 'ai-help workflow');
    expect(r.lines.some((l) => l.text.includes('BRIEF') || l.text.includes('déploiement'))).toBe(true);
  });

  it('ai-help is case-insensitive', () => {
    const r1 = processCommand(makeState(), 'AI-HELP');
    const r2 = processCommand(makeState(), 'ai-help');
    expect(r1.lines.length).toBe(r2.lines.length);
  });

  it('all ai-help subcommands return non-empty output', () => {
    const subs = ['capabilities', 'limits', 'prompts', 'context', 'validate',
                  'debug', 'security', 'claude-cli', 'careers', 'senior', 'workflow'];
    for (const sub of subs) {
      const r = processCommand(makeState(), `ai-help ${sub}`);
      expect(r.lines.length).toBeGreaterThan(3);
    }
  });
});

// ─── Scripts, $PROFILE and PowerShell expressions (THI-353) ──────────────────

describe('running a script', () => {
  /** Runs commands in sequence from the default filesystem, returns the last output and state. */
  function run(env: 'linux' | 'macos' | 'windows', ...cmds: string[]) {
    let state = createInitialState();
    let last = processCommand(state, 'pwd', env);
    for (const c of cmds) {
      last = processCommand(state, c, env);
      state = last.newState;
    }
    return { out: last.lines, state };
  }
  const texts = (lines: { text: string }[]) => lines.map((l) => l.text);

  it('./script.sh runs the lines of the script', () => {
    const { out } = run('linux', 'cd projets', './script.sh');
    expect(texts(out)).toEqual(['Bonjour le monde !', 'Ce script fonctionne !']);
  });

  it('bash <file> runs it without the execute bit, from any directory', () => {
    expect(texts(run('linux', 'bash projets/script.sh').out)).toEqual(['Bonjour le monde !', 'Ce script fonctionne !']);
    expect(texts(run('macos', 'cd projets', 'sh script.sh').out)).toHaveLength(2);
  });

  it('.\\script.sh runs on Windows, where there is no execute bit', () => {
    const { out } = run('windows', 'cd projets', '.\\script.sh');
    expect(out.every((l) => l.type !== 'error')).toBe(true);
    expect(texts(out)).toContain('Bonjour le monde !');
  });

  it('./file without the execute bit is refused, as chmod teaches', () => {
    const denied = run('linux', 'cd projets', './README.md').out;
    expect(denied).toEqual([{ text: 'bash: ./README.md: Permission denied', type: 'error' }]);
    const allowed = run('linux', 'cd projets', 'chmod +x README.md', './README.md').out;
    expect(allowed.some((l) => /Permission denied/.test(l.text))).toBe(false);
  });

  it('reports a missing script or a directory', () => {
    expect(run('linux', './absent.sh').out[0].text).toBe('bash: ./absent.sh: No such file or directory');
    expect(run('linux', 'bash projets').out[0].text).toBe('bash: projets: Is a directory');
  });

  it('runs in a child shell: files stay, cd and exported variables do not', () => {
    const { state } = run(
      'linux',
      'echo "cd /tmp" > s.sh',
      'echo "export MARK=1" >> s.sh',
      'echo "touch trace.txt" >> s.sh',
      'bash s.sh',
    );
    expect(state.cwd).toEqual(['home', 'user']);
    expect(state.envVars.MARK).toBeUndefined();
    expect(processCommand(state, 'ls /tmp', 'linux').lines[0].text).toContain('trace.txt');
  });

  it('keeps only the invocation in the history', () => {
    const { state } = run('linux', 'cd projets', './script.sh');
    expect(state.commandHistory).toEqual(['cd projets', './script.sh']);
  });

  it('stops a script that calls itself instead of hanging', () => {
    const { out } = run('linux', 'echo "bash loop.sh" > loop.sh', 'bash loop.sh');
    expect(out.some((l) => l.type === 'error' && /imbriqués/.test(l.text))).toBe(true);
  });
});

describe('PowerShell: $PROFILE, (Get-Content).Count, execution policy', () => {
  const s = () => createInitialState();

  it('$PROFILE prints the profile path on Windows', () => {
    expect(processCommand(s(), '$PROFILE', 'windows').lines[0].text).toBe(
      'C:\\Users\\user\\Documents\\PowerShell\\Microsoft.PowerShell_profile.ps1',
    );
    expect(processCommand(s(), 'echo $PROFILE', 'windows').lines[0].text).toMatch(/Microsoft\.PowerShell_profile\.ps1$/);
  });

  it('$PROFILE means nothing in bash', () => {
    expect(processCommand(s(), 'cat $PROFILE', 'linux').lines[0].text).toContain('cat attend du texte');
  });

  it('(Get-Content file).Count counts the lines', () => {
    const lines = processCommand(s(), 'cat Documents/rapport.md', 'linux').lines.length;
    expect(processCommand(s(), '(Get-Content Documents/rapport.md).Count', 'windows').lines).toEqual([
      { text: String(lines), type: 'output' },
    ]);
    expect(processCommand(s(), '(gc Documents/absent.md).Count', 'windows').lines[0].type).toBe('error');
  });

  // Expected values from PowerShell 7.7.1 on the same notes.txt (20/12/2026):
  // (Select-String "a" notes.txt).Count → 4 ; "zzz" → 0 ; (sls "import" …).Count → 1.
  it('(Select-String motif fichier).Count counts the matching lines', () => {
    expect(processCommand(s(), '(Select-String "a" Documents/notes.txt).Count', 'windows').lines).toEqual([{ text: '4', type: 'output' }]);
    expect(processCommand(s(), '(Select-String "zzz" Documents/notes.txt).Count', 'windows').lines).toEqual([{ text: '0', type: 'output' }]);
    expect(processCommand(s(), '(sls "import" Documents/notes.txt).Count', 'windows').lines).toEqual([{ text: '1', type: 'output' }]);
    expect(processCommand(s(), '(Select-String "a" Documents/absent.txt).Count', 'windows').lines[0].type).toBe('error');
    // Same answer through a pipeline (PowerShell 7.7.1 gives 3 for each form on a 3-match file).
    expect(processCommand(s(), '(Select-String "a" Documents/notes.txt | Measure-Object).Count', 'windows').lines).toEqual([{ text: '4', type: 'output' }]);
    expect(processCommand(s(), '(Get-Content Documents/notes.txt | Select-String "a").Count', 'windows').lines).toEqual([{ text: '4', type: 'output' }]);
    expect(processCommand(s(), '(sls "a" Documents/notes.txt | measure).Count', 'windows').lines).toEqual([{ text: '4', type: 'output' }]);
    const saved = processCommand(s(), '(Select-String "a" Documents/notes.txt).Count > n.txt', 'windows').newState;
    expect(processCommand(saved, 'Get-Content n.txt', 'windows').lines[0].text).toBe('4');
  });

  it('Set-ExecutionPolicy changes what Get-ExecutionPolicy reports', () => {
    expect(processCommand(s(), 'Get-ExecutionPolicy', 'windows').lines[0].text).toBe('Restricted');
    const set = processCommand(s(), 'Set-ExecutionPolicy RemoteSigned -Scope CurrentUser', 'windows');
    expect(set.lines[0].type).toBe('info');
    expect(set.lines[0].text).toContain('CurrentUser');
    expect(processCommand(set.newState, 'Get-ExecutionPolicy', 'windows').lines[0].text).toBe('RemoteSigned');
    expect(processCommand(s(), 'Set-ExecutionPolicy -Scope Process -ExecutionPolicy bypass', 'windows').newState.executionPolicy).toBe('Bypass');
  });

  it('Set-ExecutionPolicy without a scope is refused: the whole PC belongs to the administrator', () => {
    const { lines, newState } = processCommand(s(), 'Set-ExecutionPolicy RemoteSigned', 'windows');
    expect(lines[0].text).toMatch(/is denied\.$/);
    expect(lines[1].text).toContain('-Scope CurrentUser');
    expect(processCommand(newState, 'Get-ExecutionPolicy', 'windows').lines[0].text).toBe('Restricted');
  });

  it('Set-ExecutionPolicy rejects a missing or unknown policy', () => {
    expect(processCommand(s(), 'Set-ExecutionPolicy', 'windows').lines[0].type).toBe('error');
    expect(processCommand(s(), 'Set-ExecutionPolicy Whatever', 'windows').lines[0].text).toMatch(/Cannot convert value "Whatever"/);
  });

  it('the execution policy cmdlets do not exist in bash', () => {
    expect(processCommand(s(), 'Set-ExecutionPolicy RemoteSigned', 'linux').lines[0].text).toMatch(/commande introuvable/);
  });
});

describe('chmod modes (THI-353)', () => {
  function modeAfter(mode: string, file = 'projets/README.md') {
    const s = processCommand(createInitialState(), `chmod ${mode} ${file}`, 'linux').newState;
    const line = processCommand(s, `ls -l ${file}`, 'linux').lines[0].text;
    return line.slice(0, 10);
  }

  it('+x makes the file executable for everyone (was shifted one position)', () => {
    expect(modeAfter('+x')).toBe('-rwxr-xr-x');
  });

  it('u+x only for the owner, go-w removes write, a=r sets exactly read', () => {
    expect(modeAfter('u+x')).toBe('-rwxr--r--');
    expect(modeAfter('777')).toBe('-rwxrwxrwx');
    expect(modeAfter('go-w', 'projets/script.sh')).toBe('-rwxr-xr-x');
    expect(modeAfter('a=r')).toBe('-r--r--r--');
    expect(modeAfter('u+x,g+w')).toBe('-rwxrw-r--');
  });

  it('accepts every octal mode, not only a fixed list', () => {
    expect(modeAfter('750')).toBe('-rwxr-x---');
    expect(modeAfter('640')).toBe('-rw-r-----');
  });

  it('rejects an invalid mode without changing the file', () => {
    const r = processCommand(createInitialState(), 'chmod 9z9 projets/README.md', 'linux');
    expect(r.lines[0]).toEqual({ text: "chmod: invalid mode: ‘9z9’", type: 'error' });
    expect(modeAfter('+q')).toBe('-rw-r--r--');
  });

  it('keeps the directory marker', () => {
    const s = processCommand(createInitialState(), 'chmod 700 Documents', 'linux').newState;
    const line = processCommand(s, 'ls -l', 'linux').lines.find((l) => l.text.endsWith(' Documents'));
    expect(line?.text.slice(0, 10)).toBe('drwx------');
  });
});

describe('scripts — review follow-ups (THI-353)', () => {
  function build(env: 'linux' | 'windows', ...cmds: string[]) {
    let state = createInitialState();
    for (const c of cmds) state = processCommand(state, c, env).newState;
    return state;
  }

  it('clear inside a script clears the screen and keeps what follows', () => {
    const s = build('linux', 'echo "echo avant" > c.sh', 'echo "clear" >> c.sh', 'echo "echo après" >> c.sh');
    const r = processCommand(s, 'bash c.sh', 'linux');
    expect(r.clear).toBe(true);
    expect(r.lines.map((l) => l.text)).toEqual(['après']);
  });

  it('(Get-Content $PROFILE).Count counts the profile lines', () => {
    const s = build('windows', 'mkdir -p Documents/PowerShell', 'echo "ligne 1" > Documents/PowerShell/Microsoft.PowerShell_profile.ps1', 'echo "ligne 2" >> Documents/PowerShell/Microsoft.PowerShell_profile.ps1');
    expect(processCommand(s, '(Get-Content $PROFILE).Count', 'windows').lines).toEqual([{ text: '2', type: 'output' }]);
  });

  it('a fan-out of scripts is cut by the shared line budget, quickly', () => {
    // 30 lines, each calling the same 30-line script, 3 levels deep = 27 000 runs without a budget.
    let s = build('linux', 'echo "bash big.sh" > big.sh');
    for (let i = 0; i < 29; i++) s = processCommand(s, 'echo "bash big.sh" >> big.sh', 'linux').newState;
    const t0 = performance.now();
    const r = processCommand(s, 'bash big.sh', 'linux');
    expect(performance.now() - t0).toBeLessThan(2000);
    expect(r.lines.filter((l) => /script interrompu après 500 lignes/.test(l.text))).toHaveLength(1);
    // The budget resets for the next command.
    expect(processCommand(r.newState, 'bash projets/script.sh', 'linux').lines[0].text).toBe('Bonjour le monde !');
  });

  it('a pipe keeps the environment: a Windows script needs no execute bit there either', () => {
    const s = build('windows', 'echo "echo trouvé" > outil.sh');
    const r = processCommand(s, '.\\outil.sh | Select-String trouvé', 'windows');
    expect(r.lines).toEqual([{ text: 'trouvé', type: 'output' }]);
  });
});

// ─── Shell layer: new commands (full behaviour in shellLayer.test.ts) ─────────

describe('Get-Item and pipeline cmdlets', () => {
  function build(env: 'linux' | 'windows', ...cmds: string[]): TerminalState {
    let s = createInitialState();
    for (const c of cmds) s = processCommand(s, c, env).newState;
    return s;
  }
  const out = (s: TerminalState, cmd: string, env: 'linux' | 'windows' = 'windows') =>
    processCommand(s, cmd, env).lines.map((l) => l.text).join('\n');

  it('Get-Item shows an existing item and names the full missing path', () => {
    const s = createInitialState();
    expect(out(s, 'Get-Item Documents')).toBe('Documents');
    expect(out(s, 'Get-Item absent')).toBe("Get-Item: Cannot find path 'C:\\Users\\user\\absent' because it does not exist.");
    expect(out(s, 'gi -Path Documents')).toBe('Documents');
  });

  it('Get-Item is PowerShell only', () => {
    expect(processCommand(createInitialState(), 'Get-Item Documents', 'linux').lines[0].type).toBe('error');
  });

  it('Sort-Object sorts a table by a column, header kept', () => {
    const lines = out(createInitialState(), 'Get-Process | Sort-Object Id -Descending').split('\n');
    expect(lines[1]).toContain('ProcessName');
    expect(lines.slice(3, -1).map((l) => l.trim().split(/\s+/)[4])).toEqual(['5678', '2048', '1234']);
  });

  it('Select-Object -First keeps the table header', () => {
    const lines = out(createInitialState(), 'Get-Process | Select-Object -First 1').split('\n');
    expect(lines).toHaveLength(5);
    expect(lines[3]).toContain('WindowsTerminal');
  });

  it('Measure-Object -Line / -Word', () => {
    const s = build('windows', 'echo "un deux" > f.txt', 'echo trois >> f.txt');
    // Captured in PowerShell 7.6 on 21 December 2026.
    const table = (row: string) => `\nLines Words Characters Property\n----- ----- ---------- --------\n${row}\n`;
    expect(out(s, 'Get-Content f.txt | Measure-Object -Line -Word')).toBe(table('    2     3'));
    expect(out(s, 'Get-Content Documents/notes.txt | Measure-Object -Line -Word -Character')).toBe(table('    6    22        135'));
  });

  it('(Get-ChildItem).Count counts the items, folders alone with -Directory', () => {
    const s = createInitialState();
    expect(out(s, '(Get-ChildItem).Count')).toBe(out(s, '(Get-ChildItem | Measure-Object).Count'));
    expect(out(s, '(Get-ChildItem -Directory).Count')).toBe('3');
    expect(processCommand(s, '(Get-ChildItem absent).Count', 'windows').lines[0].type).toBe('error');
  });

  it('New-Item -Force creates the missing folders', () => {
    const s = createInitialState();
    expect(processCommand(s, 'New-Item a/b.txt', 'windows').lines[0].type).toBe('error');
    expect(out(processCommand(s, 'New-Item a/b.txt -Force', 'windows').newState, 'Get-ChildItem a -Name')).toBe('b.txt');
  });

  it('help lists no command that PowerShell does not have', () => {
    const names = out(createInitialState(), 'help').split('\n').map((l) => l.trim().split(/\s/)[0]);
    for (const unix of ['grep', 'head', 'tail', 'wc', 'chmod', 'top', 'touch', 'env', 'export']) expect(names).not.toContain(unix);
    expect(names).toEqual(expect.arrayContaining(['Select-String', 'Measure-Object', 'icacls']));
  });

  it('Add-Content appends, Set-Content replaces', () => {
    let s = build('windows', 'echo a | Set-Content f.txt', 'echo b | Add-Content f.txt');
    expect(out(s, 'Get-Content f.txt')).toBe('a\nb');
    s = processCommand(s, 'echo c | Set-Content f.txt', 'windows').newState;
    expect(out(s, 'Get-Content f.txt')).toBe('c');
  });

  it('Select-String and findstr filter piped lines', () => {
    const s = build('windows', 'echo Alpha > f.txt', 'echo beta >> f.txt');
    expect(out(s, 'Get-Content f.txt | Select-String alpha')).toBe('Alpha');
    expect(out(s, 'Get-Content f.txt | findstr alpha')).toBe('');
    expect(out(s, 'Get-Content f.txt | findstr /I alpha')).toBe('Alpha');
  });

  it('uniq -c and sort -k3rn on a pipe (Unix)', () => {
    const s = build('linux', 'echo a > f', 'echo a >> f', 'echo b >> f');
    expect(out(s, 'cat f | uniq -c', 'linux')).toBe('      2 a\n      1 b');
    const t = build('linux', 'echo "x y 5" > g', 'echo "x y 40" >> g', 'echo "x y 9" >> g');
    expect(out(t, 'cat g | sort -k3rn', 'linux')).toBe('x y 40\nx y 9\nx y 5');
  });

  it('git log output goes through a pipe (coloured lines are standard output)', () => {
    const s = build('linux', 'mkdir p', 'cd p', 'git init', 'touch a', 'git add a', 'git commit -m "premier"');
    expect(out(s, 'git log | grep -c commit', 'linux')).toBe('1');
  });
});

// ─── THI-353: what the lessons show must be what the terminal prints ─────────
// Expected values come from real bash / PowerShell, never from this engine.

describe('theory ↔ terminal: engine fidelity', () => {
  type Env = 'linux' | 'macos' | 'windows';
  function build(env: Env, ...cmds: string[]): TerminalState {
    let s = createInitialState();
    for (const c of cmds) s = processCommand(s, c, env).newState;
    return s;
  }
  const out = (s: TerminalState, cmd: string, env: Env = 'linux') =>
    processCommand(s, cmd, env).lines.map((l) => l.text).join('\n');
  const types = (s: TerminalState, cmd: string, env: Env = 'linux') => processCommand(s, cmd, env).lines.map((l) => l.type);

  it('pwd prints the absolute path, never ~', () => {
    expect(out(createInitialState(), 'pwd')).toBe('/home/user');
    expect(out(build('linux', 'cd Documents'), 'pwd')).toBe('/home/user/Documents');
    expect(out(build('macos', 'cd Documents'), 'pwd', 'macos')).toBe('/Users/user/Documents');
    expect(out(createInitialState(), 'Get-Location', 'windows')).toBe('\nPath\n----\nC:\\Users\\user\n');
  });

  it('cd - goes back to the previous directory and prints it', () => {
    const s = build('linux', 'cd Documents', 'cd ..');
    const r = processCommand(s, 'cd -', 'linux');
    expect(r.lines.map((l) => l.text)).toEqual(['/home/user/Documents']);
    expect(r.newState.cwd).toEqual(['home', 'user', 'Documents']);
    expect(processCommand(r.newState, 'cd -', 'linux').newState.cwd).toEqual(['home', 'user']);
    expect(out(createInitialState(), 'cd -')).toBe('bash: cd: OLDPWD not set');
  });

  it('export expands the variables of its value', () => {
    const s = build('linux', 'export PATH=$PATH:/opt/myapp/bin', 'export SALUT="Bonjour $USER"');
    expect(out(s, 'echo $PATH')).toBe('/usr/local/bin:/usr/bin:/bin:/usr/sbin:/sbin:/opt/myapp/bin');
    expect(out(s, 'echo $SALUT')).toBe('Bonjour user');
  });

  it('PowerShell shows a Windows PATH', () => {
    const s = createInitialState();
    expect(out(s, 'echo $env:PATH', 'windows')).toBe('C:\\Windows\\System32;C:\\Windows;C:\\Program Files\\Git\\bin');
    expect(out(s, '$env:PATH', 'windows')).toBe('C:\\Windows\\System32;C:\\Windows;C:\\Program Files\\Git\\bin');
    const t = build('windows', '$env:PATH = "C:\\outils"');
    expect(out(t, '$env:PATH', 'windows')).toBe('C:\\outils');
  });

  it('Git for Windows prints C:/ paths with forward slashes', () => {
    const r = processCommand(createInitialState(), 'git init mon-projet', 'windows');
    expect(r.lines[0].text).toBe('Initialized empty Git repository in C:/Users/user/mon-projet/.git/');
    const again = processCommand(build('windows', 'git init mon-projet', 'cd mon-projet'), 'git init', 'windows');
    expect(again.lines[0].text).toBe('Reinitialized existing Git repository in C:/Users/user/mon-projet/.git/');
  });

  it('PowerShell $env:X = "..." expands $env: variables in its value', () => {
    const s = build('windows', '$env:PATH = "$env:PATH;C:\\outils"');
    expect(out(s, '$env:PATH', 'windows')).toBe('C:\\Windows\\System32;C:\\Windows;C:\\Program Files\\Git\\bin;C:\\outils');
  });

  it('git init <dir> creates the directory and the repository there', () => {
    const r = processCommand(createInitialState(), 'git init mon-projet', 'linux');
    expect(r.lines[0].text).toBe('Initialized empty Git repository in /home/user/mon-projet/.git/');
    expect(r.newState.cwd).toEqual(['home', 'user']);
    expect(out(r.newState, 'ls')).toContain('mon-projet');
  });

  it('wc counts bytes (UTF-8) and the final newline, like the real wc', () => {
    // Real wc on this exact content: 6 22 143 (â and î are two bytes each). Widths, as captured on
    // 2 October 2026 in Git Bash (coreutils 8.32) and Ubuntu (9.4) alike: the number of digits of the
    // file size (143 → 3); one count of one file is not padded; a pipe gets at least 7.
    const s = createInitialState();
    expect(out(s, 'wc Documents/notes.txt')).toBe('  6  22 143 Documents/notes.txt');
    expect(out(s, 'wc -c Documents/notes.txt')).toBe('143 Documents/notes.txt');
    const e = build('linux', 'touch vide.txt', 'echo x > x.txt');
    expect(out(e, 'wc vide.txt')).toBe('0 0 0 vide.txt');
    expect(out(e, 'wc x.txt')).toBe('1 1 2 x.txt');
    // Real: printf 'pomme\npoire\n' | wc  ->  "      2       2      12"
    const p = build('linux', 'echo pomme > f', 'echo poire >> f');
    expect(out(p, 'cat f | wc')).toBe('      2       2      12');
  });

  it('ls sorts like ls (no directories-first) and marks nothing, -F adds the /', () => {
    const s = build('linux', 'touch fichier.txt');
    expect(out(s, 'ls')).toBe('Documents  Downloads  fichier.txt  projets');
    expect(out(s, 'ls -F')).toBe('Documents/  Downloads/  fichier.txt  projets/');
    expect(out(createInitialState(), 'ls -a')).toBe('.  ..  .bashrc  Documents  Downloads  .profile  projets  .zshrc');
  });

  it('!! repeats the previous command (sudo !!)', () => {
    const s = build('linux', 'apt update');
    const r = processCommand(s, 'sudo !!', 'linux');
    expect(r.lines[0]).toEqual({ text: 'sudo apt update', type: 'info' });
    expect(r.lines.some((l) => l.type === 'error')).toBe(false);
    expect(r.newState.commandHistory[r.newState.commandHistory.length - 1]).toBe('sudo apt update');
    expect(out(createInitialState(), 'sudo !!')).toBe('bash: !!: event not found');
  });

  it('apt needs root to change the system, sudo gives it', () => {
    const s = createInitialState();
    expect(types(s, 'apt update')).toContain('error');
    expect(out(s, 'apt update')).toContain('Unable to lock directory /var/lib/apt/lists/');
    expect(out(s, 'apt install tree')).toContain('are you root?');
    expect(types(s, 'sudo apt update')).not.toContain('error');
    expect(out(s, 'sudo apt install tree')).toContain('tree');
    expect(types(s, 'apt search tree')).not.toContain('error');
    expect(types(s, 'apt update', 'windows')).toContain('error');
  });

  it('killall and Start-Process exist', () => {
    const s = createInitialState();
    expect(processCommand(s, 'killall node', 'linux').lines).toEqual([]);
    expect(types(s, 'killall')).toEqual(['error']);
    expect(types(s, 'Start-Process powershell -Verb RunAs', 'windows')).toEqual(['info']);
    expect(out(s, 'Start-Process powershell -Verb RunAs', 'windows')).toContain('administrateur');
  });

  it('Linux commands are case-sensitive; the error repeats what was typed', () => {
    const s = createInitialState();
    expect(types(s, 'LS')).toEqual(['error']);
    expect(out(s, 'LS')).toMatch(/^LS: /);
    // macOS (case-insensitive disk) and PowerShell accept any case.
    expect(types(s, 'LS', 'macos')).not.toContain('error');
    expect(types(s, 'get-childitem', 'windows')).not.toContain('error');
    expect(out(s, 'Get-Locaton', 'windows')).toMatch(/^Get-Locaton: /);
  });

  it('ls -l shows the size in bytes, the same number as wc -c, and follows edits', () => {
    const s = createInitialState();
    expect(out(s, 'ls -l Documents/notes.txt')).toContain(' 143 ');
    // Real: printf '#!/bin/bash\necho "Bonjour le monde !"\necho "Ce script fonctionne !"\n' | wc -c -> 68
    expect(out(s, 'ls -l projets/script.sh')).toContain(' 68 ');
    const e = build('linux', 'echo abc > f.txt');
    expect(out(e, 'ls -l f.txt')).toContain(' 4 ');
    expect(out(processCommand(e, 'echo abcdef > f.txt', 'linux').newState, 'ls -l f.txt')).toContain(' 7 ');
  });

  it('sudo asks for the password the first time only, like its credential cache', () => {
    const first = processCommand(createInitialState(), 'sudo whoami', 'linux');
    expect(first.lines[0]).toEqual({ text: '[sudo] password for user: ****', type: 'info' });
    const second = processCommand(first.newState, 'sudo whoami', 'linux');
    expect(second.lines.some((l) => l.text.startsWith('[sudo] password'))).toBe(false);
  });

  it('sudo whoami answers root — the point of the sudo exercise', () => {
    const s = createInitialState();
    expect(out(s, 'whoami')).toBe('user');
    const r = processCommand(s, 'sudo whoami', 'linux');
    expect(r.lines.filter((l) => l.type === 'output').map((l) => l.text)).toEqual(['root']);
    expect(out(r.newState, 'whoami')).toBe('user');
  });

  it('PowerShell 7 goes back with cd - / Set-Location -, silently', () => {
    const s = build('windows', 'Set-Location Documents', 'Set-Location ..');
    const r = processCommand(s, 'Set-Location -', 'windows');
    expect(r.lines).toEqual([]);
    expect(r.newState.cwd).toEqual(['home', 'user', 'Documents']);
  });

  it('rm -rf / hits the GNU safeguard and deletes nothing', () => {
    const s = createInitialState();
    const r = processCommand(s, 'sudo rm -rf /', 'linux');
    expect(r.lines.filter((l) => l.type === 'error').map((l) => l.text)).toEqual([
      "rm: it is dangerous to operate recursively on '/'",
      'rm: use --no-preserve-root to override this failsafe',
    ]);
    expect(out(r.newState, 'ls')).toBe('Documents  Downloads  projets');
  });

  it('ping answers in the Windows format under PowerShell', () => {
    const w = out(createInitialState(), 'ping google.com', 'windows');
    expect(w).toMatch(/^Pinging google\.com \[142\.250\.74\.46\] with 32 bytes of data:/);
    expect(w).toContain('Reply from 142.250.74.46: bytes=32');
    expect(out(createInitialState(), 'ping google.com')).toMatch(/^PING google\.com/);
  });
});

// ── Simulator gaps found by the /app/reference replay (26 September 2026) ────
// Expected values come from the real shells, run in a sandbox with the same
// files: GNU bash 5.3 (Git Bash), PowerShell 7.6, git 2.x. Never from the engine.
describe('reference replay gaps — engine matches the real shells', () => {
  const run = (cmds: string[], env: 'linux' | 'windows' = 'linux') => {
    let s = createInitialState();
    let last = processCommand(s, cmds[0], env);
    s = last.newState;
    for (const c of cmds.slice(1)) {
      last = processCommand(s, c, env);
      s = last.newState;
    }
    return last;
  };
  const text = (r: { lines: { text: string }[] }) => r.lines.map((l) => l.text).join('\n');
  const errors = (r: { lines: { type: string }[] }) => r.lines.filter((l) => l.type === 'error');

  it('cat -n numbers lines like GNU cat (width 6, then a tab)', () => {
    const r = run(['cat -n Documents/notes.txt']);
    expect(r.lines[0].text).toBe('     1\tMes notes importantes');
    expect(r.lines[5].text).toBe('     6\tFin du fichier');
    expect(errors(r)).toEqual([]);
  });

  it('cat rejects an unknown option with the GNU message', () => {
    expect(text(run(['cat -z Documents/notes.txt']))).toBe("cat: invalid option -- 'z'\nTry 'cat --help' for more information.");
  });

  it('grep -r searches a directory and prefixes each match with the file', () => {
    expect(text(run(['grep -rn bash Documents']))).toBe('Documents/notes.txt:3:1. Apprendre les commandes bash');
    expect(text(run(['grep -r notes Documents']))).toBe('Documents/notes.txt:Mes notes importantes');
  });

  it('grep without -r still refuses a directory', () => {
    expect(text(run(['grep bash Documents']))).toBe('grep: Documents: Is a directory');
  });

  it('git commit reads the message of -am, -mMSG and --message=MSG', () => {
    for (const commit of ['git commit -am "fix: x"', 'git commit -m"fix: x"', 'git commit --message="fix: x"', 'git commit --message "fix: x"']) {
      const r = run(['cd projets', 'git init', 'git add README.md', commit]);
      // The first commit of a repository: git 2.56 prints `(root-commit)`.
      expect(r.lines[0].text, commit).toMatch(/^\[main \(root-commit\) [0-9a-f]{7}\] fix: x$/);
    }
  });

  it('git cherry-pick A..B picks the commits after A up to B, oldest first', () => {
    let s = run(['git init']).newState;
    s = processCommand(processCommand(withFiles(s, 'one'), 'git add one').newState, 'git commit -m "one"').newState;
    s = processCommand(s, 'git switch -c work').newState;
    for (const m of ['two', 'three']) {
      s = processCommand(withFiles(s, m), `git add ${m}`).newState;
      s = processCommand(s, `git commit -m "${m}"`).newState;
    }
    const [three, two, one] = s.git!.commits.map((c) => c.hash);
    expect(two).toBeDefined();
    s = processCommand(s, 'git switch main').newState;
    const r = processCommand(s, `git cherry-pick ${one}..${three}`);
    expect(r.lines.filter((l) => l.type === 'success').map((l) => l.text.replace(/^\[main [0-9a-f]{7}\] /, ''))).toEqual(['two', 'three']);
  });

  // Values from GNU bash 5 and PowerShell 7: variables expand in every command, never inside single quotes.
  it('expands variables in the arguments of any command, not only echo', () => {
    expect(text(run(["echo '$HOME'"]))).toBe('$HOME');
    expect(text(run(['echo "$HOME et ${USER}"']))).toBe('/home/user et user');
    expect(text(run(['echo $NOPE fin']))).toBe('fin');
    expect(run(['cd /tmp', 'cd $HOME']).newState.cwd).toEqual(['home', 'user']);
    expect(text(run(["export X='$HOME'", 'echo $X']))).toBe('$HOME');
    expect(text(run(['export PATH=$PATH:/opt/bin', 'echo $PATH']))).toBe('/usr/local/bin:/usr/bin:/bin:/usr/sbin:/sbin:/opt/bin');
    expect(text(run(['echo $HOME | grep $USER']))).toBe('/home/user');
    expect(text(run(["echo '$env:USERNAME'"], 'windows'))).toBe('$env:USERNAME');
    expect(run(['cd Documents', 'cd $env:USERPROFILE'], 'windows').newState.cwd).toEqual(['home', 'user']);
    expect(text(run(['Get-Content $env:USERPROFILE\\Documents\\notes.txt'], 'windows'))).toBe(text(run(['cat Documents/notes.txt'])));
  });

  // Values from OpenSSH 9.6 on Ubuntu 24.04.
  it('ssh-keygen refuses odd options the way OpenSSH does, without crashing', () => {
    const lines = (cmd: string) => run([cmd]).lines.map((l) => l.text);
    expect(lines('ssh-keygen -t constructor')).toEqual(['unknown key type constructor']);
    expect(run(['ssh-keygen -t constructor']).status).toBe(255);
    expect(lines('ssh-keygen -t rsa -b 20000')).toEqual(['Invalid RSA key length: maximum is 16384 bits']);
    expect(lines('ssh-keygen -t rsa -b 1000')).toEqual(['Invalid RSA key length: minimum is 1024 bits']);
    expect(lines('ssh-keygen -t')).toEqual(['option requires an argument -- t']);
    // Words and options it does not know never create a key.
    for (const [line, said] of [['ssh-keygen --help', 'unknown option -- -'], ['ssh-keygen -j', 'unknown option -- j'], ['ssh-keygen ma-cle', 'Too many arguments.']]) {
      const r = run([line]);
      expect([r.lines[0].text, r.status]).toEqual([said, 1]);
      expect(run([line, 'ls ~/.ssh/id_ed25519']).status).not.toBe(0);
    }
    expect(lines('ssh-keygen -q -f cle -N ""')).toEqual([]);
    expect(run(['ssh-keygen -q -f cle -N ""', 'ssh-keygen -lvf cle.pub']).lines.map((l) => l.text).slice(1, 2)).toEqual(['+--[ED25519 256]--+']);
    // -N "" is an empty passphrase, not a missing one: the passphrase prompts are skipped.
    expect(lines('ssh-keygen -N ""').join('\n')).not.toContain('Enter passphrase');
  });

  it('ssh-keygen -f on a folder asks to overwrite and leaves the folder alone', () => {
    const r = run(['ssh-keygen -f Documents -N ""']);
    // "Documents already exists." + "Overwrite (y/n)?" are OpenSSH's; the failure follows its `Saving key "%s" failed: %s`.
    expect(r.lines.map((l) => l.text)).toEqual([
      'Generating public/private ed25519 key pair.',
      'Documents already exists.',
      // Run in one go, Enter answers: nothing is overwritten (keygenDialog asks on screen).
      'Overwrite (y/n)? ',
    ]);
    expect(r.status).toBe(1);
    expect(text(processCommand(r.newState, 'ls Documents'))).toContain('notes.txt');
  });

  it('$env:Path = "$env:Path;..." keeps the old PATH, whatever the case of the name', () => {
    expect(text(run(['$env:Path = "$env:Path;C:\\outils"', '$env:PATH'], 'windows')))
      .toBe('C:\\Windows\\System32;C:\\Windows;C:\\Program Files\\Git\\bin;C:\\outils');
  });

  it('a variable cannot grow without bound [H3]', () => {
    const cmds = [`export A=${'x'.repeat(600)}`, 'export A=$A$A', 'export A=$A$A', 'export A=$A$A'];
    const s = run(cmds).newState;
    expect(s.envVars.A.length).toBeLessThanOrEqual(1024);
    expect(text(processCommand(s, 'echo $A')).length).toBeLessThanOrEqual(1025);
  });

  it('keeps an empty quoted word, like bash ("" is an argument)', () => {
    expect(text(run(['echo "" fin']))).toBe(' fin');
  });

  it('Select-String -Path file pattern, and Set-Content -Force file text', () => {
    const r = run(['Set-Content -Force liste.txt bonjour', 'Get-Content liste.txt'], 'windows');
    expect(text(r)).toBe('bonjour');
    expect(text(run(['Select-String -Path Documents\\notes.txt apprendre'], 'windows'))).toBe('Documents\\notes.txt:3:1. Apprendre les commandes bash');
  });

  it('Set-Content into a missing folder names the cmdlet and the full path', () => {
    expect(text(run(['Set-Content nulle\\x.txt a'], 'windows'))).toBe("Set-Content: Could not find a part of the path 'C:\\Users\\user\\nulle\\x.txt'.");
  });

  // Values from GNU bash 5.3 and PowerShell 7.6 (terminal-fidelity-auditor, 29 September 2026).
  it('bash: \$ is a literal dollar, ~ starts a home path, $1 is empty, $PWD is the folder', () => {
    expect(text(run(['echo \\$HOME "\\$HOME"']))).toBe('$HOME $HOME');
    expect(text(run(['echo ~ ~/Documents "~" a~']))).toBe('/home/user /home/user/Documents ~ a~');
    expect(text(run(['echo $1 fin']))).toBe('fin');
    expect(text(run(['cd Documents', 'echo $PWD']))).toBe('/home/user/Documents');
  });

  it('PowerShell: $HOME and $PWD are automatic variables', () => {
    expect(text(run(['echo $HOME'], 'windows'))).toBe('C:\\Users\\user');
    expect(text(run(['cd Documents', 'echo $PWD'], 'windows'))).toBe('\nPath\n----\nC:\\Users\\user\\Documents\n');
    expect(text(run(['cd Documents', 'echo "$PWD"'], 'windows'))).toBe('C:\\Users\\user\\Documents');
    expect(run(['cd Documents', 'cd $HOME'], 'windows').newState.cwd).toEqual(['home', 'user']);
  });

  it('ssh-keygen -l prints the fingerprint the key was generated with', () => {
    const made = run(['ssh-keygen -N ""']);
    const shown = made.lines.map((l) => l.text).find((t) => t.startsWith('SHA256:'));
    expect(shown).toBeDefined();
    const [fp, comment] = (shown ?? '').split(' ');
    expect(text(processCommand(made.newState, 'ssh-keygen -lf ~/.ssh/id_ed25519.pub'))).toBe(`256 ${fp} ${comment} (ED25519)`);
    // A private key is read through its .pub, as OpenSSH does.
    expect(text(processCommand(made.newState, 'ssh-keygen -l -f ~/.ssh/id_ed25519'))).toBe(`256 ${fp} ${comment} (ED25519)`);
    const missing = run(['ssh-keygen -lf nope.pub']);
    expect(text(missing)).toBe('ssh-keygen: nope.pub: No such file or directory');
    expect(missing.status).toBe(255);
    expect(text(run(['ssh-keygen -lf Documents/notes.txt']))).toBe('Documents/notes.txt is not a public key file.');
  });

  it('ssh-keygen modes that are not simulated say so instead of making a key', () => {
    const r = run(['ssh-keygen -y -f x']);
    expect(r.lines.map((l) => l.type)).toEqual(['info']);
    expect(r.newState.root).toEqual(createInitialState().root);
  });

  it('ssh-copy-id reports the key it added on Linux, and does not exist on Windows', () => {
    const unix = run(['ssh-copy-id user@serveur.example.com']);
    expect(errors(unix)).toEqual([]);
    expect(text(unix)).toContain('Number of key(s) added: 1');
    expect(text(unix)).toContain('/usr/bin/ssh-copy-id: INFO: 1 key(s) remain to be installed -- if you are prompted now it is to install the new keys');
    expect(errors(run(['ssh-copy-id user@serveur.example.com'], 'windows'))).toHaveLength(1);
  });

  it('date +FORMAT applies the format', () => {
    expect(text(run(['date +"%Y-%m-%d"']))).toMatch(/^\d{4}-\d{2}-\d{2}$/);
  });

  it('Get-Content -TotalCount / -Head and -Tail keep the first or last lines', () => {
    expect(text(run(['Get-Content Documents\\notes.txt -TotalCount 3'], 'windows'))).toBe('Mes notes importantes\nTâches du jour:\n1. Apprendre les commandes bash');
    expect(text(run(['Get-Content Documents\\notes.txt -Head 2'], 'windows'))).toBe('Mes notes importantes\nTâches du jour:');
    expect(text(run(['Get-Content Documents\\notes.txt -Tail 2'], 'windows'))).toBe('3. Maîtriser les permissions\nFin du fichier');
  });

  it('Get-Content (and cat under PowerShell) report a missing file like PowerShell', () => {
    const expected = "Get-Content: Cannot find path 'C:\\Users\\user\\Documents\\absent.txt' because it does not exist.";
    expect(text(run(['Get-Content Documents\\absent.txt'], 'windows'))).toBe(expected);
    expect(text(run(['cat Documents\\absent.txt'], 'windows'))).toBe(expected);
  });

  it('Get-Content rejects an unknown parameter like PowerShell', () => {
    expect(text(run(['Get-Content Documents\\notes.txt -n'], 'windows'))).toBe("Get-Content: A parameter cannot be found that matches parameter name 'n'.");
  });

  it('Set-Content writes a script that .\\script.ps1 then runs', () => {
    // A new PC refuses scripts until the learner allows their own.
    const refused = run(['Set-Content bonjour.ps1 \'Write-Output "Bonjour"\'', '.\\bonjour.ps1'], 'windows');
    expect(text(refused)).toContain('cannot be loaded because running scripts is disabled on this system');
    const r = run(['Set-ExecutionPolicy -Scope CurrentUser RemoteSigned', 'Set-Content bonjour.ps1 \'Write-Output "Bonjour"\'', '.\\bonjour.ps1'], 'windows');
    expect(text(r)).toBe('Bonjour');
    expect(text(run(['Set-Content bonjour.ps1 \'Write-Output "Bonjour"\'', 'Get-Content bonjour.ps1'], 'windows'))).toBe('Write-Output "Bonjour"');
  });

  it('Add-Content appends a line', () => {
    const r = run(['Set-Content liste.txt un', 'Add-Content liste.txt deux', 'Get-Content liste.txt'], 'windows');
    expect(text(r)).toBe('un\ndeux');
  });

  it('Select-String ignores case and prefixes <file>:<line>:, like PowerShell', () => {
    expect(text(run(['Select-String -Pattern apprendre -Path Documents\\notes.txt'], 'windows'))).toBe('Documents\\notes.txt:3:1. Apprendre les commandes bash');
    expect(text(run(['Select-String -Pattern apprendre -Path Documents\\notes.txt -CaseSensitive'], 'windows'))).toBe('');
  });

  it('Select-String without a match succeeds ($? stays True in PowerShell 7), unlike grep', () => {
    expect(run(['Select-String -Pattern zzz -Path Documents\\notes.txt'], 'windows').status ?? 0).toBe(0);
    expect(run(['grep zzz Documents/notes.txt']).status).toBe(1);
  });

  it('$env:X += appends, names ignore case, and Windows session variables exist', () => {
    const r = run(['$env:Path += ";C:\\outils"', '$env:PATH'], 'windows');
    expect(text(r)).toBe('C:\\Windows\\System32;C:\\Windows;C:\\Program Files\\Git\\bin;C:\\outils');
    expect(text(run(['$env:USERNAME'], 'windows'))).toBe('user');
    expect(text(run(['echo $env:userprofile'], 'windows'))).toBe('C:\\Users\\user');
  });

  it('Get-History lists earlier commands in the PowerShell 7 table, without itself', () => {
    const r = run(['ls', 'cd Documents', 'Get-History'], 'windows');
    expect(r.lines.map((l) => l.text)).toEqual([
      '',
      '  Id     Duration CommandLine',
      '  --     -------- -----------',
      '   1        0.010 ls',
      '   2        0.010 cd Documents',
      '',
    ]);
  });

  it('Get-Date formats with -Format (.NET) and -UFormat (strftime)', () => {
    expect(text(run(['Get-Date -Format "yyyy-MM-dd HH:mm"'], 'windows'))).toMatch(/^\d{4}-\d{2}-\d{2} \d{2}:\d{2}$/);
    expect(text(run(['Get-Date -UFormat "%Y"'], 'windows'))).toMatch(/^\d{4}$/);
    expect(text(run(['Get-Date'], 'windows'))).toMatch(/^[A-Z][a-z]+day, [A-Z][a-z]+ \d{1,2}, \d{4} \d{1,2}:\d{2}:\d{2} [AP]M$/);
  });

  it('Get-Help shows NAME and SYNOPSIS, and EXAMPLES with -Examples', () => {
    const r = run(['Get-Help Get-ChildItem'], 'windows');
    expect(r.lines.slice(0, 4).map((l) => l.text)).toEqual(['NAME', '    Get-ChildItem', '', 'SYNOPSIS']);
    // The synopsis is a sentence, never the bash syntax line of the help entry.
    expect(text(r)).not.toContain('ls [-la]');
    expect(text(run(['Get-Help Get-ChildItem -Examples'], 'windows'))).toContain('EXAMPLES');
    expect(errors(run(['Get-Help Nimporte'], 'windows'))).toHaveLength(1);
    expect(errors(run(['Get-Help ls']))).toHaveLength(1); // not a bash command
  });

  it('tasklist and Get-ScheduledTask print their Windows tables', () => {
    expect(run(['tasklist'], 'windows').lines[1].text).toMatch(/^Image Name\s+PID Session Name\s+Session#\s+Mem Usage$/);
    expect(run(['Get-ScheduledTask'], 'windows').lines[1].text).toMatch(/^TaskPath\s+TaskName\s+State$/);
  });
});

// ─── sort, uniq, cut and their PowerShell counterparts ──────────────────────
// Expected values: GNU coreutils 9.4 on Ubuntu 24.04 (WSL 2) in en_US.UTF-8, and
// PowerShell 7.6.6 in en-US, both run on 2 October 2026 in a sandbox holding the
// same files.
describe('sort, uniq, cut (Phase 5d, lot 1)', () => {
  const FRUITS = 'pomme\nbanane\npomme\nPomme\ncerise\nbanane\nbanane';
  const AGES = 'alice,32,Liège\nbob,7,Namur\ncharlie,120,Bruxelles\ndavid,32,Anvers';
  function home(extra: Record<string, string> = {}): TerminalState {
    const s = createInitialState();
    const user = (s.root.children.home as typeof s.root).children.user as typeof s.root;
    const notes = (user.children.Documents as typeof s.root).children['notes.txt'];
    for (const [name, content] of Object.entries({ 'fruits.txt': FRUITS, 'ages.csv': AGES, ...extra })) {
      user.children[name] = { ...notes, content } as typeof notes;
    }
    return { ...s, cwd: ['home', 'user'] };
  }
  const sh = (cmd: string, env: 'linux' | 'macos' | 'windows' = 'linux', state = home()) =>
    processCommand(state, cmd, env).lines.map((l) => l.text);

  it('sort orders lines as glibc does in a UTF-8 locale: case and punctuation only break ties', () => {
    expect(sh('sort fruits.txt')).toEqual(['banane', 'banane', 'banane', 'cerise', 'pomme', 'pomme', 'Pomme']);
    expect(sh('sort Documents/notes.txt')).toEqual([
      '1. Apprendre les commandes bash', '2. Pratiquer la navigation', '3. Maîtriser les permissions',
      'Fin du fichier', 'Mes notes importantes', 'Tâches du jour:',
    ]);
    expect(sh('sort .bashrc .zshrc')).toEqual([
      'alias la="ls -a"', 'alias la="ls -a"', 'alias ll="ls -la"', 'alias ll="ls -la"', '# Configuration Bash',
      '# Configuration Zsh', 'export EDITOR=nano', 'export PATH=$PATH:/usr/local/bin',
      'export PATH=$PATH:/usr/local/bin', 'setopt hist_ignore_dups', 'setopt hist_ignore_space',
    ]);
    // Lines from the 69 sorted by glibc 2.39: punctuation and symbols count last, then accents, then case.
    const tricky = ['banane', 'Pomme', 'apple', '#commentaire', '_tiret', 'École', 'ecole', '10', '9', '2 mots', 'Zèbre', '.cache', '+7', '-5', 'a-b', 'ab', 'a b', 'AB'];
    expect(sh('sort tricky.txt', 'linux', home({ 'tricky.txt': tricky.join('\n') }))).toEqual([
      '10', '2 mots', '-5', '+7', '9', 'a b', 'a-b', 'ab', 'AB', 'apple', 'banane', '.cache', '#commentaire', 'ecole', 'École', 'Pomme', '_tiret', 'Zèbre',
    ]);
  });

  it('sort options: -r, -u, -f, -n, -h, -d, long forms, options after the file', () => {
    expect(sh('sort -r Documents/notes.txt')[0]).toBe('Tâches du jour:');
    expect(sh('sort fruits.txt -r')).toEqual(['Pomme', 'pomme', 'pomme', 'cerise', 'banane', 'banane', 'banane']);
    expect(sh('sort --reverse fruits.txt')).toEqual(sh('sort -r fruits.txt'));
    expect(sh('sort -u fruits.txt')).toEqual(['banane', 'cerise', 'pomme', 'Pomme']);
    expect(sh('sort -fu fruits.txt')).toEqual(['banane', 'cerise', 'pomme']);
    expect(sh('sort -r -n -u fruits.txt')).toEqual(['pomme']);
    expect(sh('sort -n n.txt', 'linux', home({ 'n.txt': '10\n-5\n3.5\nabc\n\n2\n-0.5\n+4' }))).toEqual(['-5', '-0.5', '', '+4', 'abc', '2', '3.5', '10']);
    expect(sh('sort -h h.txt', 'linux', home({ 'h.txt': '1.5K\tlogs\n200M\tvideos\n12K\tdocs\n1.2G\tbackup\n4.0K\tnotes\n999\tbrut' })))
      .toEqual(['999\tbrut', '1.5K\tlogs', '4.0K\tnotes', '12K\tdocs', '200M\tvideos', '1.2G\tbackup']);
    // en_US reads the comma as a thousands separator: 1,5K is 15K.
    expect(sh('sort -h h.txt', 'linux', home({ 'h.txt': '1,5K\tlogs\n200M\tvideos\n12K\tdocs\n1,2G\tbackup\n4,0K\tnotes' })))
      .toEqual(['12K\tdocs', '1,5K\tlogs', '4,0K\tnotes', '200M\tvideos', '1,2G\tbackup']);
    expect(sh('sort -d d.txt', 'linux', home({ 'd.txt': 'b-2\na_1\nb.1' }))).toEqual(['a_1', 'b.1', 'b-2']);
  });

  it('sort -k and -t: fields, per-key options, and the whole line breaking ties', () => {
    expect(sh('sort -t, -k2 ages.csv')).toEqual(['charlie,120,Bruxelles', 'david,32,Anvers', 'alice,32,Liège', 'bob,7,Namur']);
    expect(sh('sort -t, -k2n ages.csv')).toEqual(['bob,7,Namur', 'alice,32,Liège', 'david,32,Anvers', 'charlie,120,Bruxelles']);
    expect(sh('sort -t, -k2nr ages.csv')).toEqual(['charlie,120,Bruxelles', 'alice,32,Liège', 'david,32,Anvers', 'bob,7,Namur']);
    // A global -r does not reach a key with its own options, but reverses the tie-break.
    expect(sh('sort -rt, -k2n ages.csv')).toEqual(['bob,7,Namur', 'david,32,Anvers', 'alice,32,Liège', 'charlie,120,Bruxelles']);
    expect(sh('sort -t, -k2,2n -k1,1r ages.csv')).toEqual(['bob,7,Namur', 'david,32,Anvers', 'alice,32,Liège', 'charlie,120,Bruxelles']);
    expect(sh('sort -u -t, -k2,2n ages.csv')).toEqual(['bob,7,Namur', 'alice,32,Liège', 'charlie,120,Bruxelles']);
    expect(sh('sort -t, -k2.2 ages.csv')).toEqual(['charlie,120,Bruxelles', 'david,32,Anvers', 'alice,32,Liège', 'bob,7,Namur']);
    expect(sh('sort -k2 Documents/notes.txt')).toEqual([
      '1. Apprendre les commandes bash', 'Fin du fichier', 'Tâches du jour:', '3. Maîtriser les permissions',
      'Mes notes importantes', '2. Pratiquer la navigation',
    ]);
    const ps = home({ 'ps.txt': 'user      1234  0.0  0.2 bash\nuser      2048  0.1  1.2 node\nuser      5678  0.0  0.1 ps aux' });
    expect(sh('sort -k3rn ps.txt', 'linux', ps)).toEqual([
      'user      2048  0.1  1.2 node', 'user      1234  0.0  0.2 bash', 'user      5678  0.0  0.1 ps aux',
    ]);
    expect(sh('sort -k3 -rn ps.txt', 'linux', ps)).toEqual([
      'user      2048  0.1  1.2 node', 'user      5678  0.0  0.1 ps aux', 'user      1234  0.0  0.2 bash',
    ]);
  });

  it('sort reads a pipe, writes with -o, checks with -c, and fails like GNU sort', () => {
    expect(sh('cut -d= -f1 projets/.env | sort')).toEqual([
      'API_KEY', 'DB_HOST', 'DB_NAME', 'DB_PASSWORD', 'DB_PORT', 'DB_USER', '# NE JAMAIS committer ce fichier !', 'NODE_ENV',
      "# Variables d'environnement du projet",
    ]);
    expect(sh('sort fruits.txt - < ages.csv')[0]).toBe('alice,32,Liège');
    expect(sh('sort -o trie.txt fruits.txt; cat trie.txt')).toEqual(['banane', 'banane', 'banane', 'cerise', 'pomme', 'pomme', 'Pomme']);
    expect(sh('sort -c fruits.txt')).toEqual(['sort: fruits.txt:2: disorder: banane']);
    expect(sh('sort absent.txt')).toEqual(['sort: cannot read: absent.txt: No such file or directory']);
    expect(sh('sort fruits.txt absent.txt')).toEqual(['sort: cannot read: absent.txt: No such file or directory']);
    expect(sh('sort Documents')).toEqual(['sort: read failed: Documents: Is a directory']);
    expect(sh('sort -o absent/x.txt fruits.txt')).toEqual(['sort: open failed: absent/x.txt: No such file or directory']);
    expect(sh('sort -x fruits.txt')).toEqual(["sort: invalid option -- 'x'", "Try 'sort --help' for more information."]);
    expect(sh('sort --foo fruits.txt')).toEqual(["sort: unrecognized option '--foo'", "Try 'sort --help' for more information."]);
    expect(sh('sort --constructor fruits.txt')).toEqual(["sort: unrecognized option '--constructor'", "Try 'sort --help' for more information."]);
    expect(sh('cut --toString -f1 ages.csv')).toEqual(["cut: unrecognized option '--toString'", "Try 'cut --help' for more information."]);
    expect(sh('sort -k')).toEqual(["sort: option requires an argument -- 'k'", "Try 'sort --help' for more information."]);
    expect(sh('sort -k ages.csv')).toEqual(['sort: invalid number at field start: invalid count at start of ‘ages.csv’']);
    expect(sh('sort -k0 fruits.txt')).toEqual(['sort: field number is zero: invalid field specification ‘0’']);
    expect(sh('sort -k2.0 fruits.txt')).toEqual(['sort: character offset is zero: invalid field specification ‘2.0’']);
    expect(sh('sort -k2x fruits.txt')).toEqual(['sort: stray character in field spec: invalid field specification ‘2x’']);
    expect(sh('sort -t ages.csv')).toEqual(['sort: multi-character tab ‘ages.csv’']);
    expect(processCommand(home(), 'sort absent.txt', 'linux').lines[0].type).toBe('error');
  });

  it('uniq merges neighbouring lines only, compared byte for byte', () => {
    expect(sh('uniq fruits.txt')).toEqual(['pomme', 'banane', 'pomme', 'Pomme', 'cerise', 'banane']);
    expect(sh('uniq -c fruits.txt')).toEqual(['      1 pomme', '      1 banane', '      1 pomme', '      1 Pomme', '      1 cerise', '      2 banane']);
    expect(sh('uniq -ic fruits.txt')).toEqual(['      1 pomme', '      1 banane', '      2 pomme', '      1 cerise', '      2 banane']);
    expect(sh('uniq -d -c fruits.txt')).toEqual(['      2 banane']);
    expect(sh('uniq -D fruits.txt')).toEqual(['banane', 'banane']);
    expect(sh('sort fruits.txt | uniq -c')).toEqual(['      3 banane', '      1 cerise', '      2 pomme', '      1 Pomme']);
    expect(sh('sort fruits.txt | uniq -c | sort -rn')).toEqual(['      3 banane', '      2 pomme', '      1 Pomme', '      1 cerise']);
    expect(sh('sort fruits.txt | uniq -u')).toEqual(['cerise', 'Pomme']);
    expect(sh('sort .bashrc .zshrc | uniq -d')).toEqual(['alias la="ls -a"', 'alias ll="ls -la"', 'export PATH=$PATH:/usr/local/bin']);
    // -i folds ASCII letters only: é and É stay different.
    expect(sh('uniq -i e.txt', 'linux', home({ 'e.txt': 'Ecole\nécole\nÉcole' }))).toEqual(['Ecole', 'école', 'École']);
    expect(sh('uniq fruits.txt sortie.txt; cat sortie.txt')).toEqual(['pomme', 'banane', 'pomme', 'Pomme', 'cerise', 'banane']);
    expect(sh('uniq absent.txt')).toEqual(['uniq: absent.txt: No such file or directory']);
    expect(sh('uniq Documents')).toEqual(["uniq: error reading 'Documents': Is a directory"]);
    expect(sh('uniq a b c')).toEqual(['uniq: extra operand ‘c’', "Try 'uniq --help' for more information."]);
    expect(sh('uniq fruits.txt absent/x.txt')).toEqual(['uniq: absent/x.txt: No such file or directory']);
  });

  it('cut keeps fields, or bytes (-c counts bytes in GNU cut 9.4)', () => {
    expect(sh('cut -d= -f1 projets/.env').slice(2)).toEqual(['DB_HOST', 'DB_PORT', 'DB_NAME', 'DB_USER', 'DB_PASSWORD', 'API_KEY', 'NODE_ENV']);
    expect(sh('cut -s -d= -f2 projets/.env')[0]).toBe('localhost');
    expect(sh('cut -d, -f1,3 ages.csv')).toEqual(['alice,Liège', 'bob,Namur', 'charlie,Bruxelles', 'david,Anvers']);
    expect(sh('cut -d, -f3,1 ages.csv')).toEqual(sh('cut -d, -f1,3 ages.csv'));
    expect(sh('cut -d, -f2- ages.csv')).toEqual(['32,Liège', '7,Namur', '120,Bruxelles', '32,Anvers']);
    expect(sh('cut -d, -f2 --complement ages.csv')).toEqual(['alice,Liège', 'bob,Namur', 'charlie,Bruxelles', 'david,Anvers']);
    expect(sh("cut -d, -f1,2 --output-delimiter=' | ' ages.csv")[0]).toBe('alice | 32');
    expect(sh('cut --delimiter=, --fields=1 ages.csv')).toEqual(['alice', 'bob', 'charlie', 'david']);
    expect(sh('cut -f1 ages.csv')).toEqual(AGES.split('\n'));
    expect(sh('cut -c1-5 Documents/notes.txt')).toEqual(['Mes n', 'Tâch', '1. Ap', '2. Pr', '3. Ma', 'Fin d']);
    expect(sh('cut -c2-3,5 fruits.txt')[0]).toBe('ome');
    expect(sh('cut -d, -f2 ages.csv | sort -n | uniq -c')).toEqual(['      1 7', '      2 32', '      1 120']);
    const words = home({ 'w.txt': 'a b  c\nd' });
    expect(sh("cut -d' ' -f3 w.txt", 'linux', words)).toEqual(['', 'd']);
    expect(sh("cut -d' ' -f2 -s w.txt", 'linux', words)).toEqual(['b']);
  });

  it('cut fails like GNU cut', () => {
    const help = "Try 'cut --help' for more information.";
    expect(sh('cut ages.csv')).toEqual(['cut: you must specify a list of bytes, characters, or fields', help]);
    expect(sh('cut -d, ages.csv')).toEqual(['cut: you must specify a list of bytes, characters, or fields', help]);
    expect(sh('cut -d, -f0 ages.csv')).toEqual(['cut: fields are numbered from 1', help]);
    expect(sh('cut -d ab -f1 ages.csv')).toEqual(['cut: the delimiter must be a single character', help]);
    expect(sh('cut -d, -f1-2,x ages.csv')).toEqual(['cut: invalid field value ‘x’', help]);
    expect(sh('cut -c fruits.txt')).toEqual(['cut: invalid byte/character position ‘fruits.txt’', help]);
    expect(sh('cut -d, -f3-1 ages.csv')).toEqual(['cut: invalid decreasing range', help]);
    expect(sh('cut -d, -f- ages.csv')).toEqual(['cut: invalid range with no endpoint: -', help]);
    expect(sh('cut -c1 -f1 ages.csv')).toEqual(['cut: only one list may be specified', help]);
    expect(sh('cut -c1 -d, ages.csv')).toEqual(['cut: an input delimiter may be specified only when operating on fields', help]);
    expect(sh('cut -f')).toEqual(["cut: option requires an argument -- 'f'", help]);
    expect(sh('cut -d, -f1 absent.txt')).toEqual(['cut: absent.txt: No such file or directory']);
    expect(sh('cut -d, -f1 Documents')).toEqual(['cut: Documents: Is a directory']);
  });

  it('with neither a file nor a pipe, says what to give instead of waiting for the keyboard', () => {
    const out = processCommand(home(), 'sort', 'linux').lines;
    expect(out).toHaveLength(1);
    expect(out[0].type).toBe('info');
    expect(processCommand(home(), 'sort -R fruits.txt', 'linux').lines[0].type).toBe('info');
  });

  it('PowerShell: Sort-Object ignores case and keeps ties in order; -Descending, -Unique, -CaseSensitive', () => {
    const ps = (cmd: string) => sh(cmd, 'windows');
    expect(ps('Get-Content fruits.txt | Sort-Object')).toEqual(['banane', 'banane', 'banane', 'cerise', 'pomme', 'pomme', 'Pomme']);
    expect(ps('Get-Content fruits.txt | Sort-Object -Descending')).toEqual(['pomme', 'pomme', 'Pomme', 'cerise', 'banane', 'banane', 'banane']);
    expect(ps('Get-Content fruits.txt | sort -Descending')).toEqual(ps('Get-Content fruits.txt | Sort-Object -Descending'));
    expect(ps('Get-Content fruits.txt | Sort-Object -Unique')).toEqual(['banane', 'cerise', 'pomme']);
    expect(ps('Get-Content fruits.txt | sort -u')).toEqual(['banane', 'cerise', 'pomme']);
    expect(ps('Get-Content fruits.txt | Sort-Object -CaseSensitive -Unique')).toEqual(['banane', 'cerise', 'pomme', 'Pomme']);
    expect(ps('Get-Content Documents\\notes.txt | Sort-Object')).toEqual(sh('sort Documents/notes.txt'));
    // Without input, sort is Sort-Object -Property fruits.txt with nothing to sort.
    expect(ps('sort fruits.txt')).toEqual([]);
  });

  it('PowerShell: Get-Unique, Select-Object -Unique and Group-Object', () => {
    const ps = (cmd: string) => sh(cmd, 'windows');
    expect(ps('Get-Content fruits.txt | Get-Unique')).toEqual(['pomme', 'banane', 'pomme', 'Pomme', 'cerise', 'banane']);
    expect(ps('Get-Content fruits.txt | Sort-Object | Get-Unique')).toEqual(['banane', 'cerise', 'pomme', 'Pomme']);
    expect(ps('Get-Content fruits.txt | Select-Object -Unique')).toEqual(['pomme', 'banane', 'Pomme', 'cerise']);
    expect(ps('Get-Content fruits.txt | Group-Object')).toEqual([
      '',
      'Count Name                      Group',
      '----- ----                      -----',
      '    3 banane                    {banane, banane, banane}',
      '    1 cerise                    {cerise}',
      '    3 pomme                     {pomme, pomme, Pomme}',
      '',
    ]);
    expect(ps('Get-Content fruits.txt | Group-Object | Sort-Object Count -Descending')).toEqual([
      '',
      'Count Name                      Group',
      '----- ----                      -----',
      '    3 banane                    {banane, banane, banane}',
      '    3 pomme                     {pomme, pomme, Pomme}',
      '    1 cerise                    {cerise}',
      '',
    ]);
    expect(ps('Get-Content fruits.txt | Group-Object -NoElement')).toEqual(['', 'Count Name', '----- ----', '    3 banane', '    1 cerise', '    3 pomme', '']);
  });

  // Found by terminal-fidelity-auditor on 2 October 2026; expected values from the same real shells.
  it('audit fixes: sort -h without a suffix, cut -d \'\', --help, script blocks', () => {
    const sizes = home({ 'sizes.txt': '1K\n2M\n500\n3G\n10K\n1.5K' });
    expect(sh('sort -h sizes.txt', 'linux', sizes)).toEqual(['500', '1K', '1.5K', '10K', '2M', '3G']);
    expect(sh('sort -hr sizes.txt', 'linux', sizes)).toEqual(['3G', '2M', '10K', '1.5K', '1K', '500']);
    expect(sh("cut -d '' -f1 fruits.txt")).toEqual(FRUITS.split('\n'));
    for (const cmd of ['sort --help', 'uniq --help', 'cut --help']) {
      // The short help of the command, no longer a line that sends to another page.
      const said = processCommand(home(), cmd, 'linux').lines.map((l) => l.text);
      expect(said[0], cmd).toMatch(new RegExp(`^${cmd.split(' ')[0].toUpperCase()} — `));
    }
    expect(processCommand(home(), 'Get-Content fruits.txt | Sort-Object { $_.Length + 1 }', 'windows').lines.map((l) => l.type)).toEqual(['info']);
  });

  it('audit fixes: PowerShell tables keep their frame through Select-Object, Name is ProcessName', () => {
    const ps = (cmd: string, state = home()) => sh(cmd, 'windows', state);
    const words = home({ 'words.txt': 'the cat\nthe dog\nthe cat\na bird\nthe dog\nthe cat' });
    expect(ps('Get-Content words.txt | Group-Object -NoElement | Select-Object -First 1', words)).toEqual(['', 'Count Name', '----- ----', '    1 a bird', '']);
    expect(ps('Get-Content words.txt | Group-Object -NoElement | Sort-Object Name -Descending', words)).toEqual([
      '', 'Count Name', '----- ----', '    2 the dog', '    3 the cat', '    1 a bird', '',
    ]);
    expect(ps('Get-Content fruits.txt | Select-Object -Unique -Last 1')).toEqual(['banane']);
    const names = (cmd: string) => ps(cmd).slice(3, -1).map((row) => row.trim().split(/\s+/).pop());
    expect(names('Get-Process | Sort-Object Name')).toEqual(['node', 'pwsh', 'WindowsTerminal']);
    expect(names('Get-Process | Sort-Object Name -Descending')).toEqual(['WindowsTerminal', 'pwsh', 'node']);
  });

  it('wc: GNU widths, a total for several files, -m and -L, a folder', () => {
    expect(sh('wc -l Documents/notes.txt')).toEqual(['6 Documents/notes.txt']);
    expect(sh('wc -lw Documents/notes.txt')).toEqual(['  6  22 Documents/notes.txt']);
    expect(sh('wc Documents/notes.txt Documents/rapport.md')).toEqual([
      '  6  22 143 Documents/notes.txt', ' 10  28 180 Documents/rapport.md', ' 16  50 323 total',
    ]);
    expect(sh('wc -c projets/.env .bashrc')).toEqual(['224 projets/.env', '108 .bashrc', '332 total']);
    expect(sh('cat Documents/notes.txt | wc')).toEqual(['      6      22     143']);
    expect(sh('cat Documents/notes.txt | wc -l')).toEqual(['6']);
    expect(sh('cat Documents/notes.txt | wc -lc')).toEqual(['      6     143']);
    expect(sh('wc -m Documents/notes.txt')).toEqual(['141 Documents/notes.txt']);
    expect(sh('wc -L Documents/notes.txt')).toEqual(['31 Documents/notes.txt']);
    expect(sh('wc -l Documents/notes.txt absent')).toEqual(['  6 Documents/notes.txt', 'wc: absent: No such file or directory', '  6 total']);
    expect(sh('wc Documents')).toEqual(['wc: Documents: Is a directory', '      0       0       0 Documents']);
    expect(sh('wc -x Documents/notes.txt')).toEqual(["wc: invalid option -- 'x'", "Try 'wc --help' for more information."]);
  });

  it('macOS shows the GNU behaviour too (no Mac to check the BSD tools on)', () => {
    expect(sh('sort fruits.txt', 'macos')).toEqual(sh('sort fruits.txt'));
    expect(sh('cut -d, -f1 ages.csv', 'macos')).toEqual(['alice', 'bob', 'charlie', 'david']);
  });
});

// ─── find, xargs, rmdir, grep -l ────────────────────────────────────────────
// Expected values: GNU findutils 4.9.0, coreutils 9.4 and grep 3.11 on Ubuntu 24.04 (WSL 2),
// 2 October 2026, in a copy of the simulator's home generated from createInitialState.
// Order: ext4 lists a folder in an order that changes between machines; the simulator
// follows NTFS (Git Bash's find on the same files): by name, case ignored.
describe('find, xargs, rmdir (Phase 5d, lot 1)', () => {
  const sh = (cmd: string, env: 'linux' | 'macos' | 'windows' = 'linux', state = createInitialState()) =>
    processCommand(state, cmd, env).lines.map((l) => l.text);

  it('find walks the tree depth first, folders by name (Git Bash on NTFS)', () => {
    expect(sh('find .')).toEqual([
      '.', './.bashrc', './.profile', './.zshrc', './Documents', './Documents/notes.txt', './Documents/rapport.md',
      './Downloads', './projets', './projets/.env', './projets/README.md', './projets/script.sh',
    ]);
    expect(sh('find Documents projets')).toEqual([
      'Documents', 'Documents/notes.txt', 'Documents/rapport.md', 'projets', 'projets/.env', 'projets/README.md', 'projets/script.sh',
    ]);
    expect(sh('find Documents/ -type f')).toEqual(['Documents/notes.txt', 'Documents/rapport.md']);
    expect(sh('find -name "*.md"')).toEqual(['./Documents/rapport.md', './projets/README.md']);
  });

  it('find tests: -name, -iname, -path, -type, -maxdepth, -mindepth, -empty, -size, !, -o, parentheses', () => {
    expect(sh('find . -name "*.txt"')).toEqual(['./Documents/notes.txt']);
    expect(sh("find . -iname 'readme*'")).toEqual(['./projets/README.md']);
    expect(sh('find . -name "*.TXT"')).toEqual([]);
    expect(sh("find . -name 'not?s.txt'")).toEqual(['./Documents/notes.txt']);
    expect(sh("find . -name '[nr]*'")).toEqual(['./Documents/notes.txt', './Documents/rapport.md']);
    expect(sh('find . -path "./projets/*"')).toEqual(['./projets/.env', './projets/README.md', './projets/script.sh']);
    expect(sh('find . -type d')).toEqual(['.', './Documents', './Downloads', './projets']);
    expect(sh('find . -maxdepth 1 -type d')).toEqual(['.', './Documents', './Downloads', './projets']);
    expect(sh('find . -mindepth 1 -maxdepth 1 -type f')).toEqual(['./.bashrc', './.profile', './.zshrc']);
    // "." is named "." and matches .*
    expect(sh("find . -maxdepth 1 -name '.*'")).toEqual(['.', './.bashrc', './.profile', './.zshrc']);
    expect(sh('find . -maxdepth 0')).toEqual(['.']);
    expect(sh('find . -mindepth 2')).toEqual([
      './Documents/notes.txt', './Documents/rapport.md', './projets/.env', './projets/README.md', './projets/script.sh',
    ]);
    expect(sh('find . -empty')).toEqual(['./Downloads']);
    expect(sh('find . -type f -empty')).toEqual([]);
    expect(sh('find . -name "*.txt" -o -name "*.md"')).toEqual(['./Documents/notes.txt', './Documents/rapport.md', './projets/README.md']);
    expect(sh('find . \\( -name "*.txt" -o -name "*.md" \\) -type f')).toEqual(['./Documents/notes.txt', './Documents/rapport.md', './projets/README.md']);
    expect(sh('find . ! -name "*.txt" -type f')).toEqual(sh('find . -not -name "*.txt" -type f'));
    expect(sh('find . ! -name "*.txt" -type f')).toEqual([
      './.bashrc', './.profile', './.zshrc', './Documents/rapport.md', './projets/.env', './projets/README.md', './projets/script.sh',
    ]);
    expect(sh("find . -type f -name '*.sh' -o -type d -name 'Doc*'")).toEqual(['./Documents', './projets/script.sh']);
    // Sizes round up to the unit: 512-byte blocks by default, -1k only matches empty files.
    expect(sh('find . -size +100c -type f')).toEqual([
      './.bashrc', './.zshrc', './Documents/notes.txt', './Documents/rapport.md', './projets/.env', './projets/README.md',
    ]);
    expect(sh('find . -size -1k -type f')).toEqual([]);
    expect(sh('find . -size 1 -type f')).toHaveLength(8);
    expect(sh("find . -regex '.*md'")).toEqual(['./Documents/rapport.md', './projets/README.md']);
    expect(sh('find . -type l')).toEqual([]);
  });

  it('find actions: -exec with \\; and +, -print, -delete', () => {
    expect(sh('find Documents -name notes.txt -exec cat {} \\;')).toEqual([
      'Mes notes importantes', 'Tâches du jour:', '1. Apprendre les commandes bash', '2. Pratiquer la navigation',
      '3. Maîtriser les permissions', 'Fin du fichier',
    ]);
    expect(sh('find . -name "*.md" -exec wc -l {} +')).toEqual([' 10 ./Documents/rapport.md', '  6 ./projets/README.md', ' 16 total']);
    expect(sh("find . -name '*.md' -print -exec wc -l {} \\;")).toEqual([
      './Documents/rapport.md', '10 ./Documents/rapport.md', './projets/README.md', '6 ./projets/README.md',
    ]);
    expect(sh("find . -name '*.txt' -exec grep -l Apprendre {} +")).toEqual(['./Documents/notes.txt']);
    expect(sh('find . -name "*.txt" -delete; find . -name "*.txt" | wc -l')).toEqual(['0']);
    expect(sh('find Downloads -empty -delete; ls -d Downloads')).toEqual(["ls: cannot access 'Downloads': No such file or directory"]);
    expect(sh('find Documents -delete; ls')).toEqual(['Downloads  projets']);
  });

  it('find fails like GNU find', () => {
    expect(sh('find absent')).toEqual(['find: ‘absent’: No such file or directory']);
    expect(sh('find . -name')).toEqual(["find: missing argument to `-name'"]);
    expect(sh('find . -name a -name')).toEqual(["find: missing argument to `-name'"]);
    expect(sh('find . -foo')).toEqual(["find: unknown predicate `-foo'"]);
    expect(sh('find . -type x')).toEqual(['find: Unknown argument to -type: x']);
    expect(sh('find . -exec echo {}')).toEqual(["find: missing argument to `-exec'"]);
    expect(sh('find . -maxdepth -1')).toEqual(['find: Expected a positive decimal integer argument to -maxdepth, but got ‘-1’']);
    expect(sh('find . -newer x')).toEqual(['find: ‘x’: No such file or directory']);
    expect(sh('find . absent')[12]).toBe('find: ‘absent’: No such file or directory');
    expect(processCommand(createInitialState(), 'find . -mtime -1', 'linux').lines.map((l) => l.type)).toEqual(['info']);
  });

  it('xargs turns piped lines into arguments', () => {
    expect(sh('find . -name "*.txt" | xargs wc -l')).toEqual(['6 ./Documents/notes.txt']);
    expect(sh('echo "a b c" | xargs echo')).toEqual(['a b c']);
    expect(sh('echo "a b c" | xargs -n 1 echo')).toEqual(['a', 'b', 'c']);
    expect(sh('echo "a b" | xargs -t -n 1 echo')).toEqual(['echo a', 'a', 'echo b', 'b']);
    expect(sh("echo 'Documents/notes.txt' | xargs -I {} cp {} copie.txt; ls copie.txt")).toEqual(['copie.txt']);
    expect(sh('echo "x y" | xargs -I {} echo [{}]')).toEqual(['[x y]']);
    expect(sh('echo | xargs echo vide')).toEqual(['vide']);
    expect(sh('find . -name "*.md" | xargs rm; find . -name "*.md" | wc -l')).toEqual(['0']);
    expect(sh('echo a | xargs -z echo')).toEqual(["xargs: invalid option -- 'z'", "Try 'xargs --help' for more information."]);
    expect(sh('echo a b | xargs -n 0 echo')).toEqual(['xargs: value 0 for -n option should be >= 1', "Try 'xargs --help' for more information."]);
    expect(sh('echo a | xargs -I')).toEqual(["xargs: option requires an argument -- 'I'", "Try 'xargs --help' for more information."]);
    expect(sh('echo "it\'s" | xargs echo')).toEqual(['xargs: unmatched single quote; by default quotes are special to xargs unless you use the -0 option']);
    expect(sh('echo a | xargs nexistepas')).toEqual(['xargs: nexistepas: No such file or directory']);
  });

  it('rmdir removes empty folders only; grep -l, -L, -c on files', () => {
    expect(sh('rmdir Downloads; ls')).toEqual(['Documents  projets']);
    expect(sh('rmdir Documents')).toEqual(["rmdir: failed to remove 'Documents': Directory not empty"]);
    expect(sh('rmdir Documents/x')).toEqual(["rmdir: failed to remove 'Documents/x': No such file or directory"]);
    // BSD rmdir (macOS) writes the folder without quotes.
    expect(processCommand(createInitialState(), 'rmdir Documents', 'macos').lines.map((l) => l.text)).toEqual(['rmdir: Documents: Directory not empty']);
    expect(sh('grep -l Apprendre Documents/notes.txt Documents/rapport.md')).toEqual(['Documents/notes.txt']);
    expect(sh('grep -L Apprendre Documents/notes.txt Documents/rapport.md')).toEqual(['Documents/rapport.md']);
    expect(sh('grep -c Apprendre Documents/notes.txt Documents/rapport.md')).toEqual(['Documents/notes.txt:1', 'Documents/rapport.md:0']);
    expect(sh('grep -li apprendre Documents/notes.txt')).toEqual(['Documents/notes.txt']);
    expect(processCommand(createInitialState(), 'grep -l Apprendre Documents/rapport.md', 'linux').status).toBe(1);
  });

  it('Windows: find is find.exe, a text search', () => {
    // Captured on a French Windows: « Fichier introuvable - *.txt » and « FIND : format incorrect de paramètre ».
    const named = processCommand(createInitialState(), 'find . -name "*.txt"', 'windows');
    expect(named.lines[0]).toEqual({ text: 'File not found - *.txt', type: 'error' });
    expect(named.status).toBe(2);
    expect(processCommand(createInitialState(), 'find . -type f', 'windows').lines[0].text).toBe('FIND: Parameter format not correct');
  });

  // Second audit (terminal-fidelity-auditor, 2 October 2026); expected values captured on Ubuntu the same evening.
  it('audit fixes: -delete sees the tree as it is now, Emacs -regex, find errors, Documents//', () => {
    expect(sh('mkdir -p x/y; find x -type d -empty -delete; ls -d x')).toEqual(["ls: cannot access 'x': No such file or directory"]);
    // "." is never reported; the folders that keep files are.
    expect(sh('find . -type d -delete')).toEqual([
      'find: cannot delete ‘./Documents’: Directory not empty', 'find: cannot delete ‘./projets’: Directory not empty',
    ]);
    expect(sh("find . -regex '.*\\.\\(md\\|sh\\)'")).toEqual(['./Documents/rapport.md', './projets/README.md', './projets/script.sh']);
    expect(sh("find . -regex '.*\\.(md\\|sh)'")).toEqual([]);
    expect(sh('find . -size abc')).toEqual(["find: Invalid argument `abc' to -size"]);
    expect(sh('find . -name x -a')).toEqual(["find: expected an expression after '-a'"]);
    expect(sh('find . -name x -o')).toEqual(["find: expected an expression after '-o'"]);
    expect(sh('find . !')).toEqual(["find: expected an expression after '!'"]);
    expect(sh('find Documents// -type f')).toEqual(['Documents//notes.txt', 'Documents//rapport.md']);
    expect(sh('find . -name notes.txt -exec nosuchcmd {} \\;')).toEqual(['find: ‘nosuchcmd’: No such file or directory']);
  });

  // Code review, 2 October 2026; expected values captured on Ubuntu.
  it('review fixes: bad class, -type list, builtins under -exec/xargs, an error beats a note', () => {
    expect(sh("find . -name '[z-a]'")).toEqual([]);
    expect(sh('find . -type f,d -maxdepth 1')).toEqual(['.', './.bashrc', './.profile', './.zshrc', './Documents', './Downloads', './projets']);
    expect(sh('find . -type x,f')).toEqual(['find: Unknown argument to -type: x']);
    const s = createInitialState();
    const cd = processCommand(s, 'find . -maxdepth 0 -exec cd Documents \\;', 'linux');
    expect(cd.lines.map((l) => l.text)).toEqual(['find: ‘cd’: No such file or directory']);
    expect(cd.newState.cwd).toEqual(s.cwd);
    expect(sh('find . -maxdepth 0 -exec export X=1 \\;')).toEqual(['find: ‘export’: No such file or directory']);
    expect(sh('echo Documents | xargs cd || echo KO')).toEqual(['xargs: cd: No such file or directory', 'KO']);
    expect(sh('find . -mtime 1 -bogus')).toEqual(["find: unknown predicate `-bogus'"]);
  });

  it('wildcards: bash 5.2 expands *, ? and [...] against the files (Linux and macOS)', () => {
    expect(sh('echo *')).toEqual(['Documents Downloads projets']);
    expect(sh('echo .*')).toEqual(['.bashrc .profile .zshrc']);
    expect(sh('echo Documents/*')).toEqual(['Documents/notes.txt Documents/rapport.md']);
    expect(sh('echo Documents/*.md')).toEqual(['Documents/rapport.md']);
    expect(sh('echo *.txt')).toEqual(['*.txt']);
    expect(sh('ls *.txt')).toEqual(["ls: cannot access '*.txt': No such file or directory"]);
    expect(sh('echo [Dp]*')).toEqual(['Documents Downloads projets']);
    expect(sh('echo ?ownloads')).toEqual(['Downloads']);
    expect(sh('echo */')).toEqual(['Documents/ Downloads/ projets/']);
    expect(sh('echo projets/*')).toEqual(['projets/README.md projets/script.sh']);
    expect(sh('echo projets/.*')).toEqual(['projets/.env']);
    expect(sh("echo '*'")).toEqual(['*']);
    expect(sh('echo "Documents/*"')).toEqual(['Documents/*']);
    expect(sh('echo \\*')).toEqual(['*']);
    expect(sh('echo Doc*/no*')).toEqual(['Documents/notes.txt']);
    expect(sh('echo */*.md')).toEqual(['Documents/rapport.md projets/README.md']);
    expect(sh('echo ~/Doc*')).toEqual(['/home/user/Documents']);
    expect(sh('echo [!D]*')).toEqual(['projets']);
    expect(sh('echo [^D]*')).toEqual(['projets']);
    expect(sh('echo [A-E]*')).toEqual(['Documents Downloads']);
    expect(sh('echo x*y')).toEqual(['x*y']);
    expect(sh('echo [z-a]*')).toEqual(['[z-a]*']);
    expect(sh('echo Documents/[')).toEqual(['Documents/[']);
    // Sorted in the locale's order, like sort: case and punctuation only break ties.
    expect(sh('touch B.txt a.txt c.txt; echo *.txt')).toEqual(['a.txt B.txt c.txt']);
    expect(sh('touch Zed alpha .cache _under 10 9; echo *')).toEqual(['10 9 alpha Documents Downloads projets _under Zed']);
    expect(sh("mkdir 'mon dossier'; touch 'mon dossier/f.txt'; echo mon*/*")).toEqual(['mon dossier/f.txt']);
  });

  it('wildcards reach every command: rm, wc, grep, cp, cat', () => {
    expect(sh('rm Documents/*.txt; ls Documents')).toEqual(['rapport.md']);
    expect(sh('wc -l Documents/*')).toEqual(['  6 Documents/notes.txt', ' 10 Documents/rapport.md', ' 16 total']);
    expect(sh('grep -l Rapport Documents/*')).toEqual(['Documents/rapport.md']);
    expect(sh('cp Documents/* Downloads/; ls Downloads')).toEqual(['notes.txt  rapport.md']);
    expect(sh('cat Documents/*.md | head -2')).toEqual(['# Rapport Mensuel', '']);
    // PowerShell leaves wildcards to each cmdlet: the word reaches it as typed.
    expect(sh('echo Documents\\*', 'windows')).toEqual(['Documents\\*']);
  });

  it('ls with several operands: errors, then files, then each folder under a header (GNU ls)', () => {
    expect(sh('ls Documents/*')).toEqual(['Documents/notes.txt  Documents/rapport.md']);
    expect(sh('ls Documents/* | cat')).toEqual(['Documents/notes.txt', 'Documents/rapport.md']);
    expect(sh('ls Documents projets')).toEqual(['Documents:', 'notes.txt  rapport.md', '', 'projets:', 'README.md  script.sh']);
    expect(sh('ls Documents projets | cat')).toEqual(['Documents:', 'notes.txt', 'rapport.md', '', 'projets:', 'README.md', 'script.sh']);
    expect(sh('ls Documents .bashrc projets')).toEqual(['.bashrc', '', 'Documents:', 'notes.txt  rapport.md', '', 'projets:', 'README.md  script.sh']);
    expect(sh('ls nope Documents .bashrc')).toEqual([
      "ls: cannot access 'nope': No such file or directory", '.bashrc', '', 'Documents:', 'notes.txt  rapport.md',
    ]);
    expect(sh('ls -a Documents Downloads')).toEqual(['Documents:', '.  ..  notes.txt  rapport.md', '', 'Downloads:', '.  ..']);
    expect(sh('ls -d Documents projets')).toEqual(['Documents  projets']);
    expect(sh('ls -1 Documents/notes.txt projets')).toEqual(['Documents/notes.txt', '', 'projets:', 'README.md', 'script.sh']);
    expect(sh('ls Downloads Documents')).toEqual(['Documents:', 'notes.txt  rapport.md', '', 'Downloads:']);
    expect(sh('ls -F projets Documents/notes.txt')).toEqual(['Documents/notes.txt', '', 'projets:', 'README.md  script.sh*']);
  });

  // Captured with bash 5.2 / coreutils 9.4 on Ubuntu (2 October 2026); bash run from a
  // script adds "line 1:" after "bash:", which an interactive shell does not print.
  it('audit fixes (#419): a wildcard in a redirection is expanded and must name one file', () => {
    expect(sh('echo hi > Documents/*.md; cat Documents/rapport.md')).toEqual(['hi']);
    expect(sh('echo hi >> Documents/n*; tail -n 2 Documents/notes.txt')).toEqual(['Fin du fichier', 'hi']);
    expect(sh('echo hi > D*; ls | cat')).toEqual(['bash: D*: ambiguous redirect', 'Documents', 'Downloads', 'projets']);
    expect(sh('echo hi > *')).toEqual(['bash: *: ambiguous redirect']);
    expect(sh('echo hi > [Dp]*')).toEqual(['bash: [Dp]*: ambiguous redirect']);
    expect(sh('echo hi > new*.txt; ls | cat')).toEqual(['Documents', 'Downloads', 'new*.txt', 'projets']);
    expect(sh('echo hi > $NOPE_UNSET')).toEqual(['bash: $NOPE_UNSET: ambiguous redirect']);
    expect(sh('cat < Documents/n* | head -1')).toEqual(['Mes notes importantes']);
    expect(sh('cat < D*')).toEqual(['bash: D*: ambiguous redirect']);
    expect(sh('cat < *.md')).toEqual(['bash: *.md: No such file or directory']);
    expect(sh("echo hi > 'd*'; cat 'd*'")).toEqual(['hi']);
  });

  it('audit fixes (#419): cd, chmod, rm and mkdir with several operands', () => {
    const s = createInitialState();
    const cd = processCommand(s, 'cd D*', 'linux');
    expect(cd.lines.map((l) => l.text)).toEqual(['bash: cd: too many arguments']);
    expect(cd.newState.cwd).toEqual(s.cwd);
    expect(sh('cd Documents projets')).toEqual(['bash: cd: too many arguments']);
    expect(sh('cd p*; pwd')).toEqual(['/home/user/projets']);
    // chmod gives every file the mode (the confirmation line is the simulator's, see plan.md).
    const modes = sh('chmod +x Documents/*; ls -l Documents').filter((l) => l.startsWith('-')).map((l) => l.slice(0, 10));
    expect(modes).toEqual(['-rwxr-xr-x', '-rwxr-xr-x']);
    expect(sh('chmod 644 nope1 nope2')).toEqual([
      "chmod: cannot access 'nope1': No such file or directory", "chmod: cannot access 'nope2': No such file or directory",
    ]);
    expect(sh('chmod +x nope Documents/notes.txt; ls -l Documents').filter((l) => !l.startsWith('Mode')).map((l) => l.slice(0, 10)))
      .toEqual(["chmod: can", 'total 8', '-rwxr-xr-x', '-rw-r--r--']);
    expect(sh('rm *')).toEqual([
      "rm: cannot remove 'Documents': Is a directory", "rm: cannot remove 'Downloads': Is a directory", "rm: cannot remove 'projets': Is a directory",
    ]);
    expect(sh('rm nope Documents/notes.txt; ls Documents')).toEqual(["rm: cannot remove 'nope': No such file or directory", 'rapport.md']);
    expect(sh('rm -f nope Documents/notes.txt; ls Documents')).toEqual(['rapport.md']);
    expect(sh('rm -f')).toEqual([]);
    expect(sh('rm --force nope')).toEqual([]);
    expect(sh('rm -r D*; ls | cat')).toEqual(['projets']);
    expect(sh('mkdir new1 Documents new2; ls | cat')).toEqual([
      'mkdir: cannot create directory ‘Documents’: File exists', 'Documents', 'Downloads', 'new1', 'new2', 'projets',
    ]);
    expect(sh('mkdir D*')).toEqual([
      'mkdir: cannot create directory ‘Documents’: File exists', 'mkdir: cannot create directory ‘Downloads’: File exists',
    ]);
  });

  it('audit fixes (#419): head and tail with several files, and the -N form', () => {
    expect(sh('head -n 1 Documents/*')).toEqual(['==> Documents/notes.txt <==', 'Mes notes importantes', '', '==> Documents/rapport.md <==', '# Rapport Mensuel']);
    expect(sh('tail -n 1 Documents/*')).toEqual(['==> Documents/notes.txt <==', 'Fin du fichier', '', '==> Documents/rapport.md <==', "Excellent travail de l'équipe."]);
    expect(sh('head -n2 Documents/notes.txt projets/README.md')).toEqual([
      '==> Documents/notes.txt <==', 'Mes notes importantes', 'Tâches du jour:', '', '==> projets/README.md <==', '# Mes Projets', '',
    ]);
    expect(sh('head *')).toEqual([
      '==> Documents <==', "head: error reading 'Documents': Is a directory", '',
      '==> Downloads <==', "head: error reading 'Downloads': Is a directory", '',
      '==> projets <==', "head: error reading 'projets': Is a directory",
    ]);
    expect(sh('head -n 1 nope Documents/notes.txt')).toEqual([
      "head: cannot open 'nope' for reading: No such file or directory", '==> Documents/notes.txt <==', 'Mes notes importantes',
    ]);
    expect(sh('tail -n 1 Documents/notes.txt nope')).toEqual([
      '==> Documents/notes.txt <==', 'Fin du fichier', "tail: cannot open 'nope' for reading: No such file or directory",
    ]);
    expect(sh('head nope')).toEqual(["head: cannot open 'nope' for reading: No such file or directory"]);
    expect(sh('tail Documents')).toEqual(["tail: error reading 'Documents': Is a directory"]);
    expect(sh('head -2 Documents/notes.txt')).toEqual(['Mes notes importantes', 'Tâches du jour:']);
    expect(sh('tail -2 Documents/notes.txt')).toEqual(['3. Maîtriser les permissions', 'Fin du fichier']);
    // Review follow-ups: 0, +N and -N counts.
    expect(sh('tail -n 0 Documents/notes.txt')).toEqual([]);
    expect(sh('tail -0 Documents/notes.txt')).toEqual([]);
    expect(sh('head -n 0 Documents/notes.txt')).toEqual([]);
    expect(sh('tail -n +5 Documents/notes.txt')).toEqual(['3. Maîtriser les permissions', 'Fin du fichier']);
    expect(sh('tail -n+5 Documents/notes.txt')).toEqual(['3. Maîtriser les permissions', 'Fin du fichier']);
    expect(sh('tail -n -2 Documents/notes.txt')).toEqual(['3. Maîtriser les permissions', 'Fin du fichier']);
    expect(sh('head -n -4 Documents/notes.txt')).toEqual(['Mes notes importantes', 'Tâches du jour:']);
    expect(sh('head -n +2 Documents/notes.txt')).toEqual(['Mes notes importantes', 'Tâches du jour:']);
  });

  it('audit fixes (#419): ls options -A, -r, -F with -l, long names, -- and exit status 2', () => {
    expect(sh('ls -A projets | cat')).toEqual(['.env', 'README.md', 'script.sh']);
    expect(sh('ls -r Documents | cat')).toEqual(['rapport.md', 'notes.txt']);
    expect(sh('ls -ra projets | cat')).toEqual(['script.sh', 'README.md', '.env', '..', '.']);
    expect(sh('ls -1r projets')).toEqual(['script.sh', 'README.md']);
    expect(sh('ls -rd Documents projets | cat')).toEqual(['projets', 'Documents']);
    expect(sh('ls -r Documents projets | cat')).toEqual(['projets:', 'script.sh', 'README.md', '', 'Documents:', 'rapport.md', 'notes.txt']);
    expect(sh('ls -F projets | cat')).toEqual(['README.md', 'script.sh*']);
    expect(sh('ls -lF projets').map((l) => l.split(' ').pop())).toEqual(['8', 'README.md', 'script.sh*']);
    expect(sh('ls --all Documents projets | cat')).toEqual([
      'Documents:', '.', '..', 'notes.txt', 'rapport.md', '', 'projets:', '.', '..', '.env', 'README.md', 'script.sh',
    ]);
    expect(sh('ls --directory Documents projets | cat')).toEqual(['Documents', 'projets']);
    expect(sh('ls -- -x')).toEqual(["ls: cannot access '-x': No such file or directory"]);
    expect(sh('ls -- Documents projets | cat')).toEqual(['Documents:', 'notes.txt', 'rapport.md', '', 'projets:', 'README.md', 'script.sh']);
    expect(processCommand(createInitialState(), 'ls nope', 'linux').status).toBe(2);
    expect(processCommand(createInitialState(), 'ls nope Documents', 'linux').status).toBe(2);
    expect(processCommand(createInitialState(), 'ls Documents', 'linux').status).toBe(0);
  });

  it('audit fixes (#419): bracket classes and a leading ] in a wildcard', () => {
    expect(sh('echo [[:alpha:]]*')).toEqual(['Documents Downloads projets']);
    expect(sh('echo [[:lower:]]*')).toEqual(['projets']);
    expect(sh('echo [[:upper:]]*')).toEqual(['Documents Downloads']);
    expect(sh('echo [[:digit:]]*')).toEqual(['[[:digit:]]*']);
    expect(sh('echo [[:foo:]]*')).toEqual(['[[:foo:]]*']);
    expect(sh('echo [[:alpha:]')).toEqual(['[[:alpha:]']);
    expect(sh('echo []D]*')).toEqual(['Documents Downloads']);
    expect(sh('echo [!]D]*')).toEqual(['projets']);
    expect(sh('echo []')).toEqual(['[]']);
    expect(sh('echo [!]')).toEqual(['[!]']);
    expect(sh('touch ab Ab aB AB b B; echo [[:lower:]]*')).toEqual(['ab aB b projets']);
    expect(sh('touch 1 a; echo [[:digit:]-a]*')).toEqual(['1 a']);
    expect(sh('touch x; echo [[:graph:]]')).toEqual(['x']);
    expect(sh('touch x; echo [[:print:]]')).toEqual(['x']);
    expect(sh('echo [[:cntrl:]]*')).toEqual(['[[:cntrl:]]*']);
    expect(sh('echo hi > ""')).toEqual(['bash: : No such file or directory']);
  });

  it('audit fixes: rmdir -p, -v, --ignore-fail-on-non-empty, ".", options', () => {
    expect(sh('mkdir -p a/b/c; rmdir -p a/b/c; ls -d a')).toEqual(["ls: cannot access 'a': No such file or directory"]);
    expect(sh('mkdir -p a/b/c; touch a/x; rmdir -p a/b/c; ls a')).toEqual(["rmdir: failed to remove directory 'a': Directory not empty", 'x']);
    expect(sh('mkdir -p a/b/c; rmdir -pv a/b/c')).toEqual([
      "rmdir: removing directory, 'a/b/c'", "rmdir: removing directory, 'a/b'", "rmdir: removing directory, 'a'",
    ]);
    expect(sh('rmdir -v Downloads')).toEqual(["rmdir: removing directory, 'Downloads'"]);
    expect(sh('rmdir .')).toEqual(["rmdir: failed to remove '.': Invalid argument"]);
    expect(sh('rmdir -z Downloads')).toEqual(["rmdir: invalid option -- 'z'", "Try 'rmdir --help' for more information."]);
    expect(sh('rmdir --ignore-fail-on-non-empty Documents')).toEqual([]);
    expect(sh('rmdir')).toEqual(['rmdir: missing operand', "Try 'rmdir --help' for more information."]);
  });

  it('audit fixes: xargs -n x, -i, --max-args, quoted -t; bash \\" in double quotes; grep -L status', () => {
    expect(sh('echo a b c | xargs -n x echo')).toEqual(['xargs: invalid number "x" for -n option', "Try 'xargs --help' for more information."]);
    expect(sh('echo a b | xargs -i echo [{}]')).toEqual(['[a b]']);
    expect(sh('echo a b c | xargs --max-args=2 echo')).toEqual(['a b', 'c']);
    expect(sh("echo 'a b' | xargs -t -I X echo X hello")).toEqual(["echo 'a b' hello", 'a b hello']);
    expect(sh('echo "say \\"hi\\""')).toEqual(['say "hi"']);
    // grep 3.11: -L exits 0 when a line matched, whether or not a name was listed.
    expect(processCommand(createInitialState(), 'grep -L Fin Documents/notes.txt', 'linux').status).toBe(0);
    const listed = processCommand(createInitialState(), 'grep -L zzz Documents/notes.txt', 'linux');
    expect(listed.lines.map((l) => l.text)).toEqual(['Documents/notes.txt']);
    expect(listed.status).toBe(1);
  });
});

// ─── Réseau : options à valeur et fichiers téléchargés (test apprenant, 14/12/2026) ──
// A lesson tells the learner the file is downloaded: `ls` must then show it.
describe('Downloads land in the folder', () => {
  const run = (env: 'linux' | 'macos' | 'windows', ...cmds: string[]) => {
    let state = makeState();
    let lines: OutputLine[] = [];
    for (const c of cmds) ({ newState: state, lines } = processCommand(state, c, env));
    return { state, text: lines.map((l) => l.text).join('\n') };
  };

  it('wget saves the file named by the URL', () => {
    const { text } = run('linux', 'wget https://example.com/fichier.zip', 'ls');
    expect(text.split(/\s+/)).toContain('fichier.zip');
  });

  it('wget -O names the file', () => {
    const { text } = run('linux', 'wget -O mon-fichier.zip https://example.com/fichier.zip', 'ls');
    expect(text.split(/\s+/)).toContain('mon-fichier.zip');
    expect(text.split(/\s+/)).not.toContain('fichier.zip');
  });

  it('wget -i reads the URLs from a file (GNU Wget 1.21 message when it is missing)', () => {
    const { text } = run('linux', 'wget -i liste-urls.txt');
    expect(text).toBe('liste-urls.txt: No such file or directory\nNo URLs found in liste-urls.txt.');
  });

  it('wget -i downloads each URL of the list', () => {
    const { text } = run('linux', 'echo "https://example.com/a.zip" > liste-urls.txt', 'wget -i liste-urls.txt', 'ls');
    expect(text.split(/\s+/)).toContain('a.zip');
  });

  it('curl -o writes the body to the file, not to the screen', () => {
    const { state, text } = run('linux', 'curl -o fichier.json https://api.example.com');
    expect(text).not.toContain('"status":"ok"');
    expect(processCommand(state, 'cat fichier.json', 'linux').lines[0].text).toBe('{"url":"https://api.example.com","status":"ok"}');
  });

  it('curl options with a value do not become the URL', () => {
    expect(run('linux', 'curl -u user:password https://api.example.com').text).toContain('"url":"https://api.example.com"');
    expect(run('linux', 'curl -X POST https://api.example.com/data -d x=1').text).toContain('"url":"https://api.example.com/data"');
  });

  it('curl -o /dev/null throws the body away, -w prints the status (curl 8)', () => {
    expect(run('linux', 'curl -s -o /dev/null -w "%{http_code}" https://example.com').text).toBe('200');
  });

  it('wget -qO- prints the page instead of saving a file; -P picks the folder', () => {
    const shown = run('linux', 'wget -qO- https://example.com/install.sh', 'ls');
    expect(shown.text.split(/\s+/)).not.toContain('install.sh');
    expect(run('linux', 'mkdir dl', 'wget -P dl https://example.com/a.zip', 'ls dl').text.split(/\s+/)).toContain('a.zip');
  });

  it('Invoke-WebRequest -OutFile creates the file', () => {
    const { text } = run('windows', 'Invoke-WebRequest -Uri https://example.com/fichier.zip -OutFile fichier.zip', 'Get-ChildItem -Name');
    expect(text.split('\n')).toContain('fichier.zip');
  });

  it('ssh -p / -i: the target is user@host, not the option value', () => {
    expect(run('linux', 'ssh -p 2222 user@serveur.example.com').text).toContain('vers user@serveur.example.com');
    expect(run('linux', 'ssh -i ~/.ssh/ma-cle user@serveur.example.com').text).toContain('vers user@serveur.example.com');
  });

  it('scp refuses a local file that does not exist', () => {
    expect(run('linux', 'scp nope.txt user@serveur:/home/user/').text).toBe('scp: stat local "nope.txt": No such file or directory');
  });
  it('ps --sort (Linux) and ps aux -r (macOS) put the greediest process first', () => {
    for (const [env, cmd] of [['linux', 'ps aux --sort=-%mem'], ['linux', 'ps -aux --sort -rss'], ['macos', 'ps aux -r']] as const) expect(run(env, cmd).text.split('\n')[1]).toMatch(/node$/);
    expect(run('linux', 'ps aux --sort=%cpu').text.split('\n')[1]).not.toMatch(/node$/);
    expect(run('macos', 'ps aux --sort=-%mem').text).toMatch(/illegal option/);
  });
  it('nslookup gives the address that ping uses', () => {
    expect(run('linux', 'nslookup example.com').text).toContain('93.184.216.34');
    expect(run('windows', 'Resolve-DnsName example.com').text).toContain('93.184.216.34');
  });
  it('scp -P: the progress line names the file', () => {
    expect(run('linux', 'echo bonjour > notes.txt', 'scp -P 2222 notes.txt user@serveur:/home/user/').text).toMatch(/^notes\.txt\s+100%/);
    expect(run('linux', 'scp user@serveur:/home/user/fichier.txt ./').text).toMatch(/^fichier\.txt\s+100%/);
  });

  it('dig +short prints only the address', () => {
    expect(run('linux', 'dig +short google.com').text).toBe('142.250.74.46');
  });

  it('Windows ping of an address does not invent another address', () => {
    const { text } = run('windows', 'ping 8.8.8.8');
    expect(text.split('\n')[0]).toBe('Pinging 8.8.8.8 with 32 bytes of data:');
    expect(text).toContain('Reply from 8.8.8.8:');
  });
});

// Expected values captured in a real bash with GNU coreutils 9.4 (Ubuntu 24.04), 20 December 2026.
describe('base64 and sha256sum (GNU coreutils 9.4)', () => {
  const run = (cmds: string[], env: 'linux' | 'macos' | 'windows' = 'linux') => {
    let state = makeState();
    let last = processCommand(state, 'true', env);
    for (const c of cmds) { last = processCommand(state, c, env); state = last.newState; }
    return { texts: last.lines.map((l) => l.text), types: last.lines.map((l) => l.type), status: last.status };
  };

  it('encodes a file and a pipe with the final newline, as on disk', () => {
    expect(run(['echo hello > a.txt', 'base64 a.txt']).texts).toEqual(['aGVsbG8K']);
    expect(run(['echo hello | base64']).texts).toEqual(['aGVsbG8K']);
  });

  it('decodes, also through a pipe of base64', () => {
    expect(run(['echo aGVsbG8K | base64 -d']).texts).toEqual(['hello']);
    expect(run(['echo aGVsbG8K | base64 --decode']).texts).toEqual(['hello']);
    expect(run(["echo 'TL{decoded_flag}' > f.txt", 'base64 f.txt | base64 -d']).texts).toEqual(['TL{decoded_flag}']);
  });

  it('prints what it could decode before an invalid input, then fails', () => {
    expect(run(['echo aGVsbG8 | base64 -d']).texts).toEqual(['hello', 'base64: invalid input']);
    expect(run(['echo aGVsbG8 > bad.txt', 'base64 -d bad.txt']).status).toBe(1);
    expect(run(["echo '???' | base64 -d"]).texts).toEqual(['base64: invalid input']);
    expect(run(["echo 'QQ==QQ==' > c.txt", 'base64 -d c.txt'])).toMatchObject({ texts: ['AA'], status: 0 });
  });

  it('wraps at 76 columns, or as -w says', () => {
    expect(run([`echo '${Array.from({ length: 40 }, (_, i) => i + 1).join(' ')}' > n.txt`, 'base64 n.txt']).texts).toEqual([
      'MSAyIDMgNCA1IDYgNyA4IDkgMTAgMTEgMTIgMTMgMTQgMTUgMTYgMTcgMTggMTkgMjAgMjEgMjIg',
      'MjMgMjQgMjUgMjYgMjcgMjggMjkgMzAgMzEgMzIgMzMgMzQgMzUgMzYgMzcgMzggMzkgNDAK',
    ]);
    const enc = run(['echo hello | base64 -w 4']).texts;
    expect(enc).toEqual(['aGVs', 'bG8K']);
    expect(run(['echo hello | base64 -w 0']).texts).toEqual(['aGVsbG8K']);
    expect(run(['echo hello | base64 -w 99999999999']).texts).toEqual(['aGVsbG8K']);
  });

  it('reports errors like GNU', () => {
    expect(run(['base64 nope'])).toMatchObject({ texts: ['base64: nope: No such file or directory'], status: 1 });
    expect(run(['mkdir d', 'base64 d'])).toMatchObject({ texts: ['base64: read error: Is a directory'], status: 1 });
    expect(run(['touch a b', 'base64 a b'])).toMatchObject({
      texts: ["base64: extra operand 'b'", "Try 'base64 --help' for more information."], status: 1,
    });
    expect(run(['base64 -x']).texts).toEqual(["base64: invalid option -- 'x'", "Try 'base64 --help' for more information."]);
    expect(run(['echo a | base64 -w abc']).texts).toEqual(["base64: invalid wrap size: 'abc'"]);
    expect(run(['echo a | base64 -w -1']).texts).toEqual(["base64: invalid wrap size: '-1'"]);
  });

  it('fingerprints files and standard input with sha256sum', () => {
    expect(run(['echo hello > a.txt', 'sha256sum a.txt']).texts)
      .toEqual(['5891b5b522d5df086d0ff0b110fbd9d21bb4fc7163af34d08286a2e846f6be03  a.txt']);
    expect(run(["echo 'TL{decoded_flag}' > f.txt", 'sha256sum f.txt']).texts)
      .toEqual(['e72beff07c1b9206286c183e0c7895c0194f2710567ebf011d59aea82f6b7784  f.txt']);
    expect(run(['echo hello | sha256sum']).texts)
      .toEqual(['5891b5b522d5df086d0ff0b110fbd9d21bb4fc7163af34d08286a2e846f6be03  -']);
    expect(run(['touch e.txt', 'sha256sum e.txt']).texts)
      .toEqual(['e3b0c44298fc1c149afbf4c8996fb92427ae41e4649b934ca495991b7852b855  e.txt']);
  });

  it('goes on after a missing file and fails at the end', () => {
    const r = run(['echo hello > a.txt', 'sha256sum nope a.txt']);
    expect(r.texts).toEqual([
      'sha256sum: nope: No such file or directory',
      '5891b5b522d5df086d0ff0b110fbd9d21bb4fc7163af34d08286a2e846f6be03  a.txt',
    ]);
    expect(r.status).toBe(1);
    expect(run(['mkdir d', 'sha256sum d'])).toMatchObject({ texts: ['sha256sum: d: Is a directory'], status: 1 });
    expect(run(['sha256sum -x']).texts).toEqual(["sha256sum: invalid option -- 'x'", "Try 'sha256sum --help' for more information."]);
  });

  it('does not exist under PowerShell', () => {
    const r = run(['base64 a.txt'], 'windows');
    expect(r.types).toContain('error');
  });
});

// Expected values captured with GNU coreutils 9.4 (`id`, `rm` run as an unprivileged account through setpriv).
describe('id and rm in a folder of another account', () => {
  const run = (env: 'linux' | 'macos' | 'windows', cmds: string[], setup?: (s: TerminalState) => TerminalState) => {
    let s = setup ? setup(createInitialState()) : createInitialState();
    let last: OutputLine[] = [];
    for (const c of cmds) {
      const r = processCommand(s, c, env);
      s = r.newState;
      last = r.lines;
    }
    return { text: last.map((l) => l.text).join('\n'), types: last.map((l) => l.type), state: s };
  };

  it('id prints the account, its main group and its groups', () => {
    expect(run('linux', ['id']).text).toBe('uid=1000(user) gid=1000(user) groups=1000(user),27(sudo)');
    expect(run('linux', ['sudo id']).text).toContain('uid=0(root) gid=0(root) groups=0(root)');
    expect(run('macos', ['id']).text).toBe('uid=501(user) gid=20(staff) groups=20(staff),80(admin)');
  });

  it('id -u, -g, -G and -n print one field', () => {
    expect(run('linux', ['id -u']).text).toBe('1000');
    expect(run('linux', ['id -un']).text).toBe('user');
    expect(run('linux', ['id -g']).text).toBe('1000');
    expect(run('linux', ['id -Gn']).text).toBe('user sudo');
  });

  it('id reads the accounts of /etc/passwd, and refuses an unknown one or option', () => {
    const passwd = (s: TerminalState): TerminalState => reconTarget.apply(s, 'linux');
    expect(run('linux', ['id nobody'], passwd).text).toBe('uid=65534(nobody) gid=65534(nogroup) groups=65534(nogroup)');
    expect(run('linux', ['id alice'], passwd).text).toBe('uid=1001(alice) gid=1001(alice) groups=1001(alice)');
    const unknown = run('linux', ['id zorg']);
    expect(unknown.types).toEqual(['error']);
    expect(unknown.text).toBe('id: ‘zorg’: no such user');
    expect(run('linux', ['id -x']).text).toBe("id: invalid option -- 'x'\nTry 'id --help' for more information.");
  });

  it('PowerShell tries `alias` and `service` again as Get-Alias and Get-Service, and `man` alone is its help', () => {
    expect(run('windows', ['service']).text).toBe(run('windows', ['Get-Service']).text);
    expect(run('windows', ['alias']).text).toBe(run('windows', ['Get-Alias']).text);
    expect(run('windows', ['man']).text).toBe(run('windows', ['Get-Help']).text);
  });

  it('id does not exist under PowerShell', () => {
    // The « info » line says where the command lives (data/elsewhere.ts).
    expect(run('windows', ['id']).types).toEqual(['error', 'info']);
  });

  it('rm refuses a file in a folder the learner cannot write, and sudo removes it', () => {
    const site = (s: TerminalState): TerminalState => {
      let r = processCommand(s, 'sudo mkdir -p /srv/site', 'linux').newState;
      r = processCommand(r, 'sudo touch /srv/site/f', 'linux').newState;
      return r;
    };
    const refused = run('linux', ['rm /srv/site/f'], site);
    expect(refused.text).toBe("rm: cannot remove '/srv/site/f': Permission denied");
    expect(refused.types).toEqual(['error']);
    expect(run('linux', ['sudo rm /srv/site/f', 'ls /srv/site'], site).text).toBe('');
  });

  it('touch, mkdir, cp, mv, a redirection and find -delete are refused in that folder too', () => {
    const site = (s: TerminalState): TerminalState => {
      let r = processCommand(s, 'sudo mkdir -p /srv/site', 'linux').newState;
      r = processCommand(r, 'sudo touch /srv/site/f', 'linux').newState;
      return r;
    };
    expect(run('linux', ['touch /srv/site/x'], site).text).toBe("touch: cannot touch '/srv/site/x': Permission denied");
    expect(run('linux', ['mkdir /srv/site/d'], site).text).toBe('mkdir: cannot create directory ‘/srv/site/d’: Permission denied');
    expect(run('linux', ['cp /srv/site/f /srv/site/g'], site).text).toBe("cp: cannot create regular file '/srv/site/g': Permission denied");
    expect(run('linux', ['mv /srv/site/f /tmp/f'], site).text).toBe("mv: cannot move '/srv/site/f' to '/tmp/f': Permission denied");
    expect(run('linux', ['echo x > /srv/site/new'], site).text).toBe('bash: /srv/site/new: Permission denied');
    expect(run('linux', ['find /srv/site -name f -delete'], site).text).toBe('find: cannot delete ‘/srv/site/f’: Permission denied');
    expect(run('linux', ['sudo mv /srv/site/f /tmp/f', 'ls /tmp'], site).text).toContain('f');
  });
});
