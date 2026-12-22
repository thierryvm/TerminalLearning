/**
 * Exercises of « Sécurité réseau », replayed like a learner would: other right
 * ways, wrong answers, steps in the wrong order, on the three systems.
 */
import { describe, expect, it } from 'vitest';
import { curriculum, type EnvId, type Exercise } from '@/app/data/curriculum';
import { progressExercise } from '@/app/data/exerciseSteps';
import { LESSON_SOLUTIONS } from '@/app/data/lessonSolutions';
import { createInitialState, processCommand, type TerminalState } from '@/app/data/terminalEngine';

const exerciseOf = (id: string): Exercise => {
  const found = curriculum.find((m) => m.id === 'securite-reseau')?.lessons.find((l) => l.id === id)?.exercise;
  if (!found) throw new Error(id);
  return found;
};

/** Plays an exercise: the step reached after the commands, and the last advice. */
function play(id: string, env: EnvId, cmds: string[]) {
  const exercise = exerciseOf(id);
  let state: TerminalState = exercise.setup?.apply(createInitialState(), env) ?? createInitialState();
  let index = 0;
  let warn: string | undefined;
  for (const command of cmds) {
    const { lines, newState } = processCommand(state, command, env);
    const ctx = { command, env, lines, state: newState, prevState: state };
    state = newState;
    index = progressExercise(exercise, index, ctx).index;
    warn = exercise.steps?.[index]?.warn?.(ctx);
  }
  return { index, warn };
}
const solution = (id: string, env: EnvId): string[] => {
  const s = LESSON_SOLUTIONS[`securite-reseau/${id}`] as Partial<Record<EnvId | 'all', string[]>>;
  return s[env] ?? s.all ?? [];
};
const ALL: EnvId[] = ['linux', 'macos', 'windows'];
const says = (text: string) => expect.stringContaining(text);

describe('adresses-reseau', () => {
  const ID = 'adresses-reseau';
  it('accepts other ways to read the addresses, and both answers at once', () => {
    for (const cmd of ['ip a', 'ip addr show', 'hostname -I', 'ip -4 a']) expect(play(ID, 'linux', [cmd]).index, cmd).toBe(1);
    expect(play(ID, 'linux', ['ip a', 'echo "192.168.1.20 passerelle 192.168.1.1" > reseau.txt']).index).toBe(3);
  });
  it('explains each wrong address', () => {
    const wrong: Array<[string, string]> = [['127.0.0.1', 'son propre poste'], ['10.8.0.6', 'VPN'], ['192.168.1.1', 'passerelle']];
    for (const [address, why] of wrong) expect(play(ID, 'linux', ['ip a', `echo ${address} > reseau.txt`])).toMatchObject({ index: 1, warn: says(why) });
    expect(play(ID, 'linux', ['ip a', 'ip a > reseau.txt'])).toMatchObject({ index: 1, warn: says('une ligne') });
    expect(play(ID, 'linux', ['echo 192.168.1.20 10.8.0.6'])).toMatchObject({ index: 0 });
  });
  it('sees a wiped note and a note in the wrong folder', () => {
    expect(play(ID, 'linux', ['ip a', 'echo 192.168.1.20 > reseau.txt', 'echo 192.168.1.1 > reseau.txt'])).toMatchObject({ index: 2, warn: says('`>` remplace') });
    expect(play(ID, 'linux', ['ip a', 'cd documents', 'echo 192.168.1.20 > reseau.txt'])).toMatchObject({ index: 1, warn: says('dossier personnel') });
  });
});

