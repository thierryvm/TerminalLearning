import { afterEach, describe, expect, it, vi } from 'vitest';
import { AUTH_COPY } from '@/app/i18n/auth';
import { passwordProblem } from '@/lib/auth/authMessages';
import { randomIndex, SUGGESTED_WORDS, suggestPassword } from '@/lib/auth/suggestPassword';
import { WORDS as EN } from '@/lib/auth/words/en';
import { WORDS as FR } from '@/lib/auth/words/fr';

afterEach(() => vi.restoreAllMocks());

describe.each([['fr', FR], ['en', EN]] as const)('the words in %s', (locale, words) => {
  it('are different, short and typed on any keyboard', () => {
    expect(new Set(words).size).toBe(words.length);
    expect(words.filter((word) => !/^[a-z]{4,8}$/.test(word))).toEqual([]);
  });

  it('are numerous enough: more than 50 bits, even for an attacker who has the list', () => {
    expect(SUGGESTED_WORDS * Math.log2(words.length)).toBeGreaterThan(50);
  });

  it('make a password that the site takes', () => {
    for (let i = 0; i < 300; i += 1) {
      const password = suggestPassword(locale);
      const drawn = password.split('-');
      expect(drawn).toHaveLength(SUGGESTED_WORDS);
      expect(drawn.every((word) => words.includes(word))).toBe(true);
      expect(passwordProblem(password, AUTH_COPY[locale].errors, true)).toBeNull();
    }
  });
});

describe('the draw', () => {
  it('never uses Math.random', () => {
    const weak = vi.spyOn(Math, 'random');
    const strong = vi.spyOn(crypto, 'getRandomValues');
    suggestPassword('fr');
    expect(weak).not.toHaveBeenCalled();
    expect(strong.mock.calls.length).toBeGreaterThanOrEqual(SUGGESTED_WORDS);
  });

  it('draws again above the last full round, which would favour the first words', () => {
    // 65536 = 45 x 1447 + 421: from 65115 on, a draw is thrown away.
    const draws = [65535, 65115, 65114];
    vi.spyOn(crypto, 'getRandomValues').mockImplementation((into) => {
      (into as unknown as Uint16Array)[0] = draws.shift() ?? 0;
      return into;
    });
    expect(randomIndex(1447)).toBe(1446);
    expect(draws).toHaveLength(0);
  });
});
