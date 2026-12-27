/**
 * Épreuve du niveau 2, parcours Support informatique : « Le ticket du matin ».
 * Un poste qui rame, un fichier égaré, un réglage changé. Notée sur les
 * fichiers de `rendu/`, les dossiers de l'utilisateur et les processus.
 */
import { heavyContent } from '../../commands/fileBytes';
import { processesOf, type SimProcess } from '../../commands/processes';
import { defineExam } from '../exam';
import { Site, drawFrom, mkDir, mkFile, mkTree, quoted, sameList, sameSet, withSite } from '../kit';
import type { TerminalState } from '../../commands/types';

interface Scenario {
  site: string;
  person: string;
  home: Record<string, string>;
  lost: string;
  lostPath: string;
  documents: Record<string, string>;
  old: Record<string, string>;
  config: string[];
  previous: string[];
  changed: string;
  log: string[];
  inventory: string[];
  outdated: string[];
  processes: SimProcess[];
  hog: SimProcess;
  share: Record<string, string>;
  biggest: string;
  host: string;
}

const PEOPLE = ['nadia', 'karim', 'julie', 'olivier', 'sofia', 'bruno'];
const LOST = ['contrat', 'bilan', 'planning', 'budget'];
const SETTINGS = [['port', ['8080', '8443', '9000']], ['proxy', ['oui', 'non']], ['langue', ['fr', 'nl', 'en']], ['delai', ['30', '60', '90']], ['imprimante', ['accueil', 'etage-2', 'compta']], ['theme', ['clair', 'sombre']]] as const;
const ROOMS = ['accueil', 'compta', 'direction', 'atelier', 'stock'];
const HOGS = ['indexeur', 'convertisseur', 'synchro', 'antispam'];
const SHARES = ['videos', 'scans', 'photos', 'exports', 'installateurs'];
const OK = ['INFO demarrage', 'INFO session ouverte', 'INFO impression terminee', 'AVERT disque a 81 %', 'INFO sauvegarde terminee'];
const BAD = ['ERREUR imprimante injoignable', 'ERREUR profil verrouille', 'ERREUR mise a jour refusee', 'ERREUR lecteur reseau absent'];
const GB = 1024 ** 3;

function draw(seed: string): Scenario {
  const d = drawFrom(seed);
  const code = d.code();
  const word = d.pick(LOST);
  const lost = `${word}-${d.int(2020, 2026)}-signe.txt`;
  const lostPath = `${d.pick(['telechargements', 'bureau', 'images'])}/${d.pick(['divers', 'nouveau-dossier', 'a-trier'])}/${lost}`;
  const documents = {
    'courrier.txt': `Courrier ${d.int(10, 99)}, a envoyer.`,
    'projets/plan.txt': `Plan du bureau ${d.int(1, 40)}.`,
    'projets/notes.txt': `Rappeler le client ${d.int(100, 999)}.`,
  };
  const old = { 'rapport-2019.txt': `Rapport 2019, version ${d.int(1, 9)}.`, 'rapport-2020.txt': `Rapport 2020, version ${d.int(1, 9)}.` };
  const chosen = SETTINGS.map(([key, values]) => ({ key, values: d.shuffle<string>(values) }));
  const touched = d.int(0, chosen.length - 1);
  const config = chosen.map(({ key, values }) => `${key}=${values[0]}`);
  const previous = chosen.map(({ key, values }, i) => `${key}=${values[i === touched ? 1 : 0]}`);
  let minute = 0;
  const log = d.shuffle([...Array.from({ length: d.int(3, 6) }, () => d.pick(BAD)), ...Array.from({ length: d.int(9, 14) }, () => d.pick(OK))])
    .map((text) => `08:${String((minute += d.int(1, 2))).padStart(2, '0')} ${text}`);
  const systems = d.shuffle([...Array.from({ length: d.int(3, 5) }, () => 'Windows 10'), ...Array.from({ length: 4 }, () => 'Windows 11'), 'Ubuntu 24.04', 'macOS 15']);
  const machines = systems.map((system, i) => ({ name: `PC-${d.int(10, 99)}${i}`, system }));
  const [pidA, pidB, pidC, pidD] = d.some(Array.from({ length: 700 }, (_, i) => 2100 + i * 4), 4);
  const hog: SimProcess = { pid: pidA, name: d.pick(HOGS), owner: 'user', load: { cpu: d.int(880, 980) / 10, mem: d.int(30, 60) / 10 } };
  const others: SimProcess[] = [
    { pid: pidB, name: 'navigateur', owner: 'user', load: { cpu: d.int(20, 60) / 10, mem: d.int(120, 200) / 10 } },
    { pid: pidC, name: 'messagerie', owner: 'user', load: { cpu: d.int(5, 15) / 10, mem: d.int(70, 110) / 10 } },
    { pid: pidD, name: 'comptabilite', owner: 'user', load: { cpu: d.int(1, 4) / 10, mem: d.int(20, 28) / 10 } },
  ];
  const folders = d.some(SHARES, 4);
  const sizes = [d.int(12, 16), d.int(9, 11), d.int(3, 6), 1];
  return {
    site: `ticket-${code}`,
    person: d.pick(PEOPLE),
    home: { [lostPath]: `${word} signe, original.`, 'telechargements/contact.txt': 'Liste des contacts.', 'bureau/liens.txt': 'Liens utiles.' },
    lost,
    lostPath,
    documents,
    old,
    config,
    previous,
    changed: config[touched],
    log,
    inventory: ['poste;salle;systeme;memoire', ...machines.map((m) => `${m.name};${d.pick(ROOMS)};${m.system};${d.pick(['8', '16', '32'])}`)],
    outdated: machines.filter((m) => m.system === 'Windows 10').map((m) => m.name),
    processes: d.shuffle([hog, ...others]),
    hog,
    // The biggest folder holds two files: neither one alone is bigger than the next folder's.
    share: Object.fromEntries(folders.flatMap((f, i) =>
      i === 0 ? [[`${f}/partie-1.bin`, heavyContent((sizes[0] * GB) / 2)], [`${f}/partie-2.bin`, heavyContent((sizes[0] * GB) / 2)]] : [[`${f}/tout.bin`, heavyContent(sizes[i] * GB)]])),
    biggest: folders[0],
    host: `intranet-${code}.example`,
  };
}

