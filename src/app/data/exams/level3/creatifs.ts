/**
 * Épreuve du niveau 3, parcours Créatifs et bureautique : « La livraison avant
 * midi ». Copie de sécurité, ménage, renommage selon la règle du client,
 * rangement par série, liste, puis un script essayé sur un autre dossier.
 */
import { heavyContent } from '../../commands/fileBytes';
import { defineExam } from '../exam';
import { Site, drawFrom, mkDir, mkTree, norm, sameSet, withSite } from '../kit';
import { scriptFile, scriptsAllowed, tryScript } from '../trial';
import type { TerminalState } from '../../commands/types';
import { CREATIFS_LEVEL3_HELP } from './creatifsHelp';

interface Scenario {
  site: string;
  /** What the client wants in front of each name, and at its end. */
  prefix: string;
  from: string;
  to: string;
  series: string[];
  photos: Record<string, string>;
  leftovers: Record<string, string>;
  junk: string;
  /** Another folder, never shown: only the script meets it. */
  unseen: Record<string, string>;
}

const CLIENTS = ['atelier-lune', 'cafe-du-port', 'ferme-du-bois', 'galerie-nord', 'maison-verte', 'theatre-royal'];
const SERIES = ['portrait', 'produit', 'facade', 'equipe', 'detail', 'vitrine'];
const KB = 1024;

function draw(seed: string): Scenario {
  const d = drawFrom(seed);
  const series = d.some(SERIES, d.int(2, 4));
  const [from, to] = d.pick([['.jpeg', '.jpg'], ['.JPG', '.jpg'], ['.tiff', '.tif'], ['.jpe', '.jpg']] as const);
  const sizes = d.some(Array.from({ length: 900 }, (_, i) => 900 + i), 40);
  const numbers = d.some(Array.from({ length: 80 }, (_, i) => i + 10), 40);
  let next = 0;
  const shots = (list: readonly string[], each: number) =>
    Object.fromEntries(list.flatMap((serie, i) => Array.from({ length: each }, (_, n) => {
      const k = next++;
      // One name of the lot has a space: the client typed it by hand.
      return [`${serie}${i === 0 && n === 0 ? ' ' : '-'}${numbers[k]}${from}`, heavyContent(sizes[k] * KB)];
    })));
  const junk = d.pick(['.tmp', '.bak', '.part']);
  return {
    site: `livraison-${d.code()}`,
    prefix: d.pick([d.pick(CLIENTS), `2026-0${d.int(1, 9)}`, `lot-${d.int(2, 9)}`]) + '-',
    from, to, series, junk,
    photos: shots(series, d.int(3, 4)),
    leftovers: Object.fromEntries(d.some(numbers, d.int(2, 4)).map((n) => [`apercu-${n}${junk}`, heavyContent((n + 5) * KB)])),
    unseen: { ...shots(d.some(SERIES, 3), 2), 'lisez-moi.txt': `Dossier de ${d.pick(CLIENTS)}` },
  };
}

const at = (state: TerminalState, s: Scenario) => new Site(state, s.site);
const renamed = (s: Scenario, name: string) => (name.endsWith(s.from) ? `${s.prefix}${name.slice(0, -s.from.length)}${s.to}` : name);
const originals = (s: Scenario) => ({ ...s.photos, ...s.leftovers });
const seriesOf = (s: Scenario, serie: string) => Object.entries(s.photos).filter(([name]) => name.startsWith(serie)).map(([, content]) => norm(content));
/** Photos outside the safety copy: `[name, content]`. */
const working = (site: Site): Array<[string, string]> =>
  [...Object.entries(site.tree('photos')), ...Object.entries(site.tree('livraison'))].map(([path, content]) => [path.split('/').pop() ?? '', content]);
const lastName = (line: string) => line.trim().split(/[\\/]/).pop() ?? '';

