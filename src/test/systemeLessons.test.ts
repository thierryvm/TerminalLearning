/**
 * Exercises of « Administrer un système », replayed like a learner would: other
 * right ways, wrong answers, steps in the wrong order, on the three systems.
 */
import { describe, expect, it } from 'vitest';
import { curriculum, type EnvId, type Exercise } from '@/app/data/curriculum';
import { progressExercise } from '@/app/data/exerciseSteps';
import { LESSON_SOLUTIONS } from '@/app/data/lessonSolutions';
import { createInitialState, processCommand } from '@/app/data/terminalEngine';

const exerciseOf = (id: string): Exercise => {
  const found = curriculum.find((m) => m.id === 'administrer')?.lessons.find((l) => l.id === id)?.exercise;
  if (!found) throw new Error(id);
  return found;
};

/** Plays an exercise: the step reached after the commands and the last advice. */
function play(id: string, env: EnvId, cmds: string[]) {
  const exercise = exerciseOf(id);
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
const ENVS: EnvId[] = ['linux', 'macos', 'windows'];
const solution = (id: string, env: EnvId): string[] => LESSON_SOLUTIONS[`administrer/${id}`][env] ?? LESSON_SOLUTIONS[`administrer/${id}`].all!;

describe.each(['paquets', 'comptes', 'groupes', 'editeur-nano', 'editeur-vim', 'mission-systeme'])('%s', (id) => {
  it.each(ENVS)('is solved by its solution, which never warns once done [%s]', (env) => {
    expect(play(id, env, solution(id, env)).index).toBe(exerciseOf(id).steps!.length);
  });
});

describe('paquets', () => {
  const ID = 'paquets';
  it('accepts other ways, and one line for everything', () => {
    expect(play(ID, 'linux', ['sudo apt update && sudo apt install -y tree && sudo apt full-upgrade -y']).index).toBeGreaterThan(0);
    expect(play(ID, 'linux', ['sudo apt-get update', 'sudo apt-get install -y tree', 'sudo apt-get upgrade -y']).index).toBe(3);
    expect(play(ID, 'macos', ['brew update', 'brew install tree cowsay', 'brew upgrade git', 'brew upgrade curl']).index).toBe(3);
    expect(play(ID, 'windows', ['winget search 7-zip', 'winget install --id 7zip.7zip -e', 'winget upgrade', 'winget upgrade Git.Git', 'winget upgrade Mozilla.Firefox']).index).toBe(3);
  });
  it('explains the missing sudo, the sudo too many, and update taken for upgrade', () => {
    expect(play(ID, 'linux', ['apt update']).warn).toContain('`sudo`');
    expect(play(ID, 'macos', ['sudo brew update']).warn).toContain('sans');
    expect(play(ID, 'linux', ['sudo apt update', 'sudo apt install tree', 'sudo apt update'])).toMatchObject({ index: 2, warn: expect.stringContaining('un autre mot') });
  });
});

describe('comptes', () => {
  const ID = 'comptes';
  it('wants the record asked for, not the output of the creation', () => {
    for (const env of ENVS) expect(play(ID, env, [solution(ID, env)[0]]).index, env).toBe(1);
  });
  it('accepts other tools', () => {
    for (const proof of ['id ibernard', 'grep ibernard /etc/passwd', 'cat /etc/passwd', 'groups ibernard']) expect(play(ID, 'linux', ['sudo useradd -m ibernard', proof]).index, proof).toBe(2);
    expect(play(ID, 'linux', ['sudo adduser ibernard', 'id ibernard', 'sudo usermod -L mdupont']).index).toBe(3);
    expect(play(ID, 'windows', ['New-LocalUser -Name ibernard -NoPassword', 'Get-LocalUser', 'Disable-LocalUser -Name mdupont']).index).toBe(3);
    expect(play(ID, 'macos', ['sudo sysadminctl -addUser ibernard -password -', 'dscl . -list /Users', 'sudo sysadminctl -deleteUser mdupont -keepHome']).index).toBe(3);
  });
  it('stops whoever deletes the work, or makes her an administrator', () => {
    expect(play(ID, 'linux', ['sudo adduser ibernard', 'id ibernard', 'sudo deluser mdupont']).warn).toContain('Réinitialiser');
    expect(play(ID, 'linux', ['sudo adduser ibernard', 'id ibernard', 'sudo userdel -r mdupont']).warn).toContain('budget 2027');
    expect(play(ID, 'macos', ['sudo sysadminctl -addUser ibernard -password -', 'id ibernard', 'sudo sysadminctl -deleteUser mdupont']).warn).toContain('budget 2027');
    expect(play(ID, 'macos', ['sudo sysadminctl -addUser ibernard -password - -admin'])).toMatchObject({ index: 0, warn: expect.stringContaining('administratrice') });
    expect(play(ID, 'linux', ['adduser ibernard']).warn).toContain('`sudo`');
    expect(play(ID, 'linux', ['sudo useradd ibernard'])).toMatchObject({ index: 0, warn: expect.stringContaining('dossier personnel') });
  });
});

describe('groupes', () => {
  const ID = 'groupes';
  it('sees the group lost for want of -a, and lets it be put back', () => {
    const lost = play(ID, 'linux', ['sudo groupadd compta', 'sudo usermod -G compta ibernard']);
    expect(lost).toMatchObject({ index: 1, warn: expect.stringContaining('accueil') });
    expect(play(ID, 'linux', ['sudo groupadd compta', 'sudo usermod -G compta ibernard', 'sudo usermod -aG accueil ibernard']).index).toBe(2);
  });
  it('accepts chgrp, the SGID bit and letters', () => {
    const start = ['sudo addgroup compta', 'sudo gpasswd -a ibernard compta', 'sudo chgrp compta /srv/compta'];
    for (const mode of ['sudo chmod 2770 /srv/compta', 'sudo chmod u=rwx,g=rwx,o= /srv/compta', 'sudo chmod g+w,o-rx /srv/compta']) {
      expect(play(ID, 'linux', [...start, mode, 'sudo -u ibernard touch /srv/compta/x']).index, mode).toBe(5);
    }
    expect(play(ID, 'linux', [...start, 'sudo chmod 777 /srv/compta']).index).toBe(3);
  });
  it('does not take the proof of another account', () => {
    expect(play(ID, 'linux', [...solution(ID, 'linux').slice(0, 4), 'sudo touch /srv/compta/essai.txt'])).toMatchObject({ index: 4, warn: expect.stringContaining('sous son compte') });
  });
  it('knows reading from changing on Windows', () => {
    const start = ['New-LocalGroup compta', 'Add-LocalGroupMember -Group compta -Member ibernard'];
    expect(play(ID, 'windows', [...start, 'icacls C:\\Compta /grant "compta:(OI)(CI)RX"'])).toMatchObject({ index: 2, warn: expect.stringContaining('modifier') });
    expect(play(ID, 'windows', [...start, 'icacls C:\\Compta /inheritance:r /grant "compta:(OI)(CI)F" "Administrators:(OI)(CI)F"', 'glgm compta', 'Get-Acl C:\\Compta']).index).toBe(5);
  });
});

describe('the editors', () => {
  it('nano: three changes in one session finish the exercise', () => {
    expect(play('editeur-nano', 'linux', ['nano borne.conf ⌨<Down*2><End><BS*5>08:30<Down*2><^K>affichage = grand<^X>y<CR>']).index).toBe(3);
    expect(play('editeur-vim', 'linux', ['vim annonce.txt ⌨dd:%s/2025/2026/g<CR>GoCafé offert<Esc>ZZ']).index).toBe(3);
    expect(play('editeur-nano', 'linux', ['vim borne.conf ⌨:%s/09:00/08:30/<CR>:wq<CR>', 'nano borne.conf ⌨<Down*4><^K><^X>y<CR>', 'nano borne.conf ⌨<Down*4>affichage = grand<^X>y<CR>']).index).toBe(3);
  });
  it('says that nothing was saved, or that another line moved', () => {
    expect(play('editeur-nano', 'linux', ['nano borne.conf ⌨<Down*2><End><BS*5>08:30<^X>n']).warn).toContain('enregistré');
    expect(play('editeur-nano', 'linux', ['nano borne.conf ⌨<Down*3><End><BS*5>08:30<^O><CR><^X>']).warn).toContain('fermeture = 17:00');
    expect(play('editeur-vim', 'linux', ['vim annonce.txt ⌨dd:q!<CR>']).warn).toContain('enregistré');
    // A beginner copies the full stop that ends the instruction: the advice names it.
    expect(play('editeur-nano', 'linux', ['nano borne.conf ⌨<Down*2><End><BS*5>08:30<Down*2><^K>affichage = grand.<^X>y<CR>']).warn).toContain('point en trop');
    expect(play('editeur-vim', 'linux', ['vim annonce.txt ⌨dd:%s/2025/2026/g<CR>GoCafé offert.<Esc>ZZ']).warn).toContain('point en trop');
  });
  it('sends a sed user into the editor without undoing the work', () => {
    const sed = "sed -i 's/09:00/08:30/' borne.conf";
    expect(play('editeur-nano', 'linux', [sed])).toMatchObject({ index: 0, warn: expect.stringContaining('éditeur') });
    expect(play('editeur-nano', 'linux', [sed, 'nano borne.conf ⌨<^X>']).index).toBe(1);
  });
});

describe('mission-systeme', () => {
  const ID = 'mission-systeme';
  it('accepts another order', () => {
    for (const env of ENVS) expect(play(ID, env, [...solution(ID, env)].reverse().slice(0, 2).concat(solution(ID, env).slice(0, 3))).index, env).toBe(5);
  });
  it('protects Marc, Claire and the file', () => {
    expect(play(ID, 'linux', ['sudo deluser mdupont']).warn).toContain('change de service');
    expect(play(ID, 'linux', ['sudo delgroup compta']).warn).toContain('Claire');
    expect(play(ID, 'linux', ['echo "responsable = ibernard" > partage.conf']).warn).toContain('dossier = compta');
    expect(play(ID, 'linux', ['sudo adduser ibernard', 'sudo usermod -aG compta,sudo ibernard']).warn).toContain('administratrice');
  });
});
