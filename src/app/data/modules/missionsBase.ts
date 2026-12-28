/**
 * Final missions of Navigation, Permissions and Processus: the result is asked,
 * never the command. English in i18n/lessons/missions-1.ts, places in missionsSetup.ts.
 */
import type { ExerciseCheckContext, Lesson } from '../curriculum';
import type { TerminalState } from '../commands/types';
import { aclEntries } from '../commands/icacls';
import { nodeAt } from '../commands/gitTree';
import { processesOf, processRunning } from '../commands/processes';
import { homeFileContent, homeFileMode, homeFileOwner, inHomeDir, printed, printedError } from '../exerciseSteps';
import { archives, GREEDY, HEAVY, openShare, SHARED, slowMachine, TWINS } from '../missionsSetup';
import { output, typedByHand } from './offensiveChecks';

/** The command printed `text` itself: nobody typed it. */
const shows = ({ command, lines }: ExerciseCheckContext, text: string): boolean => !typedByHand(command) && !command.includes(text) && output(lines).includes(text);
const CLIENTS = ['archives', '2024', 'clients'];
const noteLost = ({ state }: ExerciseCheckContext): string | undefined => (homeFileContent(state, ...CLIENTS, '.a-lire.txt') === undefined
  ? 'La note ou son dossier n\'est plus à sa place. Cliquez sur « Réinitialiser » pour retrouver les archives.' : undefined);
