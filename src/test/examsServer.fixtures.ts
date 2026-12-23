/**
 * Model answers to the level 2 épreuves of the four technical paths, read from
 * the screen like those of examsLevel2.fixtures.ts.
 */
import type { Answer, Seen } from './examsLevel2.fixtures';

type Env = 'linux' | 'macos' | 'windows';

const quotedIn = (text: string, re: RegExp) => re.exec(text)?.[1] ?? '';
const find = (s: Seen, re: RegExp) => Object.keys(s.files).find((p) => re.test(p)) ?? '';

export const SERVER_SOLUTIONS: Record<string, (s: Seen, env: Env) => Answer> = {
  'developpeur-n2': (s, env) => {
    const win = env === 'windows';
    const blamed = quotedIn(s.says('annuler'), /« (.+?) »/);
    const [clean, clash] = [quotedIn(s.says('fusion'), /branche (\S+) est/), quotedIn(s.says('conflit'), /branche (\S+)\. Git/)];
    const [, conf, from, to] = /Dans (\S+), remplace (\S+) par (\S+) partout/.exec(s.says('partout')) ?? [];
    const name = quotedIn(s.says('raccourci'), /nommé (\S+)/);
    const url = quotedIn(s.says('serveur'), /adresse (\S+)/);
    const page = quotedIn(s.says('serveur'), /rendu\/(\S+\.txt)/);
    const old = quotedIn(s.says('port'), /développement, (\S+),/);
    return {
      commit: ['cd api', 'git add src/prix.js', 'git commit -m "fix: corrige le taux de TVA"', 'cd ..'],
      historique: ['cd api', 'git log --oneline config/delai.txt', 'git log -1 --oneline config/delai.txt > ../rendu/commit.txt', 'cd ..'],
      annuler: ['cd api', 'git log --oneline', `git revert --no-edit ${s.commitOf('api', blamed)}`, 'cd ..'],
      secrets: ['cd api', win ? 'Add-Content .gitignore ".env"' : 'echo ".env" >> .gitignore', 'git add .gitignore', 'git commit -m "chore: ignore .env"', 'cd ..'],
      reprise: ['cd boutique', 'git stash list', 'git stash pop', 'git add style.css', 'git commit -m "feat: couleur du titre"', 'cd ..'],
      fusion: ['cd boutique', `git merge ${clean} -m "merge: page"`, 'cd ..'],
      conflit: ['cd boutique', `git merge ${clash}`, `git checkout --theirs reglages.txt`, 'git add reglages.txt', 'git commit -m "merge: titre"', 'cd ..'],
      equipe: ['cd boutique', 'git pull --no-rebase --no-edit', 'git push', 'cd ..'],
      partout: [win ? `(Get-Content ${conf}) -replace "${from}", "${to}" | Set-Content ${conf}` : env === 'macos' ? `sed -i '' 's/${from}/${to}/g' ${conf}` : `sed -i 's/${from}/${to}/g' ${conf}`],
      port: [win ? `Stop-Process -Name ${old}` : `kill ${s.pidOf(old)}`],
      raccourci: [win ? `Add-Content $PROFILE 'function ${name} { git status }'` : `echo "alias ${name}='git status'" >> ~/.${env === 'macos' ? 'zshrc' : 'bashrc'}`],
      serveur: [win ? `curl.exe ${url} > rendu/${page}` : `curl -s ${url} > rendu/${page}`],
    };
  },
  'admin-systeme-devops-n2': (s) => {
    const key = quotedIn(s.says('droits'), /^(\S+) contient/);
    const [, conf, from, to] = /Dans (\S+), remplace partout l’adresse (\S+) par (\S+),/.exec(s.says('config')) ?? [];
    const [, script, days, hour, minute] = /^(\S+) doit se lancer (.+) à (\d+) h (\d+)/.exec(s.says('planifier')) ?? [];
    const dow = days === 'chaque jour' ? '*' : days === 'chaque dimanche' ? '0' : '1-5';
    const big = s.biggest('donnees');
    return {
      proprietaires: ['sudo chown -R www-data:www-data www'],
      droits: [`chmod 600 ${key}`],
      suid: ['ls -l outils', 'for f in outils/*; do sudo chmod u-s $f; done'],
      processus: ['ps aux', `sudo kill ${s.hog}`],
      trace: ['./controle.sh > rendu/controle.txt 2> rendu/echecs.txt'],
      frequence: ["grep ERREUR appli.log | cut -d ' ' -f 3 | sort | uniq -c | sort -rn | head -n 1 > rendu/erreur.txt"],
      config: [`sed -i.bak 's/${from}/${to}/g' ${conf}`],
      chemin: [`echo 'export PATH="$PATH:$HOME/${s.site}/outils"' >> ~/.bashrc`],
      reseau: [`dig +short ${quotedIn(s.says('reseau'), /joindre (\S+)\. /)} > rendu/adresse.txt`],
      planifier: [`echo "${Number(minute)} ${hour} * * ${dow} /home/user/${s.site}/${script}" > rendu/crontab.txt`],
      panne: ['sudo journalctl -p err', 'sudo journalctl -p err > rendu/panne.txt'],
      disque: ['du -sh donnees/*', `tar -czf archives/${big}.tar.gz -C donnees ${big}`, `rm -r donnees/${big}`],
    };
  },
  'cybersecurite-n2': (s) => ({
    machine: ['hostname > rendu/machine.txt', 'uname -r >> rendu/machine.txt'],
    caches: ["ls -A profil | grep '^\\.' > rendu/caches.txt"],
    partage: ['chmod o-w partage/*'],
    suid: ['find programmes -perm -4000', "for p in $(find programmes -perm -4000); do grep -q $(basename $p) suid-autorises.txt || basename $p > rendu/suid.txt; done"],
    intrus: ['ps aux', `echo "${s.stranger} www-data" > rendu/processus.txt`, `sudo kill ${s.stranger}`],
    journal: [`grep Failed ssh.log | grep "for ${quotedIn(s.says('journal'), /compte (\S+) a/)} " > rendu/echecs.txt`],
    podium: ["grep refuse connexions.csv | cut -d ';' -f 2 | sort | uniq -c | sort -rn | head -n 3 > rendu/comptes.txt"],
    secret: ['grep -rl MOT_DE_PASSE sauvegardes', 'grep -rl MOT_DE_PASSE sauvegardes > rendu/secret.txt', `chmod 600 ${s.holding(/MOT_DE_PASSE/)}`],
    empreinte: ['cd logiciels', "sha256sum *.bin | sort > ../rendu/calcul.txt", 'sort ../empreintes.txt > ../rendu/attendu.txt', 'cd ..', "diff rendu/attendu.txt rendu/calcul.txt | grep '>' | awk '{ print $3 }' > rendu/modifie.txt"],
    domaine: [`dig +short ${quotedIn(s.says('domaine'), /appelait (\S+)\. /)} > rendu/adresse.txt`],
    ports: ['sudo ss -tlnp', "sudo ss -tlnp | grep '0.0.0.0:' | grep -v ':22 ' | grep -v ':443 ' | grep -v 127.0.0.1 > rendu/port.txt"],
    identite: [
      ...s.files['serveurs.txt'].split('\n').map((l) => `ssh-keyscan ${l.split(' ')[0]} | ssh-keygen -lf -`),
      `echo ${s.impostor} > rendu/serveur.txt`,
    ],
  }),
  'hacking-ethique-n2': (s) => {
    const note = (command: string) => [command, `${command} | grep -o 'TL{[^}]*}' >> rendu/drapeaux.txt`];
    const hidden = find(s, /^machine\/.*\/\.[a-z]+$/);
    const allowed = s.files['autorisation.txt'].split('Interdit')[0];
    const scope = s.files['machines-vues.txt'].split('\n').filter((n) => n && allowed.includes(n));
    return {
      perimetre: ['cat autorisation.txt', ...scope.map((n) => `echo ${n} >> rendu/perimetre.txt`)],
      cache: ["find machine -name '.*' -type f", ...note(`cat ${hidden}`)],
      proprietaire: [`find documents -user ${quotedIn(s.says('proprietaire'), /compte (\S+)\. Les/)} | xargs cat | grep -o 'TL{[^}]*}' >> rendu/drapeaux.txt`],
      code: note("grep -r 'TL{' code"),
      historique: ['cd depot-web', "git log -p | grep -o 'TL{[^}]*}' | sort -u >> ../rendu/drapeaux.txt", 'cd ..'],
      tri: ['sort butin.txt | uniq -u >> rendu/drapeaux.txt'],
      encode: [`base64 -d ${find(s, /\.b64$/)} >> rendu/drapeaux.txt`],
      web: ['curl http://boulangerie.example/robots.txt', ...note(`curl -s http://boulangerie.example/${s.hiddenPage}`)],
      fermer: [`chmod 600 ${quotedIn(s.says('fermer'), /modifier (\S+)\. /)}`],
      depublier: [`sudo rm /var/www/site/${s.hiddenPage}`],
      ignorer: ['cd depot-web', 'git rm --cached .env', 'echo .env >> .gitignore', 'git add .gitignore', 'git commit -m "chore: ne suit plus .env"', 'cd ..'],
    };
  },
};
