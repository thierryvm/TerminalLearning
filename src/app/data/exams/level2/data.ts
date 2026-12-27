/**
 * Épreuve du niveau 2, parcours Data : « L'export à vérifier ». Un fichier de
 * ventes tiré au hasard, deux listes de clients à comparer, une archive à
 * ouvrir et une autre à fabriquer. Notée sur les fichiers de `rendu/`.
 */
import { pack } from '../../commands/archivePack';
import { defineExam } from '../exam';
import { Site, drawFrom, mkDir, mkFile, mkTree, quoted, ranked, rowsOf, sameList, sameSet, withSite } from '../kit';
import type { TerminalState } from '../../commands/types';

interface Scenario {
  site: string;
  ventes: string[];
  cities: string[];
  top: Array<[string, number]>;
  cancelled: string[];
  monday: string[];
  tuesday: string[];
  added: string[];
  raw: Record<string, string>;
  stock: string;
}

const CITIES = ['Arlon', 'Bruges', 'Dinant', 'Gand', 'Huy', 'Mons', 'Namur', 'Spa', 'Tournai', 'Wavre'];
const PRODUCTS = ['agenda', 'cahier', 'classeur', 'gomme', 'lampe', 'regle', 'stylo', 'trousse'];
const CLIENTS = ['adam', 'bernard', 'claes', 'dubois', 'evrard', 'fontaine', 'gerard', 'henry', 'jacobs', 'lambert', 'maes', 'noel', 'peeters', 'renard', 'simon', 'thomas', 'willems'];

function draw(seed: string): Scenario {
  const d = drawFrom(seed);
  const cities = d.some(CITIES, 6);
  const products = d.some(PRODUCTS, 6);
  // Each product sells strictly more than the next one: the first three are never tied.
  let count = d.int(2, 4);
  const counts = products.map(() => (count += d.int(1, 3))).reverse();
  let day = 1;
  const rows = d.shuffle(products.flatMap((p, i) => Array.from({ length: counts[i] }, () => p))).map((product, i) => {
    if (i % 5 === 4) day += 1;
    const city = i < cities.length ? cities[i] : d.pick(cities);
    const status = i % 9 === 3 || d.int(1, 8) === 1 ? 'annulee' : 'payee';
    return `2026-04-${String(day).padStart(2, '0')};${city};${product};${d.int(1, 40) * 5};${status}`;
  });
  const names = d.some(CLIENTS, 14);
  const added = names.slice(0, 3);
  const gone = names.slice(3, 5);
  const code = d.code();
  return {
    site: `analyse-${code}`,
    ventes: ['date;ville;produit;montant;statut', ...rows],
    cities: [...cities].sort(),
    top: products.slice(0, 3).map((p, i) => [p, counts[i]]),
    cancelled: rows.filter((r) => r.endsWith(';annulee')),
    monday: names.filter((n) => !added.includes(n)).sort(),
    tuesday: names.filter((n) => !gone.includes(n)).sort(),
    added,
    raw: Object.fromEntries([1, 2, 3].map((n) => [`capteur-${n}.csv`, `heure;valeur\n08:00;${d.int(10, 99)}\n09:00;${d.int(10, 99)}`])),
    stock: `produit;quantite\n${products.map((p) => `${p};${d.int(3, 80)}`).join('\n')}`,
  };
}

const at = (state: TerminalState, s: Scenario) => new Site(state, s.site);
/** The clients of each line: a comparison writes `> adam`, a table `adam =>`. */
const clientsOf = (lines: string[]) => lines.map((l) => l.toLowerCase().split(/[^a-z]+/).filter((w) => CLIENTS.includes(w)));

