/**
 * What a reviewer typed in « Administrer un système » and its exam, and that the
 * terminal got wrong. nginx 1.24, bash 5.2, GNU grep and the account tools were
 * asked the same on Ubuntu 24.04 on 23 December 2026.
 */
import { describe, expect, it } from 'vitest';
import { curriculum, type EnvId, type Exercise } from '@/app/data/curriculum';
import { configError } from '@/app/data/commands/nginxConfig';
import { progressExercise } from '@/app/data/exerciseSteps';
import { createInitialState, processCommand } from '@/app/data/terminalEngine';
import type { TerminalState } from '@/app/data/commands/types';

function run(cmds: string[], env: EnvId = 'linux', start?: TerminalState) {
  let state = start ?? createInitialState(env);
  let lines: string[] = [];
  for (const c of cmds) { const r = processCommand(state, c, env); state = r.newState; lines = r.lines.map((l) => l.text); }
  return { state, lines, status: state.lastStatus ?? 0 };
}
function lesson(id: string, env: EnvId, cmds: string[]) {
  const exercise = curriculum.find((m) => m.id === 'administrer')!.lessons.find((l) => l.id === id)!.exercise as Exercise;
  let state = exercise.setup!.apply(createInitialState(env), env);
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

describe('nginx reads its settings', () => {
  const refused = (text: string) => configError(text, () => true)?.message.replace(/ in \/etc\/nginx\/nginx\.conf:/, ' @');
  it.each([
    ['events {}\nhttp {\n keepalive_timeout 65\n client_max_body_size 1m;\n}', 'invalid number of arguments in "keepalive_timeout" directive @4'],
    ['worker_processes auto\npid /run/x.pid;\nevents {}', 'invalid number of arguments in "worker_processes" directive @2'],
    ['events {}\nhttp {\n client_max_body_size 20mo;\n}', '"client_max_body_size" directive invalid value @3'],
    ['events {}\nhttp {\n client_max_body_size 20M;\n client_max_body_size 1m;\n}', '"client_max_body_size" directive is duplicate @4'],
    ['client_max_body_size 1m;\nevents {}', '"client_max_body_size" directive is not allowed here @1'],
    ['events {}\nhttp {\n keepalive_timeout abc;\n}', '"keepalive_timeout" directive invalid value @3'],
    ['worker_processes deux;\nevents {}', '"worker_processes" directive invalid value @1'],
    ['events { worker_connections abc; }', 'invalid number "abc" @1'],
    ['events {}\nevents {}', '"events" directive is duplicate @2'],
    ['events {}\nhttp { lisen\n 80; }', 'unknown directive "lisen" @3'],
    ['events {}\nhttp { sendfile oui; }', 'invalid value "oui" in "sendfile" directive, it must be "on" or "off" @2'],
    ['events {}\nhttp { gzip on; events {} }', '"events" directive is not allowed here @2'],
    ['events {}\nhttp { worker_processes 1; }', '"worker_processes" directive is not allowed here @2'],
    ['events {}\nhttp { client_max_body_size 1.5m; }', '"client_max_body_size" directive invalid value @2'],
  ])('refuses %j', (text, message) => expect(refused(text)).toBe(message));
  it('accepts what nginx accepts', () => {
    expect(refused('events {}\nhttp { client_max_body_size 1g; keepalive_timeout 65s 5; server { listen 80; client_max_body_size 2m; index a; index b; } server { listen 81; } }')).toBeUndefined();
  });
});

describe('the web server of the machine', () => {
  const installed = ['sudo apt update', 'sudo apt install -y nginx'];
  it('answers, listens and shows among the processes while it runs', () => {
    const { state } = run(installed);
    expect(run(['curl -s localhost'], 'linux', state).lines.join('\n')).toContain('Welcome to nginx!');
    expect(run(['pgrep nginx'], 'linux', state).lines).toHaveLength(1);
    expect(run(['sudo ss -tlnp'], 'linux', state).lines.join('\n')).toContain('0.0.0.0:80');
  });
  it('is gone once stopped, or killed', () => {
    for (const end of ['sudo systemctl stop nginx', 'sudo pkill nginx']) {
      const { state } = run([...installed, end]);
      expect(run(['curl localhost'], 'linux', state)).toMatchObject({ status: 7, lines: ["curl: (7) Failed to connect to localhost port 80 after 0 ms: Couldn't connect to server"] });
      expect(run(['pgrep nginx'], 'linux', state).status).toBe(1);
      expect(run(['systemctl is-active nginx'], 'linux', state).lines).toEqual(['inactive']);
    }
  });
});

describe('accounts', () => {
  it('takes one group away with -rG and leaves the others', () => {
    expect(run(['sudo groupadd compta', 'sudo usermod -aG compta user', 'sudo usermod -rG compta user', 'id']).lines).toEqual(['uid=1000(user) gid=1000(user) groups=1000(user),27(sudo)']);
  });
  it('gives the main group asked for', () => {
    expect(run(['sudo groupadd compta', 'sudo useradd -m -g compta lea', 'id lea']).lines[0]).toMatch(/gid=1001\(compta\) groups=1001\(compta\)$/);
    expect(run(['sudo groupadd compta', 'sudo adduser --ingroup compta lea', 'id lea']).lines[0]).toMatch(/gid=1001\(compta\) groups=1001\(compta\),100\(users\)$/);
  });
  it('locks and expires in one go', () => {
    expect(run(['sudo useradd lea', 'sudo usermod -L -e 1 lea']).state.passwords?.lea).toMatchObject({ locked: true, expired: true });
    expect(run(['sudo useradd lea', 'sudo usermod -e hier lea'])).toMatchObject({ status: 3, lines: ["usermod: invalid date 'hier'"] });
  });
});

describe('the shell', () => {
  it('keeps an empty line added at the end', () => {
    expect(run(['echo a > t; echo "" >> t; echo b >> t; cat t']).lines).toEqual(['a', '', 'b']);
    expect(run(['echo a > t; echo -n "" >> t; echo b >> t; cat t']).lines).toEqual(['a', 'b']);
  });
  it('runs the text given to bash -c, as root under sudo', () => {
    expect(run(["bash -c 'cd /; pwd; echo $0 $1; exit 4' un deux"])).toMatchObject({ status: 4, lines: ['/', 'un deux'] });
    expect(run(['sudo mkdir -p /etc', 'sudo bash -c "echo salut > /etc/essai"', 'cat /etc/essai']).lines).toEqual(['salut']);
    expect(run(['sudo mkdir -p /etc', 'bash -c "echo salut > /etc/essai"']).lines.join()).toContain('Permission denied');
    expect(run(['sudo sh -c "apt install -y tree"', 'tree -L 1 --noreport Documents']).status).toBe(0);
  });
  it('stops bash -c inside bash -c inside itself', () => {
    expect(run(["echo 'bash -c \"bash s\"' > s; bash s"]).lines.join('\n')).toMatch(/imbriqués/);
  });
  it('reads a file with $(<f), and patterns with grep -f', () => {
    expect(run(['printf "a\\nb\\nc\\n" > t', 'echo $(<t)']).lines).toEqual(['a b c']);
    expect(run(['printf "a\\nb\\nc\\n" > t; printf "b\\n" > m', 'grep -vxFf m t']).lines).toEqual(['a', 'c']);
    expect(run(['touch vide; echo a > t', 'grep -f vide t'])).toMatchObject({ status: 1, lines: [] });
    expect(run(["echo 'le mot motus' | sed 's/\\bmot\\b/x/'"]).lines).toEqual(['le x motus']);
  });
  it('does not touch the file of someone else', () => {
    expect(run(['sudo touch /tmp/zz', 'touch /tmp/zz'])).toMatchObject({ status: 1, lines: ["touch: cannot touch '/tmp/zz': Permission denied"] });
  });
});

describe('lessons', () => {
  it('macOS: updating the list counts, even once everything is up to date', () => {
    expect(lesson('paquets', 'macos', ['brew upgrade', 'brew update']).index).toBeGreaterThan(0);
  });
  it('a setting written twice is named', () => {
    expect(lesson('mission-systeme', 'linux', ['echo "responsable = ibernard" >> partage.conf']).warn).toContain('`responsable` est écrit deux fois');
  });
  it('a test file made by root first is explained', () => {
    const { index, warn } = lesson('groupes', 'linux', ['sudo addgroup compta', 'sudo usermod -aG compta ibernard', 'sudo chown root:compta /srv/compta', 'sudo chmod 770 /srv/compta', 'sudo touch /srv/compta/essai.txt', 'sudo -u ibernard touch /srv/compta/essai.txt']);
    expect(index).toBe(4);
    expect(warn).toContain('Supprimez-le');
  });
});
