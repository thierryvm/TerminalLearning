/**
 * « Sécurité offensive »: the instructions give the result to reach, not the
 * command. What reaches it passes, whatever the command; what only looks like
 * it does not, and the learner is told why.
 */
import { describe, expect, it } from 'vitest';
import { curriculum, type EnvId } from '@/app/data/curriculum';
import { progressExercise } from '@/app/data/exerciseSteps';
import { createInitialState, processCommand } from '@/app/data/terminalEngine';

/** The step reached after the commands, and the last advice. */
function play(id: string, env: EnvId, commands: string[]) {
  const exercise = curriculum.find((m) => m.id === 'securite-offensive')?.lessons.find((l) => l.id === id)?.exercise;
  if (!exercise) throw new Error(id);
  let state = exercise.setup?.apply(createInitialState(env), env) ?? createInitialState(env);
  let index = 0;
  let warn = '';
  for (const command of commands) {
    const { lines, newState } = processCommand(state, command, env);
    const ctx = { command, env, lines, state: newState, prevState: state };
    state = newState;
    index = progressExercise(exercise, index, ctx).index;
    warn = exercise.steps?.[index]?.warn?.(ctx) ?? '';
  }
  return { index, warn };
}

const SITE = '/var/www/site';
const FOUND = ['find /var/www -name "*.bak"', 'grep -ri pass /var/www'];
const FILE = '/etc/ssh/sshd_config.d/10-durcir.conf';
const READ = 'sudo sshd -T | grep permitrootlogin';
const ROOT = `echo "PermitRootLogin no" | sudo tee ${FILE}`;
const WORDS = `echo "PasswordAuthentication no" | sudo tee -a ${FILE}`;

type Case = [lesson: string, env: EnvId, commands: string[], step: number, advice?: string];

describe('sécurité offensive: another honest way passes', () => {
  it.each<Case>([
    ['methode-pentest', 'linux', ['echo "Scope: boulangerie.example" > test.log', 'echo "Compte: user" >> test.log', 'date +%H:%M >> test.log', 'cat test.log'], 4],
    ['reconnaissance', 'linux', ['id', 'grep VERSION /etc/os-release', 'grep -n bash /etc/passwd'], 3],
    ['reconnaissance', 'windows', ['whoami', 'ls C:\\Users', 'tasklist'], 3],
    ['chasse-aux-secrets', 'linux', [...FOUND, `sudo mv ${SITE}/.env.bak /tmp/`, `sudo chmod o-r ${SITE}/config.php`], 4],
    ['elevation-privileges', 'linux', ['cat /etc/crontab', 'ls -l /usr/local/bin/backup.sh', 'sudo chmod go-w /usr/local/bin/backup.sh', 'ls -l /usr/local/bin/backup.sh'], 4],
    ['durcir-une-machine', 'linux', ['sudo sshd -T | grep -i PermitRootLogin', ROOT, WORDS, 'sudo sshd -T'], 4],
  ])('%s [%s] %j', (id, env, commands, step) => {
    expect(play(id, env, commands).index).toBe(step);
  });
});

describe('sécurité offensive: what only looks right does not pass, and says why', () => {
  it.each<Case>([
    ['methode-pentest', 'linux', ['echo "Scope: garage.example" > test.log'], 0, 'boulangerie.example'],
    ['methode-pentest', 'linux', ['echo "Scope: boulangerie.example" > test.log', 'whoami >> test.log', 'date >> test.log', 'head -1 test.log'], 3],
    ['reconnaissance', 'macos', ['id', 'uname -s'], 1, 'sans sa version'],
    ['chasse-aux-secrets', 'linux', [FOUND[0], 'grep -r pass /var/www'], 1, 'Sans `-i`'],
    ['chasse-aux-secrets', 'linux', [FOUND[0], `cat ${SITE}/config.php`], 1, 'un fichier sur deux'],
    ['chasse-aux-secrets', 'windows', ['ls -Force site', 'Select-String -Path site\\config.php -Pattern pass'], 1, 'celui de la configuration'],
    ['chasse-aux-secrets', 'linux', [...FOUND, `sudo mv ${SITE}/.env.bak ${SITE}/env.old`], 2, 'sous un autre nom'],
    ['chasse-aux-secrets', 'linux', [...FOUND, `sudo rm ${SITE}/.env.bak`, `sudo chmod 642 ${SITE}/config.php`], 3, 'dernier chiffre'],
    ['chasse-aux-secrets', 'macos', [...FOUND, `sudo rm ${SITE}/.env.bak`, `sudo chmod -R 640 ${SITE}`], 3, 'ne peut plus y entrer'],
    ['encoder-hacher-chiffrer', 'linux', ['cat audit/config.bak', 'echo DB_PASS=U29sZWlsMjAyNg== | base64 -d'], 1, 'sans `DB_PASS=`'],
    ['encoder-hacher-chiffrer', 'linux', ['cat audit/config.bak', 'echo U29sZWlsMjAyNg== | base64 -d', 'cat audit/agent.sh.sha256', 'echo audit/agent.sh | sha256sum'], 3, 'texte que vous avez tapé'],
    ['web-ligne-de-commande', 'linux', ['curl -I http://boulangerie.example', 'curl -I http://boulangerie.example/robots.txt'], 1, 'sans `-I`'],
    ['web-ligne-de-commande', 'linux', ['curl -I http://boulangerie.example', 'curl http://boulangerie.example/robots.txt', 'ping boulangerie.example/backup/site.sql'], 2],
    ['durcir-une-machine', 'linux', ['cat /etc/ssh/sshd_config'], 0, 'Demandez-le à SSH'],
    ['durcir-une-machine', 'linux', ['sudo sshd -T | grep PermitRootLogin'], 0, 'minuscules'],
    ['durcir-une-machine', 'linux', [READ, 'echo "PermitRootLogin no" | sudo tee /etc/ssh/sshd_config'], 1, 'Include'],
    ['durcir-une-machine', 'linux', [READ, 'echo "PermitRootLogin no" | sudo tee /etc/ssh/sshd_config.d/10-durcir'], 1, 'le nom du fichier'],
    ['durcir-une-machine', 'linux', [READ, ROOT, WORDS, READ], 3, 'les deux lignes'],
    ['durcir-une-machine', 'windows', ['Get-NetFirewallProfile -Name Public', 'Set-NetFirewallProfile -Name Public -Enabled True', 'Set-NetFirewallProfile -Name Private -LogBlocked True'], 2, 'ne note toujours rien'],
    ['rapport-pentest', 'linux', ['cat notes.txt', 'grep -v admin notes.txt'], 1, 'destination'],
    ['rapport-pentest', 'linux', ['cat notes.txt', 'grep -v Soleil2026 notes.txt > rapport.md', 'echo "Retest: 1/3" >> rapport.md'], 2, '3/3'],
    ['rapport-pentest', 'linux', ['cat notes.txt', 'grep -v Soleil2026 notes.txt > rapport.md', 'echo "Retest: 3/3" >> rapport.md', 'sha256sum rapport.md', 'echo "" > notes.txt'], 4, 'supprimez-le'],
    ['rapport-pentest', 'linux', ['cat notes.txt', 'grep -v Soleil2026 notes.txt > rapport.md', 'echo "Retest: 3/3" >> rapport.md', 'sha256sum rapport.md', 'rm rapport.md'], 4, 'refaites-le'],
  ])('%s [%s] %j', (id, env, commands, step, advice = '') => {
    const { index, warn } = play(id, env, commands);
    expect(index).toBe(step);
    expect(warn).toContain(advice);
  });
});
