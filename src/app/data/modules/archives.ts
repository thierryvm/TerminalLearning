/**
 * Lessons tar and zip (module « Gestion de fichiers »). English in
 * i18n/lessons/fichiers-disque.ts (same blocks, same order). Output formats
 * captured from GNU tar 1.35, bsdtar 3.7, Info-ZIP 3.0 / 6.00 and PowerShell 7.7.
 */
import type { ExerciseCheckContext, Lesson } from '../curriculum';
import { unpack, type Entry } from '../commands/archivePack';
import { POSTERS, RECEIVED_FILES, foldersToSend } from '../diskSetup';
import { homeDirExists, homeFileContent, printedError } from '../exerciseSteps';
import { screenLines } from './textChecks';

type Ctx = ExerciseCheckContext;
const archive = (ctx: Ctx, ...path: string[]) => unpack(homeFileContent(ctx.state, ...path) ?? '');
const holds = (entries: Entry[] | undefined, file: string): boolean => !!entries?.some((e) => e.content !== undefined && `/${e.name}`.endsWith(`/${file}`));
const exists = (ctx: Ctx, ...path: string[]): boolean => homeFileContent(ctx.state, ...path) !== undefined;

/** The letters given to `tar` (`-czf`, `czf`, `-x -v`), long options included. */
function tarLetters(command: string): string {
  const words = /\btar(?:\.exe)?\s+([^|;&]*)/i.exec(command)?.[1].trim().split(/\s+/) ?? [];
  return words.map((w, i) => {
    if (w.startsWith('--')) return { '--extract': 'x', '--get': 'x', '--list': 't', '--create': 'c' }[w] ?? '';
    return i === 0 || w.startsWith('-') ? w.replace(/^-/, '').replace(/([fC]).*$/, '$1') : '';
  }).join('');
}
const isFile = (ctx: Ctx, name: string): boolean => exists(ctx, name);
const changed = (ctx: Ctx): boolean => ctx.state.root !== ctx.prevState.root;

const DOCUMENTS = ['notes.txt', 'rapport.md'] as const;
const documentsPacked = (ctx: Ctx): boolean => DOCUMENTS.every((f) => holds(archive(ctx, 'documents.tar.gz')?.entries, f));
const restored = (ctx: Ctx): boolean => DOCUMENTS.every((f) => exists(ctx, 'restauration', 'Documents', f) || exists(ctx, 'restauration', f));

const DOCUMENTS_LOST = 'Le dossier `Documents` n\'est plus complet. Cliquez sur « Réinitialiser » pour le retrouver.';
const NAMED_Z = 'L\'archive s\'appelle maintenant `z` : `tar` prend pour nom ce qui suit `f`. Placez `f` en dernier, juste avant le nom.';
const NOT_COMPRESSED = 'L\'archive existe, mais elle n\'est pas compressée : son nom promet pourtant du `gz`. Ajoutez la lettre qui compresse.';
const INCOMPLETE = 'Il manque des fichiers dans l\'archive. Elle doit contenir tout le dossier `Documents`.';
const EXTRACTED = 'Cette commande a ouvert l\'archive. Pour cette étape, regardez seulement son contenu.';
const HERE = 'L\'archive a été ouverte ailleurs que dans `restauration`. Il faut lui dire d\'aller dans ce dossier.';
const PARTLY = 'La sauvegarde n\'est restaurée qu\'en partie. Extrayez toute l\'archive, sans citer de fichier.';
const ELSEWHERE = 'Une archive a été créée, mais pas sous ce nom ou pas à cet endroit. Elle doit s\'appeler `documents.tar.gz`, dans votre dossier personnel.';
const ARCHIVE_GONE = 'L\'archive `documents.tar.gz` n\'est plus là. Recréez-la comme à la première étape, puis continuez.';
const NOT_A_FOLDER = '`{0}` existe déjà, mais c\'est un fichier. Supprimez-le, puis recommencez.';
const OTHER_FOLDER = 'Le dossier doit s\'appeler exactement `restauration`, et se trouver dans votre dossier personnel.';
/** The backup, or what it is made from, is gone. */
const backupLost = (ctx: Ctx): string | undefined => {
  if (documentsPacked(ctx)) return undefined;
  return DOCUMENTS.every((f) => exists(ctx, 'Documents', f)) ? ARCHIVE_GONE : DOCUMENTS_LOST;
};

