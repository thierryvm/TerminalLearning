import { describe, it, expect } from 'vitest';
import { render } from '@testing-library/react';
import { processCommand, createInitialState } from '../app/data/terminalEngine';
import type { OutputLine } from '../app/data/commands/types';
import { TerminalLineText } from '../app/components/TerminalLineText';

/** The names a line shows in colour, with their style. */
const coloured = (line: OutputLine) => (line.parts ?? []).filter((p) => p.style).map((p) => `${p.style}:${p.text}`);

describe('ls colours folders as a real terminal does', () => {
  it('marks the folders of plain `ls`, and the text stays exactly what ls prints', () => {
    const [line] = processCommand(createInitialState(), 'ls', 'linux').lines;
    expect(line.text).toBe('Documents  Downloads  projets');
    expect(coloured(line)).toEqual(['directory:Documents', 'directory:Downloads', 'directory:projets']);
  });

  it('leaves files uncoloured', () => {
    const [line] = processCommand(createInitialState(), 'ls Documents', 'linux').lines;
    expect(line.text).toBe('notes.txt  rapport.md');
    expect(line.parts).toBeUndefined();
  });

  it('colours the name only, not the `/` that `ls -F` adds', () => {
    const [line] = processCommand(createInitialState(), 'ls -F', 'linux').lines;
    expect(line.text).toBe('Documents/  Downloads/  projets/');
    expect(line.parts?.slice(0, 2)).toEqual([{ text: 'Documents', style: 'directory' }, { text: '/' }]);
  });

  it('colours the name at the end of each `ls -l` row', () => {
    const rows = processCommand(createInitialState(), 'ls -l', 'linux').lines.slice(1);
    for (const row of rows) {
      const name = row.text.split(' ').pop();
      expect(coloured(row)).toEqual([`directory:${name}`]);
    }
  });

  it('shows an executable file in green', () => {
    let state = createInitialState();
    state = processCommand(state, 'touch go.sh', 'linux').newState;
    state = processCommand(state, 'chmod +x go.sh', 'linux').newState;
    const [line] = processCommand(state, 'ls', 'linux').lines;
    expect(coloured(line)).toContain('executable:go.sh');
  });

  it('writes plain text into a pipe or a file, like ls --color=auto', () => {
    const piped = processCommand(createInitialState(), 'ls | cat', 'linux').lines;
    expect(piped.map((l) => l.text)).toEqual(['Documents', 'Downloads', 'projets']);
    expect(piped.every((l) => l.parts === undefined)).toBe(true);
    const saved = processCommand(createInitialState(), 'ls > liste.txt', 'linux').newState;
    expect(processCommand(saved, 'cat liste.txt', 'linux').lines.every((l) => l.parts === undefined)).toBe(true);
  });

  it('marks the folder names of Get-ChildItem under PowerShell', () => {
    const rows = processCommand(createInitialState(), 'Get-ChildItem', 'windows').lines.filter((l) => l.parts);
    expect(rows.flatMap(coloured)).toEqual(['directory:Documents', 'directory:Downloads', 'directory:projets']);
    expect(rows[0].text).toMatch(/^d----\s.*\sDocuments$/);
  });
});

describe('TerminalLineText', () => {
  it('renders each coloured piece in its own span', () => {
    const { container } = render(
      <TerminalLineText text="docs  a.txt" parts={[{ text: 'docs', style: 'directory' }, { text: '  a.txt' }]} environment="linux" />,
    );
    expect(container.textContent).toBe('docs  a.txt');
    expect(container.querySelector('[data-kind="directory"]')?.textContent).toBe('docs');
  });

  it('falls back to the plain text when the pieces no longer match it', () => {
    const { container } = render(
      <TerminalLineText text="translated" parts={[{ text: 'docs', style: 'directory' }]} environment="windows" />,
    );
    expect(container.textContent).toBe('translated');
    expect(container.querySelector('span')).toBeNull();
  });
});
