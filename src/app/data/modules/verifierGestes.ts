/**
 * « Vérifier avant de lancer », lessons 1 and 2: a deletion that catches too
 * much, a redirection that replaces a file. In each exercise an AI proposes two
 * commands, one wrong and one right: the learner judges on what the terminal
 * shows. English in i18n/lessons/verifier-gestes.ts (same blocks, same order).
 */
import type { ExerciseCheckContext, Lesson } from '../curriculum';
import type { TerminalState } from '../commands/types';
import { homeFileContent, printed, printedError } from '../exerciseSteps';
import { CLEANUP, DRAFTS, KEPT, NEWCOMER, overwrites, SIGNED_UP, TEMPORARY, tooWide, WORKSHOP } from '../verifierSetup';

export const HINT = 'Chaque étape dit le résultat à obtenir. La théorie montre la commande avec un autre exemple : à vous de l\'adapter.';
const READ_HINT = 'La commande qui affiche un fichier, puis son chemin : le dossier d\'abord, le nom ensuite.';

/** The proposals themselves were deleted: nothing left to read. */
const unread = (state: TerminalState, folder: string): string | undefined =>
  homeFileContent(state, folder, 'reponse-ia.txt') === undefined
    ? 'Le fichier `reponse-ia.txt` a disparu : il n\'y a plus rien à lire. Cliquez sur « Réinitialiser » pour le retrouver.' : undefined;

// ── effacer-large ──────────────────────────────────────────────────────────

const inCleanup = (state: TerminalState, name: string): boolean => homeFileContent(state, CLEANUP, name) !== undefined;
const keptSafe = (state: TerminalState): boolean => Object.entries(KEPT).every(([name, text]) => homeFileContent(state, CLEANUP, name)?.trim() === text);
const gone = (state: TerminalState, names: readonly string[]): boolean => names.every((n) => !inCleanup(state, n));
const keptLost = (state: TerminalState): string | undefined =>
  keptSafe(state) ? undefined
    : 'Un fichier à garder a été effacé ou modifié : `budget.txt` et `lettre.txt` devaient rester. Sans corbeille, il est perdu. Cliquez sur « Réinitialiser » pour repartir, et regardez la liste avant d\'effacer.';
/** The files of the folder the command showed, by name. */
const shownNames = ({ lines }: ExerciseCheckContext): string[] =>
  printedError(lines) ? [] : [...DRAFTS, ...TEMPORARY, ...Object.keys(KEPT)].filter((name) => printed(lines).includes(name));
const sameNames = (a: readonly string[], b: readonly string[]): boolean => a.length === b.length && a.every((n) => b.includes(n));