/** The path stands alone on its line, printed by the machine: the header of a list (`Directory: …`) is not an answer. */
const showsPath = ({ command, lines }: ExerciseCheckContext): boolean => (!typedByHand(command) || /\$\{?PWD\b/i.test(command))
  && output(lines).split('\n').some((l) => /[\\/]archives[\\/]2024[\\/]clients$/.test(l.trim()) && !/^\s*Directory:/.test(l));

export const missionNavigation: Lesson = {
  id: 'mission-navigation',
  title: 'Mission — Retrouver le dossier Durand',
  description: 'Sans commande donnée : fouillez des archives inconnues, et revenez à bon port',
  blocks: [
    {
      type: 'text',
      content:
        'Dernière leçon du module, et cette fois personne ne vous donne la commande. Un collègue est parti en laissant un dossier `archives`. Quelque part dedans, il y a un dossier `clients`, et une note sur l\'affaire Durand.',
    },
    {
      type: 'info',
      content:
        'Dans un endroit inconnu, on répète toujours le même tour : où suis-je, qu\'y a-t-il ici, où vais-je ? Trois commandes suffisent. `..` remonte d\'un étage quand on s\'est trompé de porte.',
    },
    {
      type: 'tip',
      content: 'Pas besoin d\'avancer d\'un dossier à la fois : un chemin peut en traverser plusieurs d\'un coup, comme `cd Documents/2019/lettres`.',
    },
  ],
  exercise: {
    instruction: 'Retrouvez le dossier `clients` et ce qu\'il cache, puis revenez chez vous. Aucune commande n\'est donnée.',
    hint: 'Chaque étape donne une piste, pas la commande.',
    mission: true,
    setup: archives,
    steps: [
      {
        instruction: 'Entrez dans le dossier `archives`.',
        hint: 'Le verbe est « changer de dossier », en anglais et en deux lettres.',
        check: ({ state }) => inHomeDir(state, 'archives') || state.cwd.includes('archives'),
        warn: noteLost,
      },
      {
        instruction: 'Une seule des trois années contient un dossier `clients`. Trouvez laquelle, et entrez dans ce dossier.',
        hint: 'Regardez ce que contient chaque année avant de vous déplacer. Une commande peut lister un dossier sans y entrer.',
        check: ({ state }) => inHomeDir(state, ...CLIENTS),
        warn: (ctx) => noteLost(ctx) ?? (ctx.state.cwd.length <= 2 && !ctx.state.cwd.includes('archives') ? 'Vous avez quitté les archives : retournez-y, puis descendez dans la bonne année.' : undefined),
      },
      {
        instruction: 'Le dossier a l\'air vide. Il ne l\'est pas : affichez le nom de ce qu\'il cache.',
        instructionByEnv: { windows: 'Affichez ce que ce dossier contient. Un nom qui commence par un point se cache sous Linux et macOS, pas sous Windows.' },
        hint: 'Un nom qui commence par un point ne se montre que si on le demande : une option de la commande qui liste.',
        hintByEnv: { windows: 'La commande qui liste suffit, sans rien de plus.' },
        check: (ctx) => shows(ctx, '.a-lire.txt'),
        warn: (ctx) => noteLost(ctx) ?? (inHomeDir(ctx.state, ...CLIENTS) ? undefined : 'Vous avez quitté le dossier `clients` de 2024 : c\'est là que la note est cachée.'),
      },
      {
        instruction: 'Votre responsable demande où se trouve ce dossier. Affichez son chemin complet.',
        hint: 'Trois lettres, pour « afficher le dossier de travail » en anglais. C\'est la réponse à « où suis-je ? ».',
        check: (ctx) => inHomeDir(ctx.state, ...CLIENTS) && showsPath(ctx),
        warn: (ctx) => noteLost(ctx) ?? (inHomeDir(ctx.state, ...CLIENTS) ? undefined : 'Placez-vous d\'abord dans `archives/2024/clients` : la réponse dépend de l\'endroit où vous êtes.'),
      },
      {
        instruction: 'Mission remplie : revenez dans votre dossier personnel.',
        hint: 'Le plus court des déplacements : la commande sait rentrer à la maison toute seule. Un signe désigne aussi ce dossier.',
        check: ({ state }) => inHomeDir(state),
        warn: ({ state }) => (state.cwd.length < 2 ? 'C\'est trop haut : votre dossier personnel est plus bas dans l\'arbre.' : undefined),
      },
    ],
    successMessage: 'Mission accomplie : vous avez retrouvé un dossier dans des archives inconnues, vu ce qu\'il cachait, et retrouvé votre chemin. C\'est ce que l\'on fait en arrivant sur n\'importe quel serveur.',
  },
};

const everyone = (state: TerminalState, name: string): boolean => {
  const path = ['home', 'user', SHARED, name];
  const node = nodeAt(state.root, path);
  return !!node && aclEntries(state, node, path).some((e) => /^Everyone:/i.test(e));
};
const missing = (state: TerminalState): string | undefined => {
  const gone = ['acces.txt', 'relance.sh', 'comptes.txt'].find((name) => homeFileContent(state, SHARED, name) === undefined);
  return gone ?? (nodeAt(state.root, ['home', 'user', SHARED, 'factures'])?.type === 'directory' ? undefined : 'factures');
};
const lostShare = ({ state }: ExerciseCheckContext): string | undefined =>
  missing(state) && `\`${missing(state)}\` n'est plus dans \`partage\`. Cliquez sur « Réinitialiser » pour retrouver le dossier de départ.`;
/** The password is out of reach of the others: checked again at the end, a command on the whole folder opens it back. */
const passwordSafe = ({ state, env }: ExerciseCheckContext): boolean => (env === 'windows' ? !missing(state) && !everyone(state, 'acces.txt') : homeFileMode(state, SHARED, 'acces.txt') === '-rw-------');
const folderMode = (state: TerminalState): string => nodeAt(state.root, ['home', 'user', SHARED, 'factures'])?.permissions ?? '';

const scriptsAllowed = (state: TerminalState): boolean => /^(remotesigned|unrestricted|bypass)$/i.test(state.executionPolicy ?? '');

export const missionPermissions: Lesson = {
  id: 'mission-permissions',
  title: 'Mission — Remettre des serrures',
  description: 'Sans commande donnée : refermez un dossier partagé où tout le monde peut tout faire',
  blocks: [
    {
      type: 'text',
      content:
        'Dernière leçon du module, sans commande donnée. Le dossier `partage` sert à toute l\'équipe. Quelqu\'un a « tout ouvert pour que ça marche » : un mot de passe est lisible par n\'importe qui, un dossier entier est modifiable par tous. À vous de remettre des serrures.',
    },
    {
      type: 'info',
      content:
        'La règle est toujours la même : chacun reçoit **le droit dont il a besoin, et pas un de plus**. On regarde d\'abord, on corrige ensuite, un élément à la fois, et on vérifie.',
    },
    {
      type: 'tip',
      content:
        'Pour retirer un droit sans toucher aux autres, dites qui, puis moins, puis quoi : `chmod o-r fichier` retire la lecture aux autres. Avec des chiffres, vous fixez tout d\'un coup.',
      contentByEnv: {
        windows: 'Pour retirer un compte ou un groupe des droits d\'un fichier : `icacls notes.txt /remove "bob"`. Le groupe qui désigne tout le monde s\'appelle `Everyone`.',
      },
    },
  ],
  exercise: {
    instruction: 'Refermez `partage` : chaque élément doit retrouver les droits qu\'il mérite. Aucune commande n\'est donnée.',
    hint: 'Chaque étape donne une piste, pas la commande.',
    mission: true,
    setup: openShare,
    steps: [
      {
        instruction: 'Commencez par regarder : affichez les droits de tout ce que contient `partage`.',
        instructionByEnv: { windows: 'Commencez par regarder : affichez qui a des droits sur `acces.txt`.' },
        hint: 'La commande qui liste a une version longue : une lettre de plus.',
        hintByEnv: { windows: 'L\'outil de Windows qui lit les droits d\'un fichier a un nom en six lettres, avec « acl » au milieu. Get-Acl marche aussi.' },
        check: ({ command, lines, env }) => !typedByHand(command) && (env === 'windows' ? /Everyone:/.test(output(lines)) : /-rw-rw-rw-/.test(output(lines))),
        warn: lostShare,
      },
      {
        instruction: '`acces.txt` contient un mot de passe. Vous seul devez pouvoir le lire et le modifier.',
        instructionByEnv: { windows: '`acces.txt` contient un mot de passe, et le groupe `Everyone` peut le modifier. Retirez à ce groupe tous ses droits sur le fichier.' },
        hint: 'Trois chiffres : lire et écrire pour vous, rien pour le groupe, rien pour les autres. C\'est le réglage d\'une clé privée.',
        hintByEnv: { windows: 'Le même outil, avec l\'option qui veut dire « retirer » en anglais, puis le nom du groupe.' },
        check: passwordSafe,
        warn: (ctx) => lostShare(ctx) ?? (ctx.env !== 'windows' && homeFileMode(ctx.state, SHARED, 'acces.txt') !== '-rw-rw-rw-'
          ? 'Les droits ont changé, mais ce n\'est pas encore ça : relisez-les. Vous : lire et écrire. Les autres : rien.' : undefined),
      },
      {
        instruction: '`relance.sh` est un script, et personne ne peut le lancer. Donnez-vous ce droit, sans permettre aux autres de le modifier.',
        instructionByEnv: { windows: 'Les scripts sont bloqués sur ce poste. Autorisez les vôtres, pour votre compte seulement.' },
        hint: 'La lettre du droit d\'exécution, à ajouter pour le propriétaire du fichier.',
        hintByEnv: { windows: 'La politique d\'exécution se règle pour une portée : la vôtre s\'appelle CurrentUser. La valeur choisie accepte vos scripts locaux.' },
        check: ({ state, env }) => (env === 'windows' ? scriptsAllowed(state) && /^currentuser$/i.test(state.executionPolicyScope ?? '') : /^-rwx.(?!w)..(?!w)/.test(homeFileMode(state, SHARED, 'relance.sh') ?? '')),
        warn: (ctx) => lostShare(ctx) ?? (ctx.env !== 'windows' && /^-rwx(?:.w|....w)/.test(homeFileMode(ctx.state, SHARED, 'relance.sh') ?? '')
          ? 'Vous pouvez le lancer, mais d\'autres peuvent maintenant l\'écrire : ils décideraient de ce que vous exécutez.'
          : ctx.env === 'windows' && scriptsAllowed(ctx.state) ? 'Les scripts sont autorisés, mais pas pour votre compte seulement : précisez la portée.' : undefined),
      },
      {
        instruction: '`comptes.txt` appartient à `root` : vous ne pouvez plus le modifier. Redevenez son propriétaire.',
        instructionByEnv: { windows: 'Prenez possession de `comptes.txt` : son ancien propriétaire a quitté l\'équipe.' },
        hint: 'Le nom de la commande est « changer de propriétaire », en abrégé. Seul l\'administrateur a le droit de donner un fichier.',
        hintByEnv: { windows: 'Un outil dont le nom veut dire « prendre possession », avec une option pour désigner le fichier.' },
        check: ({ command, state, env, lines }) => !missing(state) && (env === 'windows' ? !typedByHand(command) && !printedError(lines) && /^SUCCESS:.*comptes\.txt/m.test(printed(lines)) : homeFileOwner(state, SHARED, 'comptes.txt') === 'user'),
        warn: (ctx) => lostShare(ctx) ?? (/Operation not permitted/.test(printed(ctx.lines)) ? 'Refusé : le fichier est à `root`, et vous êtes un compte ordinaire. Demandez à passer administrateur, pour cette commande seulement.' : undefined),
      },
      {
        instruction: 'Dernière porte : n\'importe qui peut ajouter ou effacer des fichiers dans le dossier `factures`. Vous seul devez pouvoir le faire. Les autres peuvent encore l\'ouvrir.',
        instructionByEnv: { windows: 'Dernière porte : le groupe `Everyone` peut tout effacer dans le dossier `factures`. Retirez-lui ses droits.' },
        hint: 'Un seul droit est en trop, chez le groupe et chez les autres. Retirez-le, ou écrivez les trois chiffres habituels d\'un dossier.',
        hintByEnv: { windows: 'Même geste que pour `acces.txt`, sur un dossier.' },
        check: (ctx) => !missing(ctx.state) && passwordSafe(ctx) && (ctx.env === 'windows' ? !everyone(ctx.state, 'factures') : folderMode(ctx.state) === 'drwxr-xr-x'),
        warn: (ctx) => lostShare(ctx) ?? (!passwordSafe(ctx) ? '`acces.txt` s\'est rouvert : une commande lancée sur tout le dossier change aussi les fichiers déjà réglés. Refermez-le.'
          : ctx.env !== 'windows' && !['drwxrwxrwx', 'drwxr-xr-x'].includes(folderMode(ctx.state))
          ? 'Le dossier a changé, mais relisez ses droits : vous gardez tout, le groupe et les autres peuvent lire et entrer, sans écrire.' : undefined),
      },
    ],
    successMessage: 'Mission accomplie : le mot de passe est protégé, le script peut se lancer, et plus personne ne peut vider le dossier des factures. « Tout ouvrir pour que ça marche » n\'est jamais la bonne réponse.',
    successMessageByEnv: { windows: 'Mission accomplie : le mot de passe est protégé, vos scripts sont autorisés, et plus personne ne peut vider le dossier des factures. « Tout ouvrir pour que ça marche » n\'est jamais la bonne réponse.' },
  },
};

const twins = (state: TerminalState): number => processesOf(state).filter((p) => p.name === TWINS).length;
/** The web server or the colleague's work went with the rest: nothing here starts it again. */
const tooMany = ({ state }: ExerciseCheckContext): string | undefined =>
  (!processRunning(state, 'node') ? 'Le serveur `node` est arrêté aussi : le site ne répond plus. Cliquez sur « Réinitialiser » pour repartir de la machine de départ.'
    : !processRunning(state, HEAVY.name) ? '`catalogue` est arrêté aussi : c\'est le logiciel de votre collègue, et son travail en cours est perdu. Cliquez sur « Réinitialiser » pour repartir de la machine de départ.' : undefined);
/** The names of the two programs looked for, first on the list of what the command printed. */
const listed = (ctx: ExerciseCheckContext, name: string, other: string): boolean => {
  const text = output(ctx.lines);
  const [at, after] = [text.indexOf(name), text.indexOf(other)];
  return !typedByHand(ctx.command) && !ctx.command.includes(name) && at >= 0 && (after < 0 || at < after);
};
/** Sorted by memory: by number `node` comes first, by processor `synchro` does. */
const byMemory = (ctx: ExerciseCheckContext): boolean => listed(ctx, HEAVY.name, TWINS) && listed(ctx, HEAVY.name, 'node');

export const missionProcessus: Lesson = {
  id: 'mission-processus',
  title: 'Mission — La machine qui rame',
  description: 'Sans commande donnée : trouvez les coupables, arrêtez-les, et laissez le site debout',
  blocks: [
    {
      type: 'text',
      content:
        'Dernière leçon du module, sans commande donnée. Un collègue vous appelle : « tout est lent ». Plusieurs programmes tournent sur sa machine, dont le serveur du site, `node`, qu\'il ne faut surtout pas arrêter.',
    },
    {
      type: 'info',
      content:
        'Une machine lente manque de quelque chose. Le plus souvent, c\'est de **processeur** : un programme calcule sans fin. Ou de **mémoire** : un programme garde tout pour lui. On cherche le coupable de chaque côté avant d\'arrêter quoi que ce soit.',
    },
    {
      type: 'tip',
      content: 'Un numéro désigne un seul programme. Un nom en désigne parfois plusieurs : pratique quand le même tourne trois fois, dangereux quand on n\'a pas vérifié.',
    },
  ],
  exercise: {
    instruction: 'Rendez sa vitesse à cette machine, sans arrêter `node`. Aucune commande n\'est donnée.',
    hint: 'Chaque étape donne une piste, pas la commande.',
    mission: true,
    setup: slowMachine,
    steps: [
      {
        instruction: 'Quel programme occupe le plus le processeur ? Affichez la liste avec les plus gourmands en tête.',
        hint: 'La vue détaillée des processus se trie : par la colonne du processeur, du plus grand au plus petit. La leçon sur `top` montre deux façons.',
        hintByEnv: { windows: 'La liste des processus passe dans la commande qui trie, sur la colonne du processeur, du plus grand au plus petit.' },
        check: (ctx) => listed(ctx, GREEDY.name, HEAVY.name) || !processRunning(ctx.state, GREEDY.name),
        warn: (ctx) => tooMany(ctx) ?? (listed(ctx, HEAVY.name, GREEDY.name) ? 'Les deux programmes sont là, mais le plus gourmand n\'est pas en tête : triez la liste par processeur.' : undefined),
      },
      {
        instruction: 'Arrêtez ce programme, et lui seul.',
        hint: 'Son numéro est dans la colonne PID. Une demande d\'arrêt simple suffit.',
        hintByEnv: { windows: 'Son numéro est dans la colonne Id. Le verbe est « Stop ».' },
        check: ({ state }) => !processRunning(state, GREEDY.name) && processRunning(state, 'node') && processRunning(state, HEAVY.name),
        warn: tooMany,
      },
      {
        instruction: 'C\'est mieux, mais la mémoire reste pleine. Trouvez le programme qui en occupe le plus : affichez-le en tête de liste.',
        hint: 'La même liste, triée sur une autre colonne.',
        check: byMemory,
        warn: (ctx) => tooMany(ctx) ?? (output(ctx.lines).includes(HEAVY.name) && !byMemory(ctx) ? 'La liste est là, mais elle n\'est pas triée par mémoire : le programme qui en occupe le plus doit être en tête.' : undefined),
      },
      {
        instruction: 'Celui-là, c\'est le logiciel de votre collègue, en plein travail : on n\'y touche pas. Mais `synchro` tourne trois fois. Arrêtez les trois, en une seule commande.',
        hint: 'Trois numéros à la suite, ou une commande qui vise un nom.',
        hintByEnv: { windows: 'La commande d\'arrêt accepte un nom à la place d\'un numéro.' },
        check: ({ state }) => twins(state) === 0 && processRunning(state, HEAVY.name) && processRunning(state, 'node'),
        warn: (ctx) => tooMany(ctx)
          ?? (twins(ctx.state) < 3 ? 'Il en reste. En vrai, on finirait à la main ; essayez de viser les autres d\'un coup.' : undefined),
      },
      {
        instruction: 'Vérifiez avant de rappeler votre collègue : affichez ce qui tourne encore.',
        hint: 'La première commande du module.',
        check: (ctx) => shows(ctx, 'node') && !output(ctx.lines).includes(TWINS),
        warn: tooMany,
      },
    ],
    successMessage: 'Mission accomplie : le processeur respire, les copies en trop sont parties, le site et le travail de votre collègue tournent toujours. La mémoire reste occupée par son logiciel : à votre collègue d\'en décider. Regarder avant d\'arrêter, c\'est tout le métier.',
  },
};
