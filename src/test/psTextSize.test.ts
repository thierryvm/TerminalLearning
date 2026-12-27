import { describe, expect, it } from 'vitest';
import { psCompare } from '@/app/data/commands/psOperators';
import { MAX_PS_TEXT, PsNotSimulated, psMethod } from '@/app/data/commands/psValue';
import { createInitialState, processCommand } from '@/app/data/terminalEngine';

const run = (line: string) => processCommand(createInitialState('windows'), line, 'windows').lines;
const half = 'a'.repeat(MAX_PS_TEXT / 2);

describe('the size of a replaced text', () => {
  it('keeps to the size of the other texts', () => {
    expect(psMethod(half, 'Replace', ['a', 'bb'])).toHaveLength(MAX_PS_TEXT);
    expect(() => psMethod(half, 'Replace', ['a', 'bbb'])).toThrow(PsNotSimulated);
    expect(() => psCompare('replace', half, ['a', 'bbb'])).toThrow(PsNotSimulated);
    expect(() => psCompare('replace', half, ['a+', '$&$&$&'])).toThrow(PsNotSimulated);
  });

  it('leaves the usual ones alone', () => {
    expect(run("'banane'.Replace('an','AN')")[0].text).toBe('bANANe');
    expect(run("'banane' -replace '(a)(n)','$2$1'")[0].text).toBe('bnanae');
    expect(run("'banane'.Replace('','x')")[0]).toMatchObject({ type: 'error', text: expect.stringContaining('The value cannot be an empty string') });
  });
});
