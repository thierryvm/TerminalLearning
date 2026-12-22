/**
 * Lesson on disk space (module « Gestion de fichiers »). English in
 * i18n/lessons/fichiers-disque.ts (same blocks, same order). Output formats
 * captured from GNU coreutils 9.4 and PowerShell 7.7.
 */
import type { ExerciseCheckContext, Lesson } from '../curriculum';
import { fileBytes } from '../commands/fileBytes';
import { nodeAt } from '../commands/gitTree';
import type { FSNode } from '../commands/types';
import { BIG_FILE, DOWNLOADS_TO_KEEP, fullDisk } from '../diskSetup';
import { homeFileContent, printedError } from '../exerciseSteps';
import { screenLines } from './textChecks';

type Ctx = ExerciseCheckContext;
const downloads = (ctx: Ctx, ...path: readonly string[]) => homeFileContent(ctx.state, 'Downloads', ...path);

/** The free space is on the screen. */
const showsFreeSpace = (ctx: Ctx): boolean =>
  !printedError(ctx.lines) && screenLines(ctx).some((l) => (ctx.env === 'windows' ? /^C\s+[\d.]+\s+[\d.]+\s+FileSystem/.test(l) : /^\/dev\/\S+\s.*\d+%/.test(l)));

/** All the bytes below a node. */
function windowsBytes(root: FSNode | null): number {
  let sum = 0;
  const todo: FSNode[] = root ? [root] : [];
  for (let node = todo.pop(); node; node = todo.pop()) {
    if (node.type === 'file') sum += fileBytes(node.content, false);
    else for (const child of Object.values(node.children)) todo.push(child);
  }
  return sum;
}
const folderBytes = (ctx: Ctx, ...path: string[]): number => windowsBytes(nodeAt(ctx.state.root, ['home', 'user', 'Downloads', ...path]));
/** A `… -Sum` whose total is that of this folder, in bytes, KB, MB or GB. */
const measured = (ctx: Ctx, ...path: string[]): boolean => {
  const bytes = folderBytes(ctx, ...path);
  return /measure/i.test(ctx.command) && bytes > 0 && screenLines(ctx).some((l) => {
    const n = Number(/^(?:Sum\s*:\s*)?([\d.]+)$/.exec(l)?.[1] ?? NaN);
    return [1, 1024, 1024 ** 2, 1024 ** 3].some((unit) => Math.abs(n * unit - bytes) < bytes / 1000);
  });
};

/** Sizes are on the screen, and the heavy folder is among them. */
function showsHeavyFolder(ctx: Ctx): boolean {
  if (printedError(ctx.lines)) return false;
  if (ctx.env === 'windows' && measured(ctx, 'installateurs')) return true;
  const shows = (seen: RegExp) => screenLines(ctx).some((l) => seen.test(l));
  // The big file with its size also names the folder. A folder in `ls -l` does not: it always shows 4096.
  if (ctx.env === 'windows') return shows(/\s\d{9,}\s+jeu-demo\.iso/);
  if (/\bdu\b/.test(ctx.command)) return shows(/(?:^|[\s/])installateurs(?:\/|$)/);
  return /\bls\s.*-\w*l|\bfind\b.*-size/.test(ctx.command) && shows(/jeu-demo\.iso$/);
}

const kept = (ctx: Ctx): boolean => DOWNLOADS_TO_KEEP.every((path) => downloads(ctx, ...path) !== undefined);
/** The disk still holds the big file, under any name, or an archive of it. */
const big = (root: FSNode): boolean => windowsBytes(root) > 8 * 1024 ** 3;
/** `du` measured something else: the whole of `Downloads`, or a light folder. */
const duShows = (ctx: Ctx, seen: RegExp): boolean => ctx.env !== 'windows' && /\bdu\b/.test(ctx.command) && screenLines(ctx).some((l) => seen.test(l));

const LOST = 'Un fichier à garder a disparu de `Downloads`, et il n\'y a pas de corbeille ici. Cliquez sur « Réinitialiser » pour repartir du début.';
const ONLY_TOTAL = 'C\'est le total de `Downloads`. Pour trouver le coupable, il faut la taille de chacun de ses dossiers.';
const ANOTHER_ONE = 'Voilà la taille d\'un dossier, mais ce n\'est pas le plus lourd. Mesurez aussi les autres.';
const MOVED = 'Le fichier n\'est plus dans son dossier, mais il est toujours sur le disque, ailleurs ou dans une archive : il prend autant de place qu\'avant.';
const lost = (ctx: Ctx): string | undefined => (kept(ctx) ? undefined : LOST);

