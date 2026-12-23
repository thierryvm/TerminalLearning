/**
 * Épreuve du niveau 2, parcours Développeur : « Le correctif avant midi ».
 * Deux dépôts, une branche en conflit, un secret à protéger, un serveur
 * oublié. Notée sur l'historique des dépôts, les fichiers et les processus.
 */
import { activityOf } from '../../commands/activity';
import { withNode } from '../../commands/gitTree';
import { SITE_DIR, SITE_HOST } from '../../commands/localSite';
import { processesOf, type SimProcess } from '../../commands/processes';
import { powershellProfile, systemDir } from '../../lessonSetup';
import type { TerminalEnv, TerminalState } from '../../commands/types';
import { defineExam } from '../exam';
import { HOME, Site, drawFrom, fileAt, mkDir, mkFile, sameList, settingLines, withSite } from '../kit';
import { Repo, buildRepo, type BuiltRepo, type DraftRepo } from '../repo';
import { DEVELOPPEUR_HELP } from './developpeurHelp';

interface Scenario {
  site: string;
  shop: DraftRepo;
  api: DraftRepo;
  clean: string;
  clash: string;
  settings: string;
  style: string;
  price: string;
  delay: { from: string; to: string };
  discount: { file: string; before: string; message: string };
  secrets: string;
  deploy: { file: string; text: string; from: string; to: string };
  forgotten: SimProcess;
  port: number;
  others: SimProcess[];
  alias: string;
  page: string;
  version: string;
}

const COLLEAGUES = ['alice', 'marc', 'ines', 'tom'];
const PAGES = ['contact', 'livraison', 'horaires', 'equipe', 'aide'];
const CLASHES = ['promo', 'hiver', 'marque', 'accueil'];
const COLOURS = ['#1d4ed8', '#047857', '#b45309', '#7c3aed'];
const NEUTRAL = ['refactor: simplifie le panier', 'docs: complete le guide', 'chore: range le dossier lib', 'test: ajoute un cas limite', 'feat: affiche le stock'];

