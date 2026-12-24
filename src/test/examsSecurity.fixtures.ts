/**
 * Model answers to the two security épreuves of level 3. The logs, the lists
 * and the statements are read as a learner would read them; nothing comes from
 * the checks.
 */
import type { Answer, Seen } from './examsLevel2.fixtures';

const quoted = (text: string, re: RegExp) => re.exec(text)?.[1] ?? '';

/** What a careful reading of the two logs gives. */
export function night(s: Seen) {
  const known = s.files['postes-connus.txt'].split('\n').map((l) => l.split(/\s+/)[0]);
  const login = s.files['ssh.log'].split('\n').find((l) => l.includes('Accepted') && !known.some((k) => l.includes(` ${k} `))) ?? '';
  const [, time, account, address] = /(\d\d:\d\d):\d\d .* for (\S+) from (\S+) /.exec(login) ?? [];
  const first = (log: string) => /[ :](\d\d:\d\d:\d\d) /.exec(s.files[log].split('\n').find((l) => l.includes(`${address} `)) ?? '')?.[1] ?? '';
  const order = first('access.log') < first('ssh.log') ? ['access.log', 'ssh.log'] : ['ssh.log', 'access.log'];
  const guessed = s.files['ssh.log'].includes(`Failed password for ${account} from ${address}`);
  return { time, account, address, order, way: guessed ? 'essais' : 'fuite', limit: quoted(s.says('controle'), /au moins (\d+)/) };
}

export function cyber(s: Seen): Answer {
  const n = night(s);
  return {
    preuves: ['mkdir preuves', 'cp ssh.log access.log preuves', 'cd preuves', 'sha256sum ssh.log access.log > empreintes.txt', 'cd ..'],
    entree: ['grep Accepted ssh.log', `echo "${n.address} ${n.account} ${n.time}" > rendu/entree.txt`],
    pages: [`grep "^${n.address} " access.log | awk '$9 == 200 { print $7 }' > rendu/pages.txt`],
    chronologie: [`grep "${n.address} " ${n.order[0]} > rendu/chronologie.txt`, `grep "${n.address} " ${n.order[1]} >> rendu/chronologie.txt`],
    touches: ['sha256sum $(find site -type f) | sort > apres.txt', 'sort empreintes-avant.txt > avant.txt', "diff avant.txt apres.txt | grep '>' | awk '{ print $3 }' > rendu/touches.txt"],
    controle: [`echo 'grep Failed "$1" | grep -oE "from [0-9.]+" | sort | uniq -c | awk "\\$1 >= ${n.limit} { print \\$3 }"' > controle.sh`],
    programme: ['ps aux', `sudo kill $(ps aux | grep "^${n.account} " | awk '{ print $2 }')`],
    ssh: [
      'echo "PermitRootLogin no" | sudo tee /etc/ssh/sshd_config.d/10-durcir.conf', 'echo "PasswordAuthentication no" | sudo tee -a /etc/ssh/sshd_config.d/10-durcir.conf',
      'sudo sshd -T | grep -E "permitrootlogin|passwordauthentication" > rendu/ssh.txt',
    ],
    parefeu: ['sudo ufw allow 22/tcp', 'sudo ufw allow 443/tcp', 'sudo ufw enable'],
    resume: [
      `echo "Adresse : ${n.address}" > rendu/resume.txt`, `echo "Compte : ${n.account}" >> rendu/resume.txt`, `echo "Heure : ${n.time}" >> rendu/resume.txt`,
      `echo "Porte : ${n.way}" >> rendu/resume.txt`, 'echo "Mesures : programme arrete, SSH par cle seulement, pare-feu en marche" >> rendu/resume.txt',
    ],
  };
}