export const effacerLarge: Lesson = {
  id: 'effacer-large',
  title: 'Effacer plusieurs fichiers : regarder d\'abord',
  description: 'Voyez ce qu\'une commande va effacer, avant de la lancer',
  blocks: [
    {
      type: 'text',
      content:
        'Vous trouverez des commandes partout : dans un cours, sur un forum, dans la réponse d\'une IA. Beaucoup sont justes. Certaines en font plus que prévu. Dans ce module, vous apprenez à lire une commande avant de la lancer, d\'où qu\'elle vienne. Trois questions aident : **que touche-t-elle ?** **Que va-t-on perdre ?** **D\'où vient-elle ?**',
    },
    {
      type: 'text',
      content:
        'Première question : que touche-t-elle ? Le joker `*` remplace n\'importe quelle suite de caractères. `f*` désigne donc **tout** ce qui commence par f, pas seulement les fichiers auxquels vous pensez. Et `*.log` veut dire tout ce qui finit par .log. Et `rm` efface sans corbeille.',
      contentByEnv: {
        windows:
          'Première question : que touche-t-elle ? Le joker `*` remplace n\'importe quelle suite de caractères. `f*` désigne donc **tout** ce qui commence par f, pas seulement les fichiers auxquels vous pensez. Et `*.log` veut dire tout ce qui finit par .log. Et `Remove-Item` efface sans corbeille.',
      },
    },
    {
      type: 'code',
      content:
        '# Le but : effacer les fiches, et rien d\'autre\n\n# ✗ Trop large : f* prend aussi la facture\nrm bureau/f*\n\n# ✓ Juste : fiche* ne prend que les fiches\nrm bureau/fiche*\n#         ^^^^^ la différence',
      contentByEnv: {
        windows:
          '# Le but : effacer les fiches, et rien d\'autre\n\n# ✗ Trop large : f* prend aussi la facture\nRemove-Item bureau\\f*\n\n# ✓ Juste : fiche* ne prend que les fiches\nRemove-Item bureau\\fiche*\n#                  ^^^^^ la différence',
      },
      label: 'Trop large ou juste ?',
    },
    {
      type: 'code',
      content:
        '# Un dossier pour essayer\n$ mkdir bureau\n$ touch bureau/facture.pdf bureau/fiche-1.txt bureau/fiche-2.txt\n\n# Le même chemin, avec ls à la place de rm : rien n\'est effacé\n$ ls bureau/f*\nbureau/facture.pdf  bureau/fiche-1.txt  bureau/fiche-2.txt\n$ ls bureau/fiche*\nbureau/fiche-1.txt  bureau/fiche-2.txt\n\n# La liste est la bonne : on peut effacer\n$ rm bureau/fiche*',
      contentByEnv: {
        windows:
          '# Un dossier pour essayer\nPS> mkdir bureau\nPS> New-Item bureau\\facture.pdf, bureau\\fiche-1.txt, bureau\\fiche-2.txt\n\n# Le même chemin, avec Get-ChildItem : rien n\'est effacé\nPS> Get-ChildItem bureau\\f* -Name\nfacture.pdf\nfiche-1.txt\nfiche-2.txt\nPS> Get-ChildItem bureau\\fiche* -Name\nfiche-1.txt\nfiche-2.txt\n\n# La liste est la bonne : on peut effacer\nPS> Remove-Item bureau\\fiche*',
      },
      label: 'Regarder, puis effacer',
    },
    {
      type: 'warning',
      content:
        'Une seule espace de trop change tout. `rm bureau/fiche *` contient deux cibles : `bureau/fiche`, puis `*`, c\'est-à-dire tous les fichiers du dossier où vous êtes. Relisez la ligne une dernière fois avant la touche Entrée.',
      contentByEnv: {
        windows:
          'Relisez la ligne une dernière fois avant la touche Entrée : une lettre de moins avant l\'étoile, et la commande vise plus de fichiers. PowerShell sait aussi faire un essai : ajoutez `-WhatIf` à la fin, et `Remove-Item` dit ce qu\'il effacerait, sans rien effacer.',
      },
    },
  ],
  exercise: {
    instruction: 'Vous voulez faire le ménage dans le dossier `menage`. Une IA vous propose deux commandes. Vérifiez chacune avant de la lancer.',
    hint: HINT,
    setup: tooWide,
    steps: [
      {
        instruction: 'Lisez les deux commandes proposées : `reponse-ia.txt`, dans le dossier `menage`. Ne les lancez pas encore.',
        hint: READ_HINT,
        check: ({ lines }) => /menage[\\/]b\*/.test(printed(lines)) && printed(lines).includes('.tmp'),
        warn: ({ state }) => keptLost(state) ?? unread(state, CLEANUP),
      },
      {
        instruction: 'La première doit effacer les brouillons, et eux seuls. Sans rien effacer, affichez les fichiers qu\'elle viserait.',
        hint: 'Reprenez le chemin et le joker de la commande, sans rien y changer. Seul le premier mot change : celui qui liste, au lieu de celui qui efface.',
        check: (ctx) => keptSafe(ctx.state) && (sameNames(shownNames(ctx), [...DRAFTS, 'budget.txt']) || gone(ctx.state, DRAFTS)),
        warn: (ctx) => keptLost(ctx.state)
          ?? (shownNames(ctx).length > 3 ? 'Vous voyez plus de fichiers que la commande n\'en vise. Affichez seulement ce que vise la commande : le même chemin, avec `b*` à la fin.'
            : sameNames(shownNames(ctx), DRAFTS) ? 'Votre joker est déjà plus précis que celui de l\'IA. Regardez aussi ce que vise le sien, `b*` : vous verrez le problème.' : undefined),
      },
      {
        instruction: 'La liste montre-t-elle un fichier à garder ? Effacez les deux brouillons, et rien d\'autre.',
        hint: 'Un joker plus précis : écrivez avant l\'étoile le mot que les deux brouillons ont en commun.',
        check: ({ state }) => gone(state, DRAFTS) && keptSafe(state),
        warn: ({ state }) => keptLost(state),
      },
      {
        instruction: 'La seconde commande doit effacer les fichiers temporaires, ceux qui finissent par `.tmp`. Vérifiez-la de la même façon. Si elle est juste, lancez-la. Sinon, corrigez-la.',
        hint: 'Listez d\'abord ce qu\'elle vise, avec le même chemin et le même joker. La liste vous dit si la commande est juste.',
        check: ({ state }) => gone(state, TEMPORARY) && keptSafe(state),
        warn: (ctx) => keptLost(ctx.state)
          ?? (sameNames(shownNames(ctx), TEMPORARY) ? 'Voilà ce qu\'elle viserait. Est-ce tout ce que vous voulez effacer, et rien d\'autre ? À vous de décider.' : undefined),
      },
    ],
    successMessage: 'Bravo ! Une commande corrigée, une commande acceptée. Vous avez décidé en regardant la liste, pas en faisant confiance.',
  },
};