function draw(seed: string): Scenario {
  const d = drawFrom(seed);
  const [alice, marc] = d.some(COLLEAGUES, 2);
  const [page, other] = d.some(PAGES, 2);
  const topic = d.pick(CLASHES);
  const [year, port] = [d.int(2027, 2039), d.int(3001, 3999)];
  const settings = (title: string, theme: string) => [`titre=${title}`, `port=${port}`, `theme=${theme}`, 'langue=fr'].join('\n');
  const theme = d.pick(['clair', 'sombre']);
  const [mine, theirs] = [`Boutique ${year}`, `Boutique ${topic} ${d.int(10, 99)}`];
  const [before, after] = d.some(COLOURS, 2);
  const css = (colour: string) => `body { margin: 0; }\nh1 { color: ${colour}; }`;
  const shop: DraftRepo = {
    origin: 'https://github.com/user/boutique.git',
    commits: [
      { on: 'main', message: 'feat: premiere version', files: { 'index.html': '<h1>Boutique</h1>', 'reglages.txt': settings('Boutique', theme), 'style.css': css(before) } },
      { on: `page/${page}`, from: 'main', message: `feat: ajoute la page ${page}`, files: { [`${page}.html`]: `<h1>${page}</h1>` } },
      { on: `titre/${topic}`, from: 'main', message: 'feat: nouveau titre', files: { 'reglages.txt': settings(theirs, theme) } },
      { on: 'main', message: 'feat: change le titre', files: { 'reglages.txt': settings(mine, theme) } },
      { on: 'server', message: `docs: page ${other} a relire`, author: alice, files: { 'RELECTURE.md': `Relire la page ${other} avant le ${d.int(10, 28)}.` } },
    ],
    stash: { message: 'WIP on main: couleur du titre', files: { 'style.css': css(after) } },
  };

  const [short, long] = [String(d.int(3, 9)), String(d.int(20, 90))];
  const [wrong, right] = [`export const TVA = 0.${d.int(10, 19)};`, 'export const TVA = 0.21;'];
  const rebate = d.int(5, 15);
  const discount = { file: 'remise.txt', before: `remise=${rebate}`, message: d.pick(['feat: remise exceptionnelle', 'feat: nouvelle remise', 'fix: ajuste la remise']) };
  const filler = d.shuffle(NEUTRAL);
  const story: DraftRepo['commits'] = d.shuffle([
    { on: 'main', message: filler[0], author: marc, files: { 'config/delai.txt': `delai=${long}` } },
    { on: 'main', message: discount.message, author: alice, files: { 'remise.txt': `remise=${rebate}0` } },
    ...filler.slice(1, 4).map((message, i) => ({ on: 'main', message, author: d.pick([alice, marc, 'user']), files: { [`src/module-${i + 1}.js`]: `export const n = ${d.int(100, 999)};` } })),
  ]);
  const secrets = `CLE_API=fictive-${d.code()}${d.code()}\nMODE=dev`;
  const api: DraftRepo = {
    commits: [
      { on: 'main', message: 'feat: premiere version', files: { 'README.md': '# API de la boutique', 'src/prix.js': wrong, 'config/delai.txt': `delai=${short}`, 'remise.txt': discount.before } },
      ...story,
    ],
    work: { 'src/prix.js': right, 'brouillon.txt': `Idees du ${d.int(1, 28)} octobre.`, '.env': secrets },
  };

  const [host, target] = d.some(['pomme', 'cerise', 'figue', 'prune', 'mangue'], 2).map((n) => `${n}.boutique.example`);
  const deploy = [`serveur=${host}`, `port=${port}`, `images=http://${host}/images`, `sauvegarde=${host}:/var/copies`, 'journal=/var/log/boutique', `alerte=admin@${host}`, `api=http://${host}/api`, `miroirs=${host}:8080,${host}:8443`].join('\n');
  const [a, b, c] = d.some(Array.from({ length: 600 }, (_, i) => 3100 + i * 3), 3);
  const names = d.some(['vite', 'webpack', 'parcel', 'rollup', 'esbuild'], 3);
  const load = () => ({ cpu: d.int(1, 9) / 10, mem: d.int(10, 40) / 10 });
  return {
    site: `poste-${d.code()}`, shop, api,
    clean: `page/${page}`, clash: `titre/${topic}`,
    settings: settings(theirs, theme), style: css(after), price: right,
    delay: { from: short, to: long }, discount, secrets,
    deploy: { file: 'deploiement.conf', text: deploy, from: host, to: target },
    forgotten: { pid: a, name: names[0], owner: 'user', load: load() },
    others: [{ pid: b, name: names[1], owner: 'user', load: load() }, { pid: c, name: names[2], owner: 'user', load: load() }],
    port: d.pick([5173, 8080, 4200, 1234, 8000]),
    alias: d.pick(['etat', 'gst', 'suivi', 'voir']),
    page: d.pick(['version', 'sante', 'statut']),
    version: `version ${d.int(1, 9)}.${d.int(0, 20)}.${d.int(0, 20)}`,
  };
}

const built = (env: TerminalEnv, s: Scenario): { shop: BuiltRepo; api: BuiltRepo } =>
  ({ shop: buildRepo(env, `${s.site}/boutique`, s.shop), api: buildRepo(env, `${s.site}/api`, s.api) });
/** The id of the commit of `api` that carries these files. */
const idOf = (s: Scenario, file: string) => buildRepo('linux', 'x', s.api).ids[s.api.commits.map((c) => file in c.files).lastIndexOf(true)];
const published = (env: TerminalEnv, state: TerminalState, s: Scenario) =>
  withNode(env === 'windows' ? systemDir(state.root, SITE_DIR[env], 'user', 'user') : systemDir(state.root, SITE_DIR[env]), [...SITE_DIR[env], `${s.page}.txt`], mkFile(s.version));