export const creatifsLevel3 = defineExam<Scenario>({
  id: 'creatifs-bureautique-n3',
  pathSlug: 'creatifs-bureautique',
  level: 'autonome',
  envs: ['linux', 'macos', 'windows'],
  title: { fr: 'Créatifs : la livraison avant midi', en: 'Creatives: the delivery before noon' },
  intro: {
    fr: 'Un client attend ses photos, avec sa règle de noms à lui. Il en enverra d’autres : le travail doit pouvoir se refaire tout seul. La règle, les séries et les fichiers ont été tirés au hasard pour toi.',
    en: 'A client is waiting for their photos, with a naming rule of their own. More will come: the work must be able to redo itself. The rule, the series and the files were drawn at random for you.',
  },
  draw,
  start: (base, s, env) => scriptsAllowed(withSite(base, env, s.site, { photos: mkDir(mkTree(originals(s))) }), env),
  tasks: [
    {
      id: 'copie',
      competency: 'mission-200-photos',
      text: {
        fr: () => 'Avant tout, fais une copie de sécurité : le dossier sauvegarde/ contient tous les fichiers reçus dans photos/, avec leurs noms d’origine. Cette copie ne change plus.',
        en: () => 'First of all, make a safety copy: the folder sauvegarde/ holds every file received in photos/, with their original names. This copy never changes again.',
      },
      check: (st, s) => at(st, s).sameTree('sauvegarde', originals(s)) || at(st, s).sameTree('sauvegarde/photos', originals(s)),
    },
    {
      id: 'menage',
      competency: 'mission-200-photos',
      text: {
        fr: (s) => `Les fichiers ${s.junk} de photos/ sont des restes du logiciel. Supprime-les, sans perdre une seule photo.`,
        en: (s) => `The ${s.junk} files in photos/ are leftovers of the software. Delete them, without losing a single photo.`,
      },
      check: (st, s) => sameSet(working(at(st, s)).filter(([name]) => name !== 'liste.txt').map(([, content]) => content), Object.values(s.photos).map(norm)),
    },
    {
      id: 'renommer',
      competency: 'renommer-en-serie',
      text: {
        fr: (s) => `La règle du client : chaque photo commence par « ${s.prefix} » et finit par « ${s.to} » au lieu de « ${s.from} ». Le milieu du nom ne change pas. Renomme toutes les photos, sauf dans sauvegarde/.`,
        en: (s) => `The client’s rule: each photo starts with “${s.prefix}” and ends with “${s.to}” instead of “${s.from}”. The middle of the name does not change. Rename every photo, except in sauvegarde/.`,
      },
      check: (st, s) => {
        const found = working(at(st, s));
        return Object.entries(s.photos).every(([name, content]) => {
          const names = found.filter(([, c]) => c === norm(content)).map(([n]) => n);
          return names.length > 0 && names.every((n) => n === renamed(s, name));
        });
      },
    },
    {
      id: 'ranger',
      competency: 'mission-200-photos',
      text: {
        fr: (s) => `Range les photos dans livraison/, un dossier par série : ${s.series.map((x) => `livraison/${x}/`).join(', ')}. La série est le premier mot du nom d’origine. photos/ ne contient plus aucune photo.`,
        en: (s) => `Put the photos into livraison/, one folder per series: ${s.series.map((x) => `livraison/${x}/`).join(', ')}. The series is the first word of the original name. photos/ no longer holds any photo.`,
      },
      check: (st, s) => {
        const site = at(st, s);
        return s.series.every((x) => sameSet(Object.values(site.tree(`livraison/${x}`)), seriesOf(s, x)))
          && !Object.values(site.tree('photos')).some((c) => Object.values(s.photos).some((p) => norm(p) === c));
      },
    },
    {
      id: 'liste',
      competency: 'mission-200-photos',
      text: {
        fr: () => 'Écris livraison/liste.txt pour le client : le nouveau nom de chaque photo livrée, un par ligne, et rien d’autre.',
        en: () => 'Write livraison/liste.txt for the client: the new name of each delivered photo, one per line, and nothing else.',
      },
      check: (st, s) => sameSet(at(st, s).column('livraison/liste.txt').map(lastName), Object.keys(s.photos).map((n) => renamed(s, n))),
    },
    {
      id: 'script',
      competency: 'renommer-en-serie',
      text: {
        fr: (s, env) => `Écris ${scriptFile('renommer', env)}, à côté de photos/. Il reçoit le nom d’un dossier et y applique la même règle à tous les fichiers ${s.from}. Il sera essayé sur un autre dossier, que tu ne vois pas : certains noms ont un espace, et les autres fichiers ne doivent pas bouger.`,
        en: (s, env) => `Write ${scriptFile('renommer', env)}, next to photos/. It receives the name of a folder and applies the same rule there to every ${s.from} file. It will be tried on another folder, which you cannot see: some names have a space, and the other files must not move.`,
      },
      check: (st, s, env) => tryScript(st, env, s.site, 'renommer', 'nouveau-lot', inside(s))?.site
        .sameTree('nouveau-lot', Object.fromEntries(Object.entries(s.unseen).map(([n, c]) => [renamed(s, n), c]))) ?? false,
    },
    {
      id: 'essai',
      competency: 'renommer-en-serie',
      text: {
        fr: (_, env) => `Quand on ajoute le mot essai après le nom du dossier, ${scriptFile('renommer', env)} fait un essai à blanc : il affiche les nouveaux noms et ne renomme rien.`,
        en: (_, env) => `When the word essai is added after the name of the folder, ${scriptFile('renommer', env)} makes a dry run: it prints the new names and renames nothing.`,
      },
      check: (st, s, env) => {
        const trial = tryScript(st, env, s.site, 'renommer', 'nouveau-lot essai', inside(s));
        const names = Object.keys(s.unseen).filter((n) => n.endsWith(s.from)).map((n) => renamed(s, n));
        return trial !== null && trial.site.sameTree('nouveau-lot', s.unseen) && names.every((n) => trial.lines.some((l) => l.includes(n)));
      },
    },
  ],
  help: CREATIFS_LEVEL3_HELP,
});

const inside = (s: Scenario) => Object.fromEntries(Object.entries(s.unseen).map(([name, content]) => [`nouveau-lot/${name}`, content]));