export const espaceDisque: Lesson = {
  id: 'espace-disque',
  title: 'df & du — Libérer de la place',
  description: 'Voyez la place qui reste sur le disque et trouvez ce qui le remplit',
  blocks: [
    {
      type: 'text',
      content:
        'Un disque plein bloque tout : plus d\'enregistrement, plus de mise à jour, et parfois un site qui s\'arrête. Deux questions suffisent pour s\'en sortir. Combien de place reste-t-il ? `df` (disk free) répond. Qu\'est-ce qui prend la place ? `du` (disk usage) mesure un dossier.',
      contentByEnv: {
        windows:
          'Un disque plein bloque tout : plus d\'enregistrement, plus de mise à jour, et parfois un site qui s\'arrête. Deux questions suffisent pour s\'en sortir. Combien de place reste-t-il ? `Get-PSDrive` répond. Qu\'est-ce qui prend la place ? `Measure-Object` additionne la taille des fichiers. Sous Linux et macOS, ces outils s\'appellent `df` et `du`.',
      },
    },
    {
      type: 'code',
      content: '$ df -h .\nFilesystem      Size  Used Avail Use% Mounted on\n/dev/sda1        40G   39G  495M  99% /',
      contentByEnv: {
        macos: '$ df -h .\nFilesystem      Size    Used   Avail Capacity iused ifree %iused  Mounted on\n/dev/disk3s5   228Gi   189Gi    40Gi    83%    1.6M  390M    0%   /System/Volumes/Data',
        windows: 'PS> Get-PSDrive C\n\nName           Used (GB)     Free (GB) Provider      Root\n----           ---------     --------- --------      ----\nC                 159.96         77.34 FileSystem    C:\\',
      },
      label: 'La place qui reste sur le disque où l\'on se trouve',
      labelByEnv: { windows: 'La place qui reste sur le disque C' },
    },
    {
      type: 'info',
      content:
        '`-h` (human) écrit les tailles en `K`, `M` ou `G` : kilo, méga et gigaoctets. Le point veut dire « ici » : sans lui, `df` montre aussi les petits disques internes du système. Lisez surtout `Avail`, la place libre, et `Use%`, la part déjà prise.',
      contentByEnv: {
        macos:
          '`-h` (human) écrit les tailles en `Ki`, `Mi` ou `Gi` : kilo, méga et gigaoctets. Le point veut dire « ici » : sans lui, `df` montre aussi les autres volumes du système. Lisez surtout `Avail`, la place libre, et `Capacity`, la part déjà prise.',
        windows:
          'Lisez surtout `Free (GB)`, la place libre en gigaoctets. `C` est le nom du disque : sans lui, `Get-PSDrive` montre aussi les autres disques.',
      },
    },
    {
      type: 'code',
      content: '$ du -sh photos\n1.5G\tphotos\n$ du -sh photos/*\n1.2G\tphotos/ete\n301M\tphotos/hiver',
      contentByEnv: {
        macos: '$ du -sh photos\n1.5G\tphotos\n$ du -sh photos/*\n1.2G\tphotos/ete\n300M\tphotos/hiver',
        windows: 'PS> (Get-ChildItem photos -Recurse | Measure-Object Length -Sum).Sum / 1MB\n1500\nPS> (Get-ChildItem photos\\ete -Recurse | Measure-Object Length -Sum).Sum / 1MB\n1200',
      },
      label: 'La taille d\'un dossier, puis de chacun de ses sous-dossiers',
      labelByEnv: { windows: 'La taille d\'un dossier, puis d\'un de ses sous-dossiers, en mégaoctets' },
    },
    {
      type: 'info',
      content:
        '`-s` (summary) donne une seule ligne par dossier, au lieu d\'une par sous-dossier. L\'étoile lance la mesure sur tout ce que contient `photos`. Si la liste est longue, `| sort -h` la range de la plus petite à la plus grande taille : `-h` comprend les `K`, `M` et `G`.',
      contentByEnv: {
        windows:
          'De gauche à droite : `Get-ChildItem -Recurse` prend tous les fichiers du dossier et de ses sous-dossiers, `Measure-Object Length -Sum` additionne leurs tailles, `.Sum` garde le total et `/ 1MB` le convertit en mégaoctets. Remplacez `1MB` par `1GB` pour des gigaoctets.',
      },
    },
    {
      type: 'code',
      content: '$ du -ah photos/hiver\n300M\tphotos/hiver/ski.mp4\n301M\tphotos/hiver',
      contentByEnv: {
        macos: '$ du -ah photos/hiver\n300M\tphotos/hiver/ski.mp4\n300M\tphotos/hiver',
        windows: 'PS> Get-ChildItem photos\\hiver\n\n    Directory: C:\\Users\\user\\photos\\hiver\n\nMode                 LastWriteTime         Length Name\n----                 -------------         ------ ----\n-a---           3/30/2026 10:00 AM      314572800 ski.mp4',
      },
      label: 'Descendre jusqu\'aux fichiers (-a, all)',
      labelByEnv: { windows: 'Voir les fichiers : la colonne Length donne leur taille en octets' },
    },
    {
      type: 'warning',
      content:
        'Mesurez avant de supprimer, et ne supprimez que ce que vous reconnaissez. `rm` ne passe pas par la corbeille, et un gros fichier au nom inconnu appartient peut-être au système ou à une application.',
      contentByEnv: {
        windows:
          'Mesurez avant de supprimer, et ne supprimez que ce que vous reconnaissez. `Remove-Item` ne passe pas par la corbeille, et un gros fichier au nom inconnu appartient peut-être au système ou à une application.',
      },
    },
    {
      type: 'tip',
      content:
        'Sur un serveur, les suspects habituels sont les journaux dans `/var/log` et les vieilles sauvegardes. Sur un ordinateur, regardez d\'abord les téléchargements : un installateur ne sert qu\'une fois.',
      contentByEnv: {
        windows:
          'Sur un ordinateur, regardez d\'abord les téléchargements : un installateur ne sert qu\'une fois. Pour les fichiers du système, laissez faire l\'outil Nettoyage de disque de Windows.',
      },
    },
  ],
  exercise: {
    instruction: 'L\'ordinateur prévient que le disque se remplit. Trouvez ce qui prend la place dans `Downloads`, et faites le ménage sans rien perdre d\'utile.',
    hint: 'La place libre d\'abord, puis on descend : le dossier le plus lourd, et le fichier le plus lourd dans ce dossier.',
    setup: fullDisk,
    steps: [
      {
        instruction: 'Combien de place reste-t-il sur le disque ? Retenez le chiffre.',
        hint: 'La première des deux questions de la leçon, avec des tailles faciles à lire.',
        hintByEnv: { windows: 'La première des deux questions de la leçon, posée au disque C.' },
        check: showsFreeSpace,
      },
      {
        instruction: 'Quel dossier de `Downloads` pèse le plus lourd ? Affichez les tailles pour le savoir.',
        hint: 'Mesurez chaque dossier de `Downloads`, comme ceux de `photos` dans la théorie.',
        hintByEnv: { windows: 'Listez d\'abord les dossiers de `Downloads`, puis mesurez-les un par un, jusqu\'à tomber sur le plus lourd.' },
        check: showsHeavyFolder,
        warn: (ctx) => lost(ctx)
          ?? (measured(ctx) || duShows(ctx, /\s(?:Downloads\/?|\.)$/) ? ONLY_TOTAL
            : measured(ctx, 'factures') || measured(ctx, 'musique') || duShows(ctx, /(?:factures|musique)\/?$/) ? ANOTHER_ONE : undefined),
      },
      {
        instruction: 'Dans ce dossier, un seul fichier prend presque toute la place, et on peut le retélécharger. Trouvez-le et supprimez-le, lui seul.',
        hint: 'Affichez la taille de chaque fichier du dossier, puis supprimez le plus gros par son nom.',
        check: (ctx) => !big(ctx.state.root) && kept(ctx),
        warn: (ctx) => lost(ctx) ?? (downloads(ctx, ...BIG_FILE) === undefined && big(ctx.state.root) ? MOVED : undefined),
      },
      {
        instruction: 'Vérifiez que la place est bien revenue sur le disque.',
        hint: 'La même question qu\'à la première étape.',
        check: (ctx) => showsFreeSpace(ctx) && !big(ctx.state.root),
      },
    ],
    successMessage: 'Plus de 15 Go retrouvés en supprimant un seul fichier. Regarder la place, trouver le plus lourd, supprimer, vérifier : la même méthode sert sur un serveur en panne.',
  },
};
