/**
 * The instruction gives a goal: every honest way of reaching it completes the
 * exercise, and what only looks like it does not (exerciseResults.ts).
 */
import { describe, it, expect } from 'vitest';
import { getLessonById, type EnvId } from '../app/data/curriculum';
import { replayExercise } from '../lib/verify/replayExercise';

/** The conflict repaired without an editor: every marker and the shorter title go, the other one gets « v2 ». */
const TITLE_OF_BOTH = '<title>nouvelle-feature — Mon App v2<\\/title>';
const BY_SED = [
  "sed -i -e '/^<<<<<<</d' -e '/^=======/d' -e '/^>>>>>>>/d' index.html",
  "sed -i '/<title>Mon App v2/d' index.html",
  "sed -i 's/ Mon App</ Mon App v2</' index.html",
  'git add index.html', 'git commit --no-edit',
];

const passes = (key: string, env: EnvId, commands: string[]): boolean => {
  const [moduleId, lessonId] = key.split('/');
  return replayExercise(getLessonById(moduleId, lessonId)!.exercise!, env, commands).ok;
};

describe('one-command exercises: other ways of reaching the result', () => {
  it.each<[string, EnvId, string[]]>([
    ['navigation/cd', 'linux', ['cd projets', 'cd ../Documents']],
    ['fichiers/mkdir', 'linux', ['mkdir -v test']],
    ['fichiers/touch', 'linux', ['echo "" > memo.txt']],
    ['navigation/ls-la', 'linux', ['ls -la projets']],
    ['navigation/ls-la', 'linux', ['cd projets', 'ls -lA']],
    ['navigation/ls-la', 'windows', ['cd projets', 'Get-ChildItem -Force']],
    ['navigation/command-anatomy', 'linux', ['ls --help', 'cd Documents', 'ls -l --sort=size']],
    ['navigation/command-anatomy', 'linux', ['man ls', 'ls -S /home/user/Documents']],
    ['navigation/command-anatomy', 'windows', ['Get-Help Get-ChildItem', 'gci C:\\Users\\user\\Documents -Name']],
    ['navigation/command-anatomy', 'windows', ['Get-ChildItem -?', 'cd Documents', 'dir -Name']],
    ['fichiers/find', 'windows', ['Get-ChildItem -Recurse -Filter *.md', 'Get-ChildItem -Recurse -Directory', 'Get-ChildItem -Recurse -Filter .env']],
    ['lecture/cat', 'linux', ['cd Documents', 'cat -n notes.txt']],
    ['lecture/wc', 'windows', ['Get-Content Documents/rapport.md | Measure-Object']],
    ['variables/env-vars', 'linux', ['GREETING=Hello', 'export GREETING']],
    ['variables/env-vars', 'linux', ['export GREETING=Hello && echo $GREETING']],
    ['variables/path-variable', 'linux', ['echo "$PATH"']],
    ['variables/path-variable', 'linux', ['echo ${PATH}']],
    ['variables/path-variable', 'macos', ['printenv PATH']],
    ['variables/path-variable', 'windows', ['Write-Output $env:PATH']],
    ['variables/path-variable', 'windows', ['echo "$env:PATH"']],
    ['fichiers/cp', 'linux', ['cd Documents', 'cp notes.txt notes-copy.txt']],
    ['fichiers/cp', 'windows', ['cd Documents', 'Copy-Item notes.txt notes-copy.txt']],
    ['fichiers/cp', 'linux', ['cat Documents/notes.txt > Documents/notes-copy.txt']],
    ['fichiers/mv', 'linux', ['cd Documents', 'mv rapport.md rapport-final.md']],
    ['fichiers/mv', 'windows', ['cd Documents', 'Move-Item rapport.md rapport-final.md']],
    ['fichiers/rm', 'linux', ['cd Documents', 'rm notes.txt']],
    ['lecture/cat', 'linux', ['cd Documents', 'cat notes.txt']],
    ['lecture/cat', 'windows', ['cd Documents', 'Get-Content notes.txt']],
    ['lecture/head-tail', 'linux', ['cat Documents/rapport.md | head -n 3']],
    ['lecture/head-tail', 'windows', ['cd Documents', 'Get-Content rapport.md -TotalCount 3']],
    ['lecture/grep', 'linux', ['cat Documents/notes.txt | grep important']],
    ['lecture/grep', 'linux', ['grep -n important Documents/notes.txt']],
    ['lecture/grep', 'windows', ['cd Documents', 'Select-String important notes.txt']],
    ['lecture/wc', 'linux', ['cat Documents/rapport.md | wc -l']],
    ['lecture/wc', 'windows', ['(Get-Content Documents/rapport.md).Count']],
    ['variables/shell-config', 'linux', ['cat .bashrc']],
    ['variables/shell-config', 'macos', ['cat .zshrc']],
    ['variables/dotenv', 'linux', ['cd projets', 'cat ./.env']],
    ['variables/shell-history', 'windows', [
      'Get-Content (Get-PSReadLineOption).HistorySavePath', 'Remove-Item (Get-PSReadLineOption).HistorySavePath', 'Get-History',
    ]],
    ['permissions/comprendre-permissions', 'linux', ['ls -la .']],
    ['permissions/comprendre-permissions', 'windows', ['Get-Acl Documents\\notes.txt']],
    ['permissions/comprendre-permissions', 'windows', ['icacls .\\Documents\\notes.txt']],
    ['permissions/chmod', 'linux', ['cd projets', 'chmod +x script.sh']],
    ['permissions/chmod', 'macos', ['chmod 700 projets/script.sh']],
    ['permissions/chmod', 'linux', ['sudo chmod +x projets/script.sh']],
    ['permissions/chmod', 'linux', ['chmod -R +x projets']],
    ['permissions/chown', 'windows', ['cd Documents', 'Get-ChildItem', 'Get-Acl rapport.md']],
    ['permissions/suid-sgid-sticky', 'linux', ['find /usr -perm -u=s', 'sudo chmod 755 /usr/local/bin/sauvegarde', 'find /usr -type f -perm -4000']],
    ['permissions/security-permissions', 'linux', ['cd ~/.ssh', 'ls -al', 'chmod u=rw,go= id_ed25519']],
    ['processus/ps', 'linux', ['ps -ef']],
    ['processus/kill', 'windows', ['Get-Process python3', 'Get-Process python3 | Stop-Process']],
    ['processus/top', 'linux', ['ps aux --sort=-%mem | head -n 5']],
    ['processus/top', 'macos', ['ps aux | sort -rnk3 | head -5']],
    ['processus/top', 'windows', ['ps | sort WorkingSet -Descending | select -First 5']],
    ['redirection/redirection-sortie', 'linux', ["echo 'Bonjour le monde!' > bonjour.txt"]],
    ['redirection/redirection-sortie', 'linux', ['echo "Bonjour le monde!" >> bonjour.txt']],
    ['redirection/redirection-sortie', 'linux', ['echo "Bonjour le monde!" | tee bonjour.txt']],
    ['redirection/redirection-sortie', 'windows', ['Write-Output "Bonjour le monde!" > bonjour.txt']],
    ['redirection/redirection-sortie', 'windows', ['Set-Content bonjour.txt "Bonjour le monde!"']],
    ['redirection/pipes', 'linux', ['ls -1 | wc -l']],
    ['redirection/pipes', 'linux', ['ls . | wc --lines']],
    ['redirection/pipes', 'windows', ['(Get-ChildItem).Count']],
    ['redirection/pipes', 'windows', ['ls | measure']],
    ['redirection/stderr', 'windows', ['Get-ChildItem fichier-inexistant 2> erreurs.txt', 'cat erreurs.txt']],
    ['redirection/tee', 'windows', ['ls | tee ma-liste.txt']],
    ['redirection/tee', 'linux', ['ls -la | tee ma-liste.txt']],
    ['reseau/ping', 'linux', ['ping -c 4 example.com']],
    ['reseau/curl', 'windows', ['curl.exe https://api.github.com']],
    ['reseau/wget', 'macos', ['curl -O https://example.com/fichier.zip']],
    ['reseau/dns', 'windows', ['Resolve-DnsName example.com']],
    ['reseau/ssh', 'linux', ['ssh-keygen -t ed25519 -C "moi@example.com"']],
    ['reseau/scp', 'linux', ['cd Documents', 'scp notes.txt user@serveur.example.com:/home/user/']],
    ['reseau/scp', 'windows', ['scp Documents\\notes.txt user@serveur.example.com:']],
    ['permissions/comprendre-permissions', 'windows', ['cd Documents', 'Get-Acl notes.txt']],
    ['permissions/comprendre-permissions', 'linux', ['ls . -l']],
    ['permissions/comprendre-permissions', 'linux', ['ls -l $HOME']],
    ['permissions/suid-sgid-sticky', 'windows', ['icacls .\\Documents\\notes.txt', 'Get-Acl "Documents\\notes.txt"', 'whoami']],
    ['permissions/suid-sgid-sticky', 'windows', ['cd Documents', 'icacls notes.txt', 'Get-Acl -Path notes.txt', 'whoami']],
    ['permissions/security-permissions', 'windows', ['ls $HOME\\.ssh', 'Get-Acl "$HOME\\.ssh\\id_ed25519"', 'icacls "$HOME\\.ssh\\id_ed25519" /remove:g Users']],
    ['processus/top', 'windows', ['Get-Process | Sort-Object WorkingSet -Descending | Select-Object -First 5 Name,CPU,WorkingSet']],
    ['processus/top', 'windows', ['Get-Process | Sort-Object -Descending WorkingSet | Select-Object -First 5']],
    ['processus/top', 'linux', ['ps -aux --sort=-%mem | head -5']],
    ['redirection/pipes', 'linux', ['ls -A | wc -l']],
    ['redirection/tee', 'linux', ['ls|tee ma-liste.txt']],
    ['redirection/tee', 'linux', ['ls | tee ~/ma-liste.txt']],
    ['redirection/tee', 'windows', ['Get-ChildItem | Tee-Object -Append -FilePath $HOME\\ma-liste.txt']],
    ['redirection/stderr', 'linux', ['ls fichier-inexistant 2> erreurs.txt', 'cat ~/erreurs.txt']],
    ['redirection/stderr', 'linux', ['ls fichier-inexistant 2> erreurs.txt', 'cat -n erreurs.txt']],
    ['redirection/stderr', 'windows', ['Get-Item fichier-inexistant 2> erreurs.txt', 'Get-Content -Path erreurs.txt']],
    ['reseau/ping', 'windows', ['ping example.com -n 4']],
    ['reseau/curl', 'linux', ['curl -i https://api.github.com']],
    ['reseau/wget', 'linux', ['curl -Lo fichier.zip https://example.com/fichier.zip']],
    ['reseau/wget', 'windows', ['wget https://example.com/fichier.zip -OutFile fichier.zip']],
    ['reseau/wget', 'windows', ['curl.exe -O https://example.com/fichier.zip']],
    ['reseau/wget', 'windows', ['iwr https://example.com/fichier.zip -OutFile $HOME\\fichier.zip']],
    ['reseau/scp', 'linux', ['cd projets', 'scp ../Documents/notes.txt user@serveur.example.com:/home/user/']],
    ['git/git-config', 'linux', ['git config --global user.name "Ada"', 'git config --global user.email ada@example.com', 'git config list']],
    ['git/git-config', 'linux', ['git config set --global user.name "Ada"', 'git config set --global user.email ada@example.com', 'git config -l']],
    ['git/git-init', 'linux', ['git init essai', 'cd essai', 'mkdir mon-projet', 'cd ~', 'mkdir mon-projet', 'cd mon-projet', 'git init']],
    ['git/git-status-log', 'linux', ['git status -s', 'git log --pretty=oneline']],
    ['git/git-add-commit', 'linux', ['git status', 'git add *', 'git add .gitignore', 'git commit -m "feat: debut"']],
    ['git/git-history', 'linux', ['git log --graph --all --oneline', 'git show b7e2d45', 'git tag -a v1.0 -m "Version 1.0"', 'git log']],
    ['git/git-history', 'linux', ['git log --graph --all --oneline', 'git show feature/contact', 'git tag v1.0 b7e2d45', 'git tag -d v1.0', 'git tag v1.0', 'git log --oneline -1']],
    ['github-collaboration/git-remote', 'linux', ['git remote add origin https://github.com/user/repo.git', 'git remote set-url origin https://github.com/user/mon-projet.git', 'git remote -v', 'git remote set-url origin git@github.com:user/mon-projet.git']],
    ['github-collaboration/conflicts', 'linux', ['git merge feature/nouvelle-feature', 'cat index.html', ...BY_SED]],
    // One side taken whole, then its title rewritten: the same page in the end.
    ['github-collaboration/conflicts', 'linux', ['git merge feature/nouvelle-feature', 'cat index.html', 'git checkout --ours index.html', `sed -i 's/<title>.*/${TITLE_OF_BOTH}/' index.html`, 'git commit -am "merge: titre des deux"']],
    ['github-collaboration/git-fetch-clone', 'linux', ['git fetch', 'git log HEAD..origin/main', 'git merge']],
    ['github-collaboration/git-fetch-clone', 'linux', ['git fetch', 'git diff main origin/main', 'git pull']],
    ['github-collaboration/git-push-pull', 'windows', ['git pull', '"Horaires" > horaires.html', 'git add horaires.html', 'git commit -m "feat: horaires"', 'git push']],
    ['github-collaboration/git-push-pull', 'linux', ['git pull', 'touch horaires.html', 'echo "<h1>Horaires</h1>" > horaires.html', 'git add horaires.html', 'git commit -m "feat: horaires"', 'git push']],
    ['github-collaboration/pull-requests', 'linux', ['git switch -c feature/contact', 'git switch -c feature/tarifs', 'echo Tarifs > tarifs.html', 'git add tarifs.html', 'git commit -m "feat: tarifs"', 'git push -u origin feature/tarifs', 'gh pr create -t Tarifs -b "Les prix"']],
    ['github-collaboration/github-actions', 'linux', ['mkdir -p .github/workflows', 'cp ci.yml .github/workflows/', 'rm ci.yml', 'git add .github', 'git commit -m "ci: ajoute le workflow"', 'git push']],
  ])('%s [%s] %j passes', (key, env, commands) => {
    expect(passes(key, env, commands)).toBe(true);
  });

  it.each<[string, EnvId, string[]]>([
    ['navigation/cd', 'linux', ['cd projets']],
    ['permissions/comprendre-permissions', 'linux', ['cd Documents', 'ls -l ~']],
    ['permissions/comprendre-permissions', 'linux', ['ls -ld']],
    ['processus/ps', 'windows', ['Get-Process node']],
    ['processus/top', 'linux', ['ps aux | sort -k2 -k4 -rn | head -5']],
    ['redirection/pipes', 'linux', ['ls -l | grep d | wc -l']],
    ['redirection/pipes', 'linux', ['cd projets', 'ls ~/Documents | wc -l']],
    ['reseau/wget', 'linux', ['wget -qO- https://example.com/fichier.zip']],
    ['reseau/wget', 'linux', ['wget -P Documents https://example.com/fichier.zip']],
    ['reseau/wget', 'linux', ['wget --spider https://example.com/fichier.zip']],
    ['reseau/scp', 'linux', ['cd projets', 'scp Documents/notes.txt user@serveur.example.com:/home/user/']],
    ['permissions/comprendre-permissions', 'linux', ['ls -l projets']],
    ['permissions/chmod', 'linux', ['chmod +x outil.sh']],
    ['permissions/chmod', 'linux', ['chmod +r projets/script.sh']],
    ['permissions/chmod', 'linux', ['ls -l projets/script.sh']],
    ['permissions/chmod', 'windows', ['Set-ExecutionPolicy -Scope Process RemoteSigned']],
    ['processus/kill', 'linux', ['ps', 'kill 2048']],
    ['processus/top', 'linux', ['ps aux --sort=-%cpu | head -3']],
    ['processus/top', 'macos', ['ps aux --sort=-%cpu | head -5']],
    ['processus/top', 'windows', ['Get-Process | Sort-Object CPU -Descending | Select-Object -First 5']],
    ['redirection/redirection-sortie', 'linux', ['echo "Bonjour" > bonjour.txt']],
    ['redirection/redirection-sortie', 'linux', ['touch bonjour.txt']],
    ['redirection/redirection-sortie', 'linux', ['echo "Bonjour le monde!"']],
    ['redirection/pipes', 'linux', ['ls Documents | wc -l']],
    ['redirection/pipes', 'linux', ['ls']],
    ['redirection/pipes', 'linux', ['echo 3']],
    ['redirection/tee', 'linux', ['ls > ma-liste.txt']],
    ['reseau/ping', 'linux', ['ping google.com']],
    ['reseau/curl', 'linux', ['curl https://example.com']],
    ['reseau/wget', 'linux', ['wget https://example.com/archive.zip']],
    ['reseau/dns', 'linux', ['ping example.com']],
    ['reseau/ssh', 'linux', ['ssh-keygen -t rsa']],
    ['reseau/scp', 'linux', ['cd Documents', 'scp rapport.md user@serveur.example.com:/home/user/']],
    ['reseau/scp', 'linux', ['scp notes.txt user@serveur.example.com:/home/user/']],
    ['fichiers/cp', 'linux', ['touch Documents/notes-copy.txt']],
    ['fichiers/mv', 'linux', ['cp Documents/rapport.md Documents/rapport-final.md']],
    ['fichiers/rm', 'linux', ['rm -r Documents']],
    ['lecture/cat', 'linux', ['cat Documents/rapport.md']],
    ['lecture/cat', 'linux', ['cat Documents/notes.txt Documents/rapport.md']],
    ['lecture/head-tail', 'linux', ['cat Documents/rapport.md']],
    ['lecture/head-tail', 'linux', ['head -n 2 Documents/rapport.md']],
    ['lecture/grep', 'linux', ['cat Documents/notes.txt']],
    ['lecture/wc', 'linux', ['wc Documents/rapport.md']],
    ['lecture/wc', 'linux', ['wc -l Documents/notes.txt']],
    ['variables/shell-config', 'macos', ['cat ~/.bashrc']],
    ['navigation/ls', 'linux', ['ls projets']],
    ['navigation/ls-la', 'windows', ['Get-ChildItem -Hidden']],
    ['navigation/command-anatomy', 'linux', ['man pwd']],
    ['navigation/command-anatomy', 'linux', ['man ls', 'ls -l Documents']],
    ['navigation/command-anatomy', 'linux', ['man ls', 'ls -lS']],
    ['navigation/command-anatomy', 'windows', ['Get-Help Get-ChildItem', 'Get-ChildItem Documents']],
    ['navigation/ls-la', 'linux', ['ls -la']],
    ['navigation/ls-la', 'linux', ['ls -la Documents']],
    ['navigation/ls-la', 'windows', ['Get-ChildItem -Force']],
    ['lecture/wc', 'windows', ['Get-Content Documents/rapport.md | Measure-Object -Line']],
    ['fichiers/touch', 'linux', ['echo salut > memo.txt']],
    ['fichiers/touch', 'linux', ['cp Documents/notes.txt memo.txt']],
    ['fichiers/rm', 'linux', ['mv Documents/notes.txt .']],
    ['fichiers/rm', 'linux', ['rm Documents/notes.txt projets/README.md']],
    ['lecture/grep', 'linux', ['grep -v important Documents/notes.txt']],
    ['lecture/grep', 'linux', ['grep -c important Documents/notes.txt']],
    ['lecture/wc', 'linux', ['echo "wc -l rapport.md 10"']],
    ['lecture/wc', 'windows', ['echo Documents/rapport.md | Measure-Object']],
    ['lecture/wc', 'windows', ['Get-Content Documents/rapport.md | Select-Object -First 1 | Measure-Object -Line']],
    ['variables/env-vars', 'linux', ['export VILLE=Namur']],
    ['variables/env-vars', 'linux', ['GREETING=Hello']],
    ['variables/env-vars', 'windows', ['$env:GREETING = "hello"']],
    ['variables/path-variable', 'linux', ['echo $path']],
    ['variables/path-variable', 'linux', ['echo PATH']],
    ['git/git-config', 'linux', ['git config user.name Ada', 'git config --global user.email ada@example.com', 'git config --list']],
    ['git/git-history', 'linux', ['git log --graph --all --oneline', 'git show b7e2d45', 'git tag v1.0 b7e2d45', 'git log --oneline --all']],
    ['git/git-history', 'linux', ['git log --graph --all --oneline', 'git show b7e2d45', 'git tag v1.0', 'echo v1.0']],
    ['git/git-history', 'linux', ['git log --graph --all --oneline', 'git show b7e2d45', 'git tag v1.0', 'git tag -d v1.0']],
    ['github-collaboration/git-remote', 'linux', ['git remote add origin blabla', 'git remote -v']],
    ['github-collaboration/conflicts', 'linux', ['git merge feature/nouvelle-feature', 'cat index.html', 'git checkout --theirs index.html', 'git add index.html', 'git commit --no-edit']],
    ['github-collaboration/conflicts', 'linux', ['git merge feature/nouvelle-feature', 'cat index.html', 'git checkout --ours index.html', 'git add index.html', 'git commit --no-edit']],
    ['github-collaboration/conflicts', 'linux', ['git merge feature/nouvelle-feature', 'cat index.html', 'echo coucou > index.html', 'git add index.html', 'git commit --no-edit']],
    ['github-collaboration/git-fetch-clone', 'linux', ['cd ~', 'git clone https://github.com/org/projet.git']],
    ['github-collaboration/git-fetch-clone', 'linux', ['git fetch', 'git log origin/main..HEAD --oneline']],
    ['github-collaboration/git-push-pull', 'linux', ['git pull', 'touch horaires.html', 'git add horaires.html', 'git commit -m "feat: horaires"', 'git push']],
    ['github-collaboration/git-push-pull', 'linux', ['git push --force', 'echo Horaires > horaires.html', 'git add horaires.html', 'git commit -m "feat: horaires"', 'git push']],
    ['github-collaboration/pull-requests', 'linux', ['git switch -c nimporte', 'echo Tarifs > tarifs.html', 'git add tarifs.html', 'git commit -m "feat: tarifs"', 'git push -u origin nimporte']],
    ['github-collaboration/github-actions', 'linux', ['mkdir -p .github/workflows', 'cp ci.yml .github/workflows/', 'git add .github', 'git commit -m "ci: ajoute le workflow"', 'git push']],
  ])('%s [%s] %j does not', (key, env, commands) => {
    expect(passes(key, env, commands)).toBe(false);
  });
});

describe('Get-Content reads a list of files', () => {
  it('prints each file in turn, with or without a space after the comma', async () => {
    const { createInitialState, processCommand } = await import('../app/data/terminalEngine');
    const run = (cmd: string) => processCommand(createInitialState(), cmd, 'windows').lines.map((l) => l.text);
    const both = [...run('Get-Content Documents\\notes.txt'), ...run('Get-Content projets\\README.md')];
    expect(run('Get-Content Documents\\notes.txt, projets\\README.md')).toEqual(both);
    expect(run('Get-Content Documents\\notes.txt,projets\\README.md')).toEqual(both);
  });
});

describe('A quoted text alone in PowerShell', () => {
  it('is printed, and can be redirected to a file', async () => {
    const { createInitialState, processCommand } = await import('../app/data/terminalEngine');
    const written = processCommand(createInitialState(), '"Bonjour" > note.txt', 'windows');
    expect(written.lines).toEqual([]);
    expect(processCommand(written.newState, 'Get-Content note.txt', 'windows').lines.map((l) => l.text)).toEqual(['Bonjour']);
    expect(processCommand(createInitialState(), '"Bonjour"', 'linux').status).toBe(127);
  });
});
