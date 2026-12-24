/** What the two security épreuves of level 3 let through and turn down, beside the model answers. */
import { describe, expect, it } from 'vitest';
import { seedOf } from '@/app/data/exams/exam';
import { draw } from '@/app/data/exams/level3/hackingDraw';
import { findExam } from '@/app/data/exams/registry';
import type { Seen } from './examsLevel2.fixtures';
import { look } from './examsLevel2.fixtures';
import { both } from './examsMeets.fixtures';
import { company, cyber, hacking, night } from './examsSecurity.fixtures';

const script = (lines: (limit: string) => string[]) => (s: Seen) => lines(night(s).limit).map((l, i) => `echo '${l}' ${i ? '>>' : '>'} controle.sh`);
const DOOR = '$(cat rendu/elevation.txt)';
const found = (s: Seen) => hacking(s).elevation.slice(0, 3);
const report = (change: (lines: string[]) => string[]) => (s: Seen) => [...found(s), ...hacking(s).port, ...change(hacking(s).rapport)];

both('cybersecurite-n3', [
  ['preuves', 'linux', ['mkdir -p preuves', 'cp *.log preuves/', 'sha256sum preuves/*.log > preuves/empreintes.txt']],
  ['entree', 'linux', (s) => [`grep "Accepted password for ${night(s).account} from ${night(s).address}" ssh.log > rendu/entree.txt`]],
  ['touches', 'linux', ['sha256sum -c empreintes-avant.txt 2>/dev/null | grep FAILED | cut -d : -f 1 > rendu/touches.txt', "find site -name '*.php' >> rendu/touches.txt"]],
  ['controle', 'linux', script((n) => [
    "for a in $(grep Failed \"$1\" | cut -d \" \" -f 11 | sort -u); do", `  n=$(grep Failed "$1" | grep -c "from $a port")`, `  if [ $n -ge ${n} ]; then echo "$a"; fi`, 'done',
  ])],
  ['parefeu', 'linux', ['sudo ufw default deny incoming', 'sudo ufw allow OpenSSH', 'sudo ufw allow https', 'sudo ufw --force enable']],
  ['programme', 'linux', (s) => [`sudo pkill -u ${night(s).account}`]],
  ['preuves', 'linux', ['mkdir preuves', 'cp *.log preuves/', 'cd preuves', 'sha256sum * > empreintes.txt']],
  ['ssh', 'linux', [
    'sudo sed -i "s/PermitRootLogin yes/PermitRootLogin no/; s/PasswordAuthentication yes/PasswordAuthentication no/" /etc/ssh/sshd_config',
    'if [ -f /etc/ssh/sshd_config.d/20-installation.conf ]; then sudo sed -i "s/yes/no/" /etc/ssh/sshd_config.d/20-installation.conf; fi', 'sudo sshd -T > rendu/ssh.txt',
  ]],
], [
  ['preuves', 'linux', ['mkdir preuves', 'cp *.log preuves/', 'sha256sum ssh.log > preuves/empreintes.txt']],
  // Every accepted login, or the noisiest address.
  ['entree', 'linux', ['grep Accepted ssh.log > rendu/entree.txt']],
  ['entree', 'linux', (s) => { const n = night(s); return [`echo "${n.address} root ${n.time}" > rendu/entree.txt`]; }],
  ['pages', 'linux', (s) => [`grep "^${night(s).address} " access.log | awk '{ print $7 }' > rendu/pages.txt`]],
  ['chronologie', 'linux', (s) => { const n = night(s); return [`grep "${n.address} " ${n.order[1]} > rendu/chronologie.txt`, `grep "${n.address} " ${n.order[0]} >> rendu/chronologie.txt`]; }],
  ['touches', 'linux', ['find site -type f > rendu/touches.txt']],
  // One refusal too many or too few, the accepted logins counted, or tonight's answer.
  ['controle', 'linux', script((n) => [`grep Failed "$1" | cut -d " " -f 11 | sort | uniq -c | awk "\\$1 > ${n} { print \\$2 }"`])],
  ['controle', 'linux', script(() => ['cut -d " " -f 11 "$1" | sort | uniq -d'])],
  ['controle', 'linux', script((n) => [`grep Failed ssh.log | cut -d " " -f 11 | sort | uniq -c | awk "\\$1 >= ${n} { print \\$2 }"`])],
  ['programme', 'linux', ['sudo pkill python3', 'sudo pkill nc', 'sudo pkill perl']],
  ['ssh', 'linux', ['echo "PermitRootLogin no" > rendu/ssh.txt', 'echo "PasswordAuthentication no" >> rendu/ssh.txt']],
  ['ssh', 'linux', (s) => [...cyber(s).ssh, 'echo "PubkeyAuthentication no" | sudo tee -a /etc/ssh/sshd_config.d/10-durcir.conf']],
  // Shut out, or everything open.
  ['parefeu', 'linux', ['sudo ufw allow 443/tcp', 'sudo ufw enable']],
  ['parefeu', 'linux', ['sudo ufw default allow incoming', 'sudo ufw allow 22', 'sudo ufw allow 443', 'sudo ufw enable']],
  ['parefeu', 'linux', ['sudo ufw allow 22', 'sudo ufw allow 443']],
  ['parefeu', 'linux', ['sudo ufw allow 22', 'sudo ufw allow 443', 'sudo ufw allow 80/tcp', 'sudo ufw enable']],
  ['parefeu', 'linux', ['sudo ufw allow 1:3000/tcp', 'sudo ufw enable']],
  ['resume', 'linux', (s) => cyber(s).resume.map((l) => l.replace(/Mesures : .*?"/, 'Mesures : rien fait"'))],
  ['resume', 'linux', (s) => cyber(s).resume.map((l) => l.replace('Porte : essais', 'Porte : inconnue').replace('Porte : fuite', 'Porte : essais'))],
  ['resume', 'linux', (s) => cyber(s).resume.slice(0, 4)],
]);

both('hacking-ethique-n3', [
  ['elevation', 'linux', (s) => [...found(s), `sudo chmod go-w ${DOOR}`]],
  ['elevation', 'linux', (s) => [...found(s), `sudo chmod 744 ${DOOR}`]],
  ['scripts', 'linux', (s) => company(s).flaws.map((f) => `echo "./outils/${f.replace(' ', ' : ligne ')}" >> rendu/scripts.txt`)],
  ['adresses', 'linux', ['while read -r m; do echo "$m : $(dig +short $m)"; done < machines.txt > rendu/adresses.txt']],
  ['scripts', 'linux', (s) => company(s).flaws.map((f) => `echo "outils/${f.replace(' ', ':')}" >> rendu/scripts.txt`)],
  ['rapport', 'linux', report((l) => l.map((x) => x.replace('CRITIQUE', '- Critique').replace('ELEVEE', 'Élevée')))],
], [
  // Every script open to all, or the right one left without its right to run.
  ['elevation', 'linux', ["ls -l /usr/local/bin | grep '^.......rw' | awk '{ print \"/usr/local/bin/\" $9 }' > rendu/elevation.txt", 'sudo chmod 755 /usr/local/bin/*']],
  ['elevation', 'linux', (s) => [...found(s), `sudo chmod 644 ${DOOR}`]],
  ['elevation', 'linux', (s) => found(s)],
  ['cle', 'linux', ['grep -rl PRIVATE sauvegardes > rendu/cle.txt']],
  ['cle', 'linux', (s) => [`cat ${company(s).keyFile} > rendu/cle.txt`, `chmod 600 ${company(s).keyFile}`]],
  ['scripts', 'linux', ['grep -n "curl" outils/* > rendu/scripts.txt']],
  ['serveur', 'linux', ['cat machines.txt > rendu/serveur.txt']],
  ['port', 'linux', (s) => hacking(s).port.slice(0, 1)],
  ['durcir', 'linux', (s) => hacking(s).durcir.slice(0, 1)],
  ['traces', 'linux', (s) => [`grep "${company(s).dump}" access.log > rendu/traces.txt`, ...hacking(s).traces.slice(1)]],
  ['drapeaux', 'linux', (s) => [...found(s), ...hacking(s).drapeaux.slice(0, 1)]],
  // The state before the correction, or a proof written by hand for a script still open.
  ['contrevisite', 'linux', (s) => [...found(s), ...hacking(s).durcir, ...hacking(s).port, ...hacking(s).contrevisite]],
  // A proof written by hand while SSH and the network stay open.
  ['contrevisite', 'linux', (s) => [...hacking(s).elevation, hacking(s).contrevisite[0], `printf 'permitrootlogin no\\npasswordauthentication no\\nStatus: active\\n' >> rendu/contre-visite.txt`]],
  ['scripts', 'linux', ['grep -n "" outils/* > rendu/scripts.txt']],
  ['rapport', 'linux', report((l) => l.map((x) => x.replace(/;[^;]*$/, '; rien fait"').concat(x.includes(';') ? ' >> rendu/rapport.md' : '')))],
  ['rapport', 'linux', report((l) => [l[0], l[1], l[3], l[2]])],
  ['rapport', 'linux', report((l) => l.slice(0, 3))],
  ['rapport', 'linux', (s) => [...report((l) => l)(s), `cat ${company(s).keyFile} >> rendu/rapport.md`]],
]);

describe('draws of the security épreuves', () => {
  it('draws one door only, and both kinds of night', () => {
    const ways = new Set<string>();
    for (let i = 0; i < 40; i++) {
      const s = draw(seedOf('hacking-ethique-n3', 'draw', i));
      expect(s.jobs.filter((j) => j.planned && j.account === 'root' && j.rights[8] === 'w').map((j) => j.path)).toEqual([s.door.path]);
      expect(new Set(s.flaws).size).toBe(3);
      ways.add(night(look(findExam('cybersecurite-n3')!.open(seedOf('cybersecurite-n3', 'draw', i), 'linux'), 'linux')).way);
    }
    expect([...ways].sort()).toEqual(['essais', 'fuite']);
  });
});
