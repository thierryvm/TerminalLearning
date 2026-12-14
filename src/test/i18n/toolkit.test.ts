/**
 * The translation checks themselves: each one must catch the mistake it is
 * there for, and stay quiet on a correct translation. A check that never
 * fails protects nothing.
 */
import { describe, it, expect } from 'vitest';
import { auditPairs, brokenInvariants, frenchLeftovers, pairsOf, termViolations, untranslated } from './toolkit';

const pair = (fr: string, en: string) => ({ key: 'k', fr, en });

describe('pairsOf', () => {
  it('pairs every text, including lists and texts built by a function', () => {
    const fr = { a: 'Bonjour', list: ['un', 'deux'], n: (count: number) => `${count} modules inclus` };
    const en = { a: 'Hello', list: ['one', 'two'], n: (count: number) => `${count} modules included` };
    expect(pairsOf(fr, en)).toEqual([
      { key: 'a', fr: 'Bonjour', en: 'Hello' },
      { key: 'list[0]', fr: 'un', en: 'one' },
      { key: 'list[1]', fr: 'deux', en: 'two' },
      { key: 'n', fr: '7 modules inclus', en: '7 modules included' },
    ]);
  });

  it('refuses a key missing on either side', () => {
    expect(() => pairsOf({ a: 'x', b: 'y' }, { a: 'x' })).toThrow('en lacks b');
    expect(() => pairsOf({ a: 'x' }, { a: 'x', c: 'z' })).toThrow('fr lacks c');
    expect(() => pairsOf({ list: ['a', 'b'] }, { list: ['a'] })).toThrow('en lacks list[1]');
  });
});

describe('frenchLeftovers', () => {
  it('catches French words, accents and French punctuation', () => {
    expect(frenchLeftovers('Create les files')).toEqual(['les']);
    expect(frenchLeftovers('Create a répertoire')).toContain('répertoire');
    expect(frenchLeftovers('Mission : rename')).toEqual(['French punctuation ":"']);
    expect(frenchLeftovers('The « best » tool')).toHaveLength(2);
    expect(frenchLeftovers('Copy the fichier')).toEqual(['fichier']);
  });

  it('accepts plain English, commands, file names and addresses', () => {
    expect(frenchLeftovers('Create, move and tidy up the files of a project: fast.')).toEqual([]);
    expect(frenchLeftovers('Run `ls -la ~/Téléchargements` and read the result')).toEqual([]);
    expect(frenchLeftovers('Open /parcours/developpeur or https://example.org/leçon')).toEqual([]);
    expect(frenchLeftovers('ls -la — Details and hidden files')).toEqual([]);
  });

  it('accepts a listed exception, and only that one', () => {
    expect(frenchLeftovers('Send your résumé', ['résumé'])).toEqual([]);
    expect(frenchLeftovers('Send your résumé et lettre', ['résumé'])).toEqual(['et']);
  });
});

describe('brokenInvariants', () => {
  it('catches a translated or lost command, link or number', () => {
    expect(brokenInvariants(pair('Tape `ls -la`', 'Type `ls -al`'))).toHaveLength(1);
    expect(brokenInvariants(pair('Tape `cd ..`', 'Type cd ..'))).toHaveLength(1);
    expect(brokenInvariants(pair('Voir https://a.dev/x', 'See https://a.dev/y'))).toHaveLength(1);
    expect(brokenInvariants(pair('66 leçons', '60 lessons'))).toHaveLength(1);
    expect(brokenInvariants(pair('Un **mot** clé', 'A key word'))).toHaveLength(1);
    expect(brokenInvariants(pair('Sous Windows (PowerShell)', 'On Windows'))).toEqual(['"PowerShell" is missing in English']);
  });

  it('accepts a faithful translation, with numbers written the English way', () => {
    expect(brokenInvariants(pair('Tape `ls -la` 2 fois : 26 600 mots, voir https://a.dev', 'Type `ls -la` 2 times: 26,600 words, see https://a.dev'))).toEqual([]);
  });
});

describe('termViolations', () => {
  it('requires the agreed English term for a French one', () => {
    expect(termViolations(pair('Crée un répertoire', 'Create a folder'))).toHaveLength(1);
    expect(termViolations(pair('Crée un répertoire', 'Create a directory'))).toEqual([]);
    expect(termViolations(pair('Fusionner des branches', 'Join branches'))).toHaveLength(1);
    expect(termViolations(pair('Fusionner des branches', 'Merge branches'))).toEqual([]);
    expect(termViolations(pair('Lire les journaux', 'Read the newspapers'))).toHaveLength(1);
    expect(termViolations(pair('Une clé SSH', 'An SSH key'))).toEqual([]);
  });

  it('does not read a term inside a command', () => {
    expect(termViolations(pair('Tape `git branch`', 'Type `git branch`'))).toEqual([]);
  });
});

describe('untranslated and auditPairs', () => {
  it('flags a sentence copied as is, not a shared word', () => {
    expect(untranslated(pair('Les modules, dans cet ordre', 'Les modules, dans cet ordre'))).toBe(true);
    expect(untranslated(pair('Navigation', 'Navigation'))).toBe(false);
  });

  it('reports every problem with its key and both texts', () => {
    const problems = auditPairs([pair('Crée un répertoire avec `mkdir`', 'Create un folder')]);
    expect(problems.join('\n')).toContain('k — ');
    expect(problems.length).toBeGreaterThanOrEqual(2);
    expect(auditPairs([pair('Crée un répertoire avec `mkdir`', 'Create a directory with `mkdir`')])).toEqual([]);
  });
});
