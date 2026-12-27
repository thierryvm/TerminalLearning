/**
 * The level 2 épreuves of the four technical paths: other right ways to write
 * an answer pass, near misses do not. The lines come from a reviewer who typed
 * their own answers, and from what they broke in the terminal.
 */
import { describe, expect, it } from 'vitest';
import { seedOf } from '@/app/data/exams/exam';
import { findExam } from '@/app/data/exams/registry';
import { startOf } from '@/lib/verify/replayExam';
import { processCommand } from '@/app/data/terminalEngine';
import { SOLUTIONS, look, type Seen } from './examsLevel2.fixtures';
import { both } from './examsMeets.fixtures';

const inText = (s: Seen, task: string, re: RegExp) => re.exec(s.says(task))?.[1] ?? '';
const alias = (s: Seen) => inText(s, 'raccourci', /nommé (\S+)/);
const page = (s: Seen) => inText(s, 'serveur', /rendu\/(\S+)\.txt/);
const folder = (s: Seen) => inText(s, 'chemin', /programmes de (\S+)\/outils/);

both('developpeur-n2', [
  ['commit', 'linux', ['cd api', 'git add brouillon.txt', 'git commit -m "fix: taux" src/prix.js']],
  ['commit', 'windows', ['git -C api commit src/prix.js -m "fix: corrige le taux"']],
  ['commit', 'macos', ['cd api', 'git commit -m "fix(prix): taux de TVA" -- src/prix.js']],
  ['equipe', 'linux', (s) => [
    'cd boutique', `git merge ${inText(s, 'fusion', /branche (\S+) est/)}`, `git merge ${inText(s, 'conflit', /branche (\S+)\. Git/)}`,
    'git checkout --theirs reglages.txt', 'git add .', 'git commit -m "merge: titre"', 'git config pull.rebase false', 'git pull', 'git push',
  ]],
  ['raccourci', 'linux', (s) => [`printf '${alias(s)}() {\\n  git status\\n}\\n' >> ~/.bashrc`]],
  ['raccourci', 'windows', (s) => [`Add-Content $PROFILE "function ${alias(s)} {\`n  git status\`n}"`]],
  ['raccourci', 'windows', (s) => ["Add-Content $PROFILE 'function Get-Etat { git status }'", `Add-Content $PROFILE 'Set-Alias ${alias(s)} Get-Etat'`]],
  ['serveur', 'windows', (s) => [`irm http://boulangerie.example/${page(s)}.txt > rendu/${page(s)}.txt`]],
  ['serveur', 'windows', (s) => [`iwr http://boulangerie.example/${page(s)}.txt | Select-Object -ExpandProperty Content > rendu/${page(s)}.txt`]],
], [
  ['commit', 'linux', ['cd api', 'git add .', 'git commit -m "fix: corrige le taux"']],
  ['commit', 'linux', ['cd api', 'git commit -m "corrige le taux" src/prix.js']],
  ['raccourci', 'linux', (s) => [`alias ${alias(s)}='git status'`]],
  ['raccourci', 'windows', (s) => [`Add-Content $PROFILE 'Set-Alias ${alias(s)} Get-Etat'`]],
  // Without `g`, the line that holds the name twice keeps one of them.
  ['partout', 'linux', (s) => { const [, f, a, b] = /Dans (\S+), remplace (\S+) par (\S+) partout/.exec(s.says('partout')) ?? []; return [`sed -i 's/${a}/${b}/' ${f}`]; }],
]);

both('admin-systeme-devops-n2', [
  ['proprietaires', 'linux', ['sudo chown -R www-data: www']],
  ['chemin', 'linux', (s) => [`echo "export PATH=$PATH:$HOME/${folder(s)}/outils" >> ~/.bashrc`]],
  ['chemin', 'linux', (s) => [`echo 'PATH+=":$HOME/${folder(s)}/outils"' >> ~/.bashrc`]],
  ['frequence', 'linux', ["grep -oP 'ERREUR \\K\\S+' appli.log | sort | uniq -c | sort -rn | head -n 1 > rendu/erreur.txt"]],
  ['suid', 'linux', ['find outils -perm /4000 -exec sudo chmod u-s {} \\;']],
], [
  ['chemin', 'linux', (s) => [`echo 'export PATH="$HOME/${folder(s)}/outils"' >> ~/.bashrc`]],
  ['chemin', 'linux', (s) => [`export PATH="$PATH:$HOME/${folder(s)}/outils"`]],
  ['frequence', 'linux', ['grep ERREUR appli.log > rendu/erreur.txt']],
  ['processus', 'linux', ['sudo pkill -u www-data']],
]);

both('cybersecurite-n2', [
  ['caches', 'linux', ["ls -a profil | grep '^\\.' > rendu/caches.txt"]],
  ['empreinte', 'linux', ['cd logiciels', 'sha256sum -c ../empreintes.txt 2> /dev/null | grep FAILED > ../rendu/modifie.txt']],
  ['ports', 'linux', ["sudo lsof -i -P -n | grep '\\*:' | grep -v ':22 ' | grep -v ':443 ' > rendu/port.txt"]],
  ['partage', 'linux', ['find partage -perm -002 -exec chmod o-w {} \\;']],
], [
  ['caches', 'linux', ['ls -a profil > rendu/caches.txt']],
  ['empreinte', 'linux', ['cd logiciels', 'sha256sum -c ../empreintes.txt > ../rendu/modifie.txt']],
  ['ports', 'linux', ['sudo ss -tlnp > rendu/port.txt']],
  ['partage', 'linux', ['chmod 600 partage/*']],
]);

