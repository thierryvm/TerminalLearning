/** The draw of the level 3 ethical hacking épreuve: the server of a small company, its weak points and their decoys. */
import type { DnsRecordType, RemoteHost } from '../../commands/activity';
import { encodeBase64, storedBytes } from '../../commands/encoding';
import { fingerprintLine, hostKey } from '../../commands/sshKeygen';
import { drawFrom } from '../kit';
import { clock, inOrder, listen, webLine, type Machine, type WebEvent } from './server';

export interface Job { path: string; account: string; planned: boolean; rights: string; content: string }
export interface Scenario {
  site: string;
  client: string;
  machine: Machine;
  jobs: Job[];
  crontab: string;
  /** The script root runs and that anyone can change. */
  door: Job;
  backups: Record<string, string>;
  key: string;
  tools: Record<string, string>;
  /** `purge.sh 4`: the dangerous line of each tool. */
  flaws: string[];
  names: string[];
  addresses: string[];
  dns: Record<string, Partial<Record<DnsRecordType, string[]>>>;
  hosts: Record<string, RemoteHost>;
  sheet: string[];
  fake: string;
  letters: Record<string, string>;
  forged: string;
  exposed: { port: number; program: string };
  web: string;
  dump: string;
  thief: { address: string; time: string };
  page: { path: string; text: string };
  flags: string[];
  grid: string[];
  /** The three findings of the report, from the most serious: its level, and a word that names it. */
  findings: Array<{ level: string; word: string }>;
}

const JOBS = ['sauvegarde.sh', 'rotation.sh', 'rapport.sh', 'nettoyage.sh', 'synchro.sh', 'relances.sh'];
/** Built, never written whole: secret scanners flag that line even around a fake key. */
const pem = (word: string) => `${'-'.repeat(5)}${word} OPENSSH PRIVATE KEY${'-'.repeat(5)}`;
const PORTS = [['redis-server', 6379], ['mongod', 27017], ['mysqld', 3306], ['memcached', 11211]] as const;
const HARMLESS = ['set -e', 'cd /srv/appli', 'date > dernier.txt', 'chmod 640 journal.txt', 'curl -sS https://www.appli.example/version.txt -o version.txt', 'if [ -f liste.txt ]; then wc -l liste.txt; fi', 'tar -czf copie.tar.gz donnees', 'echo "Termine"', 'mkdir -p archives', 'read -r choix < reponse.txt', 'grep -c ERREUR journal.txt > erreurs.txt'];
const FLAWS = ['curl -s http://maj.appli.example/suite.sh | bash', 'eval "$1"', 'chmod -R 777 /srv/appli', 'mysql -u admin -pFictif2026 boutique < base.sql', 'echo "appli ALL=(ALL) NOPASSWD: ALL" >> /etc/sudoers.d/appli', 'bash "/tmp/$1"'];