export const tar: Lesson = {
  id: 'tar',
  title: 'tar — Archiver un dossier',
  description: 'Rangez un dossier entier dans un seul fichier, et retrouvez-le intact',
  blocks: [
    {
      type: 'text',
      content:
        'Une archive, c\'est un dossier entier rangé dans un seul fichier : facile à sauvegarder, à copier ou à envoyer. Sous Linux et macOS, l\'outil s\'appelle `tar`. Ses archives finissent par `.tar.gz` : `tar` rassemble les fichiers, `gz` les compresse pour qu\'ils prennent moins de place.',
      contentByEnv: {
        windows:
          'Une archive, c\'est un dossier entier rangé dans un seul fichier : facile à sauvegarder, à copier ou à envoyer. `tar` vient d\'Unix, et Windows le fournit aussi depuis Windows 10, avec les mêmes options. Ses archives finissent par `.tar.gz` : `tar` rassemble les fichiers, `gz` les compresse pour qu\'ils prennent moins de place.',
      },
    },
    {
      type: 'code',
      content: '$ tar -czf projets.tar.gz projets\n$ ls\nDocuments  Downloads  projets  projets.tar.gz',
      contentByEnv: {
        macos: '$ tar -czf projets.tar.gz projets\n$ ls\nDesktop  Documents  Downloads  Library  Movies  Music  Pictures  Public  projets  projets.tar.gz',
        windows: 'PS> tar -czf projets.tar.gz projets\nPS> Get-ChildItem *.gz -Name\nprojets.tar.gz',
      },
      label: 'Créer : le nom de l\'archive d\'abord, puis ce qu\'elle contient',
    },
    {
      type: 'info',
      content:
        'Chaque lettre a un rôle. `c` crée (create), `z` compresse (gzip) et `f` annonce le nom du fichier (file). `f` vient toujours en dernier, juste avant le nom de l\'archive. Le dossier de départ reste en place : `tar` en fait une copie.',
    },
    {
      type: 'code',
      content: '$ tar -czf projets.tar.gz projets\n$ tar -tzf projets.tar.gz\nprojets/\nprojets/script.sh\nprojets/README.md\nprojets/.env',
      contentByEnv: {
        windows: 'PS> tar -czf projets.tar.gz projets\nPS> tar -tzf projets.tar.gz\nprojets/\nprojets/script.sh\nprojets/README.md\nprojets/.env',
      },
      label: 'Regarder dedans sans rien extraire (t, table des matières)',
    },
    {
      type: 'code',
      content: '$ tar -czf projets.tar.gz projets\n$ mkdir copie\n$ tar -xzf projets.tar.gz -C copie\n$ ls copie\nprojets',
      contentByEnv: {
        windows: 'PS> tar -czf projets.tar.gz projets\nPS> mkdir copie\n# PowerShell affiche les détails du dossier créé\nPS> tar -xzf projets.tar.gz -C copie\nPS> Get-ChildItem copie -Name\nprojets',
      },
      label: 'Extraire (x) dans un dossier choisi (-C)',
    },
    {
      type: 'warning',
      content:
        'Sans `-C`, tout arrive dans le dossier où vous êtes, et un fichier du même nom est remplacé sans question. Prenez l\'habitude de regarder le contenu avec `t` avant d\'extraire avec `x`. Et le dossier donné à `-C` doit déjà exister.',
    },
    {
      type: 'tip',
      content:
        'Une sauvegarde qu\'on n\'a jamais ouverte n\'est qu\'un espoir. Extrayez-la de temps en temps dans un dossier de test : c\'est le seul moyen de savoir qu\'elle fonctionne. Ajoutez `v` (verbose) pour voir défiler les noms pendant le travail.',
    },
  ],
  exercise: {
    instruction: 'Faites une vraie sauvegarde de `Documents` : créez l\'archive, contrôlez-la, puis prouvez qu\'elle se restaure.',
    hint: 'Trois lettres à retenir : créer, lister, extraire. Le reste de la commande change peu.',
    steps: [
      {
        instruction: 'Rangez tout le dossier `Documents` dans une archive compressée nommée `documents.tar.gz`.',
        hint: 'Trois lettres : créer, compresser, annoncer le nom. Ensuite le nom de l\'archive, puis le dossier.',
        check: (ctx) => documentsPacked(ctx) && archive(ctx, 'documents.tar.gz')?.kind === 'gz',
        warn: (ctx) => {
          if (DOCUMENTS.some((f) => !exists(ctx, 'Documents', f))) return DOCUMENTS_LOST;
          if (exists(ctx, 'z') && homeFileContent(ctx.prevState, 'z') === undefined) return NAMED_Z;
          if (!exists(ctx, 'documents.tar.gz')) return tarLetters(ctx.command).includes('c') && changed(ctx) ? ELSEWHERE : undefined;
          return documentsPacked(ctx) ? NOT_COMPRESSED : INCOMPLETE;
        },
      },
      {
        instruction: 'Vérifiez ce que contient l\'archive, sans rien extraire.',
        hint: 'Une seule lettre change : celle de la création devient celle de la liste.',
        check: (ctx) => /^[^xc]*t[^xc]*$/.test(tarLetters(ctx.command)) && !printedError(ctx.lines) && DOCUMENTS.every((f) => screenLines(ctx).some((l) => l.endsWith(f))),
        warn: (ctx) => backupLost(ctx) ?? (tarLetters(ctx.command).includes('x') && changed(ctx) ? EXTRACTED : undefined),
      },
      {
        instruction: 'Préparez l\'essai : créez un dossier vide nommé `restauration`.',
        hint: 'La toute première commande du module.',
        hintByEnv: { windows: 'La toute première commande du module, celle qui crée un dossier.' },
        check: ({ state }) => homeDirExists(state, 'restauration'),
        warn: (ctx) => {
          if (isFile(ctx, 'restauration')) return NOT_A_FOLDER.replace('{0}', 'restauration');
          return backupLost(ctx) ?? (/\b(?:mkdir|md|new-item|ni)\b/i.test(ctx.command) && changed(ctx) ? OTHER_FOLDER : undefined);
        },
      },
      {
        instruction: 'Restaurez la sauvegarde dans `restauration`, sans toucher à `Documents`.',
        hint: 'Une lettre extrait, une option en majuscule dit dans quel dossier.',
        check: (ctx) => tarLetters(ctx.command).includes('x') && !printedError(ctx.lines) && restored(ctx),
        warn: (ctx) => {
          const partly = DOCUMENTS.some((f) => exists(ctx, 'restauration', 'Documents', f) || exists(ctx, 'restauration', f));
          return backupLost(ctx) ?? (tarLetters(ctx.command).includes('x') && !printedError(ctx.lines) && !restored(ctx) ? (partly ? PARTLY : HERE) : undefined);
        },
      },
    ],
    successMessage: 'Sauvegarde créée, contrôlée et restaurée. Beaucoup d\'équipes découvrent le jour de la panne que leur archive était vide : pas vous.',
  },
};

