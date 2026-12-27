/**
 * Lesson droits-dossiers: what r, w and x mean on a folder, then a folder that
 * a `chmod -R 644` closed. On Windows, inheritance: the right given to a folder
 * goes down to its files. English in i18n/lessons/permissions-dossiers.ts
 * (same blocks, same order).
 */
import type { ExerciseCheckContext, Lesson } from '../curriculum';
import type { DirectoryNode, TerminalState } from '../commands/types';
import { aclEntries } from '../commands/icacls';
import { nodeAt } from '../commands/gitTree';
import { homeFileContent, printed, printedError } from '../exerciseSteps';
import { readsRights } from '../exerciseResults';
import { CLUB, closedClub, PLANNING } from '../missionsSetup';
import { output, typedByHand } from './offensiveChecks';

const PATH = ['home', 'user', CLUB];
const club = (state: TerminalState): DirectoryNode | undefined => {
  const node = nodeAt(state.root, PATH);
  return node?.type === 'directory' ? node : undefined;
};
const lost = ({ state }: ExerciseCheckContext): string | undefined =>
  club(state) && homeFileContent(state, CLUB, 'planning.txt') !== undefined ? undefined
    : 'Le dossier `club` ou son planning n\'est plus là. Cliquez sur « Réinitialiser » pour retrouver le dossier de départ.';

const opened = (ctx: ExerciseCheckContext): boolean => !lost(ctx) && club(ctx.state)?.permissions === 'drwxr-x---';
/** What `Users` holds on the folder itself (`(OI)(CI)(RX)`), one entry per extent. */
const usersOnClub = (state: TerminalState): string[] => {
  const node = club(state);
  return node ? aclEntries(state, node, PATH).filter((e) => e.startsWith('BUILTIN\\Users:')).map((e) => e.slice('BUILTIN\\Users:'.length)) : [];
};
const shared = (ctx: ExerciseCheckContext): boolean => {
  const given = usersOnClub(ctx.state);
  return !lost(ctx) && given.some((e) => /^\((?:OI\)\(CI|CI\)\(OI)\)\(RX\)$/.test(e)) && given.every((e) => /\(RX?\)$/.test(e) && !e.includes('DENY'));
};
/** The schedule received the right given to its folder: its own list shows it, marked (I). */
const planningReached = (state: TerminalState): boolean => {
  const path = [...PATH, 'planning.txt'];
  const node = nodeAt(state.root, path);
  return node !== undefined && node !== null && aclEntries(state, node, path).includes('BUILTIN\\Users:(I)(RX)');
};
const done = (ctx: ExerciseCheckContext): boolean => (ctx.env === 'windows' ? shared(ctx) : opened(ctx));

function wrongMode(ctx: ExerciseCheckContext): string | undefined {
  if (/^\s*chmod\b/.test(ctx.command) && /No such file/.test(printed(ctx.lines))) return 'Rien à cet endroit : vérifiez le nom du dossier, `club`.';
  const mode = club(ctx.state)?.permissions ?? '';
  if (mode === 'drw-r--r--') return undefined;
  if (mode.slice(1, 4) !== 'rwx') return 'Vous n\'avez pas tous les droits sur votre propre dossier : il en faut trois, voir, changer et entrer. Additionnez les trois nombres.';
  if (mode[5] === 'w') return 'Le groupe peut maintenant créer et effacer des fichiers dans `club`. Il doit seulement voir la liste et entrer.';
  if (mode.slice(4, 7) !== 'r-x') return 'Le groupe doit voir la liste (4) et entrer (1). Refaites l\'addition pour le deuxième chiffre.';
  return 'Les autres comptes gardent un droit sur `club`. Le troisième chiffre doit tout leur fermer.';
}

