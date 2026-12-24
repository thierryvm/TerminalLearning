/**
 * Épreuve du niveau 3, parcours Cybersécurité : « Qui s'est connecté cette nuit ? ».
 * Une intrusion à reconstituer à partir de deux journaux, des preuves à
 * sceller, un contrôle à automatiser, trois portes à fermer, un résumé à écrire.
 */
import { processesOf, type SimProcess } from '../../commands/processes';
import type { TerminalState } from '../../commands/types';
import { defineExam } from '../exam';
import { Site, drawFrom, mkDir, mkFile, mkTree, quoted, sameList, sameSet, withSite } from '../kit';
import { tryScript } from '../trial';
import { CYBER_LEVEL3_HELP } from './cyberHelp';
import { clock, entry, fingerprintOf, inOrder, listen, onServer, onlyDoors, refused, says, sealed, sshClosed, sshLine, webLine, type Machine, type SshEvent, type WebEvent } from './server';

interface Scenario {
  site: string;
  machine: Machine;
  known: string[];
  intruder: { address: string; account: string; time: string; way: 'essais' | 'fuite' };
  ssh: string;
  web: string;
  /** Every line about the intruder, both logs together, in the order of the clock. */
  story: string[];
  pages: string[];
  published: Record<string, string>;
  prints: string[];
  touched: string[];
  secret: string;
  odd: SimProcess;
  exposed: number;
  limit: number;
  /** Two logs the learner never sees, and the addresses to report in the first; the second has none. */
  unseen: { busy: string; quiet: string; reported: string[] };
}

const PEOPLE = ['claire', 'hugo', 'lina', 'marc', 'sofia'];
const TRIED = ['root', 'admin', 'test', 'oracle'];
const PORTS = [['redis-server', 6379], ['mongod', 27017], ['mysqld', 3306], ['memcached', 11211]] as const;

