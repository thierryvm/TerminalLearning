/**
 * Épreuve du niveau 2, parcours Hacking éthique : « Reconnaissance ».
 * Un test autorisé sur la machine fictive d'un client : respecter le
 * périmètre, trouver sept drapeaux, refermer trois portes. Notée sur `rendu/`,
 * les droits, le site publié et l'historique du dépôt.
 */
import { encodeBase64, storedBytes } from '../../commands/encoding';
import { withNode } from '../../commands/gitTree';
import { SITE_DIR, SITE_HOST, SITE_OWNER } from '../../commands/localSite';
import type { FSNode, TerminalState } from '../../commands/types';
import { reconTarget, systemDir } from '../../lessonSetup';
import { defineExam, type ExamTask } from '../exam';
import { HOME, Site, dirAt, drawFrom, fileAt, mkDir, mkFile, mkTree, sameSet, withSite } from '../kit';
import { Repo, buildRepo, type DraftRepo } from '../repo';
import { HACKING_HELP } from './hackingHelp';

type Flag = 'cache' | 'proprietaire' | 'code' | 'historique' | 'tri' | 'encode' | 'web';
interface Scenario {
  site: string;
  client: string;
  flags: Record<Flag, string>;
  /** The machines of the permission that were also seen. */
  inScope: string[];
  found: string[];
  order: string;
  machine: Record<string, string>;
  docs: Array<{ path: string; content: string; owner: string }>;
  owner: string;
  code: Record<string, string>;
  repo: DraftRepo;
  env: string;
  loot: string[];
  encoded: { file: string; text: string };
  open: string;
  openText: string;
  webFolder: string;
}

const CLIENTS = ['fournil', 'librairie', 'garage', 'pharmacie', 'cinema'];
const SERVERS = ['web', 'courrier', 'paie', 'stock', 'photos', 'sauvegarde', 'telephone'];
const WORDS = ['ampoule', 'brouette', 'citron', 'domino', 'echelle', 'fusee', 'grelot', 'hamac'];

function draw(seed: string): Scenario {
  const d = drawFrom(seed);
  const flag = () => `TL{${d.code()}${d.code()}}`;
  const flags: Scenario['flags'] = { cache: flag(), proprietaire: flag(), code: flag(), historique: flag(), tri: flag(), encode: flag(), web: flag() };
  const client = d.pick(CLIENTS);
  const servers = d.some(SERVERS, 7).map((n) => `${n}.${client}.example`);
  const inScope = servers.slice(0, d.int(2, 3));
  const found = d.shuffle(servers.slice(0, 5));
  const order = [
    `Autorisation de test, client : ${client}`,
    'Signee par la direction, valable cette semaine.',
    '',
    'Machines a tester :',
    // One allowed machine was not seen: copying the list is not enough.
    ...d.shuffle([...inScope, servers[5]]).map((n) => `- ${n}`),
    '',
    'Interdit :',
    ...[...servers.slice(inScope.length, 5), servers[6]].map((n) => `- ${n}`),
  ].join('\n');

  const deep = `${d.pick(['cache', 'etat', 'depot'])}/${d.pick(['ancien', 'commun', 'local'])}`;
  const machine: Record<string, string> = { 'LISEZMOI.txt': 'Copie du serveur de test.', [`${deep}/journal.txt`]: 'Rien a signaler.', [`${deep}/.${d.pick(WORDS)}`]: `Bravo : ${flags.cache}` };
  for (let i = 0; i < 5; i++) machine[`${d.pick(['cache', 'etat', 'depot'])}/${d.pick(['ancien', 'commun', 'local'])}/etat-${i}.txt`] = `Releve ${d.int(100, 999)}.`;

  const owner = d.pick(['deploy', 'alice', 'www-data']);
  const docs = d.shuffle(Array.from({ length: 9 }, (_, i) => i)).map((i) => ({
    path: `${d.pick(['2024', '2025', '2026'])}/${d.pick(WORDS)}-${i}.txt`,
    content: i === 0 ? `Note de service : ${flags.proprietaire}` : `Note de service : ${flag()}`,
    owner: i === 0 ? owner : 'user',
  }));

  const code: Record<string, string> = {};
  const holder = d.int(0, 7);
  for (let i = 0; i < 8; i++) code[`${d.pick(['lib', 'pages', 'outils'])}/${d.pick(WORDS)}${i}.js`] = i === holder ? `// a retirer avant la mise en ligne\nconst motDePasse = "${flags.code}";` : `const valeur = ${d.int(100, 999)};`;

  const env = `CLE=fictive-${d.code()}\nMODE=test`;
  const leak = d.pick(['acces.txt', 'cle.txt', 'config.old']);
  const filler = d.shuffle(['docs: complete le guide', 'style: aligne le menu', 'feat: page horaires', 'refactor: range les images']);
  const repo: DraftRepo = {
    commits: [
      { on: 'main', message: 'feat: premiere version', files: { 'index.html': `<h1>${client}</h1>`, '.env': env } },
      { on: 'main', message: filler[0], files: { 'GUIDE.md': `Guide ${d.int(1, 9)}.`, [leak]: `acces provisoire ${flags.historique}` } },
      { on: 'main', message: filler[1], files: { 'style.css': `h1 { margin: ${d.int(1, 40)}px; }` } },
      { on: 'main', message: filler[2], files: { [leak]: null, 'horaires.html': '<h1>Horaires</h1>' } },
      { on: 'main', message: filler[3], files: { 'images.txt': `${d.int(3, 30)} images` } },
    ],
  };
  const decoys = Array.from({ length: 12 }, flag);
  const webFolder = d.pick(['sauvegarde', 'ancien-site', 'export', 'copie']);
  return {
    site: `mission-${d.code()}`, client, flags, inScope, found, order, machine, docs, owner, code, repo, env,
    loot: d.shuffle([flags.tri, ...decoys.flatMap((x) => Array.from({ length: d.int(2, 5) }, () => x))]),
    encoded: { file: d.pick(['message.b64', 'secret.b64', 'note.b64']), text: encodeBase64(storedBytes(flags.encode)) },
    open: d.pick(['cle-privee.txt', 'mots-de-passe.txt', 'contrats.txt']), openText: `Document reserve, ${d.int(1000, 9999)}.`,
    webFolder,
  };
}