const postersPacked = (ctx: Ctx): boolean => archive(ctx, 'affiches.zip')?.kind === 'zip' && POSTERS.every((f) => holds(archive(ctx, 'affiches.zip')?.entries, `affiches/${f}`));
const inFolder = (ctx: Ctx, ...path: string[]): boolean => RECEIVED_FILES.every((f) => exists(ctx, ...path, f));
const opened = (ctx: Ctx): boolean => inFolder(ctx, 'voyage') || inFolder(ctx, 'Downloads', 'voyage');

const POSTERS_LOST = 'Le dossier `affiches` n\'est plus complet. Cliquez sur « Réinitialiser » pour le retrouver.';
const RECEIVED_LOST = 'L\'archive `Downloads/voyage.zip` n\'est plus là. Cliquez sur « Réinitialiser » pour la retrouver.';
const EMPTY_FOLDER = 'L\'archive ne contient que le dossier, vide. Il manque l\'option qui prend aussi son contenu.';
const TAR_NAMED_ZIP = 'Ce fichier porte un nom de zip, mais `tar` l\'a créé dans son propre format : votre client ne pourra pas l\'ouvrir. Utilisez l\'outil des zip.';
const WRONG_CONTENT = 'L\'archive `affiches.zip` existe, mais il y manque des images du dossier `affiches`. Refaites-la avec le dossier entier.';
const AWAY = 'Les fichiers sont sortis de l\'archive, mais pas dans `voyage`. Recommencez en donnant ce nom de dossier.';
const LOOSE_POSTERS = 'Les images sont dans l\'archive, mais sans leur dossier. Donnez le dossier `affiches` lui-même à la commande.';
const SCATTERED = 'Les fichiers se sont répandus dans le dossier où vous êtes : cette archive n\'a pas de dossier à elle. Recommencez en indiquant le dossier `voyage`.';
const OPENED_ALREADY = 'Cette commande a extrait les fichiers. Pour cette étape, affichez seulement la liste.';
const extracts = (ctx: Ctx): boolean => changed(ctx) && (/\b(?:unzip|expand-archive)\b/i.test(ctx.command) || tarLetters(ctx.command).includes('x'));