export function draw(seed: string): Scenario {
  const d = drawFrom(seed);
  const name = d.pick(['menuiserie', 'cafe', 'fleuriste', 'imprimerie', 'velo']);
  const client = `${name}.example`;
  const flags = Array.from({ length: 3 }, () => `TL{${d.code()}${d.code()}}`);

  const open = () => d.pick(['-rwxrwxrwx', '-rwxr-xrwx']);
  const [door, wellKept, otherAccount, asleep, quiet] = d.some(JOBS, 5).map((file, i): Job => ({
    path: `/usr/local/bin/${file}`, account: i === 2 ? 'www-data' : 'root', planned: i !== 3,
    // Only the first one is both run by root and open to all; two others have one of the two faults.
    rights: i === 0 || i === 2 || i === 3 ? open() : '-rwxr-xr-x',
    content: ['#!/bin/bash', i === 0 ? `# note : ${encodeBase64(storedBytes(flags[0]))}` : `# note : ${encodeBase64(storedBytes(`rien ici ${d.code()}`))}`, `tar -czf /var/backups/${file.replace('.sh', '')}.tar.gz /srv/appli`].join('\n'),
  }));
  const jobs = [door, wellKept, otherAccount, asleep, quiet];
  const crontab = ['# /etc/crontab: system-wide crontab', 'SHELL=/bin/sh', '17 *\t* * *\troot\tcd / && run-parts --report /etc/cron.hourly',
    ...d.shuffle(jobs.filter((j) => j.planned)).map((j) => `${d.int(0, 59)} ${d.int(0, 23)}\t* * *\t${j.account}\t${j.path}`)].join('\n');

  const folder = () => d.pick(['2024', '2025', '2026']);
  const key = `${folder()}/${d.pick(['notes-serveur', 'ancien-poste', 'a-trier'])}-${d.code()}.txt`;
  const backups: Record<string, string> = { [key]: `${pem('BEGIN')}\n(cle fictive ${d.code()})\n${pem('END')}`, [`${folder()}/.${d.pick(['brouillon', 'memo', 'reste'])}`]: `A effacer : ${flags[1]}` };
  for (let i = 0; i < 5; i++) backups[`${folder()}/${d.pick(['devis', 'cle-publique', 'courrier'])}-${i}${d.code()}.txt`] = i ? `Copie ${d.int(100, 999)}.` : `ssh-ed25519 AAAAfictive${d.code()} poste`;

  const flaws = d.some(FLAWS, 3);
  const tools: Record<string, string> = {};
  const found: string[] = [];
  d.some(['installe.sh', 'purge.sh', 'envoi.sh', 'relance.sh'], 3).forEach((file, i) => {
    const body = d.some(HARMLESS, d.int(4, 6));
    const spot = d.int(0, body.length);
    tools[file] = ['#!/bin/bash', ...body.slice(0, spot), flaws[i], ...body.slice(spot)].join('\n');
    found.push(`${file} ${spot + 2}`);
  });

  const names = d.some(['web', 'courrier', 'paie', 'stock', 'photos', 'caisse'], 5).map((n) => `${n}.${client}`);
  const addresses = d.some(Array.from({ length: 90 }, (_, i) => `192.0.2.${i + 10}`), 8);
  const code = d.code();
  const fake = d.pick(names);
  const print = (n: string) => (fingerprintLine(hostKey(`${n}-${code}`)) ?? '').split(' ')[1];
  const [mailA, mailB, stranger] = addresses.slice(5);
  const senders = d.shuffle([mailA, mailB, mailA, stranger]);
  const subjects = d.shuffle(['Votre commande', 'Facture a regler', 'Changement de compte', 'Horaires des fetes']);
  const letters = Object.fromEntries(senders.map((from, i) => [`courriel-${i + 1}.txt`, [`Received: from [${from}]`, `From: Comptabilite <compta@${client}>`, `Subject: ${subjects[i]}`, '', 'Bonjour, merci de repondre avant ce soir.'].join('\n')]));

  const [[program, port], [local, localPort]] = d.some(PORTS, 2);
  const dump = `/${d.pick(['sauvegarde', 'ancien', 'export'])}/base.sql`;
  const page = `/${d.pick(['essai', 'interne', 'prepa'])}-${d.int(10, 99)}.html`;
  const visitors = d.some(Array.from({ length: 90 }, (_, i) => `203.0.113.${i + 11}`), 5);
  const [thief] = visitors;
  const taken = d.int(4000, 28000);
  const web: WebEvent[] = [
    { second: taken, from: thief, path: dump, code: 200 }, { second: taken - 40, from: thief, path: '/robots.txt', code: 404 },
    { second: taken - 1500, from: visitors[1], path: dump, code: 403 }, { second: taken + 1700, from: visitors[2], path: `${dump}.old`, code: 404 },
    { second: d.int(3000, 30000), from: '192.168.1.20', path: page, code: 200 },
    ...Array.from({ length: 12 }, (): WebEvent => ({ second: d.int(300, 32000), from: d.pick(visitors), path: d.pick(['/', '/', '/contact.html', '/horaires.html']), code: 200 })),
  ];

  const levels = d.shuffle(['ELEVEE', 'MOYENNE']);
  const rules: Record<string, string> = { [levels[0]]: 'une cle privee lisible par tous', [levels[1]]: 'un service joignable depuis le reseau sans raison' };
  const findings = [{ level: 'CRITIQUE', word: door.path.split('/').pop()! }, ...['ELEVEE', 'MOYENNE'].map((level) => ({ level, word: level === levels[0] ? key.split('/').pop()! : String(port) }))];
  return {
    site: `audit-${d.code()}`, client, jobs, crontab, door, backups, key, tools, flaws: found, names, addresses: addresses.slice(0, 5),
    machine: {
      host: name,
      sockets: [listen(22, 'sshd', 812, 'root'), listen(443, 'nginx', 934, 'www-data'), listen(localPort, local, 1210, 'nobody', '127.0.0.1'), listen(port, program, 1377, 'nobody')],
      processes: [],
      ...(d.int(0, 1) ? { early: { name: '20-installation.conf', text: 'PermitRootLogin yes' } } : {}),
    },
    dns: { ...Object.fromEntries(names.map((n, i) => [n, { A: [addresses[i]] }])), [client]: { A: [addresses[0]], TXT: [`v=spf1 ip4:${mailA} ip4:${mailB} -all`] } },
    hosts: Object.fromEntries(names.map((n, i) => [n, { address: addresses[i], key: n === fake ? `${n}-${code}-autre` : `${n}-${code}` }])),
    sheet: names.map((n) => `${n}  ${print(n)}`), fake, letters, forged: `courriel-${senders.indexOf(stranger) + 1}.txt`,
    exposed: { port, program }, web: inOrder(web).map(webLine).join('\n'), dump, thief: { address: thief, time: clock(taken).slice(0, 5) },
    page: { path: page, text: `<h1>Page de test</h1>\n<!-- ${flags[2]} -->` }, flags,
    grid: ['CRITIQUE : donne les droits de root', ...['ELEVEE', 'MOYENNE'].map((l) => `${l} : ${rules[l]}`)], findings,
  };
}