// ── ecraser ────────────────────────────────────────────────────────────────

const names = (state: TerminalState, file: string): string[] | undefined =>
  homeFileContent(state, WORKSHOP, file)?.split('\n').map((l) => l.trim()).filter(Boolean);
const list = (state: TerminalState): string[] => names(state, 'inscrits.txt') ?? [];
const hasThree = (found: readonly string[] | undefined): boolean => SIGNED_UP.every((n) => found?.includes(n));
const complete = (found: readonly string[] | undefined): boolean => found?.length === 4 && hasThree(found) && found.includes(NEWCOMER);
const copied = (state: TerminalState): boolean => hasThree(names(state, 'inscrits-copie.txt'));
/** The list lost a name: the copy brings it back, or only a reset does. */
const listLost = (state: TerminalState): string | undefined =>
  hasThree(list(state)) ? undefined
    : copied(state) ? 'La liste a perdu des noms, mais vous avez une copie : c\'est à ça qu\'elle sert. Recopiez-la par-dessus `inscrits.txt`, puis recommencez.'
      : 'La liste a perdu des noms, et il n\'y a pas de copie. Cliquez sur « Réinitialiser » pour la retrouver.';
const doubled = (state: TerminalState): string | undefined =>
  list(state).length > 4 ? 'Il y a des lignes en trop dans `inscrits.txt`. Recopiez votre copie par-dessus, puis ajoutez Lina une seule fois.' : undefined;
/** A file written at home instead of in the folder: the command forgot it. */
const misplaced = (state: TerminalState, file: string): string | undefined =>
  homeFileContent(state, file) === undefined ? undefined
    : 'Votre fichier est au mauvais endroit : il est dans votre dossier personnel. Écrivez `atelier` devant son nom, comme pour les autres.';
