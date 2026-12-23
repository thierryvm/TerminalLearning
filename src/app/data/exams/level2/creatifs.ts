/**
 * Épreuve du niveau 2, parcours Créatifs et bureautique : « Le dossier en
 * vrac ». Ranger, retrouver, copier, supprimer sans regret, faire un total et
 * livrer une archive. Notée sur l'état final du dossier.
 */
import { heavyContent } from '../../commands/fileBytes';
import { defineExam } from '../exam';
import { Site, drawFrom, mkDir, mkFile, mkTree, norm, sameList, withSite } from '../kit';
import type { TerminalState } from '../../commands/types';

interface Scenario {
  site: string;
  client: string;
  photos: Record<string, string>;
  quotes: Record<string, string>;
  /** Files that must stay at the root of vrac/. */
  keep: Record<string, string>;
  temporary: Record<string, string>;
  clients: Record<string, string>;
  poster: string;
  posterFolder: string;
  project: Record<string, string>;
  bills: string[];
  wrong: string;
  right: string;
  total: number;
}

const FOLDERS = ['atelier-lune', 'cafe-du-port', 'ecole-buissonniere', 'ferme-du-bois', 'galerie-nord', 'librairie-plume', 'maison-verte', 'theatre-royal'];
const SPELLINGS = [['Studio-Nrod', 'Studio-Nord'], ['Atelier-Lnue', 'Atelier-Lune'], ['Galerie-Bleeu', 'Galerie-Bleue'], ['Cafe-du-Prot', 'Cafe-du-Port']] as const;
const OTHERS = ['Ferme-du-Bois', 'Maison-Verte', 'Theatre-Royal', 'Librairie-Plume'];
const WORK = ['affiche', 'logo', 'photos', 'carte', 'video'];
const KB = 1024;

function draw(seed: string): Scenario {
  const d = drawFrom(seed);
  const numbered = (n: number, name: (n: number) => string, kb: () => number) =>
    Object.fromEntries(d.some(Array.from({ length: 900 }, (_, i) => i + 100), n).map((x) => [name(x), heavyContent(kb() * KB)]));
  const [client, ...others] = d.some(FOLDERS, 4);
  const [wrong, right] = d.pick(SPELLINGS);
  const posterFolder = d.pick(['2025', '2026', 'imprimeur', 'retouches']);
  const poster = `affiche-${client}-finale.psd`;
  // The misspelled name is sure to appear, next to the right one.
  const names = d.shuffle([wrong, wrong, right, right, right, ...d.some(OTHERS, 3), ...d.some(OTHERS, 3)]);
  const amounts = names.map(() => d.int(4, 90) * 10);
  return {
    site: `studio-${d.code()}`,
    client,
    photos: numbered(d.int(5, 8), (n) => `IMG_${n}.jpg`, () => d.int(900, 4000)),
    quotes: numbered(d.int(2, 4), (n) => `devis-${n}.pdf`, () => d.int(80, 300)),
    keep: { 'temps-passe.txt': `Heures passees : ${d.int(5, 40)}`, 'idees.txt': 'Fond bleu, texte blanc.' },
    temporary: numbered(d.int(2, 4), (n) => `tmp-${n}.bak`, () => d.int(10, 60)),
    clients: {
      [`${client}/${posterFolder}/${poster}`]: heavyContent(d.int(20, 60) * KB * KB),
      [`${client}/affiche-${client}-essai.psd`]: heavyContent(d.int(20, 60) * KB * KB),
      ...Object.fromEntries(others.map((o) => [`${o}/${d.pick(['2025', 'brouillons', 'envois'])}/affiche-${o}-essai.psd`, heavyContent(d.int(20, 60) * KB * KB)])),
    },
    poster,
    posterFolder,
    project: {
      'images/couverture.jpg': heavyContent(d.int(900, 4000) * KB),
      'images/dos.jpg': heavyContent(d.int(900, 4000) * KB),
      'textes/legende.txt': `Tirage ${d.int(100, 900)}, papier mat.`,
      'brief.txt': `Client ${client}, livraison le ${d.int(10, 28)} mai.`,
    },
    bills: ['numero;client;travail;montant', ...names.map((n, i) => `${101 + i};${n};${d.pick(WORK)};${amounts[i]}`)],
    wrong,
    right,
    total: amounts.reduce((a, b) => a + b, 0),
  };
}

const at = (state: TerminalState, s: Scenario) => new Site(state, s.site);
const holdsAll = (site: Site, folder: string, files: Record<string, string>) =>
  Object.entries(files).every(([name, content]) => site.holds(`${folder}/${name}`, content));

