import { describe, expect, it } from 'vitest';
import { AUTH_COPY } from '@/app/i18n/auth';
import { MIN_PASSWORD_LENGTH, passwordProblem } from '@/lib/auth/authMessages';

const T = AUTH_COPY.fr.errors;

describe('the rule for a new password', () => {
  it('takes four words, without a capital, a digit or a symbol', () => {
    expect(passwordProblem('girafe nuage tasse velo', T, true)).toBeNull();
  });

  it('asks for the length, and says it', () => {
    expect(passwordProblem('a1!B'.repeat(3) + 'xyz', T, true)).toBe(T.passwordTooShort);
    for (const locale of ['fr', 'en'] as const) {
      const { password, errors } = AUTH_COPY[locale];
      expect(password.rule).toContain(String(MIN_PASSWORD_LENGTH));
      expect(errors.passwordTooShort).toContain(String(MIN_PASSWORD_LENGTH));
    }
  });

  it.each(['aaaaaaaaaaaaaaaa', 'abababababababab', 'Motdepassemotdepasse', 'azertyazertyazerty', '1234567890123456', 'abcdefghijklmnop', 'motdepasse123456', 'passwordpassword1', 'azertyuiopqsdfgh', '0123456789abcdef', 'Terminal-Learning-2026'])(
    'refuses %s, long but guessed at once',
    (password) => {
      expect(passwordProblem(password, T, true)).toBe(T.weakPassword);
    },
  );

  it('refuses the address of the account, but not a word it shares with it', () => {
    expect(passwordProblem('camille.durand@example.test', T, true, 'camille.durand@example.test')).toBe(T.weakPassword);
    expect(passwordProblem('camille.durand2026', T, true, 'camille.durand@example.test')).toBe(T.weakPassword);
    expect(passwordProblem('Camille Durand 2026', T, true, 'camille.durand+essai@example.test')).toBe(T.weakPassword);
    expect(passwordProblem('durand girafe nuage tasse', T, true, 'durand@example.test')).toBeNull();
    expect(passwordProblem('velo password girafe nuage', T, true)).toBeNull();
  });

  it('stops where the stored password would be cut', () => {
    expect(passwordProblem('girafe nuage tasse velo '.repeat(4), T, true)).toBe(T.passwordTooLong);
  });

  it('lets an account opened before the rule sign in', () => {
    expect(passwordProblem('ancien12', T, false)).toBeNull();
    expect(passwordProblem('', T, false)).toBe(T.passwordMissing);
  });
});
