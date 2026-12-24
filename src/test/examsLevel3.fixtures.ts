/**
 * Model answers to the level 3 épreuves. The shape of the case changes from one
 * draw to the next: the answer reads the statement and the files, as a learner
 * would. The scripts it writes are the ones the grade tries on unseen files.
 */
import { developpeur } from './examsDelivery.fixtures';
import { cyber, hacking } from './examsSecurity.fixtures';
import type { Answer, Seen } from './examsLevel2.fixtures';

type Env = 'linux' | 'macos' | 'windows';

const matched = (text: string, re: RegExp): string[] => (re.exec(text) ?? []).slice(1);

function data(s: Seen, env: Env): Answer {
  const columns = s.files['ventes-mars.csv'].split('\n')[0].split(';');
  const [wrong, right] = matched(s.says('propre'), /« (\w+) » est une faute de frappe pour « (\w+) »/);
  const [kept] = matched(s.says('chiffre'), /statut (\w+)/);
  const [group] = matched(s.says('rapport'), /par (\w+)/);
  const average = /moyenne/.test(s.says('chiffre'));
  const largest = /plus grosses/.test(s.says('extremes'));
  if (env === 'windows') {
    const only = `Where-Object { $_.statut -eq "${kept}" }`;
    const report = `${only} | Group-Object ${group} | ForEach-Object { "$($_.Name) $(($_.Group | Measure-Object montant -Sum).Sum)" }`;
    const line = `(Get-Content $args[0]) -replace "${wrong}", "${right}" | ConvertFrom-Csv -Delimiter ";" | ${report}`;
    return {
      trous: ["Import-Csv ventes-mars.csv -Delimiter ';' | Where-Object { $_.montant -eq '' } | Export-Csv rendu/a-verifier.csv -Delimiter ';'"],
      propre: [`(Get-Content ventes-mars.csv) -replace '${wrong}', '${right}' | Set-Content propre.csv`],
      chiffre: [`(Import-Csv propre.csv -Delimiter ';' | ${only} | Measure-Object montant ${average ? '-Average).Average' : '-Sum).Sum'} > rendu/chiffre.txt`],
      extremes: [`Import-Csv propre.csv -Delimiter ';' | ${only} | Sort-Object { [int]$_.montant } ${largest ? '-Descending ' : ''}| Select-Object -First 3 | Export-Csv rendu/trois.csv -Delimiter ';'`],
      rapport: [`Import-Csv propre.csv -Delimiter ';' | ${report} > rendu/rapport.txt`],
      script: [`Set-Content rapport.ps1 '${line}'`],
      garde: [`Set-Content rapport.ps1 'if (-not (Test-Path $args[0])) { "Fichier introuvable"; exit 1 }'`, `Add-Content rapport.ps1 '${line}'`],
    };
  }
  const [status, amount, name] = ['statut', 'montant', group].map((c) => columns.indexOf(c) + 1);
  const line = `sed "s/${wrong}/${right}/g" "$1" | awk -F ";" "\\$${status} == \\"${kept}\\" { t[\\$${name}] += \\$${amount} } END { for (k in t) print k, t[k] }"`;
  return {
    trous: [`awk -F ';' '$${amount} == ""' ventes-mars.csv > rendu/a-verifier.csv`],
    propre: [`sed 's/${wrong}/${right}/g' ventes-mars.csv > propre.csv`],
    chiffre: [`awk -F ';' '$${status} == "${kept}" { s += $${amount}; n++ } END { print ${average ? 's / n' : 's'} }' propre.csv > rendu/chiffre.txt`],
    extremes: [`awk -F ';' '$${status} == "${kept}"' propre.csv | sort -t ';' -k ${amount},${amount}n${largest ? 'r' : ''} | head -n 3 > rendu/trois.csv`],
    rapport: [`awk -F ';' '$${status} == "${kept}" { t[$${name}] += $${amount} } END { for (k in t) print k, t[k] }' propre.csv > rendu/rapport.txt`],
    script: [`echo '${line}' > rapport.sh`],
    garde: [`echo 'if [ ! -f "$1" ]; then echo "Fichier introuvable"; exit 1; fi' > rapport.sh`, `echo '${line}' >> rapport.sh`],
  };
}

