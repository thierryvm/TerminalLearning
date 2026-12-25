/**
 * Module « Dépanner un poste » (level 3): what a support technician does first.
 * Know the machine, follow a network failure from near to far, start a service
 * again, then repair a slow computer alone. Everything is simulated.
 * Text in French here, English in i18n/lessons/depannage.ts (same blocks, same order).
 */
import type { ExerciseCheckContext, Lesson, Module } from '../curriculum';
import { SHEET, slowDesk } from '../depannageSetup';
import { panneReseau } from './depannageReseau';
import { missionPoste } from './depannageMission';
import { services } from './depannageServices';
import { shownLines } from './journauxChecks';
import { misplaced, noteOf, WIPED } from './reseauChecks';

const FILE = 'fiche.txt';
const sheet = ({ state }: ExerciseCheckContext): string => noteOf(state, FILE);
const hasDays = (ctx: ExerciseCheckContext): boolean => new RegExp(`(?<![\\d.,:])${SHEET.days}(?![\\d,:]|\\.\\d(?!\\d[.:])|\\s*(?:semaines?|weeks?|heures?|hours?|h\\b|min))`, 'i').test(sheet(ctx));
/** `8 Go`, `7,7 Gi`, or the number of bytes: 8 h, 8:12 and 8 days say something else. */
const hasMemory = (ctx: ExerciseCheckContext): boolean =>
  /(?<![\d.,:])(?:8(?:[.,](?:0+|59))?|7[.,][6-9]\d*)(?!\s?(?:h|heures?|hours?|min\w*|jours?|days?|semaines?|weeks?|m[ob]|t[ob]|k[ob]|c(?:o|œ)eurs?|cœurs?|cores?|processeurs?|processors?|janv\w*|f[ée]v\w*|feb\w*|mars|march|avr\w*|apr\w*|mai|may|juin|june?|juil\w*|july?|ao[uû]t|aug\w*|sept\w*|oct\w*|nov\w*|d[ée]c\w*)(?![\wéû])|[\d.,:]\d)|\b7[ .]?9\d\d ?m|^Mem: +7900|8589934592/im.test(sheet(ctx));

