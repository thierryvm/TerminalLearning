import { describe, expect, it } from 'vitest';
import { psCompare, psCompute } from '@/app/data/commands/psOperators';
import { affordsList, MAX_PS_LIST, MAX_PS_TEXT, PsNotSimulated, psIndex, psMethod, psText } from '@/app/data/commands/psValue';
import { createInitialState, processCommand } from '@/app/data/terminalEngine';
import { boundTextTools, MAX_WORKER_TEXT } from '@/lib/verify/textBounds';

const run = (line: string) => processCommand(createInitialState('windows'), line, 'windows').lines;
const full = 'a'.repeat(MAX_PS_TEXT);
const half = 'a'.repeat(MAX_PS_TEXT / 2);
const many = Array.from({ length: 100 }, () => half);

describe('the size of a text in the simulated PowerShell', () => {
  it('lets a text reach it', () => {
    expect(psMethod(half, 'Replace', ['a', 'bb'])).toHaveLength(MAX_PS_TEXT);
    expect(psCompare('replace', half, ['a', 'bb'])).toHaveLength(MAX_PS_TEXT);
    expect(psCompute('+', half, half)).toHaveLength(MAX_PS_TEXT);
  });

  it.each<[string, () => unknown]>([
    ['.Replace()', () => psMethod(half, 'Replace', ['a', 'bbb'])],
    ['-replace', () => psCompare('replace', half, ['a', 'bbb'])],
    ['-replace with $&', () => psCompare('replace', half, ['a+', '$&$&$&'])],
    ['-replace with groups that overlap', () => psCompare('replace', 'a'.repeat(1000), ['(?=(a+))', '$1'])],
    ['-replace on a list', () => psCompare('replace', many, ['$', 'b'])],
    ['-join', () => psCompare('join', many, '')],
    ['-f', () => psCompute('f', '{0}{0}{0}', half)],
    ['+', () => psCompute('+', full, 'a')],
    ['a list shown as a text', () => psText(many)],
    ['.Split()', () => psMethod('a'.repeat(MAX_PS_LIST), 'Split', ['a'])],
    ['-split', () => psCompare('split', 'a'.repeat(MAX_PS_LIST), 'a')],
    ['.Replace() on a list', () => psMethod(many, 'Replace', ['b', 'c'])],
    ['a letter of a text', () => psIndex(`${full}a`, 0)],
    ['a list handed on', () => affordsList(many)],
    ['a list of rows', () => affordsList(many.map((text) => ({ row: [['a', text]] })))],
    ['a list of lists', () => affordsList([many])],
    ['a place asked for again and again', () => psIndex([half], Array.from({ length: 100 }, () => 0))],
  ])('stops %s beyond it', (_, make) => {
    expect(make).toThrow(PsNotSimulated);
  });

  it('leaves the usual ones alone', () => {
    expect(run("'banane'.Replace('an','AN')")[0].text).toBe('bANANe');
    expect(run("'banane' -replace '(a)(n)','$2$1'")[0].text).toBe('bnanae');
    expect(run("'banane' -replace '(a)|(b)','[$1$2$$$&$3]'")[0].text).toBe('[b$b$3][a$a$3]n[a$a$3]ne');
    expect(run("'banane' -replace '','-'")[0].text).toBe('-b-a-n-a-n-e-');
    expect(run("'banane'.Replace('','x')")[0]).toMatchObject({ type: 'error', text: expect.stringContaining('The value cannot be an empty string') });
    expect(run("'banane'.Replace($rien,'x')")[0].text).toBe('banane');
    expect(run("('un', 'deux', 'trois')[0, -1] -join '+'")[0].text).toBe('un+trois');
  });
});

describe('the texts of the replay worker', () => {
  it('cuts and searches a text up to a size, and refuses beyond', () => {
    const tools = Object.create(String.prototype) as typeof String.prototype;
    boundTextTools(tools);
    expect((tools.split as (this: string, by: string) => string[]).call('a b', ' ')).toEqual(['a', 'b']);
    expect((tools.replace as (this: string, from: RegExp, to: string) => string).call('a b', /(b)/, '$1$1')).toBe('a bb');
    const long = 'a'.repeat(MAX_WORKER_TEXT + 1);
    for (const tool of [tools.split, tools.match, tools.replace] as ((this: string, by: RegExp) => unknown)[]) expect(() => tool.call(long, /b/)).toThrow(RangeError);
    // The page keeps its own.
    expect(long.split('b')).toHaveLength(1);
  });
});