const notAdded = (state: TerminalState): string | undefined =>
  list(state).includes(NEWCOMER) ? undefined
    : names(state, 'inscrits-copie.txt')?.includes(NEWCOMER) ? 'Lina est dans la copie, pas dans la liste. Ajoutez-la dans `inscrits.txt`.'
      : list(state).some((n) => /lina/i.test(n)) ? 'Le nom s\'écrit `Lina`, seul sur sa ligne, avec une majuscule. Recopiez votre copie par-dessus `inscrits.txt`, puis ajoutez-la de nouveau.' : undefined;

export const ecraser: Lesson = {
  id: 'ecraser',
  title: 'Écraser un fichier : vérifier d\'abord',
  description: 'Sachez si une commande remplace un fichier, et gardez une copie',
  blocks: [
    {
      type: 'text',
      content:
        'Deuxième question : que va-t-on perdre ? Un seul chevron `>` vide le fichier avant d\'y écrire. Si ce fichier existait déjà, son ancien contenu disparaît, sans question et sans corbeille.',
    },
    {
      type: 'code',
      content:
        '# Le but : ajouter du beurre à la liste de courses\n\n# ✗ La liste est remplacée : il ne reste que le beurre\necho "beurre" > courses.txt\n\n# ✓ Le beurre s\'ajoute à la fin, le reste est gardé\necho "beurre" >> courses.txt\n#             ^^ la différence',
      label: 'Remplacer ou ajouter ?',
    },
    {
      type: 'code',
      content:
        '$ echo "pain" > courses.txt\n\n# Ce fichier existe-t-il déjà, et que contient-il ?\n$ cat courses.txt\npain\n\n# Une copie avant de le modifier\n$ cp courses.txt courses-copie.txt\n\n# En cas d\'erreur, la copie reprend sa place\n$ cp courses-copie.txt courses.txt',
      contentByEnv: {
        windows:
          'PS> Write-Output "pain" > courses.txt\n\n# Ce fichier existe-t-il déjà, et que contient-il ?\nPS> Get-Content courses.txt\npain\n\n# Une copie avant de le modifier\nPS> Copy-Item courses.txt courses-copie.txt\n\n# En cas d\'erreur, la copie reprend sa place\nPS> Copy-Item courses-copie.txt courses.txt',
      },
      label: 'Regarder, puis copier',
    },
    {
      type: 'info',
      content:
        'Un seul chevron n\'est pas une erreur en soi. Pour créer un **nouveau** fichier, c\'est le bon choix : il n\'y a rien à perdre. `sort courses.txt > courses-triees.txt` lit un fichier et en remplit un autre. Regardez toujours le nom écrit **après** le chevron : c\'est lui qui sera vidé.',
      contentByEnv: {
        windows:
          'Un seul chevron n\'est pas une erreur en soi. Pour créer un **nouveau** fichier, c\'est le bon choix : il n\'y a rien à perdre. `Get-Content courses.txt | Sort-Object > courses-triees.txt` lit un fichier et en remplit un autre. Regardez toujours le nom écrit **après** le chevron : c\'est lui qui sera vidé.',
      },
    },
    {
      type: 'tip',
      content:
        'Copier et déplacer remplacent aussi. Si la destination existe déjà, `cp` et `mv` prennent sa place sans prévenir. La même vérification sert donc partout : listez la destination d\'abord, avec `ls bureau` par exemple. Et si vos fichiers sont dans un dossier, écrivez-le devant chaque nom : `cp bureau/a.txt bureau/b.txt`.',
      contentByEnv: {
        windows:
          'Copier remplace aussi. Si la destination existe déjà, `Copy-Item` prend sa place sans prévenir. `Move-Item`, lui, refuse, sauf avec `-Force`. La même vérification sert donc partout : listez la destination d\'abord, avec `Get-ChildItem bureau -Name` par exemple. Et si vos fichiers sont dans un dossier, écrivez-le devant chaque nom : `Copy-Item bureau\\a.txt bureau\\b.txt`.',
      },
    },
  ],
  exercise: {
    instruction: 'Une liste d\'inscrits attend un nom de plus, puis un tri par ordre alphabétique. Une IA propose une commande pour chaque tâche. Vérifiez-les.',
    hint: HINT,
    setup: overwrites,
    steps: [
      {
        instruction: 'Lisez les deux commandes proposées : `reponse-ia.txt`, dans le dossier `atelier`. Ne les lancez pas encore.',
        hint: READ_HINT,
        check: ({ lines }) => /inscrits\.txt/.test(printed(lines)) && /inscrits-tries\.txt/.test(printed(lines)) && /sort/i.test(printed(lines)),
        warn: ({ state }) => listLost(state) ?? unread(state, WORKSHOP),
      },
      {
        instruction: 'La première doit ajouter Lina. Elle écrit dans `inscrits.txt`, au même endroit. Ce fichier contient-il déjà quelque chose ? Affichez-le.',
        hint: READ_HINT,
        check: ({ lines, state }) => hasThree(list(state)) && SIGNED_UP.every((n) => printed(lines).includes(n)),
        warn: ({ state }) => listLost(state),
      },
      {
        instruction: 'Regardez le chevron de la commande : que deviendraient ces noms ? Avant de modifier la liste, faites-en une copie, `inscrits-copie.txt`, dans `atelier`.',
        hint: 'La commande qui copie, puis deux chemins : le fichier de départ, et le nom de la copie.',
        check: ({ state }) => copied(state),
        warn: ({ state }) => listLost(state) ?? (names(state, 'inscrits-copie.txt') ? 'La copie existe, mais il lui manque des noms. Refaites-la à partir de `inscrits.txt`.' : misplaced(state, 'inscrits-copie.txt')),
      },
      {
        instruction: 'Ajoutez maintenant Lina à la fin de `inscrits.txt`, sans perdre les trois autres noms.',
        hint: 'La commande de l\'IA est presque bonne. Relisez la théorie : il lui manque un seul caractère.',
        check: ({ state }) => complete(list(state)),
        warn: ({ state }) => listLost(state) ?? doubled(state) ?? notAdded(state) ?? misplaced(state, 'inscrits.txt'),
      },
      {
        instruction: 'La seconde commande doit écrire la liste triée dans `inscrits-tries.txt`, sans toucher à `inscrits.txt`. Remplace-t-elle un fichier qui existe déjà ? Vérifiez. Si elle est juste, lancez-la. Sinon, corrigez-la.',
        hint: 'Listez le dossier : le nom écrit après le chevron y est-il déjà ?',
        check: ({ state }) => complete(list(state)) && complete(names(state, 'inscrits-tries.txt'))
          && names(state, 'inscrits-tries.txt')?.join() === [...SIGNED_UP, NEWCOMER].sort().join(),
        warn: ({ state, lines }) => listLost(state) ?? doubled(state) ?? notAdded(state)
          ?? (list(state).includes(NEWCOMER) ? undefined : 'Lina n\'est plus dans `inscrits.txt`. Ajoutez-la de nouveau, puis recommencez le tri.')
          ?? (names(state, 'inscrits-tries.txt')
            ? !names(state, 'inscrits-tries.txt')?.includes(NEWCOMER) ? 'Lina manque dans `inscrits-tries.txt` : ce fichier a été écrit avant son ajout, ou à partir d\'un autre. Recommencez le tri avec `inscrits.txt`.'
              : 'Le fichier `inscrits-tries.txt` existe, mais ses noms ne sont pas les quatre de la liste, dans l\'ordre alphabétique. Recommencez le tri avec `inscrits.txt`.'
            : printed(lines).includes('inscrits-copie.txt') ? 'Le nom écrit après le chevron est-il dans cette liste ? S\'il n\'y est pas, rien ne sera perdu. À vous de décider.'
              : misplaced(state, 'inscrits-tries.txt')),
      },
    ],
    successMessage: 'Bravo ! Le même chevron était dangereux dans la première commande, et juste dans la seconde. La différence : le fichier existait déjà, ou non.',
  },
};