const shop = (st: TerminalState, s: Scenario) => new Repo(st, `${s.site}/boutique`);
const api = (st: TerminalState, s: Scenario) => new Repo(st, `${s.site}/api`);
const tipOf = (s: Scenario, branch: string) => buildRepo('linux', 'x', s.shop).ids[s.shop.commits.findIndex((c) => c.on === branch)];

/** The files a terminal reads when it opens. */
const PROFILES: Record<TerminalEnv, string[]> = {
  linux: ['.bashrc', '.bash_aliases', '.bash_profile', '.profile'],
  macos: ['.zshrc', '.zprofile', '.zshenv'],
  windows: ['Documents/PowerShell/Microsoft.PowerShell_profile.ps1'],
};
/** A function may hold on one line or several; on Windows, an alias may also point at one. */
function written(env: TerminalEnv, profile: string, name: string): boolean {
  const body = (called: string) => new RegExp(`^[ \\t]*function\\s+(?:global:)?${called}\\s*(?:\\(\\s*\\))?\\s*\\{\\s*git(?:\\.exe)?\\s+status\\b[^}]*\\}`, 'im').test(profile);
  if (env !== 'windows') return new RegExp(`^[ \\t]*(?:alias\\s+${name}=(["'])git\\s+status\\b[^"'\\n]*\\1|(?:function\\s+)?${name}\\s*\\(\\)\\s*\\{\\s*git\\s+status\\b[^}]*\\}|function\\s+${name}\\s*\\{\\s*git\\s+status\\b[^}]*\\})`, 'm').test(profile);
  const target = new RegExp(`(?:^|;)[ \\t]*(?:set-alias|new-alias|sal|nal)\\s+(?:-name\\s+)?${name}\\s+(?:-value\\s+)?([\\w-]+)`, 'im').exec(profile)?.[1];
  return body(name) || (target !== undefined && body(target));
}
const keepsAlias = (st: TerminalState, env: TerminalEnv, name: string): boolean => PROFILES[env].some((path) =>
  written(env, settingLines(fileAt(st.root, [...HOME, ...path.split('/')])?.content ?? '').filter(Boolean).join('\n'), name));