describe('ports-exposes', () => {
  const ID = 'ports-exposes';
  it('accepts other ways to list the ports', () => {
    for (const cmd of ['ss -tln', 'ss -tan', 'ss -ltn', 'sudo lsof -i -P -n', 'ss -ln']) expect(play(ID, 'linux', [cmd]).index, cmd).toBe(1);
    expect(play(ID, 'macos', ['sudo lsof -iTCP -sTCP:LISTEN -P -n']).index).toBe(1);
    expect(play(ID, 'windows', ['netstat -ano']).index).toBe(1);
    expect(play(ID, 'windows', [...solution(ID, 'windows').slice(0, 2), 'Get-Process -Id 1377', 'echo redis-server >> constat.md']).index).toBe(3);
  });
  it('guides a list that is not the right one', () => {
    expect(play(ID, 'linux', ['ss -tl'])).toMatchObject({ index: 0, warn: says('chiffres') });
    expect(play(ID, 'linux', ['ss -tn'])).toMatchObject({ index: 0, warn: says('attendent') });
    expect(play(ID, 'macos', ['lsof -i -P -n'])).toMatchObject({ index: 0, warn: says('administrateur') });
  });
  it('explains the ports that are not the answer', () => {
    expect(play(ID, 'linux', ['ss -tln', 'echo 3306 > constat.md'])).toMatchObject({ index: 1, warn: says('127.0.0.1') });
    expect(play(ID, 'linux', ['ss -tln', 'echo 22 443 6379 > constat.md'])).toMatchObject({ index: 1, warn: says('exprès') });
    expect(play(ID, 'linux', ['ss -tln', 'echo 6379 > constat.md', 'ss -tlnp'])).toMatchObject({ index: 2, warn: says('administrateur') });
  });
});

describe('dns-domaines-trompeurs', () => {
  const ID = 'dns-domaines-trompeurs';
  it('accepts every tool that reads the list', () => {
    for (const cmd of ['dig TXT fournil.example', 'dig fournil.example txt +short', 'nslookup -type=txt fournil.example']) expect(play(ID, 'linux', [cmd]).index, cmd).toBe(1);
    expect(play(ID, 'windows', ['nslookup -type=txt fournil.example']).index).toBe(1);
    expect(play(ID, 'windows', ['Resolve-DnsName -Name fournil.example -Type TXT']).index).toBe(1);
  });
  it('explains a wrong question and a wrong address', () => {
    expect(play(ID, 'linux', ['dig +short fournil.example'])).toMatchObject({ index: 0, warn: says('type de fiche') });
    expect(play(ID, 'linux', ['dig +short TXT moulin.example'])).toMatchObject({ index: 0, warn: says('théorie') });
    expect(play(ID, 'linux', [solution(ID, 'linux')[0], 'echo 203.0.113.25 > verdict.txt'])).toMatchObject({ index: 1, warn: says('droit d\'écrire') });
    expect(play(ID, 'linux', [solution(ID, 'linux')[0], 'cp courriel.txt verdict.txt'])).toMatchObject({ index: 1, warn: says('copie') });
  });
  it('does not take the real domain for the fake one', () => {
    expect(play(ID, 'linux', [...solution(ID, 'linux').slice(0, 2), 'echo fournil.example >> verdict.txt'])).toMatchObject({ index: 2, warn: says('vrai domaine') });
  });
});

describe('empreinte-serveur', () => {
  const ID = 'empreinte-serveur';
  it('accepts two copies one after the other, and every type of key', () => {
    expect(play(ID, 'linux', ['ssh-keyscan web.fournil.example > cles.txt', 'ssh-keyscan sauvegarde.fournil.example >> cles.txt', 'ssh-keygen -l -f cles.txt']).index).toBe(2);
  });
  it('guides a single key, a hasty connection and the honest server', () => {
    expect(play(ID, 'linux', ['ssh-keyscan web.fournil.example > cles.txt'])).toMatchObject({ index: 0, warn: says('l\'autre serveur') });
    expect(play(ID, 'linux', ['ssh claire@web.fournil.example'])).toMatchObject({ index: 0, warn: says('Ne vous connectez pas') });
    expect(play(ID, 'linux', [...solution(ID, 'linux').slice(0, 2), 'echo web.fournil.example > alerte.txt'])).toMatchObject({ index: 2, warn: says('honnête') });
  });
  it('does not take the sheet for the fingerprints', () => {
    expect(play(ID, 'linux', [solution(ID, 'linux')[0], 'cat fiche.txt']).index).toBe(1);
  });
});