const ficheDuPoste: Lesson = {
  id: 'fiche-du-poste',
  title: 'La fiche du poste — Savoir où l\'on met les mains',
  description: 'Quel système, quelle version, allumé depuis quand, avec combien de mémoire : quatre réponses avant de toucher à quoi que ce soit',
  blocks: [
    {
      type: 'text',
      content:
        '« Mon ordinateur est lent. » Avant de chercher, un technicien dresse la **fiche du poste** : quel système, quelle version, depuis combien de temps il tourne, combien de mémoire il a. Deux minutes de lecture évitent une heure d\'essais au hasard, et la personne qui reprendra la demande vous remerciera.',
    },
    {
      type: 'text',
      content:
        '**Le système et sa version.** `hostnamectl` affiche le nom de la machine, la version du système et celle du noyau.\n\n**Depuis quand il tourne.** `uptime` le dit, en anglais, après le mot `up`, et « days » veut dire jours. `up 12 days, 3:05` se lit : 12 jours, 3 heures et 5 minutes. Les trois nombres à la fin (`load`) disent si le processeur est chargé. Ce n\'est pas la mémoire.\n\n**La mémoire.** `free -h` l\'affiche avec des unités lisibles. Deux colonnes comptent.\n• `total` : ce que la machine possède. Le système s\'en réserve une petite part, donc arrondissez au-dessus : `15Gi` veut dire 16 Go.\n• `available` : ce qu\'un programme peut encore demander.\nNe vous inquiétez pas si `free` est presque vide : Linux remplit la mémoire libre avec des copies de fichiers, et la rend dès qu\'on en a besoin.',
      contentByEnv: {
        macos:
          '**Le système et sa version.** `sw_vers` affiche le nom et la version de macOS.\n\n**Depuis quand il tourne.** `uptime` le dit, en anglais, après le mot `up`, et « days » veut dire jours. `up 12 days, 3:05` se lit : 12 jours, 3 heures et 5 minutes. Les trois nombres à la fin (`load`) disent si le processeur est chargé. Ce n\'est pas la mémoire.\n\n**La mémoire.** `sysctl -n` lit un réglage du système, et celui de la mémoire s\'appelle `hw.memsize`. La réponse est un très long nombre, car elle est en **octets**. Un gigaoctet (Go), c\'est un peu plus d\'un milliard d\'octets : regardez les milliards, et prenez la taille vendue juste en dessous, 8, 16, 24 ou 32. `17179869184`, c\'est 17 milliards : un Mac de 16 Go.\n\nPour être sûr, laissez le terminal diviser : `echo $((17179869184 / 1073741824))` répond 16. Pour savoir ce qui reste, ouvrez le Moniteur d\'activité.',
        windows:
          '**Le système et sa version.** `Get-ComputerInfo` sait tout, trop même : plus de 150 lignes. Donnez-lui les noms des lignes voulues, avec des virgules : `Get-ComputerInfo OsVersion, OsArchitecture`. Le nom du système est dans `OsName`.\n\n**Depuis quand il tourne.** `Get-Uptime` le détaille en jours, heures et minutes. Cette commande demande PowerShell 7. Sinon, la ligne `OsUptime` de `Get-ComputerInfo` dit la même chose : `12.03:05:00` se lit 12 jours, 3 heures et 5 minutes.\n\n**La mémoire.** La ligne `CsTotalPhysicalMemory` la donne en **octets**, d\'où ce très long nombre. Un gigaoctet (Go), c\'est un peu plus d\'un milliard d\'octets. Laissez PowerShell compter : `17179869184 / 1GB` répond 16, donc 16 Go. Sur un vrai poste, le résultat tombe souvent un peu en dessous, comme 15,8 : arrondissez.',
      },
    },
    {
      type: 'code',
      content: '$ hostname\naccueil-02\n\n# Le nom du noyau et sa version, en une ligne\n$ uname -sr\nLinux 6.8.0-49-generic',
      contentByEnv: {
        macos: '$ hostname\naccueil-02\n\n# Le nombre de cœurs du processeur\n$ sysctl -n hw.ncpu\n8',
        windows: 'PS> hostname\naccueil-02\n\nPS> Get-ComputerInfo OsVersion, OsArchitecture\n\nOsVersion  OsArchitecture\n---------  --------------\n10.0.26100 64-bit',
      },
      label: 'Reconnaître la machine',
    },
    {
      type: 'info',
      content:
        '**La version compte.** Un système que son éditeur ne corrige plus est un danger, même s\'il marche très bien. Une version LTS d\'Ubuntu (« Long Term Support ») reçoit des correctifs pendant cinq ans : la 24.04, jusqu\'en 2029. Au-delà, le bon conseil n\'est plus « réparons », mais « mettons à jour ».',
      contentByEnv: {
        macos:
          '**La version compte.** Un système que son éditeur ne corrige plus est un danger, même s\'il marche très bien. Apple ne publie pas de date de fin, mais ses correctifs vont surtout aux trois versions les plus récentes de macOS. Au-delà, le bon conseil n\'est plus « réparons », mais « mettons à jour ».',
        windows:
          '**La version compte.** Un système que son éditeur ne corrige plus est un danger, même s\'il marche très bien. Microsoft a arrêté les mises à jour gratuites de Windows 10 le 14 octobre 2025. Piège connu : sur Windows 11, la ligne `WindowsProductName` peut encore dire « Windows 10 ». Fiez-vous à `OsName`.',
      },
    },
    {
      type: 'tip',
      content:
        'Un poste qui n\'a pas redémarré depuis des semaines accumule des programmes oubliés et des mises à jour en attente. « Avez-vous redémarré ? » n\'est pas une blague de technicien : c\'est souvent la réparation. Demandez d\'abord à la personne d\'enregistrer son travail.',
      contentByEnv: {
        windows:
          '« Mais je l\'éteins tous les soirs ! » C\'est vrai, et le compteur dit quand même 12 jours. Avec le **démarrage rapide**, « Arrêter » met une partie de Windows en veille sur le disque. Seul **« Redémarrer »** repart de zéro. Demandez d\'abord à la personne d\'enregistrer son travail.',
      },
    },
  ],
  exercise: {
    instruction: 'L\'accueil de la mairie se plaint : « mon ordinateur est lent ». Dressez sa fiche avant de toucher à quoi que ce soit.',
    hint: 'Lisez d\'abord, écrivez ensuite avec `echo` et une redirection.',
    steps: [
      {
        instruction: 'Quel système tourne ici, et dans quelle version ? Affichez-le.',
        hint: 'La théorie donne une commande qui affiche la fiche du système.',
        hintByEnv: { windows: 'Demandez une seule ligne à `Get-ComputerInfo` : celle du nom du système.' },
        check: (ctx) => [...shownLines(ctx), ...sheet(ctx).split('\n')].some((l) => /Ubuntu \d\d\.\d\d|^ProductVersion:|^14\.0$|Microsoft Windows 11/.test(l)),
      },
      {
        instruction: 'Depuis combien de **jours** le poste tourne-t-il sans redémarrer ? Écrivez ce nombre dans `fiche.txt`, dans votre dossier personnel.',
        hint: 'Le nombre suit le mot `up`. Écrivez-le ensuite dans le fichier avec `echo` et `>`.',
        hintByEnv: { windows: 'Une commande détaille la durée en jours, heures et minutes. Écrivez ensuite le nombre de jours avec `echo` et `>`.' },
        check: hasDays,
        warn: (ctx) => (/weeks?/.test(sheet(ctx)) ? 'Votre fiche compte en semaines. Donnez le total en jours : une semaine en vaut 7.' : sheet(ctx) ? 'Le nombre de jours n\'y est pas encore. Relisez la durée affichée : les jours viennent en premier.' : misplaced(ctx, FILE)),
      },
      {
        instruction: 'Combien de mémoire possède-t-il au total ? Ajoutez-la à `fiche.txt`, en gigaoctets, sans effacer la première ligne.',
        hint: 'La mémoire n\'est pas dans la réponse d\'`uptime` : la théorie donne une autre commande. Lisez sa colonne `total`, arrondissez, puis ajoutez le nombre avec `echo` et `>>`.',
        hintByEnv: {
          macos: 'La mémoire n\'est pas dans la réponse d\'`uptime` : demandez le réglage `hw.memsize`. Le nombre affiché est la moitié de l\'exemple de la théorie. Ajoutez ensuite les gigaoctets avec `echo` et `>>`.',
          windows: 'La ligne de `Get-ComputerInfo` est en octets : divisez par `1GB`. Pour ajouter une ligne : `>>`.',
        },
        check: (ctx) => hasDays(ctx) && hasMemory(ctx),
        warn: (ctx) => (hasDays(ctx) ? misplaced(ctx, FILE) ?? (sheet(ctx).includes('\n') ? 'La mémoire totale n\'y est pas encore : donnez-la en gigaoctets, arrondie.' : undefined) : WIPED),
      },
    ],
    setup: slowDesk,
    successMessage: 'Fiche prête : un système à jour, 8 Go de mémoire, et 34 jours sans redémarrer. La première chose à proposer est toute trouvée : enregistrer son travail, puis redémarrer.',
  },
};

export const depannage: Module = {
  id: 'depannage',
  title: 'Dépanner un poste',
  description: 'Le métier du support : dresser la fiche d\'un poste, suivre une panne de réseau, relancer un service, puis dépanner seul un ordinateur qui rame',
  iconName: 'Wrench',
  color: '#fb7185',
  level: 3,
  prerequisites: ['processus', 'redirection', 'reseau'],
  unlocks: [],
  lessons: [ficheDuPoste, panneReseau, services, missionPoste],
};