const at = (state: TerminalState, s: Scenario) => new Site(state, s.site);
/** A comparison marks its lines: `> port=80`, or PowerShell's `port=80   =>` and `@{InputObject=port=80; SideIndicator==>}`. */
const unmarked = (line: string) => line.replace(/^@\{InputObject=(.*); SideIndicator=.{2}\}$/, '$1').replace(/^[<>+-]\s+/, '').replace(/\s+(?:=>|<=)$/, '').trim();

/** `du` writes the size in front of the folder: `13G  partage/scans`. */
const unsized = (line: string) => line.replace(/^[\d.,]+[KMGT]?i?\s+/, '').replace(/^(?:\S*[\\/])?([^\\/\s]+)[\\/]?$/, '$1');

export const supportLevel2 = defineExam<Scenario>({
  id: 'support-informatique-n2',
  pathSlug: 'support-informatique',
  level: 'operationnel',
  envs: ['linux', 'macos', 'windows'],
  title: { fr: 'Support : le ticket du matin', en: 'Support: the morning ticket' },
  intro: {
    fr: 'Un poste rame, un fichier est perdu et un réglage a changé dans la nuit. La personne, les fichiers et les pannes ont été tirés au hasard pour toi.',
    en: 'A computer is slow, a file is lost and a setting changed overnight. The person, the files and the faults were drawn at random for you.',
  },
  draw,
  start: (base, s, env) => ({
    ...withSite(base, env, s.site, {
      [s.person]: mkDir({ ...mkTree(s.home), documents: mkDir(mkTree(s.documents)), anciens: mkDir(mkTree(s.old)) }),
      config: mkDir(mkTree({ 'appli.conf': s.config.join('\n'), 'appli.conf.hier': s.previous.join('\n') })),
      partage: mkDir(mkTree(s.share)),
      'journal.log': mkFile(s.log.join('\n')),
      'inventaire.csv': mkFile(s.inventory.join('\n')),
      sauvegarde: mkDir({}),
      rendu: mkDir({}),
    }),
    processes: [...processesOf(base).filter((p) => p.shell || p.owner === 'root'), ...s.processes],
  }),
  tasks: [
    {
      id: 'egare',
      competency: 'retrouver-un-fichier-egare',
      text: {
        fr: (s) => `${cap(s.person)} a perdu un fichier et se souvient seulement que son nom commence par « ${s.lost.split('-')[0]} ». Retrouve-le dans le dossier ${s.person}/ et copie-le dans rendu/ sous le même nom, sans l’enlever de sa place.`,
        en: (s) => `${cap(s.person)} lost a file and only remembers that its name starts with “${s.lost.split('-')[0]}”. Find it in the folder ${s.person}/ and copy it into rendu/ under the same name, without removing it from its place.`,
      },
      check: (st, s) => at(st, s).holds(`rendu/${s.lost}`, s.home[s.lostPath]) && at(st, s).holds(`${s.person}/${s.lostPath}`, s.home[s.lostPath]),
    },
    {
      id: 'copie',
      competency: 'copier-avant-d-agir',
      text: {
        fr: (s) => `Avant toute intervention, copie le dossier ${s.person}/documents tout entier dans sauvegarde/ : on doit y retrouver un dossier documents complet. L’original reste en place.`,
        en: (s) => `Before doing anything else, copy the whole folder ${s.person}/documents into sauvegarde/: a complete folder documents must be found there. The original stays in place.`,
      },
      check: (st, s) => at(st, s).sameTree('sauvegarde/documents', s.documents) && at(st, s).sameTree(`${s.person}/documents`, s.documents),
    },
    {
      id: 'reglage',
      competency: 'lire-une-configuration',
      text: {
        fr: () => 'Un seul réglage a changé entre config/appli.conf.hier et config/appli.conf. Écris dans rendu/reglage.txt cette ligne telle qu’elle est aujourd’hui, et rien d’autre.',
        en: () => 'Only one setting changed between config/appli.conf.hier (yesterday) and config/appli.conf. Write into rendu/reglage.txt that line as it is today, and nothing else.',
      },
      check: (st, s) => sameList(at(st, s).column('rendu/reglage.txt').map(unmarked), [s.changed]) && at(st, s).holds('config/appli.conf', s.config.join('\n')),
    },
    {
      id: 'erreurs',
      competency: 'joindre-un-diagnostic',
      text: {
        fr: () => 'Le ticket demande une pièce jointe : mets dans rendu/erreurs.txt toutes les lignes de journal.log qui contiennent ERREUR, et aucune autre.',
        en: () => 'The ticket asks for an attachment: put into rendu/erreurs.txt every line of journal.log that contains ERREUR, and no other.',
      },
      check: (st, s) => sameList(quoted(at(st, s).lines('rendu/erreurs.txt'), s.log), s.log.filter((l) => l.includes('ERREUR'))),
    },
    {
      id: 'inventaire',
      competency: 'lire-un-inventaire',
      text: {
        fr: () => 'Quels postes de inventaire.csv tournent encore sous Windows 10 ? Écris leurs noms dans rendu/postes.txt, un par ligne, sans les autres colonnes.',
        en: () => 'Which computers of inventaire.csv still run Windows 10? Write their names into rendu/postes.txt, one per line, without the other columns.',
      },
      check: (st, s) => sameSet(at(st, s).column('rendu/postes.txt'), s.outdated),
    },
    {
      id: 'processus',
      competency: 'trouver-ce-qui-ralentit',
      text: {
        fr: () => 'Le poste rame : un programme accapare le processeur. Trouve-le et arrête-le. Les autres programmes doivent continuer : un programme arrêté par erreur ne revient qu’avec « Nouveau chantier ».',
        en: () => 'The computer is slow: one program is hogging the processor. Find it and stop it. The other programs must keep running: one stopped by mistake only comes back with “New site”.',
      },
      check: (st, s) => {
        const running = processesOf(st).map((p) => p.pid);
        return !running.includes(s.hog.pid) && s.processes.every((p) => p.pid === s.hog.pid || running.includes(p.pid));
      },
    },
    {
      id: 'place',
      competency: 'faire-de-la-place',
      text: {
        fr: () => 'Le disque est presque plein. Quel dossier de partage/ prend le plus de place ? Écris son nom dans rendu/dossier.txt, sans les autres dossiers. Ne supprime rien.',
        en: () => 'The disk is almost full. Which folder of partage/ takes the most space? Write its name into rendu/dossier.txt, without the other folders. Delete nothing.',
      },
      check: (st, s) => sameList(at(st, s).bare('rendu/dossier.txt').map(unsized), [s.biggest]) && at(st, s).sameTree('partage', s.share),
    },
    {
      id: 'archive',
      competency: 'faire-de-la-place',
      text: {
        fr: (s) => `Range le dossier ${s.person}/anciens, avec ses fichiers, dans une archive nommée rendu/anciens.zip.`,
        en: (s) => `Pack the folder ${s.person}/anciens, with its files, into an archive named rendu/anciens.zip.`,
      },
      check: (st, s) => at(st, s).packs('rendu/anciens.zip', s.old),
    },
    {
      id: 'reseau',
      competency: 'tester-une-connexion',
      text: {
        fr: (s) => `La machine ${s.host} répond-elle ? Teste-la, et enregistre toute la sortie de ce test dans rendu/reseau.txt.`,
        en: (s) => `Does the machine ${s.host} answer? Test it, and save the whole output of that test into rendu/reseau.txt.`,
      },
      check: (st, s) => {
        const text = at(st, s).text('rendu/reseau.txt') ?? '';
        return text.includes(s.host) && /bytes from|Reply from/.test(text) && /packets transmitted|Packets: Sent/.test(text);
      },
    },
  ],
  help: {
    egare: {
      review: ['fichiers/find', 'fichiers/cp'],
      hint: {
        fr: 'Cherche dans tous les sous-dossiers d’un coup, avec le début du nom suivi d’une étoile. Le chemin trouvé est la source de ta copie.',
        en: 'Search every subfolder at once, with the start of the name followed by a star. The path you find is the source of your copy.',
      },
    },
    copie: {
      review: ['fichiers/cp', 'fichiers/arborescence'],
      hint: {
        fr: 'Un dossier se copie avec une option de plus qu’un fichier. À la fin, sauvegarde/ contient un dossier documents, avec son sous-dossier projets.',
        en: 'A folder is copied with one more option than a file. At the end, sauvegarde/ holds a folder documents, with its subfolder projets.',
      },
    },
    reglage: {
      review: ['lecture/diff', 'lecture/grep'],
      hint: {
        fr: 'Compare les deux fichiers : la comparaison montre l’ancienne ligne et la nouvelle. Garde seulement celle du fichier d’aujourd’hui.',
        en: 'Compare the two files: the comparison shows the old line and the new one. Keep only the one of today’s file.',
      },
    },
    erreurs: {
      review: ['lecture/grep', 'redirection/redirection-sortie'],
      hint: {
        fr: 'Garde les lignes qui contiennent le mot, vérifie-les à l’écran, puis envoie le même résultat dans le fichier.',
        en: 'Keep the lines that contain the word, check them on screen, then send the same result into the file.',
      },
    },
    inventaire: {
      review: ['donnees/colonnes'],
      hint: {
        fr: 'Les colonnes sont séparées par des points-virgules. Garde les lignes dont la troisième vaut exactement Windows 10, et n’en affiche que la première.',
        en: 'Columns are separated by semicolons. Keep the lines whose third column is exactly Windows 10, and show only the first column.',
      },
    },
    processus: {
      review: ['processus/ps', 'processus/top', 'processus/kill'],
      hint: {
        fr: 'Affiche tous les programmes en cours et regarde la colonne du processeur, pas celle de la mémoire. Le numéro du plus gourmand sert à l’arrêter, lui seul.',
        en: 'Show every running program and look at the processor column, not the memory one. The number of the greediest one lets you stop it, and it alone.',
      },
    },
    place: {
      review: ['fichiers/espace-disque', 'lecture/head-tail'],
      hint: {
        fr: 'Mesure chaque dossier entier, pas chaque fichier : le plus gros dossier contient plusieurs fichiers. Compare ensuite les totaux.',
        en: 'Measure each whole folder, not each file: the biggest folder holds several files. Then compare the totals.',
      },
    },
    archive: {
      review: ['fichiers/zip'],
      hint: {
        fr: 'L’archive doit contenir le dossier et ses fichiers. Contrôle sa liste : si elle est vide, il manque une option.',
        en: 'The archive must hold the folder and its files. Check its list: if it is empty, an option is missing.',
      },
    },
    reseau: {
      review: ['reseau/ping', 'redirection/redirection-sortie'],
      hint: {
        fr: 'Un test de présence envoie quelques messages à la machine et attend ses réponses. Envoie ce qu’il affiche dans le fichier.',
        en: 'A presence test sends a few messages to the machine and waits for its answers. Send what it shows into the file.',
      },
    },
  },
});

function cap(name: string): string {
  return name.charAt(0).toUpperCase() + name.slice(1);
}