describe('pare-feu', () => {
  const ID = 'pare-feu';
  it('accepts the names of the services', () => {
    expect(play(ID, 'linux', ['sudo ufw status', 'sudo ufw allow ssh', 'sudo ufw allow https', 'sudo ufw enable', 'sudo ufw status verbose']).index).toBe(4);
    expect(play(ID, 'linux', ['sudo ufw status', 'sudo ufw allow OpenSSH', 'sudo ufw allow 443', 'sudo ufw --force enable']).index).toBe(3);
  });
  it('has no dead end when the switch comes first', () => {
    expect(play(ID, 'linux', ['sudo ufw status', 'sudo ufw enable'])).toMatchObject({ index: 1, warn: says('déjà dehors') });
    expect(play(ID, 'linux', ['sudo ufw status', 'sudo ufw enable', 'sudo ufw allow 22', 'sudo ufw allow 443', 'sudo ufw status']).index).toBe(4);
  });
  it('sees a database still open', () => {
    const ready = ['sudo ufw status', 'sudo ufw allow 22 && sudo ufw allow 443'];
    expect(play(ID, 'linux', [...ready, 'sudo ufw allow 5432/tcp', 'sudo ufw enable'])).toMatchObject({ index: 2, warn: says('laisse encore passer') });
    expect(play(ID, 'linux', [...ready, 'sudo ufw default allow incoming', 'sudo ufw enable'])).toMatchObject({ index: 2, warn: says('réglage par défaut') });
  });
  it('asks for administrator rights', () => {
    expect(play(ID, 'linux', ['ufw status'])).toMatchObject({ index: 0, warn: says('administrateur') });
    const [read, turnOn] = solution(ID, 'macos');
    expect(play(ID, 'macos', [read, turnOn.replace('sudo ', '')])).toMatchObject({ index: 1, warn: says('administrateur') });
  });
  it('checks the Windows rule itself, whatever its name', () => {
    const [read, off] = solution(ID, 'windows');
    expect(play(ID, 'windows', [read, off, 'New-NetFirewallRule -DisplayName "BDD" -Direction Inbound -Protocol TCP -LocalPort 5432 -Action Allow'])).toMatchObject({ index: 2, warn: says('ne bloque pas') });
    expect(play(ID, 'windows', [read, 'Remove-NetFirewallRule -DisplayName "PostgreSQL 5432"', 'New-NetFirewallRule -DisplayName "Fermer la base" -LocalPort 5432 -Protocol TCP -Action Block', 'Get-NetFirewallRule -DisplayName "Fermer*"']).index).toBe(4);
  });
});

describe('mission-reseau', () => {
  const ID = 'mission-reseau';
  it.each(ALL)('%s — the repair can come first, and the report in one go', (env) => {
    const all = solution(ID, env);
    expect(play(ID, env, [all[3], 'echo "3306 stock.librairie.example 198.51.100.9" > audit.md', 'ls', 'ls', 'ls']).index).toBe(4);
  });
  it('explains the wrong suspects', () => {
    const [port, server] = solution(ID, 'linux');
    expect(play(ID, 'linux', ['echo 6379 > audit.md'])).toMatchObject({ index: 0, warn: says('à l\'abri') });
    expect(play(ID, 'linux', [port, 'echo caisse.librairie.example >> audit.md'])).toMatchObject({ index: 1, warn: says('la bonne') });
    expect(play(ID, 'linux', [port, server, 'echo 203.0.113.40 >> audit.md'])).toMatchObject({ index: 2, warn: says('droit d\'écrire') });
    expect(play(ID, 'linux', [port, server, 'echo 198.51.100.9 > audit.md'])).toMatchObject({ index: 2, warn: says('n\'est plus') });
  });
  it('needs SSH and the site to stay open', () => {
    expect(play(ID, 'linux', [...solution(ID, 'linux').slice(0, 3), 'sudo ufw enable'])).toMatchObject({ index: 3, warn: says('coupé') });
  });
});