function wrongShare({ command, lines, state }: ExerciseCheckContext): string | undefined {
  if (/^OI:/.test(printed(lines))) return 'Sans guillemets, PowerShell essaie de lancer ce qui est entre parenthèses. Entourez le groupe et ses droits de guillemets.';
  const given = usersOnClub(state);
  if (!given.length) return /\bicacls\b.*\/grant/i.test(command) && printedError(lines) ? 'La commande a échoué : vérifiez le nom du dossier, `club`, et celui du groupe, `Users`.' : undefined;
  if (given.some((e) => e.includes('DENY'))) return 'Un refus passe avant tout : le groupe ne pourra pas ouvrir. Retirez-le de la liste avec `/remove`, puis donnez le bon droit.';
  if (given.some((e) => /\((?:F|M|.*\b[WD]\b.*)\)$/.test(e))) return 'C\'est trop : le groupe pourrait modifier ou effacer le planning. `/grant` ajoute des droits, il n\'en enlève pas : retirez d\'abord le groupe, puis donnez-lui seulement de quoi ouvrir et lire.';
  if (!given.some((e) => e.includes('(OI)') && e.includes('(CI)'))) return 'Le droit s\'arrête au dossier : le planning ne le reçoit pas. Ajoutez les deux marques, celle des fichiers et celle des sous-dossiers.';
  return 'Pour ouvrir un dossier et lire ce qu\'il contient, le droit s\'écrit `(RX)`.';
}