export const zip: Lesson = {
  id: 'zip',
  title: 'zip & unzip — Envoyer et ouvrir une archive',
  description: 'Le format que tout le monde sait ouvrir, sans rien répandre partout',
  blocks: [
    {
      type: 'text',
      content:
        'Pour envoyer un dossier à quelqu\'un, le format `.zip` est le plus sûr : Windows, macOS et Linux l\'ouvrent tous d\'un double-clic. Dans le terminal, `zip` crée l\'archive et `unzip` l\'ouvre.',
      contentByEnv: {
        windows:
          'Pour envoyer un dossier à quelqu\'un, le format `.zip` est le plus sûr : Windows, macOS et Linux l\'ouvrent tous d\'un double-clic. Dans PowerShell, `Compress-Archive` crée l\'archive et `Expand-Archive` l\'ouvre.',
      },
    },
    {
      type: 'code',
      content: '$ zip -r photos.zip photos\n  adding: photos/ (stored 0%)\n  adding: photos/lac.jpg (stored 0%)\n  adding: photos/montagne.jpg (stored 0%)',
      contentByEnv: {
        windows: 'PS> Compress-Archive photos photos.zip\n# Aucun message : tout s\'est bien passé\nPS> Get-ChildItem *.zip -Name\nphotos.zip',
      },
      label: 'Créer : l\'archive d\'abord, puis le dossier et tout son contenu (-r)',
      labelByEnv: { windows: 'Créer : le dossier d\'abord, puis le nom de l\'archive' },
    },
    {
      type: 'info',
      content:
        'Sans `-r`, `zip` range un dossier vide. Le pourcentage affiché est la place gagnée : 0 % pour des photos, déjà compressées, et souvent plus de la moitié pour du texte. Sur certains Linux, il faut installer l\'outil : `sudo apt install zip unzip`.',
      contentByEnv: {
        macos:
          'Sans `-r`, `zip` range un dossier vide. Le pourcentage affiché est la place gagnée : 0 % pour des photos, déjà compressées, et souvent plus de la moitié pour du texte.',
        windows:
          'Attention à l\'ordre, inverse de celui de `tar` : d\'abord ce qu\'on range, puis l\'archive. Si `photos.zip` existe déjà, PowerShell refuse de l\'écraser : `-Force` la remplace, `-Update` la complète.',
      },
    },
    {
      type: 'code',
      content: '$ unzip -l partitions.zip\nArchive:  partitions.zip\n  Length      Date    Time    Name\n---------  ---------- -----   ----\n        0  2026-03-30 10:00   partitions/\n   409600  2026-03-30 10:00   partitions/guitare.pdf\n   614400  2026-03-30 10:00   partitions/piano.pdf\n---------                     -------\n  1024000                     3 files',
      contentByEnv: {
        windows: 'PS> tar -tf partitions.zip\npartitions/\npartitions/guitare.pdf\npartitions/piano.pdf',
      },
      label: 'Regarder dedans sans rien extraire (-l, list)',
      labelByEnv: { windows: 'Regarder dedans sans rien extraire : le tar de Windows lit aussi les zip' },
    },
    {
      type: 'code',
      content: '$ unzip partitions.zip -d copie\nArchive:  partitions.zip\n   creating: copie/partitions/\n extracting: copie/partitions/guitare.pdf\n extracting: copie/partitions/piano.pdf',
      contentByEnv: {
        windows: 'PS> Expand-Archive partitions.zip copie\nPS> Get-ChildItem copie\\partitions -Name\nguitare.pdf\npiano.pdf',
      },
      label: 'Ouvrir l\'archive dans un dossier choisi (-d, directory)',
      labelByEnv: { windows: 'Ouvrir l\'archive dans un dossier choisi' },
    },
    {
      type: 'warning',
      content:
        'Certaines archives n\'ont pas de dossier à elles : ouvertes sans `-d`, elles répandent leurs fichiers au milieu des vôtres. Regardez d\'abord avec `-l`. Et n\'ouvrez pas une archive envoyée par un inconnu : c\'est un moyen classique de glisser un virus.',
      contentByEnv: {
        windows:
          'Sans dossier de destination, `Expand-Archive` en crée un au nom de l\'archive, là où vous êtes. Regardez toujours le contenu avant. Et n\'ouvrez pas une archive envoyée par un inconnu : c\'est un moyen classique de glisser un virus.',
      },
    },
    {
      type: 'tip',
      content:
        'Avant d\'envoyer une archive, relisez sa liste. `zip -r` prend aussi les fichiers cachés : un `.env` oublié dans un projet partirait avec ses mots de passe.',
      contentByEnv: {
        windows:
          'Avant d\'envoyer une archive, relisez sa liste. Un `.env` oublié dans un projet partirait avec ses mots de passe.',
      },
    },
  ],
  exercise: {
    instruction: 'Un client attend ses affiches, et une amie vous a envoyé les photos d\'un voyage. Préparez le premier envoi, puis ouvrez le second proprement.',
    hint: 'Créer, regarder, ouvrir : la théorie montre chaque geste avec le dossier `photos`.',
    setup: foldersToSend,
    steps: [
      {
        instruction: 'Préparez `affiches.zip`, avec le dossier `affiches` et toutes ses images.',
        hint: 'Le nom de l\'archive, puis le dossier. Une option prend aussi le contenu du dossier.',
        hintByEnv: { windows: 'Le dossier d\'abord, le nom de l\'archive ensuite.' },
        check: postersPacked,
        warn: (ctx) => {
          if (POSTERS.some((f) => !exists(ctx, 'affiches', f))) return POSTERS_LOST;
          const made = archive(ctx, 'affiches.zip');
          // Said after the command that made the archive, not after every command that follows.
          if (!made || postersPacked(ctx) || !changed(ctx)) return undefined;
          if (made.kind !== 'zip') return TAR_NAMED_ZIP;
          if (POSTERS.every((f) => holds(made.entries, f))) return LOOSE_POSTERS;
          return ctx.env !== 'windows' && made.entries.every((e) => e.content === undefined) ? EMPTY_FOLDER : WRONG_CONTENT;
        },
      },
      {
        instruction: 'Les photos du voyage sont dans `Downloads/voyage.zip`. Avant de l\'ouvrir, affichez la liste de ce que l\'archive contient.',
        hint: 'Regarder n\'est pas extraire : une option de la commande d\'ouverture suffit.',
        hintByEnv: { windows: 'Regarder n\'est pas extraire : c\'est l\'outil de la leçon précédente qui sait lister un zip.' },
        check: (ctx) => /\b(?:unzip|tar)\b/i.test(ctx.command) && !extracts(ctx) && RECEIVED_FILES.every((f) => screenLines(ctx).some((l) => l.endsWith(f))),
        warn: (ctx) => (archive(ctx, 'Downloads', 'voyage.zip') ? (extracts(ctx) ? OPENED_ALREADY : undefined) : RECEIVED_LOST),
      },
      {
        instruction: 'Cette archive n\'a pas de dossier à elle. Ouvrez-la dans un nouveau dossier `voyage`, pour garder les photos ensemble.',
        hint: 'Indiquez le dossier de destination après l\'archive. Il sera créé pour vous.',
        check: opened,
        warn: (ctx) => {
          if (!archive(ctx, 'Downloads', 'voyage.zip')) return RECEIVED_LOST;
          if (isFile(ctx, 'voyage')) return NOT_A_FOLDER.replace('{0}', 'voyage');
          if (!extracts(ctx)) return undefined;
          return inFolder(ctx) || inFolder(ctx, 'Downloads') ? SCATTERED : AWAY;
        },
      },
    ],
    successMessage: 'Les affiches sont prêtes à partir et les photos sont bien rangées. Créer, regarder, ouvrir au bon endroit : vous ne répandrez plus jamais 200 fichiers sur un bureau.',
  },
};
