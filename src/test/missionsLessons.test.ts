/**
 * Final missions of the first modules (data/modules/missions*.ts), replayed as
 * learners would: other right answers, answers that must not pass, gestures
 * that destroy something. Each case comes from a read-through that typed them.
 */
import { describe, expect, it } from 'vitest';
import { curriculum, type EnvId, type Exercise } from '@/app/data/curriculum';
import { progressExercise } from '@/app/data/exerciseSteps';
import { LESSON_SOLUTIONS } from '@/app/data/lessonSolutions';
import { createInitialState, processCommand } from '@/app/data/terminalEngine';

const MISSIONS = {
  navigation: 'navigation/mission-navigation', permissions: 'permissions/mission-permissions', processus: 'processus/mission-processus',
  redirection: 'redirection/mission-redirection', variables: 'variables/mission-variables', reseau: 'reseau/mission-mise-en-ligne',
  git: 'git/mission-git', github: 'github-collaboration/mission-github',
} as const;
type Mission = keyof typeof MISSIONS;
const UNIX: EnvId[] = ['linux', 'macos'];
const ALL: EnvId[] = ['linux', 'macos', 'windows'];

const exerciseOf = (mission: Mission): Exercise => {
  const [module, lesson] = MISSIONS[mission].split('/');
  return curriculum.find((m) => m.id === module)!.lessons.find((l) => l.id === lesson)!.exercise!;
};
const official = (mission: Mission, env: EnvId): string[] => {
  const solution = LESSON_SOLUTIONS[MISSIONS[mission]];
  return solution[env] ?? solution.all ?? [];
};

/** The first `done` steps by the official answers, then `cmds`: the step reached and the last message. */
function play(mission: Mission, env: EnvId, done: number, cmds: string[]): { step: number; said: string } {
  const exercise = exerciseOf(mission);
  let state = exercise.setup!.apply(createInitialState(env), env);
  let step = 0;
  let said = '';
  for (const command of [...official(mission, env).slice(0, done), ...cmds]) {
    const { lines, newState } = processCommand(state, command, env);
    const progress = progressExercise(exercise, step, { command, env, lines, state: newState, prevState: state });
    state = newState;
    step = progress.index;
    said = progress.messages.map((m) => m.text).join('\n');
  }
  return { step, said };
}

type Case = [mission: Mission, envs: EnvId[], done: number, cmds: string[], step: number, says?: RegExp];
const run = (cases: Case[]) => it.each(cases.flatMap(([m, envs, done, cmds, step, says]) => envs.map((env) => [m, env, done, cmds, step, says] as const)))(
  '%s [%s] after %i: %j', (mission, env, done, cmds, step, says) => {
    const got = play(mission, env, done, [...cmds]);
    expect(got.step, got.said).toBe(step);
    if (says) expect(got.said).toMatch(says);
  });

describe('other right answers pass', () => run([
  ['navigation', UNIX, 0, ['cd archives/2024/clients', 'ls -la', 'echo $PWD', 'cd'], 5],
  ['navigation', ['windows'], 0, ['cd archives\\2024\\clients', 'dir', 'pwd', 'cd ~'], 5],
  ['navigation', ['windows'], 3, ['$PWD'], 4],
  ['permissions', ['windows'], 1, ['icacls acces.txt /reset'], 2],
  ['permissions', UNIX, 1, ['chmod 600 acces.txt', 'chmod 744 relance.sh', 'sudo chown user comptes.txt', 'chmod 755 factures'], 5],
  ['processus', ['linux'], 0, ['top', 'kill 4410', 'ps aux --sort=-%mem | head -3', 'pkill synchro', 'ps'], 5],
  ['redirection', ['windows'], 0, ['Select-String ERREUR lundi.log, mardi.log > erreurs.txt'], 1],
  ['redirection', UNIX, 0, ['grep ERREUR lundi.log mardi.log > erreurs.txt', 'wc -l < erreurs.txt >> erreurs.txt'], 2],
  ['variables', UNIX, 1, ['printf \'nom=$EQUIPE\\necho "Bilan de $nom"\\n\' > bilan.sh', 'bash bilan.sh', 'env EQUIPE=ventes bash bilan.sh'], 4],
  ['variables', UNIX, 3, ['EQUIPE=ventes bash bilan.sh'], 4],
  ['variables', ['linux'], 4, ["echo 'export EQUIPE=ventes;' >> ~/.bashrc"], 5],
  ['variables', ['linux'], 4, ["echo 'EQUIPE=ventes; export EQUIPE' >> ~/.bashrc"], 5],
  ['variables', ['windows'], 0, ['$env:equipe = "compta"'], 1],
  ['variables', ['windows'], 1, ["'\"Bilan de $env:EQUIPE\"' > bilan.ps1"], 2],
  ['variables', ['windows'], 4, ["'$env:EQUIPE = \"ventes\"' | Out-File $PROFILE -Append"], 5],
  ['variables', ['windows'], 4, ["'$env:EQUIPE = \"ventes\"' | Add-Content $PROFILE"], 5],
  ['reseau', UNIX, 4, ['cd ~ && scp -r site-club user@serveur.example.com:/var/www'], 5],
  ['reseau', ALL, 4, ['scp -r site-club user@93.184.216.34:/var/www'], 5],
  ['reseau', UNIX, 4, ['scp -r ./site-club/ user@serveur.example.com:/var/www/ && echo ok'], 5],
  ['git', ALL, 2, ['echo "*log" >> .gitignore'], 3],
  ['git', ALL, 0, ['git checkout README.md'], 2],
  ['git', ALL, 4, ['git add . && git commit -m "page" && git switch main && git merge feature/equipe', 'git branch -d feature/equipe'], 6],
  ['github', ALL, 3, ['git checkout origin/main -- index.html', 'git commit --no-edit', 'git push'], 5],
]));