export const creatifsLevel2 = defineExam<Scenario>({
  id: 'creatifs-bureautique-n2',
  pathSlug: 'creatifs-bureautique',
  level: 'operationnel',
  envs: ['linux', 'macos', 'windows'],
  title: { fr: 'Créatifs : le studio à ranger', en: 'Creatives: the studio to tidy up' },
  intro: {
    fr: 'Un studio te confie ses dossiers : des photos en vrac, une affiche égarée et un client qui attend sa livraison. Les noms et les montants ont été tirés au hasard pour toi.',
    en: 'A studio hands you its folders: photos in a heap, a lost poster and a client waiting for a delivery. The names and amounts were drawn at random for you.',
  },
  draw,
  start: (base, s, env) =>
    withSite(base, env, s.site, {
      vrac: mkDir(mkTree({ ...s.photos, ...s.quotes, ...s.keep, ...s.temporary })),
      clients: mkDir(mkTree(s.clients)),
      projet: mkDir(mkTree(s.project)),
      'factures.csv': mkFile(s.bills.join('\n')),
      livraison: mkDir({}),
    }),
  tasks: [
    {
      id: 'ranger',
      competency: 'ranger-par-type',
      text: {
        fr: () => 'Dans vrac/, crée les dossiers images et devis. Déplace toutes les photos (.jpg) dans images et tous les devis (.pdf) dans devis. Les fichiers .txt restent où ils sont.',
        en: () => 'In vrac/, create the folders images and devis. Move every photo (.jpg) into images and every quote (.pdf) into devis. The .txt files stay where they are.',
      },
      check: (st, s) => {
        const site = at(st, s);
        return site.sameTree('vrac/images', s.photos) && site.sameTree('vrac/devis', s.quotes) && holdsAll(site, 'vrac', s.keep)
          && !site.names('vrac').some((n) => /\.(?:jpg|pdf)$/i.test(n));
      },
    },
    {
      id: 'nettoyer',
      competency: 'supprimer-sans-regret',
      text: {
        fr: () => 'Supprime de vrac/ tous les fichiers temporaires, ceux dont le nom commence par tmp-. Rien d’autre ne doit disparaître.',
        en: () => 'Delete from vrac/ every temporary file, those whose name starts with tmp-. Nothing else may disappear.',
      },
      check: (st, s) => {
        const site = at(st, s);
        const left = Object.keys(site.tree('vrac')).map((p) => p.split('/').pop() ?? '');
        // Moved elsewhere or under another name, a temporary file is not deleted.
        const gone = Object.values(s.temporary).map(norm);
        return !Object.values(site.tree('')).some((content) => gone.includes(content)) && Object.keys({ ...s.photos, ...s.quotes, ...s.keep }).every((n) => left.includes(n));
      },
    },
    {
      id: 'liste',
      competency: 'dresser-une-liste',
      text: {
        fr: () => 'Écris dans livraison/liste.txt le nom de toutes les photos (.jpg) venues de vrac/, une par ligne, par ordre alphabétique, et rien d’autre.',
        en: () => 'Write into livraison/liste.txt the name of every photo (.jpg) that came from vrac/, one per line, in alphabetical order, and nothing else.',
      },
      check: (st, s) => sameList(at(st, s).bare('livraison/liste.txt'), Object.keys(s.photos).sort()),
    },
    {
      id: 'affiche',
      competency: 'retrouver-une-version',
      text: {
        fr: () => 'La version finale d’une affiche est perdue quelque part dans clients/. Son nom contient « finale ». Copie-la dans livraison/, sans l’enlever de sa place.',
        en: () => 'The final version of a poster is lost somewhere in clients/. Its name contains “finale”. Copy it into livraison/, without removing it from its place.',
      },
      check: (st, s) => {
        const path = `${s.client}/${s.posterFolder}/${s.poster}`;
        return at(st, s).holds(`livraison/${s.poster}`, s.clients[path]) && at(st, s).holds(`clients/${path}`, s.clients[path])
          // Every draft copied along would leave the client to choose.
          && Object.keys(at(st, s).tree('livraison')).filter((p) => p.endsWith('.psd')).length === 1;
      },
    },
    {
      id: 'sauvegarde',
      competency: 'dupliquer-un-projet',
      text: {
        fr: () => 'Avant une retouche, fais une copie complète du dossier projet, nommée projet-sauvegarde, juste à côté de lui.',
        en: () => 'Before any retouching, make a complete copy of the folder projet, named projet-sauvegarde, right beside it.',
      },
      check: (st, s) => at(st, s).sameTree('projet-sauvegarde', s.project) && at(st, s).sameTree('projet', s.project),
    },
    {
      id: 'corriger',
      competency: 'tirer-un-total-d-un-export',
      text: {
        fr: (s) => `Dans factures.csv, un client est parfois mal écrit : ${s.wrong} au lieu de ${s.right}. Mets dans livraison/factures.csv le même tableau, corrigé partout. L’original ne change pas.`,
        en: (s) => `In factures.csv, a client is sometimes misspelled: ${s.wrong} instead of ${s.right}. Put into livraison/factures.csv the same table, corrected everywhere. The original does not change.`,
      },
      check: (st, s) => sameList(at(st, s).lines('livraison/factures.csv'), s.bills.map((l) => l.replace(s.wrong, s.right))) && at(st, s).holds('factures.csv', s.bills.join('\n')),
    },
    {
      id: 'total',
      competency: 'tirer-un-total-d-un-export',
      text: {
        fr: () => 'Fais le total de la colonne montant de factures.csv. Écris ce nombre, seul, dans livraison/total.txt.',
        en: () => 'Add up the column montant of factures.csv. Write that number, alone, into livraison/total.txt.',
      },
      check: (st, s) => at(st, s).holds('livraison/total.txt', String(s.total)),
    },
    {
      id: 'archive',
      competency: 'livrer-une-archive',
      text: {
        fr: () => 'Le client veut tout le dossier projet dans un seul fichier : crée livraison/projet.zip, avec les images, les textes et brief.txt dedans, et rien d’autre.',
        en: () => 'The client wants the whole folder projet in a single file: create livraison/projet.zip, with the images, the texts and brief.txt inside, and nothing else.',
      },
      check: (st, s) => at(st, s).packs('livraison/projet.zip', s.project),
    },
  ],
  help: {
    ranger: {
      review: ['fichiers/mkdir', 'fichiers/mv', 'fichiers/arborescence'],
      hint: {
        fr: 'Crée d’abord les deux dossiers. Ensuite, un seul motif avec une étoile désigne tous les fichiers qui finissent de la même façon.',
        en: 'Create the two folders first. Then a single pattern with a star names every file that ends the same way.',
      },
    },
    nettoyer: {
      review: ['fichiers/rm', 'fichiers/arborescence'],
      hint: {
        fr: 'Affiche d’abord ce que ton motif attrape, sans rien supprimer. Attention : temps-passe.txt commence presque pareil, le tiret fait la différence.',
        en: 'First show what your pattern catches, without deleting anything. Careful: temps-passe.txt starts almost the same way, the dash makes the difference.',
      },
    },
    liste: {
      review: ['navigation/ls', 'redirection/redirection-sortie', 'lecture/sort'],
      hint: {
        fr: 'Affiche seulement les noms, pas les tailles ni les dates, et envoie ce résultat dans le fichier. Ne liste que les photos.',
        en: 'Show only the names, not the sizes nor the dates, and send that result into the file. List the photos only.',
      },
    },
    affiche: {
      review: ['fichiers/find', 'fichiers/cp'],
      hint: {
        fr: 'Cherche dans tous les sous-dossiers de clients/ à partir d’un morceau du nom. La recherche te donne le chemin complet : c’est la source de ta copie.',
        en: 'Search every subfolder of clients/ from a piece of the name. The search gives you the full path: it is the source of your copy.',
      },
    },
    sauvegarde: {
      review: ['fichiers/cp', 'fichiers/arborescence'],
      hint: {
        fr: 'Copier un dossier demande une option de plus que copier un fichier. Vérifie ensuite que les sous-dossiers images et textes sont bien remplis dans la copie.',
        en: 'Copying a folder takes one more option than copying a file. Then check that the subfolders images and textes are filled in the copy.',
      },
    },
    corriger: {
      review: ['donnees/remplacer'],
      hint: {
        fr: 'Un remplacement s’affiche à l’écran sans toucher au fichier lu. Envoie ce résultat dans un autre fichier, dans livraison/.',
        en: 'A replacement is shown on screen without touching the file it reads. Send that result into another file, in livraison/.',
      },
    },
    total: {
      review: ['donnees/colonnes', 'donnees/calculer'],
      hint: {
        fr: 'Dis à la commande que les colonnes sont séparées par des points-virgules, additionne la quatrième, et n’affiche le résultat qu’à la fin.',
        en: 'Tell the command that columns are separated by semicolons, add up the fourth one, and show the result only at the end.',
      },
    },
    archive: {
      review: ['fichiers/zip'],
      hint: {
        fr: 'Il faut prendre le dossier avec tout son contenu, pas seulement le dossier vide. Regarde la liste de l’archive avant de la livrer.',
        en: 'Take the folder with everything in it, not just the empty folder. Look at the archive’s list before delivering it.',
      },
    },
  },
});
