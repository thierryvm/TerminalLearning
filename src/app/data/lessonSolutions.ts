/**
 * The command(s) that solve each lesson, per environment. A multi-step exercise
 * lists one command per step, in order.
 *
 * The learner sees them only as a last resort: the instruction gives the goal,
 * the hint a lead, and LessonPage unlocks the answer after a few failed tries
 * (exerciseHelp.ts). Many other commands are accepted, this is the one the
 * theory teaches. lessonFidelity.test.ts replays every one of them, and
 * lessonPedagogy.test.ts keeps them out of the instructions and hints.
 *
 * Never put an exam answer here: this file is part of the page's bundle.
 */
import type { EnvId } from './curriculum';

export type Solution = Partial<Record<EnvId | 'all', string[]>>;

/** The note of « Le PC de la compta rame »: three causes, in plain words. */
const NADIA = 'echo "Programme synchro arrêté. Disque plein : vieille sauvegarde supprimée, copie sur le serveur. Impression relancée." > compte-rendu.txt';

export const LESSON_SOLUTIONS: Record<string, Solution> = {
  // ── navigation ──
  'navigation/orientation': { all: ['help', 'help mkdir'] },
  'navigation/pwd': { all: ['pwd'], windows: ['Get-Location'] },
  'navigation/ls': { all: ['ls'], windows: ['Get-ChildItem'] },
  'navigation/ls-la': { all: ['ls -la projets'], windows: ['Get-ChildItem projets -Force'] },
  'navigation/command-anatomy': {
    all: ['man ls', 'ls -S Documents'],
    windows: ['Get-Help Get-ChildItem', 'Get-ChildItem Documents -Name'],
  },
  'navigation/cd': { all: ['cd Documents'], windows: ['cd Documents'] },
  'navigation/mission-navigation': {
    all: ['cd archives', 'cd 2024/clients', 'ls -a', 'pwd', 'cd ~'],
    windows: ['cd archives', 'cd 2024\\clients', 'Get-ChildItem', 'Get-Location', 'cd ~'],
  },
  // ── fichiers ──
  'fichiers/mkdir': { all: ['mkdir test'], windows: ['mkdir test'] },
  'fichiers/touch': { all: ['touch memo.txt'], windows: ['New-Item memo.txt'] },
  'fichiers/cp': {
    all: ['cp Documents/notes.txt Documents/notes-copy.txt'],
    windows: ['Copy-Item Documents/notes.txt Documents/notes-copy.txt'],
  },
  'fichiers/mv': {
    all: ['mv Documents/rapport.md Documents/rapport-final.md'],
    windows: ['Move-Item Documents/rapport.md Documents/rapport-final.md'],
  },
  'fichiers/rm': { all: ['rm Documents/notes.txt'], windows: ['Remove-Item Documents/notes.txt'] },
  'fichiers/arborescence': {
    all: ['mkdir -p archives/2026', 'cp -r Documents archives/2026', 'rmdir temporaire'],
    windows: ['mkdir archives\\2026', 'Copy-Item -Recurse Documents archives\\2026', 'Remove-Item temporaire'],
  },
  'fichiers/espace-disque': {
    all: ['df -h .', 'du -sh Downloads/*', 'rm Downloads/installateurs/jeu-demo.iso', 'df -h .'],
    windows: ['Get-PSDrive C', '(Get-ChildItem Downloads\\installateurs -Recurse | Measure-Object Length -Sum).Sum / 1MB', 'Remove-Item Downloads\\installateurs\\jeu-demo.iso', 'Get-PSDrive C'],
  },
  'fichiers/tar': { all: ['tar -czf documents.tar.gz Documents', 'tar -tzf documents.tar.gz', 'mkdir restauration', 'tar -xzf documents.tar.gz -C restauration'] },
  'fichiers/zip': {
    all: ['zip -r affiches.zip affiches', 'unzip -l Downloads/voyage.zip', 'unzip Downloads/voyage.zip -d voyage'],
    windows: ['Compress-Archive affiches affiches.zip', 'tar -tf Downloads\\voyage.zip', 'Expand-Archive Downloads\\voyage.zip voyage'],
  },
  'fichiers/find': {
    all: ["find . -name '*.md'", 'find . -type d', "find . -name '.env'"],
    windows: ['Get-ChildItem -Recurse -Filter *.md -Name', 'Get-ChildItem -Recurse -Directory -Name', 'Get-ChildItem -Recurse -Filter .env -Name'],
  },
  'fichiers/mission-fichiers': {
    all: ['mkdir Downloads/factures Downloads/photos', 'mv Downloads/*.pdf Downloads/factures', 'mv Downloads/*.jpg Downloads/photos', 'mv Downloads/notes-reunion.txt Documents', 'rmdir Downloads/ancien', 'find Downloads -type f'],
    windows: ['mkdir Downloads\\factures, Downloads\\photos', 'Move-Item Downloads\\*.pdf Downloads\\factures', 'Move-Item Downloads\\*.jpg Downloads\\photos', 'Move-Item Downloads\\notes-reunion.txt Documents', 'Remove-Item Downloads\\ancien', 'Get-ChildItem Downloads -Recurse -File -Name'],
  },
  // ── lecture ──
  'lecture/cat': { all: ['cat Documents/notes.txt'], windows: ['Get-Content Documents/notes.txt'] },
  'lecture/less': {
    all: ['less Documents/carnet-velo.txt', 'mkdir Spa'],
    windows: ['more Documents\\carnet-velo.txt', 'mkdir Spa'],
  },
  'lecture/head-tail': {
    all: ['head -n 3 Documents/rapport.md'],
    windows: ['Get-Content Documents/rapport.md | Select-Object -First 3'],
  },
  'lecture/grep': {
    all: ['grep important Documents/notes.txt'],
    windows: ['Select-String "important" Documents/notes.txt'],
  },
  'lecture/wc': { all: ['wc -l Documents/rapport.md'], windows: ['(Get-Content Documents/rapport.md).Count'] },
  'lecture/sort': {
    all: ['sort -u Documents/courses.txt', 'sort -rn Documents/depenses.txt'],
    windows: ['Get-Content Documents/courses.txt | Sort-Object -Unique', 'Get-Content Documents/depenses.txt | Sort-Object { [int]$_ } -Descending'],
  },
  'lecture/uniq': {
    all: ['sort Documents/visites.txt | uniq', 'sort Documents/visites.txt | uniq -c | sort -rn'],
    windows: ['Get-Content Documents/visites.txt | Sort-Object | Get-Unique', 'Get-Content Documents/visites.txt | Group-Object -NoElement | Sort-Object Count -Descending'],
  },
  'lecture/cut': {
    all: ["cut -d';' -f1 Documents/stock.csv", "tail -n +2 Documents/stock.csv | cut -d';' -f3"],
    windows: ["Get-Content Documents/stock.csv | ForEach-Object { $_.Split(';')[0] }", "Get-Content Documents/stock.csv | Select-Object -Skip 1 | ForEach-Object { $_.Split(';')[2] }"],
  },
  'lecture/diff': {
    all: ['diff Documents/config-avant.txt Documents/config-apres.txt', 'diff Documents/config-avant.txt Documents/config-copie.txt'],
    windows: ['Compare-Object (Get-Content Documents/config-avant.txt) (Get-Content Documents/config-apres.txt)', 'Compare-Object (Get-Content Documents/config-avant.txt) (Get-Content Documents/config-copie.txt)'],
  },
  'lecture/mission-lecture': {
    all: ['head -n 3 Documents/ventes.csv', "tail -n +2 Documents/ventes.csv | cut -d',' -f2", "tail -n +2 Documents/ventes.csv | cut -d',' -f2 | sort | uniq -c | sort -rn", "tail -n +2 Documents/ventes.csv | cut -d',' -f3 | sort -rn | head -n 3"],
    windows: ['Get-Content Documents/ventes.csv -TotalCount 3', "Get-Content Documents/ventes.csv | Select-Object -Skip 1 | ForEach-Object { $_.Split(',')[1] }", "Get-Content Documents/ventes.csv | Select-Object -Skip 1 | ForEach-Object { $_.Split(',')[1] } | Group-Object -NoElement | Sort-Object Count -Descending", "Get-Content Documents/ventes.csv | Select-Object -Skip 1 | ForEach-Object { $_.Split(',')[2] } | Sort-Object { [int]$_ } -Descending | Select-Object -First 3"],
  },
  // ── permissions ──
  'permissions/comprendre-permissions': { all: ['ls -l'], windows: ['icacls Documents/notes.txt'] },
  'permissions/chmod': { all: ['chmod +x projets/script.sh'], windows: ['Set-ExecutionPolicy -Scope CurrentUser RemoteSigned'] },
  'permissions/droits-dossiers': {
    all: ['ls -ld club', 'chmod 750 club', 'cat club/planning.txt'],
    windows: ['icacls club', 'icacls club /grant "Users:(OI)(CI)(RX)"', 'icacls club\\planning.txt'],
  },
  'permissions/chown': { all: ['ls -l Documents', 'sudo chown user Documents/rapport.txt'], windows: ['Get-ChildItem Documents', 'Get-Acl Documents/rapport.md'] },
  'permissions/sudo': { all: ['sudo whoami'], windows: ['whoami'] },
  'permissions/suid-sgid-sticky': {
    all: ['ls -l /usr/bin/sudo', 'find /usr -perm -4000', 'sudo chmod u-s /usr/local/bin/sauvegarde', 'find /usr -perm -4000'],
    windows: ['Get-Service', 'icacls Documents/notes.txt', 'Get-Acl Documents/notes.txt', 'whoami'],
  },
  'permissions/security-permissions': {
    all: ['ls -l ~/.ssh', 'chmod 600 ~/.ssh/id_ed25519'],
    windows: ['icacls $HOME/.ssh/id_ed25519', 'icacls $HOME/.ssh/id_ed25519 /remove "Users"'],
  },
  'permissions/mission-permissions': {
    all: ['ls -l', 'chmod 600 acces.txt', 'chmod u+x relance.sh', 'sudo chown user comptes.txt', 'chmod go-w factures'],
    windows: ['icacls acces.txt', 'icacls acces.txt /remove "Everyone"', 'Set-ExecutionPolicy RemoteSigned -Scope CurrentUser', 'takeown /f comptes.txt', 'icacls factures /remove "Everyone"'],
  },
  // ── processus ──
  'processus/ps': { all: ['ps'], windows: ['Get-Process'] },
  'processus/kill': { all: ['ps', 'kill 3107'], windows: ['Get-Process', 'Stop-Process -Id 3107'] },
  'processus/top': {
    linux: ['ps aux --sort=-%mem | head -5'],
    macos: ['ps aux | sort -k3rn | head -5'],
    windows: ['Get-Process | Sort-Object WorkingSet -Descending | Select-Object -First 5'],
  },
  'processus/background': {
    all: ['sleep 600', '^C', 'sleep 600 &', 'jobs', 'kill %1'],
    windows: ['Start-Sleep 600', '^C', 'Start-Job { Start-Sleep 600 }', 'Get-Job', 'Stop-Job -Id 1'],
  },
  'processus/mission-processus': {
    linux: ['ps aux --sort=-%cpu', 'kill 4410', 'ps aux --sort=-%mem', 'killall synchro', 'ps aux'],
    macos: ['ps aux | sort -k3rn', 'kill 4410', 'ps aux | sort -k4rn', 'killall synchro', 'ps aux'],
    windows: ['Get-Process | Sort-Object CPU -Descending', 'Stop-Process -Id 4410', 'Get-Process | Sort-Object WorkingSet -Descending', 'Stop-Process -Name synchro', 'Get-Process'],
  },
  // ── redirection ──
  'redirection/redirection-sortie': {
    all: ['echo "Bonjour le monde!" > bonjour.txt'],
    windows: ['Write-Output "Bonjour le monde!" > bonjour.txt'],
  },
  'redirection/pipes': { all: ['ls | wc -l'], windows: ['Get-ChildItem | Measure-Object'] },
  'redirection/stderr': {
    all: ['ls fichier-inexistant 2> erreurs.txt', 'cat erreurs.txt'],
    windows: ['Get-Item fichier-inexistant 2> erreurs.txt', 'Get-Content erreurs.txt'],
  },
  'redirection/tee': {
    all: ['ls | tee ma-liste.txt'],
    windows: ['Get-ChildItem | Tee-Object -FilePath ma-liste.txt'],
  },
  'redirection/mission-redirection': {
    all: ['grep -h ERREUR lundi.log mardi.log > erreurs.txt', 'grep -c ERREUR erreurs.txt >> erreurs.txt', 'cat lundi.log mardi.log mercredi.log > tout.txt 2> manque.txt', 'grep "lecteur de carte" tout.txt | tee lecteur.txt'],
    windows: ['Get-Content lundi.log, mardi.log | Select-String ERREUR > erreurs.txt', '(Select-String ERREUR erreurs.txt).Count >> erreurs.txt', 'Get-Content lundi.log, mardi.log, mercredi.log > tout.txt 2> manque.txt', 'Get-Content tout.txt | Select-String "lecteur de carte" | Tee-Object lecteur.txt'],
  },
  // ── variables ──
  'variables/env-vars': { all: ['export GREETING=Hello'], windows: ['$env:GREETING = "Hello"'] },
  'variables/path-variable': { all: ['echo $PATH'], windows: ['echo $env:PATH'] },
  'variables/shell-config': { linux: ['cat ~/.bashrc'], macos: ['cat ~/.zshrc'], windows: ['cat $PROFILE'] },
  'scripts/conditions': {
    all: ['if [ -f sauvegarde.zip ]; then echo "OK"; else echo "ABSENT"; fi', "echo 'if [ -f sauvegarde.zip ]; then echo \"OK\"; else echo \"ABSENT\"; fi' > verifier.sh", 'bash verifier.sh', 'touch sauvegarde.zip', 'bash verifier.sh'],
    windows: ['if (Test-Path sauvegarde.zip) { "OK" } else { "ABSENT" }', "Set-Content verifier.ps1 'if (Test-Path sauvegarde.zip) { \"OK\" } else { \"ABSENT\" }'", '.\\verifier.ps1', 'New-Item sauvegarde.zip', '.\\verifier.ps1'],
  },
  'scripts/boucles': {
    all: ['for f in *.conf; do echo "Backup $f"; done', 'for f in *.conf; do cp "$f" "$f.bak"; done', 'for i in {1..4}; do mkdir "semaine-$i"; done'],
    windows: [
      'foreach ($f in Get-ChildItem *.conf) { "Backup $($f.Name)" }',
      'foreach ($f in Get-ChildItem *.conf) { Copy-Item $f.Name "$($f.Name).bak" }',
      'foreach ($i in 1..4) { mkdir "semaine-$i" }',
    ],
  },
  'scripts/arguments': {
    all: [
      "echo 'if [ ! -f \"$1\" ]; then echo \"STOP\"; exit 1; fi' > archiver.sh",
      "echo 'cp \"$1\" archives/' >> archiver.sh",
      'bash archiver.sh contrat.txt',
      'bash archiver.sh fantome.txt',
      'echo $?',
    ],
    windows: [
      "Set-Content archiver.ps1 'if (-not (Test-Path $args[0])) { \"STOP\"; exit 1 }'",
      "Add-Content archiver.ps1 'Copy-Item $args[0] archives'",
      '.\\archiver.ps1 contrat.txt',
      '.\\archiver.ps1 fantome.txt',
      '$LASTEXITCODE',
    ],
  },
  'scripts/renommer': {
    all: [
      'for f in *.jpeg; do echo mv "$f" "mariage-$f"; done',
      'for f in *.jpeg; do mv "$f" "mariage-$f"; done',
      'for f in *.jpeg; do mv "$f" "${f%.jpeg}.jpg"; done',
    ],
    windows: [
      'Get-ChildItem *.jpeg | Rename-Item -NewName { "mariage-$($_.Name)" } -WhatIf',
      'Get-ChildItem *.jpeg | Rename-Item -NewName { "mariage-$($_.Name)" }',
      "Get-ChildItem *.jpeg | Rename-Item -NewName { $_.Name -replace '\\.jpeg$', '.jpg' }",
    ],
  },
  'scripts/lire-une-liste': {
    all: [
      'while read -r nom; do echo "Badge $nom"; done < eleves.txt',
      'while read -r nom; do mkdir -p "classe/$nom"; done < eleves.txt',
      "echo 'while read -r nom; do mkdir -p \"classe/$nom\"; done < \"$1\"' > rentree.sh",
      'bash rentree.sh nouveaux.txt',
    ],
    windows: [
      'foreach ($nom in Get-Content eleves.txt) { "Badge $nom" }',
      'foreach ($nom in Get-Content eleves.txt) { mkdir "classe/$nom" }',
      "Set-Content rentree.ps1 'foreach ($nom in Get-Content $args[0]) { mkdir \"classe/$nom\" }'",
      '.\\rentree.ps1 nouveaux.txt',
    ],
  },
  'scripts/mission-scripts': {
    all: [
      'for f in *.csv; do if [ ! -f "$f.bak" ]; then echo "$f"; fi; done',
      'for f in *.csv; do if [ ! -f "$f.bak" ]; then cp "$f" "$f.bak"; fi; done',
      "echo 'if [ -f \"$1.bak\" ]; then exit 0; else exit 1; fi' > controle.sh",
      'bash controle.sh stock.csv; echo $?',
      'bash controle.sh paie.csv; echo $?',
    ],
    windows: [
      'foreach ($f in Get-ChildItem *.csv) { if (-not (Test-Path "$($f.Name).bak")) { $f.Name } }',
      'foreach ($f in Get-ChildItem *.csv) { if (-not (Test-Path "$($f.Name).bak")) { Copy-Item $f.Name "$($f.Name).bak" } }',
      "Set-Content controle.ps1 'if (Test-Path \"$($args[0]).bak\") { exit 0 } else { exit 1 }'",
      '.\\controle.ps1 stock.csv; $LASTEXITCODE',
      '.\\controle.ps1 paie.csv; $LASTEXITCODE',
    ],
  },
  'donnees/remplacer': {
    all: ["sed 's/http:/https:/g' site.conf", "sed -i.bak 's/http:/https:/g' site.conf", "sed -i.v2 's/port=[0-9][0-9]*/port=443/' site.conf"],
    windows: [
      "(Get-Content site.conf) -replace 'http:', 'https:'",
      "Copy-Item site.conf site.conf.bak; (Get-Content site.conf) -replace 'http:', 'https:' | Set-Content site.conf",
      "(Get-Content site.conf) -replace 'port=\\d+', 'port=443' | Set-Content site.conf",
    ],
  },
  'donnees/colonnes': {
    all: ["awk -F';' '{ print $2, $4 }' factures.csv", "awk -F';' 'NR > 1 && $4 > 100' factures.csv", "awk -F';' 'NR == 1 || $3 == \"Liège\"' factures.csv > liege.csv"],
    windows: [
      "Import-Csv factures.csv -Delimiter ';' | Select-Object client, montant",
      "Import-Csv factures.csv -Delimiter ';' | Where-Object { [int]$_.montant -gt 100 }",
      "Import-Csv factures.csv -Delimiter ';' | Where-Object ville -eq 'Liège' | Export-Csv liege.csv -Delimiter ';'",
    ],
  },
  'donnees/calculer': {
    all: [
      "awk -F';' '{ total += $4 } END { print total }' ventes.csv",
      "awk -F';' '$2 == \"Lina\" { total += $4 } END { print total }' ventes.csv",
      "awk -F';' 'NR > 1 { total += $4; n++ } END { print total / n }' ventes.csv",
      "awk -F';' 'NR > 1 { t[$2] += $4 } END { for (nom in t) print nom, t[nom] }' ventes.csv | sort",
    ],
    windows: [
      "$ventes = Import-Csv ventes.csv -Delimiter ';'; ($ventes | Measure-Object montant -Sum).Sum",
      "($ventes | Where-Object vendeur -eq 'Lina' | Measure-Object montant -Sum).Sum",
      '($ventes | Measure-Object montant -Average).Average',
      '$ventes | Group-Object vendeur | ForEach-Object { "$($_.Name) $(($_.Group | Measure-Object montant -Sum).Sum)" }',
    ],
  },
  'donnees/python': {
    all: [
      'python3 total.py',
      `sed -i.bak 's/delimiter=","/delimiter=";"/' total.py && python3 total.py`,
      `sed -i.v2 's/ligne\\["montant"\\]/int(ligne["montant"])/' total.py && python3 total.py`,
      'python3 total.py > total.txt',
    ],
    windows: [
      'python total.py',
      `(Get-Content total.py) -replace 'delimiter=","', 'delimiter=";"' | Set-Content total.py; python total.py`,
      `(Get-Content total.py) -replace 'ligne\\["montant"\\]', 'int(ligne["montant"])' | Set-Content total.py; python total.py`,
      'python total.py > total.txt',
    ],
  },
  'donnees/mission-donnees': {
    all: [
      "cut -d';' -f3 ventes-s10.csv | sort | uniq -c",
      "sed 's/Liege/Liège/' ventes-s10.csv > propre.csv",
      "awk -F';' '$5 == \"payee\" { t[$3] += $4 } END { for (v in t) print v, t[v] }' propre.csv | sort > rapport.txt",
      "grep payee propre.csv | sort -t';' -k 4 -rn | head -3",
      "sed 's/Liege/Liège/' ventes-s11.csv | awk -F';' '$5 == \"payee\" { t[$3] += $4 } END { for (v in t) print v, t[v] }' | sort > rapport-s11.txt",
    ],
    windows: [
      "Import-Csv ventes-s10.csv -Delimiter ';' | Group-Object ville -NoElement",
      "(Get-Content ventes-s10.csv) -replace 'Liege', 'Liège' | Set-Content propre.csv",
      "Import-Csv propre.csv -Delimiter ';' | Where-Object statut -eq 'payee' | Group-Object ville | ForEach-Object { \"$($_.Name) $(($_.Group | Measure-Object montant -Sum).Sum)\" } | Set-Content rapport.txt",
      "Import-Csv propre.csv -Delimiter ';' | Where-Object statut -eq 'payee' | Sort-Object { [int]$_.montant } -Descending | Select-Object -First 3",
      "(Get-Content ventes-s11.csv) -replace 'Liege', 'Liège' | ConvertFrom-Csv -Delimiter ';' | Where-Object statut -eq 'payee' | Group-Object ville | ForEach-Object { \"$($_.Name) $(($_.Group | Measure-Object montant -Sum).Sum)\" } | Set-Content rapport-s11.txt",
    ],
  },
  'personnaliser/raccourcis': {
    linux: ['cp ~/.bashrc ~/.bashrc.bak', `echo "alias pro='cd ~/projets'" >> ~/.bashrc`, 'source ~/.bashrc', 'pro'],
    macos: ['cp ~/.zshrc ~/.zshrc.bak', `echo "alias pro='cd ~/projets'" >> ~/.zshrc`, 'source ~/.zshrc', 'pro'],
    windows: ['Copy-Item $PROFILE profil.bak', "Add-Content $PROFILE 'function pro { Set-Location ~/projets }'", '. $PROFILE', 'pro'],
  },
  'personnaliser/invite': {
    linux: [
      String.raw`PS1='\W > '`,
      String.raw`PS1='\[\e[32m\]\W\[\e[0m\] > '`,
      String.raw`echo "PS1='\[\e[32m\]\W\[\e[0m\] > '" >> ~/.bashrc`,
      'source ~/.bashrc',
    ],
    macos: ["PROMPT='%1~ > '", "PROMPT='%F{green}%1~%f > '", `echo "PROMPT='%F{green}%1~%f > '" >> ~/.zshrc`, 'source ~/.zshrc'],
    windows: [
      'function prompt { "$(Split-Path -Leaf $PWD) > " }',
      'function prompt { "$($PSStyle.Foreground.Green)$(Split-Path -Leaf $PWD)$($PSStyle.Reset) > " }',
      `Add-Content $PROFILE 'function prompt { "$($PSStyle.Foreground.Green)$(Split-Path -Leaf $PWD)$($PSStyle.Reset) > " }'`,
      '. $PROFILE',
    ],
  },
  'personnaliser/themes': {
    linux: [
      `echo 'eval "$(starship init bash)"' >> ~/.bashrc && source ~/.bashrc`, 'starship preset gruvbox-rainbow -o ~/.config/starship.toml',
      'cd ~/projets', `echo "alias menu='cat ~/memo.txt'" >> ~/.bashrc && source ~/.bashrc`, 'menu',
    ],
    macos: [
      'omz theme set agnoster', 'omz plugin enable history',
      'cd ~/projets', `echo "alias menu='cat ~/memo.txt'" >> ~/.zshrc && source ~/.zshrc`, 'menu',
    ],
    windows: [
      `oh-my-posh init pwsh --config 'jandedobbeleer' | Invoke-Expression`,
      `Add-Content $PROFILE "oh-my-posh init pwsh --config 'jandedobbeleer' | Invoke-Expression"; . $PROFILE`,
      'cd ~/projets', "Add-Content $PROFILE 'function menu { Get-Content ~/memo.txt }'; . $PROFILE", 'menu',
    ],
  },

  'personnaliser/theme-perso': {
    linux: [
      "starship config format '$directory$git_branch$character'", "starship config directory.style 'bg:#334155 fg:#e2e8f0'",
      "starship config git_branch.style '#7dd3fc'", "starship config character.success_symbol '[>](#94a3b8)'", 'cd ~/projets',
    ],
    macos: [
      `echo "PROMPT='%K{#334155}%F{#e2e8f0} %1~ %f%k '" > ~/.oh-my-zsh/custom/themes/moi.zsh-theme`, 'omz theme set moi',
      String.raw`echo "PROMPT+='\$(git_prompt_info)> '" >> ~/.oh-my-zsh/custom/themes/moi.zsh-theme && omz reload`,
      `echo "ZSH_THEME_GIT_PROMPT_PREFIX='%F{#7dd3fc}'; ZSH_THEME_GIT_PROMPT_SUFFIX='%f '" >> ~/.oh-my-zsh/custom/themes/moi.zsh-theme && omz reload`,
      'cd ~/projets',
    ],
    windows: [
      'oh-my-posh config export --config jandedobbeleer --output ~/moi.omp.json',
      'Add-Content $PROFILE "oh-my-posh init pwsh --config ~/moi.omp.json | Invoke-Expression"; . $PROFILE',
      "(Get-Content ~/moi.omp.json) -replace '#ff479c', '#334155' | Set-Content ~/moi.omp.json; . $PROFILE",
      "(Get-Content ~/moi.omp.json) -replace '#c386f1', '#475569' -replace '#fffb38', '#7dd3fc' | Set-Content ~/moi.omp.json; . $PROFILE",
      'cd ~/projets',
    ],
  },

  'securite-offensive/methode-pentest': {
    linux: ['echo "Scope: boulangerie.example" > test.log', 'whoami >> test.log', 'date >> test.log', 'cat test.log'],
    macos: ['echo "Scope: boulangerie.example" > test.log', 'whoami >> test.log', 'date >> test.log', 'cat test.log'],
    windows: ['echo "Scope: boulangerie.example" > test.log', 'whoami >> test.log', 'Get-Date >> test.log', 'Get-Content test.log'],
  },
  'securite-offensive/reconnaissance': {
    linux: ['id', 'cat /etc/os-release', 'grep bash /etc/passwd'],
    macos: ['id', 'uname -a', 'ps aux'],
    windows: ['whoami', 'Get-ChildItem C:\\Users', 'Get-Process'],
  },
  'securite-offensive/chasse-aux-secrets': {
    linux: ['find /var/www -name "*.bak"', 'grep -ri pass /var/www', 'sudo rm /var/www/site/.env.bak', 'sudo chmod 640 /var/www/site/config.php'],
    macos: ['find /var/www -name "*.bak"', 'grep -ri pass /var/www', 'sudo rm /var/www/site/.env.bak', 'sudo chmod 640 /var/www/site/config.php'],
    windows: ['Get-ChildItem -Recurse -Force -Filter *.bak site', 'Select-String -Path site\\.env.bak -Pattern pass', 'Remove-Item site\\.env.bak', 'Get-ChildItem -Force site'],
  },
  'securite-offensive/encoder-hacher-chiffrer': {
    linux: ['cat audit/config.bak', 'echo U29sZWlsMjAyNg== | base64 -d', 'cat audit/agent.sh.sha256', 'sha256sum audit/agent.sh', 'rm audit/agent.sh'],
    macos: ['cat audit/config.bak', 'echo U29sZWlsMjAyNg== | base64 -d', 'cat audit/agent.sh.sha256', 'shasum -a 256 audit/agent.sh', 'rm audit/agent.sh'],
    windows: [
      'Get-Content audit\\config.bak',
      '[Text.Encoding]::UTF8.GetString([Convert]::FromBase64String("U29sZWlsMjAyNg=="))',
      'Get-Content audit\\agent.ps1.sha256',
      'Get-FileHash audit\\agent.ps1',
      'Remove-Item audit\\agent.ps1',
    ],
  },
  'securite-offensive/elevation-privileges': {
    linux: ['cat /etc/crontab', 'ls -l /usr/local/bin/backup.sh', 'sudo chmod 755 /usr/local/bin/backup.sh', 'ls -l /usr/local/bin/backup.sh'],
    macos: ['cat /Library/LaunchDaemons/example.boulangerie.backup.plist', 'ls -l /usr/local/bin/backup.sh', 'sudo chmod 755 /usr/local/bin/backup.sh', 'ls -l /usr/local/bin/backup.sh'],
    windows: [
      'Get-Content C:\\Windows\\System32\\Tasks\\Backup',
      'icacls C:\\ProgramData\\Backup\\backup.ps1',
      'icacls C:\\ProgramData\\Backup\\backup.ps1 /remove:g Users',
      'icacls C:\\ProgramData\\Backup\\backup.ps1',
    ],
  },
  'securite-offensive/web-ligne-de-commande': {
    all: ['curl -I http://boulangerie.example', 'curl http://boulangerie.example/robots.txt', 'curl http://boulangerie.example/backup/site.sql', 'sudo rm /var/www/site/backup/site.sql', 'curl -I http://boulangerie.example/backup/site.sql'],
    windows: ['curl.exe -I http://boulangerie.example', 'curl.exe http://boulangerie.example/robots.txt', 'curl.exe http://boulangerie.example/backup/site.sql', 'Remove-Item site\\backup\\site.sql', 'curl.exe -I http://boulangerie.example/backup/site.sql'],
  },
  'securite-offensive/durcir-une-machine': {
    all: [
      'sudo sshd -T | grep permitrootlogin',
      'echo "PermitRootLogin no" | sudo tee /etc/ssh/sshd_config.d/10-durcir.conf',
      'echo "PasswordAuthentication no" | sudo tee -a /etc/ssh/sshd_config.d/10-durcir.conf',
      'sudo sshd -T | grep -E "permitrootlogin|passwordauthentication"',
    ],
    windows: ['Get-NetFirewallProfile -Name Public', 'Set-NetFirewallProfile -Name Public -Enabled True', 'Set-NetFirewallProfile -Name Public -LogBlocked True', 'Get-NetFirewallProfile -Name Public'],
  },
  'securite-offensive/rapport-pentest': {
    linux: ['cat notes.txt', 'grep -v Soleil2026 notes.txt > rapport.md', 'echo "Retest: 3/3" >> rapport.md', 'sha256sum rapport.md', 'rm notes.txt'],
    macos: ['cat notes.txt', 'grep -v Soleil2026 notes.txt > rapport.md', 'echo "Retest: 3/3" >> rapport.md', 'shasum -a 256 rapport.md', 'rm notes.txt'],
    windows: ['Get-Content notes.txt', 'Get-Content notes.txt | Where-Object { $_ -notmatch "Soleil2026" } > rapport.md', 'echo "Retest: 3/3" >> rapport.md', 'Get-FileHash rapport.md', 'Remove-Item notes.txt'],
  },
  'securite-offensive/mission-atelier-soir': {
    linux: ['echo "Permis : partage. Interdit : salaires" >> ~/carnet.md', 'echo "photos.sh : tout le monde peut le modifier, le serveur le lance" >> ~/carnet.md', 'sha256sum /srv/partage/scripts/photos.sh >> ~/carnet.md', 'echo "Script : photos.sh" > ~/alerte.md && echo "Danger : un inconnu peut lui faire faire ce qu\'il veut" >> ~/alerte.md && echo "Correction : seul root doit pouvoir le modifier" >> ~/alerte.md'],
    macos: ['echo "Permis : partage. Interdit : salaires" >> ~/carnet.md', 'echo "photos.sh : tout le monde peut le modifier, le serveur le lance" >> ~/carnet.md', 'shasum -a 256 /Volumes/partage/scripts/photos.sh >> ~/carnet.md', 'echo "Script : photos.sh" > ~/alerte.md && echo "Danger : un inconnu peut lui faire faire ce qu\'il veut" >> ~/alerte.md && echo "Correction : seul root doit pouvoir le modifier" >> ~/alerte.md'],
    windows: ['echo "Permis : partage. Interdit : salaires" >> ~\\carnet.md', 'echo "photos.ps1 : tout le monde peut le modifier, le serveur le lance" >> ~\\carnet.md', 'Get-FileHash C:\\Partage\\scripts\\photos.ps1 >> ~\\carnet.md', 'echo "Script : photos.ps1" > ~\\alerte.md; echo "Danger : un inconnu peut lui faire faire ce qu\'il veut" >> ~\\alerte.md; echo "Correction : retirer au groupe Users le droit de le modifier" >> ~\\alerte.md'],
  },
  // ── journaux ──
  'journaux/lire-un-journal': {
    linux: ['sudo journalctl -n 5', 'sudo journalctl -u ssh', 'sudo journalctl -p err'],
    macos: ['tail -n 5 journaux/serveur.log', 'grep sshd journaux/serveur.log', 'grep "Failed to start" journaux/serveur.log'],
    windows: ['Get-WinEvent -LogName System -MaxEvents 5', 'Get-WinEvent -LogName Security', "Get-WinEvent -FilterHashtable @{ LogName='System'; Level=2 }"],
  },
  'journaux/connexions': {
    all: ['who', 'last deploy', 'last deploy > preuves.txt'],
    windows: ['query user', "Get-WinEvent -FilterHashtable @{ LogName='Security'; Id=4624 } | Format-List", "Get-WinEvent -FilterHashtable @{ LogName='Security'; Id=4624 } | Format-List > preuves.txt"],
  },
  'journaux/force-brute': {
    all: [
      'grep -c "Failed password" journaux/ssh.log',
      'grep "Failed password" journaux/ssh.log | grep -oE "from [0-9.]+" | sort | uniq -c | sort -rn',
      'grep "Accepted" journaux/ssh.log | grep "203.0.113.66"',
    ],
    windows: [
      '(Select-String "Failed password" journaux/ssh.log).Count',
      "Select-String \"Failed password\" journaux/ssh.log | ForEach-Object { ($_ -split ' ')[-4] } | Group-Object | Sort-Object Count -Descending",
      'Select-String "Accepted" journaux/ssh.log | Select-String "203.0.113.66"',
    ],
  },
  'journaux/journal-web': {
    all: [
      "cut -d ' ' -f 1 journaux/access.log | sort | uniq -c | sort -rn",
      "grep \"203.0.113.66\" journaux/access.log | grep '\" 200 '",
      'grep "site.sql" journaux/access.log',
    ],
    windows: [
      "Get-Content journaux/access.log | ForEach-Object { ($_ -split ' ')[0] } | Group-Object | Sort-Object Count -Descending",
      "Select-String \"203.0.113.66\" journaux/access.log | Select-String '\" 200 '",
      'Select-String "site.sql" journaux/access.log',
    ],
  },
  'journaux/mission-enquete': {
    linux: ['echo "Adresse : 198.51.100.140" > incident.md', 'echo "Compte : claire" >> incident.md', 'echo "Heure : 03:47" >> incident.md', 'sha256sum journaux/ssh.log journaux/access.log > empreintes.txt'],
    macos: ['echo "Adresse : 198.51.100.140" > incident.md', 'echo "Compte : claire" >> incident.md', 'echo "Heure : 03:47" >> incident.md', 'shasum -a 256 journaux/ssh.log journaux/access.log > empreintes.txt'],
    windows: ['echo "Adresse : 198.51.100.140" > incident.md', 'echo "Compte : claire" >> incident.md', 'echo "Heure : 03:47" >> incident.md', 'Get-FileHash journaux/*.log > empreintes.txt'],
  },
  'journaux/mission-atelier-matin': {
    linux: ['grep -vE "testeur|serveur" ~/acces.log > ~/a-expliquer.txt', 'mkdir -p ~/preuves && cp /srv/partage/scripts/photos.sh ~/preuves/ && sha256sum ~/preuves/photos.sh > ~/preuves/empreinte.txt', 'cp /srv/partage/sauvegardes/23h/photos.sh /srv/partage/scripts/photos.sh', 'sudo chmod 755 /srv/partage/scripts/photos.sh', 'echo "photos.sh a été modifié à 03:12 avec le compte stagiaire : il faut bloquer ce compte" > ~/incident.md'],
    macos: ['grep -vE "testeur|serveur" ~/acces.log > ~/a-expliquer.txt', 'mkdir -p ~/preuves && cp /Volumes/partage/scripts/photos.sh ~/preuves/ && shasum -a 256 ~/preuves/photos.sh > ~/preuves/empreinte.txt', 'cp /Volumes/partage/sauvegardes/23h/photos.sh /Volumes/partage/scripts/photos.sh', 'sudo chmod 755 /Volumes/partage/scripts/photos.sh', 'echo "photos.sh a été modifié à 03:12 avec le compte stagiaire : il faut bloquer ce compte" > ~/incident.md'],
    windows: ['Get-Content ~\\acces.log | Where-Object { $_ -notmatch "testeur|serveur" } > ~\\a-expliquer.txt', 'mkdir -Force ~\\preuves; Copy-Item C:\\Partage\\scripts\\photos.ps1 ~\\preuves; Get-FileHash ~\\preuves\\photos.ps1 > ~\\preuves\\empreinte.txt', 'Copy-Item C:\\Partage\\sauvegardes\\23h\\photos.ps1 C:\\Partage\\scripts', 'icacls C:\\Partage\\scripts\\photos.ps1 /remove:g Users', 'echo "photos.ps1 a été modifié à 03:12 avec le compte stagiaire : il faut bloquer ce compte" > ~\\incident.md'],
  },
  'securite-reseau/adresses-reseau': {
    linux: ['ip -br a', 'echo "Pour Claire : 192.168.1.20" > reseau.txt', 'echo "Passerelle : 192.168.1.1" >> reseau.txt'],
    macos: ['ifconfig', 'echo "Pour Claire : 192.168.1.20" > reseau.txt', 'echo "Passerelle : 192.168.1.1" >> reseau.txt'],
    windows: ['ipconfig', 'echo "Pour Claire : 192.168.1.20" > reseau.txt', 'echo "Passerelle : 192.168.1.1" >> reseau.txt'],
  },
  'securite-reseau/ports-exposes': {
    linux: ['sudo ss -t -l -n -p', 'echo "Port ouvert à tous : 6379" > constat.md', 'echo "Programme : redis-server" >> constat.md'],
    macos: ['sudo lsof -i -P -n', 'echo "Port ouvert à tous : 6379" > constat.md', 'echo "Programme : redis-ser" >> constat.md'],
    windows: ['Get-NetTCPConnection -State Listen', 'echo "Port ouvert à tous : 6379" > constat.md', 'echo "Programme : redis-server" >> constat.md'],
  },
  'securite-reseau/dns-domaines-trompeurs': {
    all: ['dig +short TXT fournil.example', 'echo "Serveur non autorisé : 198.51.100.77" > verdict.txt', 'echo "Domaine trompeur : fourni1.example" >> verdict.txt'],
    windows: ['Resolve-DnsName fournil.example -Type TXT', 'echo "Serveur non autorisé : 198.51.100.77" > verdict.txt', 'echo "Domaine trompeur : fourni1.example" >> verdict.txt'],
  },
  'securite-reseau/empreinte-serveur': {
    all: ['ssh-keyscan -t ed25519 web.fournil.example sauvegarde.fournil.example > cles.txt', 'ssh-keygen -lf cles.txt', 'echo "sauvegarde.fournil.example" > alerte.txt'],
  },
  'securite-reseau/pare-feu': {
    linux: ['sudo ufw status', 'sudo ufw allow 22/tcp && sudo ufw allow 443/tcp', 'sudo ufw enable', 'sudo ufw status'],
    macos: [
      '/usr/libexec/ApplicationFirewall/socketfilterfw --getglobalstate',
      'sudo /usr/libexec/ApplicationFirewall/socketfilterfw --setglobalstate on',
      'sudo /usr/libexec/ApplicationFirewall/socketfilterfw --setstealthmode on',
      '/usr/libexec/ApplicationFirewall/socketfilterfw --getstealthmode',
    ],
    windows: [
      'Get-NetFirewallRule -DisplayName "PostgreSQL*"',
      'Disable-NetFirewallRule -DisplayName "PostgreSQL 5432"',
      'New-NetFirewallRule -DisplayName "Bloquer 5432" -Direction Inbound -Protocol TCP -LocalPort 5432 -Action Block',
      'Get-NetFirewallRule -DisplayName "Bloquer 5432"',
    ],
  },
  'securite-reseau/mission-reseau': {
    linux: ['echo "Port ouvert à tous : 3306" > audit.md', 'echo "Mauvaise empreinte : stock.librairie.example" >> audit.md', 'echo "Expéditeur non autorisé : 198.51.100.9" >> audit.md', 'sudo ufw allow 22/tcp && sudo ufw allow 443/tcp && sudo ufw enable'],
    macos: ['echo "Port ouvert à tous : 3306" > audit.md', 'echo "Mauvaise empreinte : stock.librairie.example" >> audit.md', 'echo "Expéditeur non autorisé : 198.51.100.9" >> audit.md', 'sudo /usr/libexec/ApplicationFirewall/socketfilterfw --setglobalstate on && sudo /usr/libexec/ApplicationFirewall/socketfilterfw --setstealthmode on'],
    windows: ['echo "Port ouvert à tous : 3306" > audit.md', 'echo "Mauvaise empreinte : stock.librairie.example" >> audit.md', 'echo "Expéditeur non autorisé : 198.51.100.9" >> audit.md', 'New-NetFirewallRule -DisplayName "Bloquer 3306" -Direction Inbound -Protocol TCP -LocalPort 3306 -Action Block'],
  },
  'securite-reseau/pc-pirate': {
    linux: ['nmcli networking off', 'echo "teleaide attend des ordres" > ~/incident.md && date >> ~/incident.md', 'kill 3120', 'mkdir -p ~/quarantaine && mv ~/.config/autostart/teleaide.desktop ~/quarantaine/', 'cp -r ~/photos ~/Documents ~/incident.md /media/user/CLE-USB/'],
    macos: ['networksetup -setairportpower en0 off', 'echo "teleaide attend des ordres" > ~/incident.md && date >> ~/incident.md', 'kill 3120', 'mkdir -p ~/quarantaine && mv ~/Library/LaunchAgents/com.teleaide.agent.plist ~/quarantaine/', 'cp -r ~/photos ~/Documents ~/incident.md /Volumes/CLE-USB/'],
    windows: ['Disable-NetAdapter -Name "Wi-Fi"', 'echo "teleaide attend des ordres" > ~\\incident.md; Get-Date >> ~\\incident.md', 'Stop-Process -Id 3120', 'mkdir -Force ~\\quarantaine; Move-Item "~\\AppData\\Roaming\\Microsoft\\Windows\\Start Menu\\Programs\\Startup\\teleaide.cmd" ~\\quarantaine', 'Copy-Item -Recurse ~\\photos E:\\; Copy-Item -Recurse ~\\Documents E:\\; Copy-Item ~\\incident.md E:\\'],
  },
  'variables/shell-history': {
    linux: ['cat /home/alice/.bash_history', 'sudo chmod 600 /home/alice/.bash_history', 'ls -l /home/alice/.bash_history'],
    macos: ['cat /Users/alice/.zsh_history', 'sudo chmod 600 /Users/alice/.zsh_history', 'ls -l /Users/alice/.zsh_history'],
    windows: [
      'Get-Content AppData\\Roaming\\Microsoft\\Windows\\PowerShell\\PSReadLine\\ConsoleHost_history.txt',
      'Remove-Item AppData\\Roaming\\Microsoft\\Windows\\PowerShell\\PSReadLine\\ConsoleHost_history.txt',
      'Get-History',
    ],
  },
  'variables/dotenv': { all: ['cd projets', 'cat .env'], windows: ['cd projets', 'Get-Content .env'] },
  'variables/scripts': {
    all: ['cd projets', './script.sh', "echo 'date' > mon-script.sh", 'chmod +x mon-script.sh', './mon-script.sh'],
    windows: ['cd projets', 'bash script.sh', "Set-Content mon-script.ps1 'Get-Date'", 'Set-ExecutionPolicy -Scope CurrentUser RemoteSigned', '.\\mon-script.ps1'],
  },
  'variables/cron': { all: ['crontab -l'], windows: ['Get-ScheduledTask'] },
  'variables/mission-variables': {
    linux: ['export EQUIPE=compta', `echo 'echo "Bilan de $EQUIPE"' > bilan.sh`, 'bash bilan.sh', 'export EQUIPE=ventes && bash bilan.sh', "echo 'export EQUIPE=ventes' >> ~/.bashrc"],
    macos: ['export EQUIPE=compta', `echo 'echo "Bilan de $EQUIPE"' > bilan.sh`, 'bash bilan.sh', 'export EQUIPE=ventes && bash bilan.sh', "echo 'export EQUIPE=ventes' >> ~/.zshrc"],
    windows: ['$env:EQUIPE = "compta"', `'Write-Output "Bilan de $env:EQUIPE"' > bilan.ps1`, 'Set-ExecutionPolicy RemoteSigned -Scope CurrentUser; .\\bilan.ps1', '$env:EQUIPE = "ventes"; .\\bilan.ps1', `'$env:EQUIPE = "ventes"' >> $PROFILE`],
  },
  // ── réseau ──
  'reseau/ping': { all: ['ping example.com'] },
  'reseau/curl': { all: ['curl https://api.github.com'] },
  'reseau/wget': {
    all: ['wget https://example.com/fichier.zip'],
    windows: ['Invoke-WebRequest -Uri https://example.com/fichier.zip -OutFile fichier.zip'],
  },
  'reseau/dns': { all: ['nslookup example.com'] },
  'reseau/ssh': { all: ['ssh-keygen -t ed25519'] },
  'reseau/scp': { all: ['scp Documents/notes.txt user@serveur.example.com:/home/user/'] },
  'reseau/mission-mise-en-ligne': {
    all: ['ping -c 4 serveur.example.com', 'nslookup serveur.example.com > adresse.txt', 'curl -I https://example.com', 'curl -o site-club/logo.png https://example.com/logo.png', 'scp -r site-club user@serveur.example.com:/var/www'],
    windows: ['ping serveur.example.com', 'nslookup serveur.example.com > adresse.txt', 'curl.exe -I https://example.com', 'Invoke-WebRequest https://example.com/logo.png -OutFile site-club\\logo.png', 'scp -r site-club user@serveur.example.com:/var/www'],
  },
  // ── depannage ──
  'depannage/fiche-du-poste': {
    linux: ['hostnamectl', 'uptime > fiche.txt', 'free -h >> fiche.txt'],
    macos: ['sw_vers', 'uptime > fiche.txt', 'echo "8 Go de mémoire" >> fiche.txt'],
    windows: ['Get-ComputerInfo OsName', 'echo "34 jours sans redémarrer" > fiche.txt', 'echo "8 Go de mémoire" >> fiche.txt'],
  },
  'depannage/panne-reseau': {
    linux: ['ping -c 2 192.168.1.1', 'ping -c 2 9.9.9.9', 'nslookup example.com', 'nslookup example.com 9.9.9.9', 'echo "Serveur DNS en panne : 192.168.1.99" > panne.txt'],
    macos: ['ping -c 2 192.168.1.1', 'ping -c 2 9.9.9.9', 'nslookup example.com', 'nslookup example.com 9.9.9.9', 'echo "Serveur DNS en panne : 192.168.1.99" > panne.txt'],
    windows: ['ping 192.168.1.1', 'ping 9.9.9.9', 'nslookup example.com', 'nslookup example.com 9.9.9.9', 'echo "Serveur DNS en panne : 192.168.1.99" > panne.txt'],
  },
  'depannage/services': {
    linux: ['systemctl status cups', 'sudo systemctl start cups', 'systemctl status cups'],
    macos: ['sudo launchctl list | grep cups', 'sudo launchctl kickstart -k system/org.cups.cupsd', 'sudo launchctl list | grep cups'],
    windows: ['Get-Service Spooler', 'Start-Service Spooler', 'Get-Service Spooler'],
  },
  'depannage/mission-poste': {
    linux: ['kill 4127', 'rm archives/sauvegarde-2019.bak', 'sudo systemctl enable --now cups', NADIA],
    macos: ['kill 4127', 'rm archives/sauvegarde-2019.bak', 'sudo launchctl kickstart -k system/org.cups.cupsd', NADIA],
    windows: ['Stop-Process -Id 4127', 'Remove-Item archives/sauvegarde-2019.bak', 'Set-Service Spooler -StartupType Automatic -Status Running', NADIA],
  },
  // ── systeme ── (what follows ⌨ is typed in the editor)
  'administrer/paquets': {
    linux: ['sudo apt update', 'sudo apt install tree', 'sudo apt upgrade'],
    macos: ['brew update', 'brew install tree', 'brew upgrade'],
    windows: ['winget search 7zip', 'winget install 7zip.7zip', 'winget upgrade --all'],
  },
  'administrer/comptes': {
    linux: ['sudo adduser ibernard', 'getent passwd ibernard', 'sudo passwd -l mdupont'],
    macos: ['sudo sysadminctl -addUser ibernard -fullName "Ines Bernard" -password -', 'id ibernard', 'sudo sysadminctl -deleteUser mdupont -keepHome'],
    windows: ['New-LocalUser ibernard -FullName "Ines Bernard"', 'Get-LocalUser ibernard', 'Disable-LocalUser mdupont'],
  },
  'administrer/groupes': {
    linux: ['sudo addgroup compta', 'sudo usermod -aG compta ibernard', 'sudo chown root:compta /srv/compta', 'sudo chmod 770 /srv/compta', 'sudo -u ibernard touch /srv/compta/essai.txt'],
    macos: ['sudo dseditgroup -o create compta', 'sudo dseditgroup -o edit -a ibernard -t user compta', 'sudo chown root:compta /Users/Shared/compta', 'sudo chmod 770 /Users/Shared/compta', 'sudo -u ibernard touch /Users/Shared/compta/essai.txt'],
    windows: ['New-LocalGroup compta', 'Add-LocalGroupMember compta ibernard', 'icacls C:\\Compta /grant "compta:(OI)(CI)M"', 'Get-LocalGroupMember compta', 'icacls C:\\Compta'],
  },
  'administrer/editeur-nano': {
    linux: ['nano borne.conf ⌨<Down*2><End><BS*5>08:30<^O><CR><^X>', 'nano borne.conf ⌨<Down*4><^K><^O><CR><^X>', 'nano borne.conf ⌨<Down*3><End><CR>affichage = grand<^O><CR><^X>'],
    macos: ['nano borne.conf ⌨<Down*2><End><BS*5>08:30<^O><CR><^X>', 'nano borne.conf ⌨<Down*4><^K><^O><CR><^X>', 'nano borne.conf ⌨<Down*3><End><CR>affichage = grand<^O><CR><^X>'],
    windows: ['edit borne.conf ⌨<Down*2><End><BS*5>08:30<^S><^Q>', 'edit borne.conf ⌨<Down*4><^X><^S><^Q>', 'edit borne.conf ⌨<Down*3><End><CR>affichage = grand<^S><^Q>'],
  },
  'administrer/editeur-vim': {
    all: ['vim annonce.txt ⌨dd:wq<CR>', 'vim annonce.txt ⌨:%s/2025/2026/g<CR>:wq<CR>', 'vim annonce.txt ⌨GoCafé offert<Esc>:wq<CR>'],
  },
  'administrer/mission-systeme': {
    linux: ['sudo apt install tree', 'sudo adduser ibernard', 'sudo usermod -aG compta ibernard', 'sudo gpasswd -d mdupont compta', 'nano partage.conf ⌨<Down*2><End><BS*7>ibernard<^O><CR><^X>'],
    macos: ['brew install tree', 'sudo sysadminctl -addUser ibernard -fullName "Ines Bernard" -password -', 'sudo dseditgroup -o edit -a ibernard -t user compta', 'sudo dseditgroup -o edit -d mdupont -t user compta', 'nano partage.conf ⌨<Down*2><End><BS*7>ibernard<^O><CR><^X>'],
    windows: ['winget install 7zip.7zip', 'New-LocalUser ibernard -FullName "Ines Bernard"', 'Add-LocalGroupMember compta ibernard', 'Remove-LocalGroupMember compta mdupont', 'edit partage.conf ⌨<Down*2><End><BS*7>ibernard<^S><^Q>'],
  },
  // ── git ──
  'git/git-init': { all: ['mkdir mon-projet', 'cd mon-projet', 'git init'] },
  'git/git-config': { all: ['git config --global user.name "Ada Lovelace"', 'git config --global user.email "ada@example.com"', 'git config --list'] },
  'git/git-add-commit': { all: ['git status', 'git add .', 'git commit -m "feat: premier commit"'] },
  'git/git-status-log': { all: ['git status', 'git log --oneline'] },
  'git/git-diff-gitignore': { all: ['git diff', 'git add README.md', 'git diff --staged', 'git commit -m "docs: précise le README"'] },
  'git/git-undo': { all: ['git add README.md', 'git restore --staged README.md', 'git restore README.md'] },
  'git/git-branch': {
    all: ['git checkout -b feature/ma-feature', 'echo "Nouvelle fonctionnalité" > feature.txt', 'git add feature.txt', 'git commit -m "feat: ajoute feature.txt"', 'git switch main'],
    windows: ['git checkout -b feature/ma-feature', 'Set-Content feature.txt "Nouvelle fonctionnalité"', 'git add feature.txt', 'git commit -m "feat: ajoute feature.txt"', 'git switch main'],
  },
  'git/git-merge': { all: ['git merge feature/ma-feature', 'git branch -d feature/ma-feature'] },
  'git/git-stash': { all: ['git stash', 'git stash list', 'git stash pop'] },
  'git/git-history': { all: ['git log --oneline --graph --all', 'git show b7e2d45', 'git tag v1.0', 'git log --oneline -1'] },
  'git/mission-git': {
    all: ['git diff', 'git restore README.md', "echo '*.log' >> .gitignore", 'git switch -c feature/equipe', 'git add equipe.html .gitignore && git commit -m "feat: ajoute la page équipe"', 'git switch main && git merge feature/equipe && git branch -d feature/equipe'],
  },
  // ── github-collaboration ──
  'github-collaboration/git-remote': {
    all: ['git remote add origin https://github.com/user/mon-projet.git', 'git remote -v', 'git remote set-url origin git@github.com:user/mon-projet.git'],
  },
  'github-collaboration/git-push-pull': {
    all: ['git pull', 'echo "Horaires" > horaires.html', 'git add horaires.html', 'git commit -m "feat: ajoute la page horaires"', 'git push'],
    windows: ['git pull', 'Set-Content horaires.html "Horaires"', 'git add horaires.html', 'git commit -m "feat: ajoute la page horaires"', 'git push'],
  },
  'github-collaboration/git-fetch-clone': { all: ['git fetch', 'git log HEAD..origin/main --oneline', 'git merge origin/main'] },
  'github-collaboration/cloner-projet': { all: ['git clone https://github.com/org/bibliotheque.git', 'cd bibliotheque', 'git log --oneline --graph --all', 'git switch feature/agenda', 'git switch main && git switch -c feature/contact'] },
  'github-collaboration/envoi-refuse': { all: ['git push', 'git fetch', 'git log --oneline --graph --all', 'git merge origin/main', 'git push'] },
  'github-collaboration/pull-requests': {
    all: ['git switch -c feature/tarifs', 'echo "Tarifs" > tarifs.html', 'git add tarifs.html', 'git commit -m "feat: ajoute la page tarifs"', 'git push -u origin feature/tarifs', 'gh pr create --title "feat: ajoute la page tarifs" --body "Une page avec les prix."'],
    windows: ['git switch -c feature/tarifs', 'Set-Content tarifs.html "Tarifs"', 'git add tarifs.html', 'git commit -m "feat: ajoute la page tarifs"', 'git push -u origin feature/tarifs', 'gh pr create --title "feat: ajoute la page tarifs" --body "Une page avec les prix."'],
  },
  'github-collaboration/relire-pull-request': {
    all: ['gh pr list', 'gh pr diff 2', 'gh pr checkout 2', 'cat horaires.html', 'gh pr review 2 --request-changes --body "La lecture est un dimanche, mais la bibliothèque est fermée le dimanche."'],
    windows: ['gh pr list', 'gh pr diff 2', 'gh pr checkout 2', 'Get-Content horaires.html', 'gh pr review 2 --request-changes --body "La lecture est un dimanche, mais la bibliothèque est fermée le dimanche."'],
  },
  'github-collaboration/merge-strategies': { all: ['git merge --no-ff --no-edit feature/ma-feature', 'git branch -d feature/ma-feature'] },
  'github-collaboration/conflicts': {
    all: ['git merge feature/nouvelle-feature', 'cat index.html', 'nano index.html ⌨<Down*3><^K*3><End><Left*8> v2<Down><^K><^O><CR><^X>', 'git add index.html', 'git commit --no-edit'],
    windows: ['git merge feature/nouvelle-feature', 'Get-Content index.html', 'edit index.html ⌨<Down*3><^X*3><End><Left*8> v2<Down><^X><^S><^Q>', 'git add index.html', 'git commit --no-edit'],
  },
  'github-collaboration/github-actions': {
    all: ['mkdir -p .github/workflows', 'mv ci.yml .github/workflows/', 'git add .github', 'git commit -m "ci: ajoute le workflow de vérification"', 'git push'],
    windows: ['New-Item -ItemType Directory .github/workflows', 'Move-Item ci.yml .github/workflows/', 'git add .github', 'git commit -m "ci: ajoute le workflow de vérification"', 'git push'],
  },
  'github-collaboration/mission-github': {
    all: ['git fetch', 'git log origin/main', 'git merge origin/main', 'git checkout --theirs index.html && git add index.html && git commit --no-edit', 'git push'],
  },
  // ── verifier ──
  'verifier/effacer-large': {
    all: ['cat menage/reponse-ia.txt', 'ls menage/b*', 'rm menage/brouillon*', 'rm menage/*.tmp'],
    windows: [
      'Get-Content menage\\reponse-ia.txt',
      'Get-ChildItem menage\\b*',
      'Remove-Item menage\\brouillon*',
      'Remove-Item menage\\*.tmp',
    ],
  },
  'verifier/ecraser': {
    all: [
      'cat atelier/reponse-ia.txt',
      'cat atelier/inscrits.txt',
      'cp atelier/inscrits.txt atelier/inscrits-copie.txt',
      'echo "Lina" >> atelier/inscrits.txt',
      'sort atelier/inscrits.txt > atelier/inscrits-tries.txt',
    ],
    windows: [
      'Get-Content atelier\\reponse-ia.txt',
      'Get-Content atelier\\inscrits.txt',
      'Copy-Item atelier\\inscrits.txt atelier\\inscrits-copie.txt',
      'echo "Lina" >> atelier\\inscrits.txt',
      'Get-Content atelier\\inscrits.txt | Sort-Object > atelier\\inscrits-tries.txt',
    ],
  },
  'verifier/commande-a-coller': {
    all: [
      'cat a-coller/page-1.txt',
      'cat a-coller/ok.sh',
      'echo "Refus : notes.txt" > a-coller/decision.txt',
      'cat a-coller/journal.txt | grep ERROR | wc -l',
    ],
    windows: [
      'Get-Content a-coller\\page-1.txt',
      'Get-Content a-coller\\ok.ps1',
      'echo "Refus : notes.txt" > a-coller\\decision.txt',
      'Get-Content a-coller\\journal.txt | Select-String ERROR | Measure-Object -Line',
    ],
  },
  'verifier/ia-dev-capacites': {
    all: ['cat ia/reponse-ia.txt', 'grep -c Mons ia/ventes.csv', 'echo "Mons: 4" > ia/verdict.txt'],
    windows: [
      'Get-Content ia\\reponse-ia.txt',
      'Select-String -Path ia\\ventes.csv -Pattern Mons | Measure-Object -Line',
      'echo "Mons: 4" > ia\\verdict.txt',
    ],
  },
  'verifier/ia-dev-limites': {
    all: ['cat ia/reponse-ia.txt', 'sort -r ia/versions.txt'],
    windows: [
      'Get-Content ia\\reponse-ia.txt',
      'Get-Content ia\\versions.txt | Sort-Object -Descending',
    ],
  },
  'verifier/ia-dev-valider': {
    all: ['cat ia/nettoyer.sh', 'grep -n Documents ia/nettoyer.sh', 'grep -v Documents ia/nettoyer.sh > ia/nettoyer-relu.sh'],
    windows: [
      'Get-Content ia\\nettoyer.ps1',
      'Select-String -Path ia\\nettoyer.ps1 -Pattern Documents',
      'Get-Content ia\\nettoyer.ps1 | Where-Object { $_ -notmatch "Documents" } > ia\\nettoyer-relu.ps1',
    ],
  },
  // ── ia-dev ──
  'ia-dev/ia-dev-intro': {
    all: ['ai-help', 'ai-help limits'],
  },
  'ia-dev/ia-dev-prompts-basics': {
    all: [
      'cat ia/erreur.txt',
      'echo "Contexte : TypeScript 5, React 18" > ia/demande.txt',
      'cat ia/erreur.txt >> ia/demande.txt',
      'echo "Contrainte : ne change pas la fonction fetchUser" >> ia/demande.txt',
    ],
    windows: [
      'Get-Content ia\\erreur.txt',
      'echo "Contexte : TypeScript 5, React 18" > ia\\demande.txt',
      'Get-Content ia\\erreur.txt >> ia\\demande.txt',
      'echo "Contrainte : ne change pas la fonction fetchUser" >> ia\\demande.txt',
    ],
  },
  'ia-dev/ia-dev-prompts-avances': {
    all: [
      'find ia/boutique',
      'find ia/boutique > ia/contexte.txt',
      'cat ia/boutique/package.json >> ia/contexte.txt',
      'cat ia/contexte.txt',
    ],
    windows: [
      'Get-ChildItem -Recurse ia\\boutique',
      'Get-ChildItem -Recurse ia\\boutique > ia\\contexte.txt',
      'Get-Content ia\\boutique\\package.json >> ia\\contexte.txt',
      'Get-Content ia\\contexte.txt',
    ],
  },
  'ia-dev/ia-dev-debug': {
    all: ['grep ERROR ia/app.log', 'grep ERROR ia/app.log > ia/bug.txt', 'grep react ia/package.json >> ia/bug.txt'],
    windows: [
      'Select-String -Path ia\\app.log -Pattern ERROR',
      'Select-String -Path ia\\app.log -Pattern ERROR > ia\\bug.txt',
      'Select-String -Path ia\\package.json -Pattern react >> ia\\bug.txt',
    ],
  },
  'ia-dev/ia-dev-securite': {
    all: ['grep -E "email|password" ia/app.log', 'grep -vE "email|password" ia/app.log > ia/app-propre.log', 'cat ia/app-propre.log'],
    windows: [
      'Select-String -Path ia\\app.log -Pattern "email|password"',
      'Get-Content ia\\app.log | Where-Object { $_ -notmatch "email|password" } > ia\\app-propre.log',
      'Get-Content ia\\app-propre.log',
    ],
  },
  'ia-dev/ia-dev-claude-cli': {
    all: ['git status', 'git diff', 'git restore index.html', 'git commit -am "docs: installation"'],
  },
  'ia-dev/ia-dev-metiers': {
    all: [
      'ai-help careers',
      'cat ia/prompts/support.txt',
      'cp ia/prompts/support.txt ia/ma-demande.txt',
      'echo "Vérification : tester chaque étape sur un poste" >> ia/ma-demande.txt',
    ],
    windows: [
      'ai-help careers',
      'Get-Content ia\\prompts\\support.txt',
      'Copy-Item ia\\prompts\\support.txt ia\\ma-demande.txt',
      'echo "Vérification : tester chaque étape sur un poste" >> ia\\ma-demande.txt',
    ],
  },
  'ia-dev/ia-dev-posture': {
    all: [
      'git diff main ia/connexion',
      'echo "Refus : un mot de passe est écrit dans le code" > avis.txt',
      'git branch -D ia/connexion',
    ],
  },
  'ia-dev/ia-dev-workflow': {
    all: [
      'git switch -c feature/contact',
      'cat ../ia/contact.html',
      'grep -v api-key ../ia/contact.html > contact.html',
      'git add contact.html',
      'git commit -m "feat: page contact"',
      'git switch main',
      'git merge feature/contact',
    ],
    windows: [
      'git switch -c feature/contact',
      'Get-Content ..\\ia\\contact.html',
      'Get-Content ..\\ia\\contact.html | Where-Object { $_ -notmatch "api-key" } > contact.html',
      'git add contact.html',
      'git commit -m "feat: page contact"',
      'git switch main',
      'git merge feature/contact',
    ],
  },
};

/** The command of step `index` of a lesson, as the theory teaches it. */
export function stepAnswer(lessonKey: string, env: EnvId, index: number): string | undefined {
  const solution = LESSON_SOLUTIONS[lessonKey];
  return (solution?.[env] ?? solution?.all)?.[index];
}