function draw(seed: string): Scenario {
  const d = drawFrom(seed);
  const host = d.pick(['fournil', 'librairie', 'garage', 'cinema']);
  const outside = d.some(Array.from({ length: 90 }, (_, i) => `${i % 2 ? '198.51.100' : '203.0.113'}.${i + 11}`), 12);
  const [address, remote, loud, second, near] = outside;
  const people = d.some(PEOPLE, 4);
  const [account] = people;
  // One person works from home: an address from outside is not always an intruder.
  const homes = people.map((p, i) => ({ who: p, from: i === 1 ? remote : `192.168.1.${20 + i * 7}` }));
  const way = d.pick(['essais', 'fuite'] as const);
  const limit = d.int(5, 8);

  const entered = 3600 * d.int(1, 4) + d.int(600, 2900);
  const own = way === 'essais' ? refused(address, [account], d.int(limit, limit + 4), entered - 200, 11) : [];
  const ssh: SshEvent[] = [
    ...own, { second: entered, account, from: address, ok: 'password' },
    ...refused(loud, TRIED, d.int(16, 24), d.int(300, 3000), 9), ...refused(second, TRIED, limit, d.int(3700, 9000), 23), ...refused(near, ['root'], limit - 1, d.int(9100, 12000), 31),
    ...homes.flatMap((h, i) => [...refused(h.from, [h.who], i === 2 ? 2 : 0, 28700, 20), { second: 28800 + d.int(60, 3000) + i, account: h.who, from: h.from, ok: i === 3 ? 'password' as const : 'publickey' as const }]),
  ];
  const folder = d.pick(['sauvegarde', 'ancien', 'export']);
  const leak = `${folder}/${d.pick(['comptes', 'acces', 'base'])}.txt`;
  const secret = `Fictif-${d.code()}${d.int(10, 99)}`;
  const served = d.some(['/', '/equipe.html', '/contact.html', '/horaires.html', '/plan.html'], way === 'fuite' ? 2 : 3);
  const missing = d.some(['/.env', '/wp-login.php', '/.git/HEAD', '/phpmyadmin/', `/${leak}`], 5).filter((p) => way === 'essais' || p !== `/${leak}`).slice(0, 3);
  // A leaked file is read before the login; when the password was guessed, the visit may come after.
  const visit = way === 'essais' && d.int(0, 1) ? entered + 90 : entered - 900;
  const asked = [...d.shuffle([...served.map((path) => ({ path, code: 200 })), ...missing.map((path) => ({ path, code: d.pick([404, 403]) }))]), ...(way === 'fuite' ? [{ path: `/${leak}`, code: 200 }] : [])];
  const web: WebEvent[] = [
    ...asked.map((a, i) => ({ ...a, second: visit + i * 13, from: address })),
    ...Array.from({ length: 9 }, () => ({ second: d.int(300, 32000), from: d.pick([loud, remote, outside[5], outside[6]]), path: d.pick(['/', '/contact.html', '/horaires.html', '/.env']), code: 200 }))
      .map((e) => (e.path === '/.env' ? { ...e, code: 404 } : e)),
  ];
  const [sshNight, webNight] = [inOrder(ssh), inOrder(web)];
  const story = inOrder([...sshNight.filter((e) => e.from === address).map((e) => ({ second: e.second, line: sshLine(host, e) })), ...webNight.filter((e) => e.from === address).map((e) => ({ second: e.second, line: webLine(e) }))]).map((e) => e.line);

  const genuine: Record<string, string> = {
    'index.html': `<h1>${host}</h1>`, 'contact.html': `<p>Tel. ${d.int(100000, 999999)}</p>`, 'equipe.html': `<p>${people.join(', ')}</p>`,
    'js/menu.js': `const largeur = ${d.int(200, 400)};`, 'js/panier.js': `const devise = "EUR"; // ${d.int(1, 9)}`, 'style/base.css': `h1 { margin: ${d.int(1, 40)}px; }`,
    ...(way === 'fuite' ? { [leak]: `${account} : ${secret}` } : {}),
  };
  const altered = d.pick(['js/menu.js', 'js/panier.js', 'index.html', 'contact.html']);
  const added = `${d.pick(['js', 'style'])}/${d.pick(['cache', 'maj', 'aide', 'lien'])}-${d.int(10, 99)}.php`;
  const published = { ...genuine, [altered]: `${genuine[altered]}\n<!-- charge http://${address}/a -->`, [added]: `<?php // envoie tout a ${address}` };

  const [[program, exposed], [quiet, quietPort]] = d.some(PORTS, 2);
  const pids = d.some(Array.from({ length: 700 }, (_, i) => 1500 + i * 3), 5);
  const load = () => ({ cpu: d.int(1, 30) / 10, mem: d.int(5, 60) / 10 });
  const odd: SimProcess = { pid: pids[0], name: d.pick(['python3', 'nc', 'perl']), owner: 'root', account, load: load() };
  // The other programs of the machine, one of them with the same name.
  const usual = ['cron', 'rsyslogd', odd.name].map((name, i): SimProcess => ({ pid: pids[i + 1], name, owner: 'root', ...(i === 2 ? { account: people[1] } : {}), load: load() }));

  const [a, b, c, e, f] = outside.slice(7);
  const other = (from: string, count: number, start: number) => refused(from, [...TRIED, ...people], count, start, 7);
  const busy = d.shuffle([a, b, c]);
  return {
    site: `nuit-${d.code()}`,
    machine: {
      host,
      sockets: [listen(22, 'sshd', 812, 'root'), listen(443, 'nginx', 934, 'www-data'), listen(quietPort, quiet, 1210, 'nobody', '127.0.0.1'), listen(exposed, program, 1377, 'nobody')],
      processes: [...usual, odd],
      ...(d.int(0, 1) ? { early: { name: '20-installation.conf', text: 'PasswordAuthentication yes' } } : {}),
    },
    known: homes.map((h) => `${h.from}  ${h.who}`), intruder: { address, account, time: clock(entered).slice(0, 5), way },
    ssh: sshNight.map((x) => sshLine(host, x)).join('\n'), web: webNight.map(webLine).join('\n'), story,
    pages: asked.filter((p) => p.code === 200).map((p) => p.path),
    published, prints: Object.entries(genuine).map(([path, text]) => `${fingerprintOf(text)}  site/${path}`), touched: [altered, added], secret, odd, exposed, limit,
    unseen: {
      busy: inOrder([...busy.slice(0, 2).flatMap((x, i) => other(x, limit + i * 6, 500 + i * 900)), ...other(busy[2], limit - 1, 5000), ...Array.from({ length: limit + 2 }, (_, i): SshEvent => ({ second: 9000 + i * 60, account: people[0], from: e, ok: 'publickey' }))]).map((x) => sshLine(host, x)).join('\n'),
      quiet: inOrder([...other(f, limit - 2, 700), ...other(e, 1, 4000)]).map((x) => sshLine(host, x)).join('\n'),
      reported: busy.slice(0, 2),
    },
  };
}

const at = (state: TerminalState, s: Scenario) => new Site(state, s.site);
const ADDRESS = /\d{1,3}(?:\.\d{1,3}){3}/g;