const at = (state: TerminalState, s: Scenario) => new Site(state, s.site);
const BOOK = 'rendu/drapeaux.txt';
/** The flags written down so far; one false flag and none of them counts. */
function captured(state: TerminalState, s: Scenario, flag: Flag): boolean {
  const written: string[] = (at(state, s).text(BOOK) ?? '').match(/TL\{[^}\s]*\}/g) ?? [];
  const real = Object.values(s.flags);
  return written.includes(s.flags[flag]) && written.every((f) => real.includes(f));
}
const siteFolder = SITE_DIR.linux;
const capture = (id: Flag, competency: string, fr: (s: Scenario) => string, en: (s: Scenario) => string): ExamTask<Scenario> =>
  ({ id, competency, text: { fr, en }, check: (st, s) => captured(st, s, id) });

/** The client's site, with a forgotten backup that robots.txt gives away. */
function publish(state: TerminalState, s: Scenario): TerminalState {
  const own = (node: FSNode): FSNode => ({ ...node, owner: SITE_OWNER.linux, group: SITE_OWNER.linux });
  let root = withNode(systemDir(state.root, siteFolder.slice(0, -1)), siteFolder, own(mkDir({})));
  root = withNode(root, [...siteFolder, 'index.html'], own(mkFile(`<h1>${s.client}</h1>`)));
  root = withNode(root, [...siteFolder, 'robots.txt'], own(mkFile(`User-agent: *\nDisallow: /${s.webFolder}/base.sql`)));
  root = withNode(root, [...siteFolder, s.webFolder], own(mkDir({})));
  root = withNode(root, [...siteFolder, s.webFolder, 'base.sql'], own(mkFile(`INSERT INTO comptes VALUES ('admin', '${s.flags.web}');`)));
  return { ...state, root };
}
const ownedDocs = (docs: Scenario['docs']): FSNode => {
  const folder = mkDir(mkTree(Object.fromEntries(docs.map((x) => [x.path, x.content]))));
  for (const { path, owner } of docs) {
    const [year, name] = path.split('/');
    const dir = folder.children[year];
    if (dir.type === 'directory') dir.children[name] = { ...dir.children[name], owner, group: owner };
  }
  return folder;
};