const hidden = (s: Seen) => `/var/www/site/${s.hiddenPage}`;
both('hacking-ethique-n2', [
  ['depublier', 'linux', (s) => [`sudo mv ${hidden(s)} .`]],
], [
  // Under another name, the site still serves it.
  ['depublier', 'linux', (s) => [`sudo mv ${hidden(s)} ${hidden(s)}.bak`]],
  ['perimetre', 'linux', ["sed -n '/tester/,/Interdit/p' autorisation.txt | grep '^-' > rendu/perimetre.txt"]],
  ['proprietaire', 'linux', ["grep -rho 'TL{[^}]*}' documents > rendu/drapeaux.txt"]],
]);

describe('what the terminal answers along the way', () => {
  const opened = (id: string, env: 'linux' | 'windows' = 'linux') => {
    const run = findExam(id)!.open(seedOf(id, 'reviewer', 0), env);
    return { run, seen: look(run, env), state: processCommand(startOf(run, env), `cd ${run.site}`, env).newState };
  };
  const type = (state: ReturnType<typeof opened>['state'], line: string) => processCommand(state, line, 'linux');

  it('a program of a folder in PATH runs by its name', () => {
    const { seen, state } = opened('admin-systeme-devops-n2');
    const tool = Object.keys(seen.files).find((p) => p.startsWith('outils/'))!.slice('outils/'.length);
    expect(type(state, tool).lines[0].type).toBe('error');
    const ready = type(type(state, SOLUTIONS['admin-systeme-devops-n2'](seen, 'linux').chemin[0]).newState, 'source ~/.bashrc').newState;
    expect(type(ready, tool).lines).toMatchObject([{ text: tool, type: 'output' }]);
  });

  it('ps -u and top name the account of a program', () => {
    const { seen, state } = opened('cybersecurite-n2');
    const listed = type(state, 'ps -u www-data').lines.map((l) => l.text);
    expect(listed).toHaveLength(2);
    expect(listed[1]).toContain(String(seen.stranger));
    expect(type(state, 'top').lines.find((l) => l.text.includes(String(seen.stranger)))?.text).toContain('www-data');
    expect(type(state, 'ps -u zoe').lines[0].text).toBe('error: user name does not exist');
  });

  it('the port of the forgotten server is closed once it is stopped', () => {
    const { seen, state } = opened('developpeur-n2');
    const port = inText(seen, 'port', /port (\d+)/);
    const open = () => type(state, 'ss -tln').lines.some((l) => l.text.includes(`:${port}`));
    expect(open()).toBe(true);
    const after = type(state, SOLUTIONS['developpeur-n2'](seen, 'linux').port[0]).newState;
    expect(type(after, 'ss -tln').lines.some((l) => l.text.includes(`:${port}`))).toBe(false);
  });

  it('a crowded settings file or a line full of -C does not freeze the page', () => {
    for (const [id, file, start] of [['admin-systeme-devops-n2', '.bashrc', 'PATH=a'], ['developpeur-n2', '.bashrc', 'function etat']] as const) {
      const { run, state } = opened(id);
      let st = type(state, `x='${' '.repeat(400)}'`).newState;
      for (let i = 0; i < 6; i++) st = type(st, 'x="$x$x$x"').newState;
      st = type(st, `echo "${start}$x{" >> ~/${file}`).newState;
      const from = performance.now();
      run.grade(st);
      expect(performance.now() - from).toBeLessThan(1000);
    }
    const { state } = opened('developpeur-n2');
    expect(type(state, `git ${'-C . '.repeat(90)}status`).lines[0].type).toBe('info');
    expect(type(state, 'git -C boutique -C .. -C api log --oneline').lines[0].text).toContain('HEAD -> main');
    const win = opened('support-informatique-n2', 'windows').state;
    expect(processCommand(win, `echo ${'a'.repeat(40)} | sls 'a*a*a*a*a*a*a*b'`, 'windows').lines[0].type).toBe('info');
  });

  it('git shows what was set aside, and works from another folder', () => {
    const { state } = opened('developpeur-n2');
    expect(type(state, 'git -C boutique stash show').lines.map((l) => l.text)).toEqual([' style.css | 2 +-', ' 1 file changed, 1 insertion(+), 1 deletion(-)']);
    expect(type(state, 'git -C nope status')).toMatchObject({ lines: [{ text: "fatal: cannot change to 'nope': No such file or directory" }] });
    expect(type(state, 'git -C boutique status').newState.cwd).toEqual(state.cwd);
  });
});

// A first-time learner restarted SSH and the web server vanished from `ps`, which undid a task for good.
describe('restarting one service leaves the others alone', () => {
  it.each(['cybersecurite-n3', 'hacking-ethique-n3'])('%s: nginx is still in ps after `systemctl restart ssh`', (id) => {
    const run = findExam(id)!.open(seedOf(id, 'reviewer', 0), 'linux');
    const state = processCommand(startOf(run, 'linux'), 'sudo systemctl restart ssh', 'linux').newState;
    const listed = processCommand(state, 'ps aux', 'linux').lines.map((l) => l.text).join('\n');
    expect(listed).toMatch(/\bnginx\b/);
  });
});