export const droitsDossiers: Lesson = {
  id: 'droits-dossiers',
  addedLater: true,
  title: 'Les droits sur un dossier',
  description: 'Voir, changer, entrer : les mêmes lettres, un autre sens',
  blocks: [
    {
      type: 'text',
      content:
        'Pour le système, un dossier est une **liste de noms**. Les lettres `r`, `w` et `x` sont les mêmes que pour un fichier, mais elles agissent sur cette liste. Elles changent donc de sens.',
      contentByEnv: {
        windows: 'Sous Windows, les droits d\'un dossier servent deux fois. Ils disent qui peut l\'ouvrir. Et ils décident des droits de ce qu\'il contient : un fichier reçoit ceux de son dossier. C\'est l\'**héritage**, le `(I)` que vous avez vu dans `icacls`.',
      },
    },
    {
      type: 'info',
      content:
        'Sur un dossier :\n• `r` : **voir** la liste des noms, avec `ls`.\n• `w` : **changer** la liste, c\'est-à-dire créer, renommer ou supprimer un fichier.\n• `x` : **entrer**, avec `cd`, et atteindre ce qui est dedans.\nSans `x`, les deux autres ne servent presque à rien : on voit des noms, mais on ne peut toucher à rien.',
      contentByEnv: {
        windows: 'Deux marques disent jusqu\'où descend un droit posé sur un dossier :\n• `(OI)` : les **fichiers** du dossier le reçoivent.\n• `(CI)` : ses **sous-dossiers** le reçoivent.\n• Sans marque, le droit s\'arrête au dossier lui-même.\nOn écrit presque toujours les deux ensemble : `(OI)(CI)`.',
      },
    },
    {
      type: 'code',
      content:
        '$ ls -ld projets\ndrwxr-xr-x 2 user user   4096 Mar 30 10:00 projets\n# -d : montrer le dossier lui-même, pas ce qu\'il contient\n\n$ chmod u-x projets\n$ cd projets\nbash: cd: projets: Permission denied\n$ cat projets/README.md\ncat: projets/README.md: Permission denied\n$ chmod u+x projets',
      contentByEnv: {
        macos: '$ ls -ld projets\ndrwxr-xr-x 5 user staff    160 Mar 30 10:00 projets\n# -d : montrer le dossier lui-même, pas ce qu\'il contient\n\n$ chmod u-x projets\n$ cd projets\ncd: permission denied: projets\n$ cat projets/README.md\ncat: projets/README.md: Permission denied\n$ chmod u+x projets',
        windows: 'PS> icacls projets /grant "Guests:(OI)(CI)(M)"\nprocessed file: projets\nSuccessfully processed 1 files; Failed processing 0 files\n\nPS> icacls projets\\script.sh\nprojets\\script.sh BUILTIN\\Guests:(I)(M)\n                  NT AUTHORITY\\SYSTEM:(I)(F)\n                  BUILTIN\\Administrators:(I)(F)\n                  TERMINAL-LAB\\user:(I)(F)\n\nSuccessfully processed 1 files; Failed processing 0 files\n# Donné au dossier, reçu par le fichier : (I)',
      },
      label: 'Sans x, la porte est fermée',
      labelByEnv: { windows: 'Un droit donné au dossier descend au fichier' },
    },
    {
      type: 'text',
      content:
        '**Regardez tout le chemin.** Pour ouvrir `/srv/site/index.html`, il faut `x` sur chaque dossier traversé (`/`, `/srv`, `/srv/site`), puis `r` sur le fichier. Un seul dossier fermé suffit à tout bloquer. C\'est une cause classique de l\'erreur 403 d\'un site web : la page est lisible, mais le serveur ne peut pas entrer dans le dossier. Devant un « Permission denied », vérifiez le fichier **et** ses dossiers.',
      contentByEnv: {
        windows: '**Choisissez le plus petit droit qui suffit.**\n• `(RX)` : ouvrir le dossier et lire les fichiers.\n• `(M)` : en plus, créer, modifier et supprimer.\n• `(F)` : en plus, changer les droits eux-mêmes.\nPour laisser quelqu\'un consulter un dossier, `(RX)` suffit.',
      },
    },
    {
      type: 'code',
      content:
        '$ ls -l projets/README.md\n-rw-r--r-- 1 user user    117 Mar 30 10:00 projets/README.md\n# Le fichier est à vous, et vous pouvez l\'écrire\n\n$ chmod u-w projets\n$ rm projets/README.md\nrm: cannot remove \'projets/README.md\': Permission denied\n# C\'est la liste du dossier qui est en lecture seule\n$ chmod u+w projets',
      contentByEnv: {
        macos: '$ ls -l projets/README.md\n-rw-r--r-- 1 user staff    117 Mar 30 10:00 projets/README.md\n# Le fichier est à vous, et vous pouvez l\'écrire\n\n$ chmod u-w projets\n$ rm projets/README.md\nrm: projets/README.md: Permission denied\n# C\'est la liste du dossier qui est en lecture seule\n$ chmod u+w projets',
        windows: 'PS> icacls projets /remove "Guests"\nprocessed file: projets\nSuccessfully processed 1 files; Failed processing 0 files\n\nPS> icacls projets\\script.sh\nprojets\\script.sh NT AUTHORITY\\SYSTEM:(I)(F)\n                  BUILTIN\\Administrators:(I)(F)\n                  TERMINAL-LAB\\user:(I)(F)\n\nSuccessfully processed 1 files; Failed processing 0 files\n# Retiré du dossier, le droit a disparu du fichier',
      },
      label: 'Supprimer un fichier dépend de son dossier',
      labelByEnv: { windows: 'Un droit retiré au dossier disparaît du fichier' },
    },
    {
      type: 'warning',
      content:
        'L\'inverse surprend encore plus : si vous pouvez écrire dans un dossier, vous pouvez y supprimer un fichier que vous n\'avez pas le droit de modifier, ni même de lire. Voilà pourquoi un dossier ouvert à tous en écriture est dangereux : n\'importe quel compte peut effacer vos fichiers, ou les remplacer par les siens.',
      contentByEnv: {
        windows: 'Ne donnez pas `(M)` à `Everyone` sur un dossier « pour que ça marche ». Tout ce que vous y créerez ou copierez plus tard héritera de ce droit : n\'importe quel compte pourra modifier ou supprimer vos fichiers, même ceux qui n\'existent pas encore.',
      },
    },
    {
      type: 'info',
      content:
        'Les chiffres se calculent comme pour un fichier. Pour un dossier, trois suffisent presque toujours :\n• `7` (4+2+1) : voir, changer et entrer.\n• `5` (4+1) : voir et entrer, sans rien changer.\n• `0` : porte fermée.\nAinsi `755` : tout pour vous, les autres visitent. Et `700` : vous seul.',
      contentByEnv: {
        windows: 'Ce terminal imite un Windows en anglais. Sur un Windows français, les groupes portent un autre nom : `Users` devient `Utilisateurs`, `Administrators` devient `Administrateurs`, `Everyone` devient `Tout le monde`, `Guests` devient `Invités`. Tapez le nom que `icacls` affiche sur votre PC.',
      },
    },
    {
      type: 'tip',
      content:
        '`chmod -R` change un dossier et tout son contenu. Attention : `chmod -R 644 site` retire aussi le `x` des dossiers, et plus personne n\'y entre. Écrivez plutôt `chmod -R u=rwX,go=rX site`. Le `X` majuscule donne le droit d\'entrer aux dossiers, sans rendre tous les fichiers exécutables.',
      contentByEnv: {
        windows: 'Avec `icacls`, `/t` applique une commande à tout le contenu d\'un dossier. Vous en aurez rarement besoin : un droit posé avec `(OI)(CI)` descend tout seul, même sur les fichiers créés plus tard.',
      },
    },
  ],
  exercise: {
    instruction: 'Le planning de votre club photo refuse de s\'ouvrir, alors que le fichier est à vous. Trouvez ce qui bloque, réparez-le, puis lisez le planning.',
    instructionByEnv: { windows: 'Votre club photo partage ce PC. Vous seul pouvez ouvrir le dossier `club`. Laissez les autres comptes lire le planning, sans pouvoir le modifier.' },
    hint: 'Chaque étape dit le résultat à obtenir. La théorie montre la commande avec un autre exemple : à vous de l\'adapter.',
    setup: closedClub,
    steps: [
      {
        instruction: 'Le blocage vient du dossier `club`. Affichez les droits du dossier lui-même, pas de ce qu\'il contient.',
        instructionByEnv: { windows: 'Affichez qui a des droits sur le dossier `club`.' },
        hint: 'La commande qui liste, avec deux lettres : le format long, et celle qui montre le dossier lui-même.',
        hintByEnv: { windows: 'L\'outil de la théorie, suivi du seul nom du dossier.' },
        check: (ctx) => done(ctx) || (ctx.env === 'windows' ? readsRights(CLUB)(ctx) : !typedByHand(ctx.command) && !printedError(ctx.lines) && /^d[rwx-]{9}\s.*\bclub\/?$/m.test(output(ctx.lines))),
        warn: (ctx) => lost(ctx) ?? (ctx.env !== 'windows' && /Permission denied/.test(printed(ctx.lines))
          ? 'Refusé : cette commande cherche dans `club`, et la porte est fermée. Regardez les droits de la porte elle-même.' : undefined),
      },
      {
        instruction: 'Il manque le droit d\'entrer. Réglez `club` avec trois chiffres : vous pouvez tout faire ; le groupe peut voir la liste et entrer, sans rien changer ; les autres n\'ont aucun droit.',
        instructionByEnv: { windows: 'Donnez au groupe `Users` le droit d\'ouvrir et de lire, sans modifier. Ce droit doit descendre sur les fichiers et les sous-dossiers de `club`.' },
        hint: 'Voir vaut 4, changer vaut 2, entrer vaut 1. Faites une addition pour vous, une pour le groupe, une pour les autres.',
        hintByEnv: { windows: 'La théorie donne un droit au groupe `Guests` sur un autre dossier. Changez le dossier, le groupe et la lettre du droit. Gardez les deux marques et les guillemets.' },
        check: done,
        warn: (ctx) => lost(ctx) ?? (ctx.env === 'windows' ? wrongShare(ctx) : wrongMode(ctx)),
      },
      {
        instruction: 'Vérifiez votre réparation : affichez le contenu du planning, `club/planning.txt`.',
        instructionByEnv: { windows: 'Vérifiez que le droit est bien descendu : affichez les droits du planning, `club\\planning.txt`.' },
        hint: 'La commande qui affiche un fichier entier, puis son chemin.',
        hintByEnv: { windows: 'Le même outil qu\'à la première étape, avec le chemin du fichier.' },
        check: (ctx) => done(ctx) && !typedByHand(ctx.command) && (ctx.env === 'windows' ? planningReached(ctx.state) && readsRights(`${CLUB}/planning.txt`)(ctx) : output(ctx.lines).includes(PLANNING)),
        warn: (ctx) => lost(ctx) ?? (done(ctx) ? (ctx.env === 'windows' && !planningReached(ctx.state) ? 'Le planning n\'a pas reçu le droit : son héritage est coupé. Remettez-le avec `/reset`.' : undefined) : ctx.env === 'windows'
          ? wrongShare(ctx) ?? 'Le groupe `Users` n\'a plus de droit sur `club`. Redonnez-lui la lecture, avec les deux marques.'
          : wrongMode(ctx) ?? 'Le dossier `club` s\'est refermé. Rendez-lui les droits de l\'étape précédente.'),
      },
    ],
    successMessage: 'Bravo ! Le fichier n\'avait rien : c\'est son dossier qui était fermé. Devant un « Permission denied », pensez à tout le chemin.',
    successMessageByEnv: { windows: 'Bravo ! Un seul réglage sur le dossier, et le planning l\'a reçu : la marque `(I)` le prouve. Les prochains fichiers le recevront aussi.' },
  },
};