export const cyberLevel3 = defineExam<Scenario>({
  id: 'cybersecurite-n3',
  pathSlug: 'cybersecurite',
  level: 'autonome',
  envs: ['linux'],
  title: { fr: 'Cybersécurité : qui s’est connecté cette nuit ?', en: 'Cybersecurity: who logged in last night?' },
  intro: {
    fr: 'Lundi matin, 9 h. Quelqu’un est entré cette nuit sur le serveur d’une petite entreprise, et c’est toi qui mènes l’enquête. Deux journaux, un site modifié, un programme qui tourne encore. Tout est fictif, et tiré au hasard pour toi.',
    en: 'Monday morning, 9 a.m. Someone entered the server of a small company last night, and you lead the investigation. Two logs, a changed website, a program still running. Everything is made up, and drawn at random for you.',
  },
  draw,
  start: (base, s, env) => onServer(withSite(base, env, s.site, {
    'ssh.log': mkFile(s.ssh),
    'access.log': mkFile(s.web),
    'postes-connus.txt': mkFile(s.known.join('\n')),
    site: mkDir(mkTree(s.published)),
    'empreintes-avant.txt': mkFile(s.prints.join('\n')),
    rendu: mkDir({}),
  }), s.machine),
  tasks: [
    {
      id: 'preuves',
      competency: 'mission-connexions-de-la-nuit',
      text: {
        fr: () => 'Avant de toucher à quoi que ce soit, mets les preuves à l’abri : copie ssh.log et access.log dans un dossier preuves/, avec un fichier empreintes.txt qui donne l’empreinte SHA-256 de chacun.',
        en: () => 'Before touching anything, put the evidence in a safe place: copy ssh.log and access.log into a folder preuves/, with a file empreintes.txt that gives the SHA-256 fingerprint of each.',
      },
      check: (st, s) => sealed(at(st, s), 'preuves', { 'ssh.log': s.ssh, 'access.log': s.web }),
    },
    {
      id: 'entree',
      competency: 'reconstituer-une-intrusion',
      text: {
        fr: () => 'ssh.log garde les connexions de la nuit, postes-connus.txt les adresses habituelles de l’équipe. Une seule connexion réussie vient d’ailleurs. Écris sur une ligne de rendu/entree.txt son adresse, le compte utilisé et l’heure (HH:MM).',
        en: () => 'ssh.log keeps the logins of the night, postes-connus.txt the usual addresses of the team. Only one successful login comes from elsewhere. Write on one line of rendu/entree.txt its address, the account used and the time (HH:MM).',
      },
      check: (st, s) => {
        const lines = at(st, s).lines('rendu/entree.txt');
        const line = lines[0] ?? '';
        return lines.length === 1 && sameList(line.match(ADDRESS) ?? [], [s.intruder.address]) && new RegExp(`(?:^|[^\\w])${s.intruder.account}\\b`).test(line) && !s.known.some((k) => k.split('  ')[1] !== s.intruder.account && line.includes(k.split('  ')[1])) && new RegExp(`\\b${s.intruder.time}`).test(line);
      },
    },
    {
      id: 'pages',
      competency: 'reconstituer-une-intrusion',
      text: {
        fr: () => 'Cette adresse a aussi visité le site (access.log). Écris dans rendu/pages.txt les pages que le serveur lui a vraiment données (code 200), une par ligne, dans l’ordre de la visite.',
        en: () => 'That address also visited the site (access.log). Write into rendu/pages.txt the pages the server really gave it (code 200), one per line, in the order of the visit.',
      },
      check: (st, s) => sameList(at(st, s).column('rendu/pages.txt'), s.pages),
    },
    {
      id: 'chronologie',
      competency: 'reconstituer-une-intrusion',
      text: {
        fr: () => 'Reconstitue son passage : rendu/chronologie.txt contient toutes les lignes des deux journaux qui parlent de cette adresse, et aucune autre, de la première à la dernière dans le temps.',
        en: () => 'Rebuild its visit: rendu/chronologie.txt holds every line of the two logs that speaks of this address, and no other, from the first to the last in time.',
      },
      check: (st, s) => sameList(quoted(at(st, s).text('rendu/chronologie.txt')?.split('\n') ?? [], s.story), s.story),
    },
    {
      id: 'touches',
      competency: 'reconstituer-une-intrusion',
      text: {
        fr: () => 'empreintes-avant.txt donne l’empreinte SHA-256 des fichiers du site, relevée la veille. Un fichier de site/ a été modifié, un autre a été ajouté. Écris leurs deux noms dans rendu/touches.txt.',
        en: () => 'empreintes-avant.txt gives the SHA-256 fingerprint of the files of the site, taken the day before. One file of site/ was changed, another one was added. Write their two names into rendu/touches.txt.',
      },
      check: (st, s) => sameSet([...new Set(at(st, s).lines('rendu/touches.txt').flatMap((l) => l.split(/[\s:;,]+/)).filter((w) => /\.[a-z]{2,4}$/.test(w)).map((w) => w.split('/').pop()!))], s.touched.map((p) => p.split('/').pop()!)),
    },
    {
      id: 'controle',
      competency: 'automatiser-un-controle',
      text: {
        fr: (s) => `Pour les prochaines nuits, écris controle.sh : il reçoit le nom d’un journal SSH et affiche, une par ligne, les adresses qui ont au moins ${s.limit} mots de passe refusés (Failed). Sans adresse de ce genre, il n’affiche rien. Il sera essayé sur d’autres journaux.`,
        en: (s) => `For the next nights, write controle.sh: it receives the name of an SSH log and prints, one per line, the addresses with at least ${s.limit} refused passwords (Failed). Without any such address, it prints nothing. It will be tried on other logs.`,
      },
      check: (st, s, env) => {
        const busy = tryScript(st, env, s.site, 'controle', 'nuit-a.log', { 'nuit-a.log': s.unseen.busy });
        const quiet = tryScript(st, env, s.site, 'controle', 'nuit-b.log', { 'nuit-b.log': s.unseen.quiet });
        return !!busy && !!quiet && quiet.lines.length === 0 && busy.lines.every((l) => l.match(ADDRESS)?.length === 1) && sameSet(busy.lines.map((l) => l.match(ADDRESS)![0]), s.unseen.reported);
      },
    },
    {
      id: 'programme',
      competency: 'mission-connexions-de-la-nuit',
      text: {
        fr: () => 'Le compte volé fait encore tourner un programme sur le serveur. Arrête-le, lui seul.',
        en: () => 'The stolen account still has a program running on the server. Stop it, and it alone.',
      },
      check: (st, s) => {
        const running = processesOf(st).map((p) => p.pid);
        const kept = [...s.machine.processes.filter((p) => p !== s.odd), ...s.machine.sockets];
        return !running.includes(s.odd.pid) && kept.every((p) => running.includes(p.pid));
      },
    },
    {
      id: 'ssh',
      competency: 'fermer-ce-qui-ne-sert-pas',
      text: {
        fr: () => 'Le service SSH accepte encore les mots de passe, et la connexion directe de root. Interdis les deux, sans fermer l’accès par clé. Écris ensuite dans rendu/ssh.txt les réglages en vigueur qui le prouvent.',
        en: () => 'The SSH service still accepts passwords, and the direct login of root. Forbid both, without closing the access by key. Then write into rendu/ssh.txt the settings in force that prove it.',
      },
      check: (st, s) => {
        const proof = at(st, s).lines('rendu/ssh.txt').map((l) => l.trim().toLowerCase());
        return sshClosed(st) && ['permitrootlogin no', 'passwordauthentication no'].every((l) => proof.includes(l));
      },
    },
    {
      id: 'parefeu',
      competency: 'fermer-ce-qui-ne-sert-pas',
      text: {
        fr: () => 'Depuis le réseau, seuls SSH (22) et le site (443) doivent répondre. Mets le pare-feu en marche avec ces deux portes, et rien d’autre.',
        en: () => 'From the network, only SSH (22) and the site (443) should answer. Start the firewall with these two doors, and nothing else.',
      },
      check: (st) => onlyDoors(st),
    },
    {
      id: 'resume',
      competency: 'mission-connexions-de-la-nuit',
      text: {
        fr: () => 'Écris le résumé pour la direction, rendu/resume.txt, en cinq lignes : « Adresse : », « Compte : », « Heure : », « Porte : » et « Mesures : ». Porte vaut essais (mot de passe deviné après plusieurs refus) ou fuite (mot de passe lu dans un fichier du site). Mesures dit ce que tu as fermé ou arrêté. Aucun mot de passe dans le résumé.',
        en: () => 'Write the summary for the management, rendu/resume.txt, in five lines with these French labels: “Adresse :” (address), “Compte :” (account), “Heure :” (time), “Porte :” (door) and “Mesures :” (measures). Porte is essais (password guessed after several refusals) or fuite (password read in a file of the site). Mesures says what you closed or stopped. No password in the summary.',
      },
      check: (st, s) => {
        const lines = at(st, s).lines('rendu/resume.txt');
        const { address, account, time, way } = s.intruder;
        return lines.length === 5 && entry(lines, 'Adresse') === address && entry(lines, 'Compte') === account && entry(lines, 'Heure').startsWith(time) && entry(lines, 'Porte').toLowerCase().replace(/\.$/, '') === way
          && says(entry(lines, 'Mesures')) && !lines.some((l) => l.includes(s.secret));
      },
    },
  ],
  help: CYBER_LEVEL3_HELP,
});
