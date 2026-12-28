/** A learner who copies an example keeps its prompt: say so, instead of only "command not found". */
import { describe, expect, it } from 'vitest';
import { createInitialState, processCommand } from '@/app/data/terminalEngine';

const said = (line: string) =>
  processCommand(createInitialState('linux'), line, 'linux').lines.map((l) => l.text).join('\n');

describe('a copied prompt', () => {
  it('is explained', () => {
    expect(said('$ git config --list')).toContain('invite de l\'exemple');
  });
  it('is not mistaken for any other unknown command', () => {
    expect(said('gti status')).not.toContain('invite de l\'exemple');
    expect(said('echo $HOME')).not.toContain('invite de l\'exemple');
  });
});