describe('answers that miss the point do not pass', () => run([
  ['navigation', ['windows'], 2, ['dir'], 3],
  ['navigation', ALL, 3, ['echo archives/2024/clients'], 3],
  ['permissions', UNIX, 4, ['chmod -R 755 .'], 4, /`acces\.txt` s'est rouvert/],
  ['permissions', ['windows'], 4, ['icacls acces.txt /grant "Everyone:(F)"', 'icacls factures /remove Everyone'], 4, /`acces\.txt` s'est rouvert/],
  ['permissions', UNIX, 1, ['chmod 400 acces.txt'], 1, /pas encore ça/],
  ['permissions', ['windows'], 2, ['Set-ExecutionPolicy RemoteSigned -Scope Process'], 2, /précisez la portée/],
  ['permissions', ['windows'], 3, ['echo "SUCCESS: The file (or folder): comptes.txt"'], 3],
  ['permissions', ['windows'], 3, ['takeown /f mauvais.txt'], 3],
  ['processus', ALL, 2, ['ps'], 2, /pas triée par mémoire/],
  ['processus', ['linux'], 2, ['ps aux --sort=-%cpu'], 2, /pas triée par mémoire/],
  ['processus', ['windows'], 2, ['Get-Process | Sort-Object CPU -Descending'], 2, /pas triée par mémoire/],
  ['redirection', ALL, 0, ['gerp ERREUR lundi.log > erreurs.txt'], 0, /La commande a échoué/],
  ['redirection', UNIX, 0, ['grep erreur lundi.log mardi.log > erreurs.txt'], 0, /en majuscules/],
  ['redirection', UNIX, 2, ['cat lundi.log mardi.log mercredi.log > tout.txt 2> /dev/null'], 2, /Ce message-là est jeté/],
  ['redirection', UNIX, 2, ['touch mercredi.log'], 2, /Supprimez-le/],
  ['variables', UNIX, 0, ['export EQUIPE=Compta'], 0, /en minuscules/],
  ['variables', ['windows'], 0, ['$env:EQUIPE = "Compta"'], 0, /en minuscules/],
  ['variables', UNIX, 1, ["echo 'Bilan de $EQUIPE' > bilan.sh"], 1, /il manque la commande/],
  ['variables', UNIX, 1, ['echo "echo \'Bilan de \\$EQUIPE\'" > bilan.sh'], 1, /entre apostrophes/],
  ['variables', ['windows'], 1, ["'Write-Output \"Bilan de\" $env:EQUIPE' > bilan.ps1", 'Set-ExecutionPolicy RemoteSigned -Scope CurrentUser; .\\bilan.ps1'], 2, /lignes séparées/],
  ['variables', ['linux'], 4, ["echo 'export EQUIPE=ventes' >> ~/.zshrc"], 4, /ne lit pas à chaque ouverture/],
  ['variables', ['macos'], 4, ["echo 'export EQUIPE=ventes' >> ~/.bashrc"], 4, /ne lit pas à chaque ouverture/],
  ['variables', ['linux'], 4, ["echo 'export EQUIPE=ventes' >> .bashrc"], 4, /est dans `bilan`/],
  ['reseau', UNIX, 3, ['echo x > site-club/logo.png'], 3, /pas celui du serveur/],
  ['reseau', UNIX, 3, ['curl -o site-club/logo.png https://example.com/rien.png'], 3, /pas celui du serveur/],
  ['reseau', ALL, 4, ['scp -r site-club/index.html user@serveur.example.com:/var/www'], 4, /pas ce qui était demandé/],
  ['reseau', UNIX, 4, ['rsync -avz site-club user@serveur.example.com:/var/www'], 4, /pas simulé ici/],
  ['git', ALL, 0, ['git commit -am "corrige"'], 0, /maintenant dans un commit/],
  ['git', ALL, 2, ['echo "*" >> .gitignore'], 2, /cache aussi `equipe\.html`/],
  ['git', ALL, 3, ['git add .', 'git commit -m "tout"', 'git switch -c feature/equipe'], 3, /parti sur `main`/],
  ['github', ALL, 1, ['git reset --hard origin/main'], 1, /Votre commit n'est plus/],
  ['github', ALL, 1, ['git reset --hard HEAD~1'], 1, /Votre commit n'est plus/],
]));

const RESET = /Réinitialiser/;
describe('what cannot be undone is said at once', () => run([
  ['navigation', UNIX, 1, ['rm -r 2024'], 1, RESET],
  ['navigation', UNIX, 0, ['mv archives a'], 0, RESET],
  ['permissions', UNIX, 1, ['rm acces.txt'], 1, RESET],
  ['processus', UNIX, 1, ['kill 4502'], 1, /`catalogue` est arrêté/],
  ['processus', UNIX, 1, ['kill 4410', 'kill 4502'], 2, /`catalogue` est arrêté/],
  ['processus', ['windows'], 0, ['Stop-Process -Name node'], 0, /`node` est arrêté/],
  ['redirection', UNIX, 1, ['echo 4 > lundi.log'], 1, RESET],
  ['variables', ['linux'], 4, ["echo 'export EQUIPE=ventes' > ~/.bashrc"], 4, RESET],
  ['variables', ['macos'], 4, ["echo 'export EQUIPE=ventes' > ~/.zshrc"], 4, RESET],
  ['variables', ['linux'], 4, ['rm ~/.bashrc'], 4, RESET],
  ['reseau', UNIX, 4, ['rm site-club/index.html', 'scp -r site-club user@serveur.example.com:/var/www'], 4, RESET],
  ['git', UNIX, 2, ['rm -rf .git'], 2, /Le dépôt Git a disparu/],
  ['git', ALL, 0, ['rm equipe.html'], 0, RESET],
  ['github', UNIX, 1, ['rm -rf .git'], 1, /Le dépôt Git a disparu/],
  ['github', ALL, 0, ['git push --force'], 0, /envoi forcé/],
]));

describe('the machine of the « Processus » mission', () => {
  it('says the same thing in free, top and ps', () => {
    let state = exerciseOf('processus').setup!.apply(createInitialState('linux'), 'linux');
    const free = () => processCommand(state, 'free -m', 'linux').lines[1].text.trim().split(/\s+/).map(Number);
    const [, total, used, left] = free();
    expect(used).toBeGreaterThan(total * 0.586);
    expect(left).toBeLessThan(500);
    const top = processCommand(state, 'top', 'linux').lines.map((l) => l.text).join('\n');
    expect(top.indexOf('convertir')).toBeLessThan(top.indexOf(' node'));
    expect(top.indexOf(' node')).toBeLessThan(top.indexOf('synchro'));
    state = processCommand(state, 'kill 4502', 'linux').newState;
    expect(free()[3]).toBeGreaterThan(4000);
  });
});

describe('commands the learners tried around the missions', () => {
  const shown = (env: EnvId, ...cmds: string[]): string => {
    let state = createInitialState(env);
    return cmds.map((c) => { const out = processCommand(state, c, env); state = out.newState; return out.lines.map((l) => l.text).join('\n'); }).pop() ?? '';
  };
  it('curl -i shows the headers, wget --spider saves nothing', () => {
    expect(shown('linux', 'curl -i https://example.com')).toMatch(/^HTTP\/2 200\n[\s\S]*"status":"ok"/);
    expect(shown('linux', 'wget --spider https://example.com/x', 'ls')).not.toMatch(/(^|\s)x(\s|$)/);
  });
  it('findstr /C: takes the whole phrase, Get-Content refuses a second file without a comma', () => {
    expect(shown('windows', '"un lecteur" | findstr /C:"lecteur de carte"')).toBe('');
    expect(shown('windows', 'echo un > a.txt; echo deux > b.txt', 'Get-Content a.txt b.txt')).toContain("accepts argument 'b.txt'");
    expect(shown('windows', 'echo un > a.txt; echo deux > b.txt', 'Get-Content a.txt, b.txt')).toBe('un\ndeux');
  });
  it('takeown refuses a file that is not there, and does not exist elsewhere', () => {
    expect(shown('windows', 'takeown /f rien.txt')).toContain('cannot find the file');
    expect(shown('linux', 'takeown /f rien.txt')).not.toContain('SUCCESS');
  });
});
