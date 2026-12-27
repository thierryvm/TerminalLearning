import { describe, expect, it } from 'vitest';
import { createInitialState, processCommand } from '../app/data/terminalEngine';

describe('Select-String -SimpleMatch behind a pipe', () => {
  const run = (line: string) => processCommand(createInitialState('windows'), line, 'windows').lines.map((l) => l.text).filter(Boolean);

  it('takes a dot as a dot', () => {
    expect(run("'a.b','axb' | Select-String a.b -SimpleMatch")).toEqual(['a.b']);
  });

  it('keeps the dot as any character without the switch', () => {
    expect(run("'a.b','axb' | Select-String a.b")).toEqual(['a.b', 'axb']);
  });
});
