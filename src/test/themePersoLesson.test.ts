/**
 * Exercise of « theme-perso », replayed like a learner would: other colours,
 * other right ways, wrong answers, steps in the wrong order, on the three
 * systems. The drawings are compared with the real tools in ownThemes.test.ts.
 */
import { describe, expect, it } from 'vitest';
import { curriculum, type EnvId, type Exercise } from '@/app/data/curriculum';
import { progressExercise } from '@/app/data/exerciseSteps';
import { LESSON_SOLUTIONS } from '@/app/data/lessonSolutions';
import { createInitialState, processCommand, type TerminalState } from '@/app/data/terminalEngine';
import { promptIn } from '@/app/data/shellProbe';

const lesson = curriculum.find((m) => m.id === 'personnaliser')?.lessons.find((l) => l.id === 'theme-perso');
const exercise = lesson?.exercise as Exercise;
const ALL: EnvId[] = ['linux', 'macos', 'windows'];
const PROJECT = ['home', 'user', 'projets'];

function play(env: EnvId, cmds: string[]) {
  let state: TerminalState = exercise.setup?.apply(createInitialState(env), env) ?? createInitialState(env);
  let index = 0;
  let warn: string | undefined;
  let out: string[] = [];
  for (const command of cmds) {
    const { lines, newState } = processCommand(state, command, env);
    const ctx = { command, env, lines, state: newState, prevState: state };
    state = newState;
    out = lines.map((l) => l.text);
    const progress = progressExercise(exercise, index, ctx);
    index = progress.index;
    warn = progress.messages.find((m) => m.text.startsWith('⚠'))?.text;
  }
  const pieces = promptIn(state, PROJECT, env) ?? [];
  return { index, warn, out: out.join('\n'), pieces, prompt: pieces.map((p) => p.text).join('') };
}
const solution = (env: EnvId): string[] => (LESSON_SOLUTIONS['personnaliser/theme-perso'] as Record<EnvId, string[]>)[env];

const THEME = '~/.oh-my-zsh/custom/themes/moi.zsh-theme';
const [L1, L2, L3, L4] = solution('linux');
const [M1, M2, M3, M4] = solution('macos');
const [W1, W2, W3, W4] = solution('windows');
const recolour = (from: string, to: string) => `(Get-Content ~/moi.omp.json) -replace '${from}', '${to}' | Set-Content ~/moi.omp.json`;

describe('the solution', () => {
  it.each(ALL)('reaches the end on %s, one step per command, without advice on the way', (env) => {
    solution(env).forEach((_, i) => {
      const so = play(env, solution(env).slice(0, i + 1));
      expect(so.index).toBe(i + 1);
      expect(so.warn).toBeUndefined();
    });
    expect(play(env, solution(env)).prompt).toContain('main');
  });
  it('is shown in the terminal with the learner’s colours', () => {
    for (const env of ALL) {
      const seen = JSON.stringify(play(env, solution(env)).pieces);
      expect(seen, env).toContain('rgb(51, 65, 85)');
      expect(seen, env).toContain('rgb(125, 211, 252)');
    }
  });
  it('starts from the ready-made theme of the system', () => {
    expect(play('linux', ['pwd']).prompt).toContain(' main \n❯');
    expect(play('macos', ['pwd']).prompt).toContain('git:(main)');
    expect(play('windows', ['pwd']).pieces.some((p) => p.bg === 'rgb(255, 71, 156)')).toBe(true);
  });
});