export const developpeurLevel2 = defineExam<Scenario>({
  id: 'developpeur-n2',
  pathSlug: 'developpeur',
  level: 'operationnel',
  envs: ['linux', 'macos', 'windows'],
  title: { fr: 'Développeur : le correctif avant midi', en: 'Developer: the fix before noon' },
  intro: {
    fr: 'Deux dépôts Git t’attendent : boutique/ et api/. L’équipe a avancé sans toi, et la mise en ligne est à midi. Les commits, les pages et les réglages ont été tirés au hasard pour toi.',
    en: 'Two Git repositories are waiting for you: boutique/ and api/. The team moved on without you, and the release is at noon. The commits, pages and settings were drawn at random for you.',
  },
  draw,
  start: (base, s, env) => {
    const repos = built(env, s);
    const profile = env === 'windows' ? powershellProfile.apply(base, env) : base;
    const placed = withSite(profile, env, s.site, {
      boutique: repos.shop.folder,
      api: repos.api.folder,
      [s.deploy.file]: mkFile(s.deploy.text),
      rendu: mkDir({}),
    });
    return {
      ...placed,
      root: published(env, placed, s),
      activity: { ...activityOf(base), sockets: [...activityOf(base).sockets, { protocol: 'tcp', localAddress: '127.0.0.1', localPort: s.port, pid: s.forgotten.pid, program: s.forgotten.name, owner: base.user, closes: true }] },
      git: repos.shop.git,
      otherRepos: [repos.api.git],
      processes: [...processesOf(base).filter((p) => p.shell || p.owner === 'root'), s.forgotten, ...s.others],
    };
  },
  tasks: [
    {
      id: 'commit',
      competency: 'versionner-proprement',
      text: {
        fr: () => 'Dans api/, le taux de src/prix.js vient d’être corrigé, mais rien n’est enregistré. Fais-en un commit qui contient ce fichier et aucun autre. Son message commence par « fix: » et dit ce qui est corrigé.',
        en: () => 'In api/, the rate in src/prix.js has just been fixed, but nothing is recorded. Make a commit that holds this file and no other. Its message starts with “fix:” and says what is fixed.',
      },
      check: (st, s) => api(st, s).file('src/prix.js') === s.price && api(st, s).touching('src/prix.js').some((c) => /^fix(?:\([^)]+\))?: ?\S.{2,}/.test(c.message)),
    },
    {
      id: 'historique',
      competency: 'lire-l-historique',
      text: {
        fr: (s) => `Dans api/, le délai de config/delai.txt est passé de ${s.delay.from} à ${s.delay.to}, et aucun message de commit ne le dit. Retrouve le commit qui a fait ce changement et écris son identifiant (court ou long) dans rendu/commit.txt.`,
        en: (s) => `In api/, the delay in config/delai.txt went from ${s.delay.from} to ${s.delay.to}, and no commit message says so. Find the commit that made this change and write its id (short or long) into rendu/commit.txt.`,
      },
      check: (st, s) => {
        const ids = (new Site(st, s.site).text('rendu/commit.txt') ?? '').match(/\b[0-9a-f]{7,40}\b/g) ?? [];
        return ids.length > 0 && ids.every((id) => idOf(s, 'config/delai.txt').startsWith(id));
      },
    },
    {
      id: 'annuler',
      competency: 'annuler-sans-perdre',
      text: {
        fr: (s) => `Dans api/, le commit « ${s.discount.message} » a multiplié la remise par dix. Il est déjà partagé : annule son effet avec un nouveau commit, sans effacer aucun commit de l’historique.`,
        en: (s) => `In api/, the commit “${s.discount.message}” multiplied the discount by ten. It is already shared: undo its effect with a new commit, without erasing any commit of the history.`,
      },
      check: (st, s) => api(st, s).file('remise.txt') === s.discount.before && buildRepo('linux', 'x', s.api).ids.every((id) => api(st, s).contains(id)),
    },
    {
      id: 'secrets',
      competency: 'proteger-ses-secrets',
      text: {
        fr: () => 'Dans api/, le fichier .env contient une clé. Fais en sorte que Git l’ignore pour toute l’équipe : la règle doit être enregistrée dans un commit, et .env ne doit figurer dans aucun. Le fichier reste à sa place.',
        en: () => 'In api/, the file .env holds a key. Make Git ignore it for the whole team: the rule must be recorded in a commit, and .env must be in none. The file stays in its place.',
      },
      check: (st, s) => api(st, s).ignores('.env') && !api(st, s).everHeld('.env') && new Site(st, s.site).holds('api/.env', s.secrets),
    },
    {
      id: 'reprise',
      competency: 'mettre-de-cote',
      text: {
        fr: () => 'Dans boutique/, tu avais mis un travail de côté avant de partir : une nouvelle couleur pour le titre. Reprends-le et enregistre-le dans un commit sur main.',
        en: () => 'In boutique/, you had set some work aside before leaving: a new colour for the title. Take it back and record it in a commit on main.',
      },
      check: (st, s) => shop(st, s).file('style.css') === s.style,
    },
    {
      id: 'fusion',
      competency: 'brancher-fusionner',
      text: {
        fr: (s) => `Dans boutique/, la branche ${s.clean} est relue et approuvée. Fais entrer son travail dans main.`,
        en: (s) => `In boutique/, the branch ${s.clean} is reviewed and approved. Bring its work into main.`,
      },
      check: (st, s) => shop(st, s).contains(tipOf(s, s.clean)),
    },
    {
      id: 'conflit',
      competency: 'resoudre-un-conflit',
      text: {
        fr: (s) => `Fais de même avec la branche ${s.clash}. Git ne saura pas choisir le titre dans reglages.txt : garde celui de la branche, laisse les autres lignes comme elles sont, puis termine la fusion.`,
        en: (s) => `Do the same with the branch ${s.clash}. Git will not know which title to choose in reglages.txt: keep the one of the branch, leave the other lines as they are, then finish the merge.`,
      },
      check: (st, s) => shop(st, s).contains(tipOf(s, s.clash)) && !shop(st, s).merging && shop(st, s).file('reglages.txt') === s.settings,
    },
    {
      id: 'equipe',
      competency: 'synchroniser-avec-l-equipe',
      text: {
        fr: (s) => `En dernier dans boutique/ : une personne de l’équipe a publié un commit pendant ce temps. Récupère-le, puis publie ton main, avec les branches ${s.clean} et ${s.clash} fusionnées. Rien de publié ne doit disparaître.`,
        en: (s) => `Last in boutique/: someone of the team published a commit in the meantime. Get it, then publish your main, with the branches ${s.clean} and ${s.clash} merged. Nothing published may disappear.`,
      },
      check: (st, s) => {
        const repo = shop(st, s);
        return repo.main !== '' && repo.published === repo.main && [tipOf(s, 'server'), tipOf(s, s.clean), tipOf(s, s.clash)].every((id) => repo.contains(id));
      },
    },
    {
      id: 'partout',
      competency: 'corriger-partout',
      text: {
        fr: (s) => `Le serveur change de nom. Dans ${s.deploy.file}, remplace ${s.deploy.from} par ${s.deploy.to} partout, sans toucher au reste du fichier.`,
        en: (s) => `The server gets a new name. In ${s.deploy.file}, replace ${s.deploy.from} with ${s.deploy.to} everywhere, without touching the rest of the file.`,
      },
      check: (st, s) => new Site(st, s.site).holds(s.deploy.file, s.deploy.text.split(s.deploy.from).join(s.deploy.to)),
    },
    {
      id: 'port',
      competency: 'liberer-un-port',
      text: {
        fr: (s) => `Un vieux serveur de développement, ${s.forgotten.name}, tourne encore et occupe le port ${s.port}. Arrête-le. Les autres programmes doivent continuer.`,
        en: (s) => `An old development server, ${s.forgotten.name}, is still running and holds port ${s.port}. Stop it. The other programs must keep running.`,
      },
      check: (st, s) => {
        const running = processesOf(st).map((p) => p.pid);
        return !running.includes(s.forgotten.pid) && s.others.every((p) => running.includes(p.pid));
      },
    },
    {
      id: 'raccourci',
      competency: 'regler-son-terminal',
      text: {
        fr: (s) => `Crée un raccourci nommé ${s.alias} qui montre l’état d’un dépôt Git (git status). Il doit être encore là à la prochaine ouverture du terminal.`,
        en: (s) => `Create a shortcut named ${s.alias} that shows the state of a Git repository (git status). It must still be there the next time the terminal opens.`,
      },
      check: (st, s, env) => keepsAlias(st, env, s.alias),
    },
    {
      id: 'serveur',
      competency: 'dialoguer-avec-un-serveur',
      text: {
        fr: (s) => `Que répond le serveur à l’adresse http://${SITE_HOST}/${s.page}.txt ? Enregistre sa réponse dans rendu/${s.page}.txt.`,
        en: (s) => `What does the server answer at http://${SITE_HOST}/${s.page}.txt? Save its answer into rendu/${s.page}.txt.`,
      },
      check: (st, s) => sameList(new Site(st, s.site).lines(`rendu/${s.page}.txt`).slice(-1), [s.version]),
    },
  ],
  help: DEVELOPPEUR_HELP,
});