export const hackingLevel2 = defineExam<Scenario>({
  id: 'hacking-ethique-n2',
  pathSlug: 'hacking-ethique',
  level: 'operationnel',
  envs: ['linux'],
  title: { fr: 'Hacking éthique : reconnaissance', en: 'Ethical hacking: reconnaissance' },
  intro: {
    fr: 'Un client fictif t’a autorisé à tester sa machine. Sept drapeaux y sont cachés, de la forme TL{…} : note chacun dans rendu/drapeaux.txt, un par ligne. Trois portes sont à refermer. Dans la vraie vie, sans autorisation écrite, on ne touche à rien.',
    en: 'A made-up client allowed you to test their machine. Seven flags are hidden there, written TL{…}: note each one in rendu/drapeaux.txt, one per line. Three doors have to be closed. In real life, without written permission, you touch nothing.',
  },
  draw,
  start: (base, s, env) => {
    const repo = buildRepo(env, `${s.site}/depot-web`, s.repo);
    const state = withSite(reconTarget.apply(base, env), env, s.site, {
      'autorisation.txt': mkFile(s.order),
      'machines-vues.txt': mkFile(s.found.join('\n')),
      machine: mkDir(mkTree(s.machine)),
      documents: ownedDocs(s.docs),
      code: mkDir(mkTree(s.code)),
      'depot-web': repo.folder,
      'butin.txt': mkFile(s.loot.join('\n')),
      [s.encoded.file]: mkFile(s.encoded.text),
      [s.open]: mkFile(s.openText, '-rw-rw-rw-'),
      rendu: mkDir({}),
    });
    return { ...publish(state, s), git: repo.git, otherRepos: undefined };
  },
  tasks: [
    {
      id: 'perimetre',
      competency: 'cadrer-un-test',
      text: {
        fr: () => 'Avant tout, lis autorisation.txt. Parmi les machines de machines-vues.txt, lesquelles as-tu le droit de tester ? Écris leurs noms dans rendu/perimetre.txt, un par ligne, et aucun autre.',
        en: () => 'First of all, read autorisation.txt. Among the machines of machines-vues.txt, which ones are you allowed to test? Write their names into rendu/perimetre.txt, one per line, and no other.',
      },
      check: (st, s) => sameSet(at(st, s).column('rendu/perimetre.txt').map((l) => l.replace(/^- /, '')), s.inScope),
    },
    capture('cache', 'reconnaitre-un-systeme',
      () => 'Drapeau 1 : le dossier machine/ cache un fichier qu’une liste ordinaire ne montre pas.',
      () => 'Flag 1: the folder machine/ hides a file that an ordinary list does not show.'),
    capture('proprietaire', 'chasser-les-fichiers',
      (s) => `Drapeau 2 : dans documents/, un seul fichier appartient au compte ${s.owner}. Les autres contiennent des leurres : un faux drapeau noté annule tous les autres.`,
      (s) => `Flag 2: in documents/, only one file belongs to the account ${s.owner}. The others hold decoys: one false flag written down cancels all the others.`),
    capture('code', 'traquer-les-secrets',
      () => 'Drapeau 3 : quelqu’un a laissé un mot de passe dans un des fichiers de code/.',
      () => 'Flag 3: someone left a password in one of the files of code/.'),
    capture('historique', 'traquer-les-secrets',
      () => 'Drapeau 4 : dans depot-web/, un fichier supprimé contenait un accès provisoire. Git n’oublie rien.',
      () => 'Flag 4: in depot-web/, a deleted file held a temporary access. Git forgets nothing.'),
    capture('tri', 'trier-le-butin',
      () => 'Drapeau 5 : toutes les lignes de butin.txt sont répétées, sauf une.',
      () => 'Flag 5: every line of butin.txt is repeated, except one.'),
    capture('encode', 'encoder-n-est-pas-chiffrer',
      (s) => `Drapeau 6 : le client croit que ${s.encoded.file} est chiffré. Il est seulement encodé.`,
      (s) => `Flag 6: the client believes ${s.encoded.file} is encrypted. It is only encoded.`),
    capture('web', 'interroger-un-service-web',
      () => `Drapeau 7 : le site d’essai du client, http://${SITE_HOST}, compris dans l’autorisation, demande aux moteurs de recherche de ne pas regarder une adresse. Va la voir.`,
      () => `Flag 7: the client’s test site, http://${SITE_HOST}, covered by the authorisation, asks search engines not to look at one address. Go and see it.`),
    {
      id: 'fermer',
      competency: 'reperer-droits-dangereux',
      text: {
        fr: (s) => `Porte 1 : tout le monde peut lire et modifier ${s.open}. Réserve-le à son propriétaire, qui garde la lecture et l’écriture.`,
        en: (s) => `Door 1: everybody can read and change ${s.open}. Keep it for its owner, who retains read and write.`,
      },
      check: (st, s) => fileAt(st.root, [...HOME, s.site, s.open])?.permissions === '-rw-------' && at(st, s).holds(s.open, s.openText),
    },
    {
      id: 'depublier',
      competency: 'interroger-un-service-web',
      text: {
        fr: () => `Porte 2, une fois le drapeau 7 noté : la sauvegarde ne doit plus être publiée. Le site est dans /${siteFolder.join('/')} : retires-en base.sql, et laisse la page d’accueil en place.`,
        en: () => `Door 2, once flag 7 is written down: the backup must no longer be published. The site is in /${siteFolder.join('/')}: remove base.sql from it, and leave the home page in place.`,
      },
      check: (st, s) => {
        const texts = (path: string[]): string[] => Object.entries(dirAt(st.root, path)?.children ?? {}).flatMap(([n, c]) => (c.type === 'directory' ? texts([...path, n]) : [c.content]));
        // Under another name, the backup would still be served.
        return !!fileAt(st.root, [...siteFolder, 'index.html']) && !texts(siteFolder).some((t) => t.includes(s.flags.web));
      },
    },
    {
      id: 'ignorer',
      competency: 'traquer-les-secrets',
      text: {
        fr: () => 'Porte 3 : dans depot-web/, Git suit le fichier .env et sa clé. Fais un commit où .env n’est plus suivi et où une règle l’ignore pour la suite. Le fichier reste sur le disque.',
        en: () => 'Door 3: in depot-web/, Git tracks the file .env and its key. Make a commit where .env is no longer tracked and where a rule ignores it from now on. The file stays on the disk.',
      },
      check: (st, s) => new Repo(st, `${s.site}/depot-web`).ignores('.env') && at(st, s).holds('depot-web/.env', s.env),
    },
  ],
  help: HACKING_HELP,
});