export const dataLevel2 = defineExam<Scenario>({
  id: 'data-n2',
  pathSlug: 'data',
  level: 'operationnel',
  envs: ['linux', 'macos', 'windows'],
  title: { fr: 'Data : l’export à vérifier', en: 'Data: the export to check' },
  intro: {
    fr: 'Un fichier de ventes vient d’arriver, et l’équipe attend des réponses avant midi. Les chiffres, les villes et les clients ont été tirés au hasard pour toi.',
    en: 'A sales file has just arrived, and the team wants answers before noon. The figures, cities and clients were drawn at random for you.',
  },
  draw,
  start: (base, s, env) =>
    withSite(base, env, s.site, {
      'ventes.csv': mkFile(s.ventes.join('\n')),
      'clients-lundi.txt': mkFile(s.monday.join('\n')),
      'clients-mardi.txt': mkFile(s.tuesday.join('\n')),
      brut: mkDir(mkTree(s.raw)),
      recu: mkDir({
        'stocks.zip': mkFile(pack('zip', [{ name: 'stocks.csv', content: s.stock, permissions: '-rw-r--r--', owner: 'user', group: 'user' }], env !== 'windows')),
      }),
      rendu: mkDir({}),
    }),
  tasks: [
    {
      id: 'lignes',
      competency: 'explorer-un-gros-fichier',
      text: {
        fr: () => 'Combien de ventes contient ventes.csv ? La ligne de titres n’est pas une vente. Écris ce nombre, seul, dans rendu/lignes.txt. ventes.csv ne doit jamais changer.',
        en: () => 'How many sales does ventes.csv hold? The line of headings is not a sale. Write that number, alone, into rendu/lignes.txt. ventes.csv must never change.',
      },
      check: (st, s) => at(st, s).holds('rendu/lignes.txt', String(s.ventes.length - 1)) && at(st, s).holds('ventes.csv', s.ventes.join('\n')),
    },
    {
      id: 'fin',
      competency: 'explorer-un-gros-fichier',
      text: {
        fr: () => 'Enregistre les 5 dernières ventes de ventes.csv dans rendu/fin.csv, dans le même ordre.',
        en: () => 'Save the last 5 sales of ventes.csv into rendu/fin.csv, in the same order.',
      },
      check: (st, s) => sameList(rowsOf(at(st, s).lines('rendu/fin.csv'), s.ventes[0]), s.ventes.slice(-5)),
    },
    {
      id: 'annulees',
      competency: 'filtrer-des-lignes',
      text: {
        fr: () => 'Mets dans rendu/annulees.csv toutes les ventes annulées (statut annulee), et aucune autre.',
        en: () => 'Put every cancelled sale (status annulee) into rendu/annulees.csv, and no other.',
      },
      // Keeping the line of headings is what a colleague would hope for.
      check: (st, s) => sameList(quoted(rowsOf(at(st, s).lines('rendu/annulees.csv'), s.ventes[0]), s.ventes), s.cancelled),
    },
    {
      id: 'villes',
      competency: 'extraire-des-colonnes',
      text: {
        fr: () => 'Écris dans rendu/villes.txt la liste des villes, chacune une seule fois, par ordre alphabétique, une par ligne. Le titre de la colonne n’en fait pas partie.',
        en: () => 'Write into rendu/villes.txt the list of cities, each one only once, in alphabetical order, one per line. The heading of the column is not one of them.',
      },
      check: (st, s) => sameList(at(st, s).column('rendu/villes.txt'), s.cities),
    },
    {
      id: 'podium',
      competency: 'trier-compter-frequences',
      text: {
        fr: () => 'Quels sont les 3 produits qui reviennent le plus souvent dans ventes.csv ? Écris-les dans rendu/podium.txt, du plus fréquent au moins fréquent, chacun avec son nombre de lignes.',
        en: () => 'Which 3 products appear most often in ventes.csv? Write them into rendu/podium.txt, from the most to the least frequent, each one with its number of lines.',
      },
      check: (st, s) => ranked(at(st, s).lines('rendu/podium.txt'), s.top, PRODUCTS),
    },
    {
      id: 'nouveaux',
      competency: 'comparer-deux-exports',
      text: {
        fr: () => 'Compare clients-lundi.txt et clients-mardi.txt. Écris dans rendu/nouveaux.txt les clients apparus mardi, un par ligne, sans ceux qui ont disparu.',
        en: () => 'Compare clients-lundi.txt and clients-mardi.txt. Write into rendu/nouveaux.txt the clients who appeared on Tuesday (mardi), one per line, without those who are gone.',
      },
      check: (st, s) => {
        const found = clientsOf(at(st, s).lines('rendu/nouveaux.txt'));
        return found.every((names) => names.length < 2) && sameSet(found.flat(), s.added);
      },
    },
    {
      id: 'stocks',
      competency: 'archiver-un-jeu',
      text: {
        fr: () => 'Un collègue t’a envoyé recu/stocks.zip. Sors-en le fichier stocks.csv et place-le dans rendu/.',
        en: () => 'A colleague sent you recu/stocks.zip. Take the file stocks.csv out of it and place it in rendu/.',
      },
      check: (st, s) => at(st, s).holds('rendu/stocks.csv', s.stock),
    },
    {
      id: 'archive',
      competency: 'archiver-un-jeu',
      text: {
        fr: () => 'Range le dossier brut/ dans une archive compressée : rendu/brut.tar.gz ou rendu/brut.zip, au choix. Le dossier brut/ reste en place.',
        en: () => 'Pack the folder brut/ into a compressed archive: rendu/brut.tar.gz or rendu/brut.zip, as you prefer. The folder brut/ stays where it is.',
      },
      check: (st, s) => (at(st, s).packs('rendu/brut.tar.gz', s.raw) || at(st, s).packs('rendu/brut.zip', s.raw)) && at(st, s).sameTree('brut', s.raw),
    },
  ],
  help: {
    lignes: {
      review: ['lecture/wc', 'lecture/head-tail', 'redirection/pipes'],
      hint: {
        fr: 'Une commande compte les lignes d’un fichier. La première ligne porte les titres : retire-la du compte, ou retire-la avant de compter.',
        en: 'One command counts the lines of a file. The first line holds the headings: take it off the count, or remove it before counting.',
      },
    },
    fin: {
      review: ['lecture/head-tail', 'redirection/redirection-sortie'],
      hint: {
        fr: 'On peut demander seulement la fin d’un fichier, avec le nombre de lignes voulu. Envoie ce résultat dans le fichier demandé.',
        en: 'You can ask for the end of a file only, with the number of lines you want. Send that result into the requested file.',
      },
    },
    annulees: {
      review: ['lecture/grep', 'redirection/redirection-sortie'],
      hint: {
        fr: 'Garde les lignes qui contiennent le mot du statut, écrit exactement comme dans le fichier. Le résultat va dans un nouveau fichier : l’original ne change pas.',
        en: 'Keep the lines that contain the word of the status, spelled exactly as in the file. The result goes into a new file: the original does not change.',
      },
    },
    villes: {
      review: ['lecture/cut', 'lecture/uniq', 'donnees/colonnes'],
      hint: {
        fr: 'Trois idées à la suite : écarter la première ligne, ne garder que la deuxième colonne (les colonnes sont séparées par des points-virgules), puis trier en enlevant les doublons.',
        en: 'Three ideas in a row: leave the first line out, keep only the second column (columns are separated by semicolons), then order the list and remove duplicates.',
      },
    },
    podium: {
      review: ['lecture/uniq', 'lecture/mission-lecture', 'donnees/calculer', 'lecture/cut'],
      hint: {
        fr: 'Isole la colonne des produits, regroupe les valeurs identiques en les comptant, puis classe ces comptes comme des nombres, le plus grand en premier. Il reste à garder trois lignes.',
        en: 'Isolate the column of products, group identical values while counting them, then order those counts as numbers, the largest first. Three lines are left to keep.',
      },
    },
    nouveaux: {
      review: ['lecture/diff', 'lecture/grep'],
      hint: {
        fr: 'La comparaison marque d’un signe les lignes d’un seul des deux fichiers. Le sens du signe dit lequel : garde seulement le côté de mardi.',
        en: 'The comparison marks with a sign the lines found in only one of the two files. The direction of the sign says which: keep only Tuesday’s side.',
      },
    },
    stocks: {
      review: ['fichiers/zip'],
      hint: {
        fr: 'Une archive se regarde avant de s’ouvrir, et on peut choisir le dossier où elle s’ouvre. Tu peux aussi l’ouvrir ailleurs, puis déplacer le fichier.',
        en: 'Look inside an archive before opening it, and choose the folder it opens into. You can also open it elsewhere, then move the file.',
      },
    },
    archive: {
      review: ['fichiers/tar', 'fichiers/zip'],
      hint: {
        fr: 'Donne d’abord le nom de l’archive à créer, dans rendu/, et le dossier entier à y ranger. Contrôle ensuite sa liste : trois fichiers doivent y être.',
        en: 'Name the archive to create, inside rendu/, and the whole folder to pack. Then check its list: three files must be in it.',
      },
    },
  },
});