describe('other right ways', () => {
  it.each<[EnvId, string, string[], number]>([
    ['linux', 'only the line break turned off', ['starship config line_break.disabled true'], 1],
    ['linux', 'colours by name and by number', [L1, "starship config directory.style 'bg:blue fg:black'", "starship config git_branch.style 'fg:244'", "starship config character.success_symbol '[>](bright-blue)'", 'cd projets'], 5],
    ['linux', 'a palette', [L1, 'starship config palette moi', "starship config palettes.moi.fond '#1e3a5f'", "starship config palettes.moi.texte '#dbeafe'", "starship config directory.style 'bg:fond fg:texte'", 'starship config git_branch.style texte'], 3],
    ['linux', 'the file written by hand', [`echo 'format = "$directory$git_branch$character"' > ~/.config/starship.toml`, `printf '[directory]\\nstyle = "bg:#3f3f46 fg:#e4e4e7"\\n[git_branch]\\nstyle = "#94a3b8"\\n' >> ~/.config/starship.toml`, 'pwd'], 3],
    ['macos', 'single quotes, tried then kept', [`echo 'PROMPT="%K{238}%F{252} %~ %f%k "' > ${THEME}`, 'omz theme use moi', 'omz theme set moi'], 2],
    ['macos', 'the branch in single quotes', [M1, M2, `echo 'PROMPT+="\\$(git_prompt_info)> "' >> ${THEME}`, 'omz reload'], 3],
    ['macos', 'everything at once', [`echo "PROMPT='%K{#334155}%F{#e2e8f0} %1~ %f%k %F{#7dd3fc}\\$(git_prompt_info)%f> '" > ${THEME}`, 'omz theme set moi', 'pwd', 'pwd', 'cd projets'], 5],
    ['windows', 'the full path, two lines', [W1, `Add-Content $PROFILE "oh-my-posh init pwsh --config 'C:\\Users\\user\\moi.omp.json' | Invoke-Expression"`, '. $PROFILE'], 2],
    ['windows', 'the current theme exported', ['oh-my-posh config export --output ~/moi.omp.json', W2, recolour('#FF479C', '#1e3a5f'), '. $PROFILE'], 3],
    ['windows', 'one colour after the other', [W1, W2, W3, recolour('#c386f1', '#3f3f46'), recolour('#fffb38', '#94a3b8'), '. $PROFILE', 'cd projets'], 5],
  ])('%s: %s', (env, _, cmds, index) => expect(play(env, cmds).index).toBe(index));
});

