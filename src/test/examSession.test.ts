// @vitest-environment jsdom
import { beforeEach, describe, expect, it } from 'vitest';
import { readExamSession, writeExamSession } from '@/app/lib/examSession';

describe('épreuve en cours gardée au rechargement', () => {
  beforeEach(() => window.localStorage.clear());

  it('relit ce qui a été écrit, pour ce compte seulement', () => {
    const s = { attempt: 2, env: 'linux', commands: ['cd ~/x', 'mkdir livraison'], failures: 1, startedAt: 1000 };
    writeExamSession('fondations', 'alice', s);
    expect(readExamSession('fondations', 'alice')).toMatchObject(s);
    expect(readExamSession('fondations', 'bob')).toBeNull();
  });

  it('oublie une épreuve laissée plus de 30 jours', () => {
    window.localStorage.setItem(
      'tl-exam-session:fondations:alice',
      JSON.stringify({ attempt: 0, env: 'linux', commands: ['ls'], failures: 0, startedAt: 1, savedAt: Date.now() - 31 * 86_400_000 }),
    );
    expect(readExamSession('fondations', 'alice')).toBeNull();
  });

  it('refuse un contenu abîmé ou trop long', () => {
    window.localStorage.setItem('tl-exam-session:fondations:alice', '{pas du json');
    expect(readExamSession('fondations', 'alice')).toBeNull();
    window.localStorage.setItem(
      'tl-exam-session:fondations:alice',
      JSON.stringify({ attempt: 0, env: 'linux', commands: Array(201).fill('ls'), failures: 0, startedAt: 1 }),
    );
    expect(readExamSession('fondations', 'alice')).toBeNull();
    window.localStorage.setItem('tl-exam-session:fondations:alice', JSON.stringify({ attempt: 'x' }));
    expect(readExamSession('fondations', 'alice')).toBeNull();
  });
});