function creatifs(s: Seen, env: Env): Answer {
  const [prefix, to, from] = matched(s.says('renommer'), /par « (.+?) » et finit par « (.+?) » au lieu de « (.+?) »/);
  const [junk] = matched(s.says('menage'), /fichiers (\.\w+)/);
  const series = [...s.says('ranger').matchAll(/livraison\/(\w+)\//g)].map((m) => m[1]);
  if (env === 'windows') {
    const rename = `"${prefix}$($_.BaseName)${to}"`;
    return {
      copie: ['Copy-Item photos sauvegarde -Recurse'],
      menage: [`Remove-Item photos/*${junk}`],
      renommer: [`Get-ChildItem photos/*${from} | Rename-Item -NewName { ${rename} }`],
      ranger: series.flatMap((x) => [`mkdir livraison/${x}`, `Move-Item photos/${prefix}${x}* livraison/${x}/`]),
      liste: ['(Get-ChildItem livraison -Recurse -File).Name | Set-Content livraison/liste.txt'],
      script: [`Set-Content renommer.ps1 'Get-ChildItem "$($args[0])/*${from}" | Rename-Item -NewName { ${rename} }'`],
      essai: [`Set-Content renommer.ps1 'foreach ($f in Get-ChildItem "$($args[0])/*${from}") { $n = "${prefix}$($f.BaseName)${to}"; if ($args[1] -eq "essai") { $n } else { Rename-Item $f.FullName $n } }'`],
    };
  }
  const name = `"${prefix}\${f%${from}}${to}"`;
  return {
    copie: ['cp -r photos sauvegarde'],
    menage: [`rm photos/*${junk}`],
    renommer: ['cd photos', `for f in *${from}; do mv "$f" ${name}; done`, 'cd ..'],
    ranger: series.flatMap((x) => [`mkdir -p livraison/${x}`, `mv photos/${prefix}${x}* livraison/${x}/`]),
    liste: series.map((x, i) => `ls livraison/${x} ${i ? '>>' : '>'} livraison/liste.txt`),
    script: [`echo 'cd "$1"' > renommer.sh`, `echo 'for f in *${from}; do mv "$f" ${name}; done' >> renommer.sh`],
    essai: [`echo 'cd "$1"' > renommer.sh`, `echo 'for f in *${from}; do n=${name}; if [ "$2" = essai ]; then echo "$n"; else mv "$f" "$n"; fi; done' >> renommer.sh`],
  };
}

function enseignants(s: Seen, env: Env): Answer {
  const [word] = matched(s.says('script'), /« (\w+) »/);
  const groups = [...s.says('ranger').matchAll(/groupes\/([\w-]+)\//g)].map((m) => m[1]);
  const papers = Object.entries(s.files).filter(([p]) => p.startsWith('copies/')).map(([p, text]) => [p.replace(/^copies\/|\.txt$/g, ''), text]);
  const twins = papers.filter(([, text]) => papers.filter(([, t]) => t === text).length > 1).map(([n]) => n);
  const absent = s.files['eleves.txt'].split('\n').filter((p) => !papers.some(([n]) => n === p));
  const jumelles = twins.map((n, i) => `echo ${n} ${i ? '>>' : '>'} rendu/jumelles.txt`);
  if (env === 'windows') {
    return {
      absents: [`Set-Content rendu/absents.txt "${absent.join('`n')}"`],
      incompletes: [`Get-ChildItem copies/*.txt | Where-Object { -not (Select-String -Path $_ -Pattern "${word}" -Quiet) } | ForEach-Object { $_.Name } | Set-Content rendu/incompletes.txt`],
      jumelles,
      ranger: groups.flatMap((g) => [`mkdir groupes/${g}`, `foreach ($f in Get-ChildItem copies/*.txt) { if (Select-String -Path $f -Pattern "Groupe : ${g}" -Quiet) { Move-Item $f.FullName groupes/${g}/ } }`]),
      consignes: groups.map((g) => `Copy-Item consignes.txt groupes/${g}/`),
      script: [`Set-Content controle.ps1 'foreach ($f in Get-ChildItem a-corriger/*.txt) { if (Select-String -Path $f -Pattern "^${word}" -Quiet) { "$($f.Name) complet" } else { "$($f.Name) incomplet" } }'`],
    };
  }
  return {
    absents: ['sort eleves.txt > attendus.txt', "ls copies | sed 's/.txt//' | sort > rendus.txt", "diff attendus.txt rendus.txt | grep '<' | cut -d ' ' -f 2 > rendu/absents.txt"],
    incompletes: [`grep -L ${word} copies/* > rendu/incompletes.txt`],
    jumelles,
    ranger: groups.flatMap((g) => [`mkdir -p groupes/${g}`, `mv $(grep -l "Groupe : ${g}" copies/*) groupes/${g}/`]),
    consignes: ['for g in groupes/*; do cp consignes.txt "$g"; done'],
    script: [`echo 'for f in a-corriger/*.txt; do if grep -q "^${word}" "$f"; then echo "$f complet"; else echo "$f incomplet"; fi; done' > controle.sh`],
  };
}

/** The words the person used, and the service each system has behind them. */
const SERVICES: Record<Env, Array<[RegExp, string]>> = {
  linux: [[/imprime/, 'cups'], [/planifiées/, 'cron']],
  macos: [[/imprime/, 'org.cups.cupsd'], [/son/, 'com.apple.audio.coreaudiod']],
  windows: [[/imprime/, 'Spooler'], [/son/, 'Audiosrv']],
};

function support(s: Seen, env: Env): Answer {
  const service = SERVICES[env].find(([re]) => re.test(s.says('service')))?.[1] ?? '';
  const copied = s.files['archives/lisez-moi.txt'].split('\n').filter((l) => l.endsWith('copie verifiee')).map((l) => l.split(' ')[0]);
  const { days, memory, program } = s.machine;
  const sheet = { linux: 'Ubuntu 24.04.1 LTS', macos: 'macOS 14.0', windows: 'Microsoft Windows 11 Pro' }[env];
  const report = `echo "Bonjour, le programme ${program} occupait votre poste, je l'ai fermé. J'ai supprimé ${copied.join(' et ')}, déjà copiés sur le serveur. L'impression, le son et les tâches de la nuit marchent."`;
  const fiche = [`echo "Systeme : ${sheet}" > rendu/fiche.txt`, `echo "Jours : ${days}" >> rendu/fiche.txt`, `echo "Memoire : ${memory} Go" >> rendu/fiche.txt`];
  const common = { fiche, 'compte-rendu': [`${report} > rendu/compte-rendu.txt`] };
  if (env === 'windows') {
    return {
      ...common,
      ralentit: [`Stop-Process -Id ${s.hog}`],
      disque: copied.map((f) => `Remove-Item archives/${f}`),
      service: [`Set-Service ${service} -StartupType Automatic`, `Start-Service ${service}`],
      panne: [`Select-String "${service} : arret" evenements.log | Select-Object -Last 1 > rendu/panne.txt`],
      script: [`Set-Content controle.ps1 '$manque = 0; foreach ($f in Get-Content attendus.txt) { if (-not (Test-Path "$($args[0])/$f")) { $f; $manque = 1 } }; if ($manque -eq 0) { "complet" }'`],
    };
  }
  return {
    ...common,
    ralentit: [`kill ${s.hog}`],
    disque: copied.map((f) => `rm archives/${f}`),
    service: [env === 'linux' ? `sudo systemctl enable --now ${service}` : `sudo launchctl kickstart -k system/${service}`],
    panne: [`grep "${service} : arret" evenements.log | tail -n 1 | cut -c 1-5 > rendu/panne.txt`],
    script: [
      "echo 'manque=0' > controle.sh",
      `echo 'while read -r f; do if [ ! -f "$1/$f" ]; then echo "$f"; manque=1; fi; done < attendus.txt' >> controle.sh`,
      `echo 'if [ $manque -eq 0 ]; then echo complet; fi' >> controle.sh`,
    ],
  };
}

/** Mistakes of nginx.conf, each put right by one line of sed; the others leave the file as it is. */
export const NGINX_REPAIRS = [
  "sudo sed -i 's/keepalive_timeout 65$/keepalive_timeout 65;/' /etc/nginx/nginx.conf",
  "sudo sed -i 's/lisen/listen/' /etc/nginx/nginx.conf",
  "sudo sed -i 's/worker_connection /worker_connections /' /etc/nginx/nginx.conf",
  "sudo sed -i 's/worker_processes auto$/worker_processes auto;/' /etc/nginx/nginx.conf",
  'if [ $(grep -c "}" /etc/nginx/nginx.conf) -lt 3 ]; then echo "}" | sudo tee -a /etc/nginx/nginx.conf; fi',
];
function admin(s: Seen): Answer {
  const [, keep] = /garde les (\d+) plus/.exec(s.says('disque'))!;
  const [, from, to] = /plus de (\d+) Mo.*à (\d+) Mo/.exec(s.says('reglage'))!;
  const [, tool] = /l’outil (\w+)/.exec(s.says('paquets'))!;
  const [, first, last, team] = /^(\w+) (\w+) arrive dans l’équipe (\w+)/.exec(s.says('arrivee'))!;
  const [, leaves] = /mot de passe de (\w+)/.exec(s.says('depart'))!;
  const login = `${first[0]}${last}`.toLowerCase();
  const sshd = '/etc/ssh/sshd_config';
  return {
    disque: ['du -sh /srv/*', `sudo rm $(ls /srv/sauvegardes/base-2026-12-* | head -n ${7 - Number(keep)})`],
    service: [...NGINX_REPAIRS, 'sudo nginx -t', 'sudo systemctl enable --now nginx'],
    reglage: [...NGINX_REPAIRS, `sudo sed -i 's/client_max_body_size ${from}m/client_max_body_size ${to}m/' /etc/nginx/nginx.conf`],
    paquets: ['sudo apt update', 'sudo apt upgrade -y', `sudo apt install -y ${tool}`],
    arrivee: [`sudo adduser ${login}`, `sudo usermod -aG ${team} ${login}`],
    depart: [`sudo passwd -l ${leaves}`],
    dossier: [`sudo chown root:${team} /srv/partage/${team}`, `sudo chmod 770 /srv/partage/${team}`],
    ssh: [`sudo sed -i 's/PermitRootLogin yes/PermitRootLogin no/' ${sshd}`, `sudo sed -i 's/PasswordAuthentication yes/PasswordAuthentication no/' ${sshd}`],
    script: [
      `echo 'if [ ! -f "$1" ]; then echo "Liste introuvable"; exit 2; fi' > verifie.sh`,
      `echo 'code=0' >> verifie.sh`,
      `echo 'while read -r f; do if [ ! -f "copies/$f" ]; then echo "$f"; code=1; fi; done < "$1"' >> verifie.sh`,
      `echo 'exit $code' >> verifie.sh`,
    ],
    chiffre: [`awk '$2 == "${/la page (\S+) a-t-elle/.exec(s.says('chiffre'))![1]}" && $3 == 200 { t += $4 } END { print t }' trafic.log > rendu/total.txt`],
    trace: [
      `echo "Heure : $(sudo journalctl -u nginx | grep emerg | head -n 1 | cut -c 8-12)" > rendu/incident.txt`,
      'echo "Cause : une faute de frappe dans nginx.conf" >> rendu/incident.txt',
      'echo "Reparation : ligne corrigée, service relancé et activé" >> rendu/incident.txt',
    ],
  };
}

export const LEVEL3_SOLUTIONS: Record<string, (s: Seen, env: Env) => Answer> = {
  'data-n3': data,
  'support-informatique-n3': support,
  'creatifs-bureautique-n3': creatifs,
  'enseignants-etudiants-n3': enseignants,
  'developpeur-n3': developpeur,
  'admin-systeme-devops-n3': admin,
  'cybersecurite-n3': cyber,
  'hacking-ethique-n3': hacking,
};