describe('wrong answers get an explanation', () => {
  it.each<[EnvId, string, string[], number, string]>([
    ['linux', 'double quotes: bash empties the format', ['starship config format "$directory$git_branch$character"'], 0, 'trois morceaux|Il manque un morceau'],
    ['linux', 'a piece missing', ["starship config format '$directory$character'"], 0, 'Il manque un morceau'],
    ['linux', 'only a text colour on the folder', [L1, "starship config directory.style '#7dd3fc'"], 1, 'pas encore de fond'],
    ['linux', 'grey on grey', [L1, "starship config directory.style 'bg:#334155 fg:#475569'"], 1, 'se lit mal'],
    ['linux', 'a code without its sign', [L1, L2, "starship config git_branch.style '7dd3fc'"], 2, 'n\'existe pas'],
    ['linux', 'a branch too dark', [L1, L2, "starship config git_branch.style '#1e293b'"], 2, 'plus claire'],
    ['linux', 'a sign without its brackets', [L1, L2, L3, "starship config character.success_symbol '>'"], 3, 'entre crochets'],
    ['linux', 'a sign that disappears', [L1, L2, L3, "starship config character.success_symbol '[>]'"], 3, 'disparu'],
    ['linux', 'the sign turned off', [L1, L2, L3, 'starship config character.disabled true'], 3, 'disparu'],
    ['linux', 'the sign after an error only', [L1, L2, L3, "starship config character.error_symbol '[x](#94a3b8)'", 'cat rien'], 3, ''],
    ['linux', 'a sign written in the format', ["starship config format '$directory$git_branch> '", L2, L3, L4], 3, 'module `\\$character`'],
    ['linux', 'the word main instead of the branch', ["starship config format '$directory main $character'"], 0, 'Il manque un morceau'],
    ['macos', 'a branch frozen from inside the repository', [M1, M2, 'cd projets', `echo "PROMPT+='%F{#7dd3fc}$(git_prompt_info)%f> '" >> ${THEME}`, 'omz reload'], 2, 'trop tôt'],
    ['macos', 'another name', [`echo "PROMPT='%K{#334155} %1~ %k '" > ~/.oh-my-zsh/custom/themes/gris.zsh-theme`], 0, 'moi.zsh-theme'],
    ['macos', 'no background', [`echo "PROMPT='%F{#e2e8f0}%1~%f '" > ${THEME}`], 0, 'sans fond'],
    ['macos', 'no folder', [`echo "PROMPT='%K{#334155}%n%k '" > ${THEME}`], 0, 'ne montre pas le dossier'],
    ['macos', 'grey on grey', [`echo "PROMPT='%K{#334155}%F{#475569} %1~ %f%k '" > ${THEME}`], 0, 'se lit mal'],
    ['macos', 'the inner quotes lost', [`echo PROMPT='%K{#334155}%F{#e2e8f0} %1~ %f%k ' > ${THEME}`], 0, 'se sont perdus'],
    ['macos', 'only tried', [M1, 'omz theme use moi'], 1, 'session'],
    ['macos', 'not read again', [M1, M2, M3.replace(' && omz reload', '')], 2, 'relire'],
    ['macos', 'the branch worked out too early', [M1, M2, `echo "PROMPT+='$(git_prompt_info)❯ '" >> ${THEME}`], 2, 'trop tôt'],
    ['macos', 'the file replaced', [M1, M2, M3.replace('>>', '>')], 2, 'remplacé'],
    ['macos', 'a prefix without colour', [M1, M2, M3, `echo "ZSH_THEME_GIT_PROMPT_PREFIX='('" >> ${THEME}`, 'omz reload'], 3, 'pas encore de couleur'],
    ['windows', 'on the screen only', ['oh-my-posh config export --config jandedobbeleer'], 0, 'moi.omp.json'],
    ['windows', 'another theme', ['oh-my-posh config export --config pure --output ~/moi.omp.json'], 0, 'jandedobbeleer'],
    ['windows', 'for this session only', [W1, 'oh-my-posh init pwsh --config ~/moi.omp.json | Invoke-Expression'], 1, 'fermeture du terminal'],
    ['windows', 'the profile not read again', [W1, W2.replace('; . $PROFILE', '')], 1, 'relire'],
    ['windows', 'the profile overwritten', [W1, W2.replace('Add-Content', 'Set-Content')], 1, 'remplacé'],
    ['windows', 'the theme kept in memory', [W1, W2, recolour('#ff479c', '#334155')], 2, 'en mémoire'],
    ['windows', 'a background too light for white', [W1, W2, recolour('#ff479c', '#e2e8f0'), '. $PROFILE'], 2, 'se lit mal'],
    ['windows', 'not a colour', [W1, W2, recolour('#ff479c', '#gris')], 2, 'pas une couleur'],
    ['windows', 'the parentheses forgotten: the file stays whole', [W1, W2, "Get-Content ~/moi.omp.json -replace '#ff479c', '#334155' | Set-Content ~/moi.omp.json"], 2, '^$'],
    ['windows', 'only the name, with a changed file', [W1, W2, W3, 'echo x >> ~/projets/README.md', `${recolour('#c386f1', '#334155')}; . $PROFILE`], 3, 'jaune'],
    ['windows', 'half the work', [W1, W2, W3, `${recolour('#c386f1', '#334155')}; . $PROFILE`], 3, 'jaune'],
  ])('%s: %s', (env, _, cmds, index, advice) => {
    const end = play(env, cmds);
    expect(end.index).toBe(index);
    expect(end.warn ?? '').toMatch(new RegExp(advice));
  });
});