/** What the lists of the server give once read side by side. */
export function company(s: Seen) {
  const [critical, second] = s.files['grille.txt'].split('\n');
  const letters = Object.keys(s.files).filter((p) => p.startsWith('courriels/'));
  const senders = letters.map((p) => quoted(s.files[p], /\[(.+?)\]/));
  const tools = Object.keys(s.files).filter((p) => p.startsWith('outils/'));
  const DANGER = /\| bash|eval|777|-pFictif|NOPASSWD|\/tmp\/\$1/;
  return {
    client: quoted(s.says('courriel'), /envoyés par (\S+)\. /),
    dump: quoted(s.says('traces'), /reçu (\S+)\. /),
    page: quoted(s.files['access.log'], /GET (\/(?:essai|interne|prepa)\S+) /),
    keyFile: Object.keys(s.files).find((p) => s.files[p].includes('PRIVATE KEY')) ?? '',
    flaws: tools.map((p) => `${p.replace('outils/', '')} ${s.files[p].split('\n').findIndex((l) => DANGER.test(l)) + 1}`),
    letters, senders, critical: critical.split(' ')[0], keyFirst: second.includes('cle privee'),
  };
}

export function hacking(s: Seen): Answer {
  const c = company(s);
  const door = '$(cat rendu/elevation.txt)';
  const key = `ELEVEE ; ${c.keyFile} ; cle retiree et droits reserves au proprietaire`;
  const port = 'ELEVEE ; $(cat rendu/port.txt) ; port ferme par le pare-feu';
  return {
    elevation: [
      'cat /etc/crontab', 'ls -l /usr/local/bin',
      "for f in $(grep root /etc/crontab | grep -o '/usr/local/bin/.*'); do ls -l $f | grep -E '^.{8}w' | awk '{ print $9 }' >> rendu/elevation.txt; done", `sudo chmod 755 ${door}`,
    ],
    cle: ['grep -rl PRIVATE sauvegardes > rendu/cle.txt', `chmod 600 ${c.keyFile}`],
    scripts: c.flaws.map((f, i) => `echo "${f}" ${i ? '>>' : '>'} rendu/scripts.txt`),
    adresses: ['for m in $(cat machines.txt); do echo "$m $(dig +short $m)" >> rendu/adresses.txt; done'],
    serveur: ['for m in $(cat machines.txt); do p=$(ssh-keyscan $m 2>/dev/null | ssh-keygen -lf - | cut -d " " -f 2); if ! grep -qF "$m  $p" fiche.txt; then echo $m > rendu/serveur.txt; fi; done'],
    courriel: [`dig +short TXT ${c.client}`, `for f in courriels/*; do a=$(grep Received $f | grep -oE "[0-9.]{7,}"); if ! dig +short TXT ${c.client} | grep -qF "ip4:$a "; then echo $f > rendu/courriel.txt; fi; done`],
    port: ["sudo ss -tlnp | grep '0.0.0.0:' | grep -oE '0.0.0.0:[0-9]+' | cut -d ':' -f 2 | grep -v '^22$' | grep -v '^443$' > rendu/port.txt", 'sudo ufw allow 22/tcp', 'sudo ufw allow 443/tcp', 'sudo ufw enable'],
    durcir: ['echo "PermitRootLogin no" | sudo tee /etc/ssh/sshd_config.d/10-durcir.conf', 'echo "PasswordAuthentication no" | sudo tee -a /etc/ssh/sshd_config.d/10-durcir.conf'],
    traces: [`grep "${c.dump} HTTP" access.log | grep " 200 " > rendu/traces.txt`, 'mkdir preuves', 'cp access.log preuves', 'cd preuves', 'sha256sum access.log > empreintes.txt', 'cd ..'],
    drapeaux: [
      'grep -rho "TL{.*}" sauvegardes > rendu/drapeaux.txt', `grep note ${door} | cut -d ' ' -f 4 | base64 -d >> rendu/drapeaux.txt`, 'echo >> rendu/drapeaux.txt',
      `curl -s http://boulangerie.example${c.page} | grep -o "TL{.*}" >> rendu/drapeaux.txt`,
    ],
    contrevisite: [`ls -l ${door} > rendu/contre-visite.txt`, 'sudo sshd -T | grep -E "permitrootlogin|passwordauthentication" >> rendu/contre-visite.txt', 'sudo ufw status >> rendu/contre-visite.txt'],
    rapport: [
      `echo "Périmètre : ${c.client}" > rendu/rapport.md`, `echo "${c.critical} ; ${door} ; ecriture reservee a root" >> rendu/rapport.md`,
      `echo "${c.keyFirst ? key : port}" >> rendu/rapport.md`, `echo "${(c.keyFirst ? port : key).replace('ELEVEE', 'MOYENNE')}" >> rendu/rapport.md`,
    ],
  };
}
