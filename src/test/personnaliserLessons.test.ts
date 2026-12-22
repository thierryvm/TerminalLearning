/**
 * Exercises of « raccourcis » and « invite », replayed like a learner would: other
 * right ways, wrong answers, steps in the wrong order, on the three systems.
 */
import { describe, expect, it } from 'vitest';
import { curriculum, type EnvId, type Exercise } from '@/app/data/curriculum';
import { progressExercise } from '@/app/data/exerciseSteps';
import { LESSON_SOLUTIONS } from '@/app/data/lessonSolutions';
import { createInitialState, processCommand, type TerminalState } from '@/app/data/terminalEngine';

const exerciseOf = (id: string): Exercise => {
  const found = curriculum.find((m) => m.id === 'variables')?.lessons.find((l) => l.id === id)?.exercise;
  if (!found) throw new Error(id);
  return found;
};
const startOf = (id: string, env: EnvId): TerminalState => exerciseOf(id).setup?.apply(createInitialState(), env) ?? createInitialState();


/** Plays an exercise: the step reached after the commands, and the last advice. */
function play(id: string, env: EnvId, cmds: string[]) {
  const exercise = exerciseOf(id);
  let state = startOf(id, env);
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
  const s = LESSON_SOLUTIONS[`variables/${id}`] as Partial<Record<EnvId | 'all', string[]>>;
  return s[env] ?? s.all ?? [];
};
const ALL: EnvId[] = ['linux', 'macos', 'windows'];

describe('raccourcis', () => {
  const ID = 'raccourcis';
  it('its solution reaches the end on every system', () => {
    for (const env of ALL) expect(play(ID, env, solution(ID, env)).index, env).toBe(4);
  });
  it('accepts other right ways', () => {
    expect(play(ID, 'linux', ['cd projets', 'cp ~/.bashrc ~/.bashrc.bak', `echo 'alias pro="cd ~/projets"' >> ~/.bashrc`, '. ~/.bashrc', 'cd /', 'pro']).index).toBe(4);
    expect(play(ID, 'macos', ['cp .zshrc .zshrc.bak', `echo "alias pro='cd /Users/user/projets'" >> .zshrc`, 'source .zshrc', 'pro']).index).toBe(4);
    expect(play(ID, 'windows', ['cp $PROFILE profil.bak', "'function pro { cd ~\\projets }' >> $PROFILE", '. $PROFILE', 'pro']).index).toBe(4);
  });
  it('says so when the file was overwritten, and the copy brings it back', () => {
    const lost = play(ID, 'linux', ['cp ~/.bashrc ~/.bashrc.bak', `echo "alias pro='cd ~/projets'" > ~/.bashrc`]);
    expect(lost.index).toBe(1);
    expect(lost.warn).toContain('remplacé');
    expect(play(ID, 'linux', ['cp ~/.bashrc ~/.bashrc.bak', `echo "alias pro='cd ~/projets'" > ~/.bashrc`, 'cp ~/.bashrc.bak ~/.bashrc', `echo "alias pro='cd ~/projets'" >> ~/.bashrc`, 'source ~/.bashrc', 'pro']).index).toBe(4);
  });
  it('explains a shortcut that is not kept, or works from home only', () => {
    expect(play(ID, 'linux', ['cp ~/.bashrc ~/.bashrc.bak', "alias pro='cd ~/projets'"]).warn).toContain('fermeture du terminal');
    expect(play(ID, 'linux', ['cp ~/.bashrc ~/.bashrc.bak', `echo "alias pro='cd projets'" >> ~/.bashrc`]).warn).toContain('dossier personnel');
    expect(play(ID, 'linux', ['cp ~/.bashrc ~/.bashrc.bak', "echo alias pro='cd ~/projets' >> ~/.bashrc"]).warn).toContain('guillemets');
    expect(play(ID, 'windows', ['cp $PROFILE profil.bak', "Add-Content $PROFILE 'Set-Alias pro projets'"]).warn).toContain('fonction');
  });
  it('is not fooled by a plain cd', () => {
    const { index, warn } = play(ID, 'linux', [...solution(ID, 'linux').slice(0, 3), 'cd ~/projets']);
    expect(index).toBe(3);
    expect(warn).toContain('sans votre raccourci');
  });
});

describe('invite', () => {
  const ID = 'invite';
  it('its solution reaches the end on every system', () => {
    for (const env of ALL) expect(play(ID, env, solution(ID, env)).index, env).toBe(4);
  });
  it('accepts any colour, and other codes for the same prompt', () => {
    expect(play(ID, 'linux', ["export PS1='\\W > '", "PS1='\\[\\033[1;35m\\]\\W\\[\\033[00m\\] > '"]).index).toBe(2);
    expect(play(ID, 'macos', ["PS1='%1~ > '", "PS1='%F{blue}%1~%f > '"]).index).toBe(2);
    expect(play(ID, 'windows', ['function prompt { "$(Split-Path $PWD -Leaf) > " }', 'function prompt { "$($PSStyle.Foreground.Blue)$(Split-Path $PWD -Leaf)$($PSStyle.Reset) > " }']).index).toBe(2);
  });
  it('explains the whole path, the missing colour, the leak and the hidden codes', () => {
    expect(play(ID, 'linux', ["PS1='\\w > '"]).warn).toContain('chemin entier');
    expect(play(ID, 'linux', ["PS1='\\W > '", "PS1='\\W > '"]).warn).toContain('couleur');
    expect(play(ID, 'linux', ["PS1='\\W > '", "PS1='\\[\\e[32m\\]\\W > '"]).warn).toContain('déborde');
    expect(play(ID, 'linux', ["PS1='\\W > '", "PS1='\\e[32m\\W\\e[0m > '"]).warn).toContain('texte visible');
  });
  it('sees a prompt frozen by PowerShell, and one that lost its quotes', () => {
    const done = solution(ID, 'windows').slice(0, 2);
    expect(play(ID, 'windows', [...done, 'Add-Content $PROFILE "function prompt { \'$(Split-Path -Leaf $PWD) > \' }"']).warn).toContain('figé');
    expect(play(ID, 'macos', [...solution(ID, 'macos').slice(0, 2), "echo PROMPT='%F{green}%1~%f > ' >> ~/.zshrc"]).warn).toContain('guillemets');
  });
  it('a name typed by hand is not the folder', () => {
    expect(play(ID, 'linux', ["PS1='~ > '"]).index).toBe(0);
  });
});