describe('mistakes the real shells refuse', () => {
  const said = (env: EnvId, cmds: string[]) => play(env, cmds).out;
  it('PowerShell runs nothing, and keeps the file', () => {
    const kept = said('windows', [W1, 'Get-Content ~/moi.omp.json']);
    for (const [line, message] of [
      ["Get-Content ~/moi.omp.json -replace 'a', 'b'", "Get-Content: A parameter cannot be found that matches parameter name 'replace'."],
      ["(Get-Content ~/moi.omp.json) -replce 'a', 'b'", "Unexpected token '-replce' in expression or statement."],
      ["(Get-Content ~/moi.omp.json) -replace 'a' 'b'", 'guillemets simples'],
    ]) {
      expect(said('windows', [W1, `${line} | Set-Content ~/moi.omp.json`])).toContain(message);
      expect(said('windows', [W1, `${line} | Set-Content ~/moi.omp.json`, 'Get-Content ~/moi.omp.json'])).toBe(kept);
    }
    expect(said('windows', [W1, `(Get-Content ~/moi.omp.json).Replace("#ff479c","#334155") | Set-Content ~/moi.omp.json`, 'Get-Content ~/moi.omp.json'])).toBe(kept.replace(/#ff479c/g, '#334155'));
    expect(said('windows', [W1, "(Get-Content -Raw ~/moi.omp.json) -replace 'a', 'b'"])).not.toContain('guillemets');
    expect(said('windows', ["(Get-Content ~/rien.json) -replace 'a', 'b'"])).toMatch(/^Get-Content: Cannot find path 'C:.*rien\.json' because it does not exist\.$/);
    expect(said('windows', ['Get-Content ~/memo.txt -Tail 1 -Encoding utf8'])).not.toContain('parameter');
  });
  it('bash stops at a parenthesis without quotes', () => {
    expect(said('linux', ['starship config character.success_symbol [>](#94a3b8)'])).toContain("syntax error near unexpected token `('");
  });
  it('git_prompt_info answers in a repository of Oh My Zsh', () => {
    expect(said('macos', ['cd projets', 'git_prompt_info'])).toBe('git:(main)');
    expect(said('macos', ['git_prompt_info'])).toBe('');
  });
});

describe('nothing keeps the engine busy', () => {
  it('replacements that grow stop at the limit, before the text is made', () => {
    const step = (n: number) => ` -replace 'a','${'a'.repeat(n)}'`;
    const began = performance.now();
    play('windows', ['echo a > ~/a.txt', `(gc ~/a.txt)${step(60).repeat(6)} | sc ~/b.txt`]);
    expect(play('windows', ['echo a > ~/a.txt', `(gc ~/a.txt)${step(60).repeat(6)}`]).out.length).toBeLessThan(1000);
    expect(performance.now() - began).toBeLessThan(2000);
  });
  it('a long line that is almost right is read at once', () => {
    const began = performance.now();
    play('windows', [`(gc a)${" -replace 'a'  ".repeat(300)}!`, `(gc a) ${" -replace 'a' , 'b'  ".repeat(300)}!`]);
    expect(performance.now() - began).toBeLessThan(2000);
  });
  it('a format nested without end is no format', () => {
    expect(() => play('linux', [`starship config format '${'('.repeat(9000)}'`])).not.toThrow();
  });
});

describe('no dead end', () => {
  it('when the learner is ahead of the steps', () => {
    expect(play('linux', ['cd projets', L4, L3, L2, L1, 'ls', 'ls', 'ls', 'ls']).index).toBe(5);
    expect(play('macos', ['cd projets', M1, M3, M4, M2, 'ls', 'ls', 'ls']).index).toBe(5);
    expect(play('windows', ['cd projets', W1, W4, W3, W2, 'ls', 'ls', 'ls']).index).toBe(5);
  });
  it('when the file is lost on the way', () => {
    expect(play('linux', [L1, 'rm ~/.config/starship.toml', L2, L3, L4, 'cd projets']).index).toBe(5);
    const again = play('windows', [W1, W2, "Get-Content ~/moi.omp.json | ForEach-Object { 'x' } | Set-Content ~/moi.omp.json", W1, W3, W4, 'cd projets']);
    expect(again.index).toBe(5);
    expect(play('windows', [W1, W2, "Set-Content ~/moi.omp.json 'x'"]).warn).toContain('Exportez-le de nouveau');
    expect(play('macos', [M1, M2, `rm ${THEME}`, M1, M3, M4, 'cd projets']).index).toBe(5);
  });
});
