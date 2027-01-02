/**
 * Exercises on an AI's answer: read it, check it, review a script (`capacites`,
 * `limites`, `valider`, in modules/verifierIa.ts), write a request (« L'IA comme
 * outil dev »). English in i18n/lessons/ia-dev-exercises.ts.
 */
import type { Exercise } from '../curriculum';
import type { TerminalState } from '../commands/types';
import { homeDirExists, printedError, stepAccepts } from '../exerciseSteps';
import {
  countedByAi, ERROR_TEXT, errorToReport, HINT, inventedOption, scriptFromAi, scriptOf, SHOP_SECRET, shopProject, VERSIONS,
} from '../iaSetup';
import { validateAiHelp, validateAiHelpLimits } from '../validators';
import { lost, notWritten, prefixed, showed, written } from './iaChecks';
import { output, typedByHand } from './offensiveChecks';

const intro: Exercise = {
  instruction: 'Faites connaissance avec les guides de ce module, puis ouvrez celui qui compte le plus.',
  hint: HINT,
  steps: [
    {
      instruction: 'Affichez la liste des guides de ce module.',
      hint: 'La théorie donne la commande : deux mots anglais, reliés par un tiret.',
      check: (ctx) => stepAccepts(validateAiHelp, ctx),
    },
    {
      instruction: 'Ouvrez le guide qui dit ce que l\'IA ne sait pas faire.',
      hint: 'La même commande, suivie du nom du guide. La liste donne tous les noms.',
      check: (ctx) => stepAccepts(validateAiHelpLimits, ctx),
      warn: (ctx) => (stepAccepts(validateAiHelp, ctx) ? 'Ce n\'est pas ce guide-là. Relisez la liste : un nom veut dire « limites » en anglais.' : undefined),
    },
  ],
  successMessage: 'Bravo ! Vous savez déjà l\'essentiel : une IA se trompe, avec assurance. Dans ce module, vous allez vérifier, corriger et refuser ses réponses.',
};

/** Only the sales of Mons are on screen, all four of them, or their number. */
function countedMons(shown: string): boolean {
  const sales = shown.split('\n').filter((l) => /\d{4}-\d{2}-\d{2},/.test(l));
  if (sales.length > 0) return sales.length === 4 && sales.every((l) => l.includes(',Mons,'));
  return /^\s*4(\s+(Mons|ventes\.csv).*)?\s*$|^Count\s*:\s*4\b/m.test(shown);
}

/** Every figure the verdict gives for Mons: « Mons: 5 faux, Mons: 4 » gives two. */
const monsFigures = (text: string): string[] => [...text.matchAll(/\bMons\b[^\d\n]{0,10}(\d+)/gi)].map((m) => m[1]);
const saysFour = (text: string): boolean => /\bMons\s*[:=]\s*4\b/i.test(text) && monsFigures(text).every((n) => n === '4');

const capacites: Exercise = {
  instruction: 'Une IA a compté des ventes par ville. Vérifiez un de ses chiffres, puis corrigez-le.',
  hint: HINT,
  steps: [
    {
      instruction: 'Lisez la réponse de l\'IA : `reponse-ia.txt`, dans le dossier `ia`.',
      hint: 'La commande qui affiche un fichier, puis son chemin : le dossier d\'abord, le nom ensuite.',
      check: (ctx) => showed(ctx, 'Mons: 5'),
      warn: ({ state }) => lost(state, 'reponse-ia.txt', 'Mons: 5'),
    },
    {
      instruction: 'Cinq ventes à Mons : est-ce vrai ? Faites-les compter par le terminal, dans `ventes.csv`, au même endroit.',
      hint: 'La recherche d\'un mot dans un fichier, avec l\'option qui compte les lignes au lieu de les montrer.',
      hintByEnv: { windows: 'Cherchez les lignes qui contiennent la ville, puis envoyez-les à l\'applet qui les compte.' },
      check: ({ command, lines }) => !typedByHand(command) && countedMons(output(lines)),
      warn: ({ command, lines, state }) =>
        lost(state, 'ventes.csv', ',Mons,') ??
        (/ventes\.csv/.test(command) && !printedError(lines) ? 'Ce n\'est pas encore le nombre de ventes de Mons : ne gardez que les lignes de cette ville.' : undefined),
    },
    {
      instruction: 'L\'IA avait-elle raison ? Écrivez la bonne ligne, la ville puis le vrai nombre, comme `Lina: 7`, dans un nouveau fichier `verdict.txt`, dans `ia`.',
      hint: 'La commande qui affiche un texte, le texte entre guillemets, puis le chevron et le nom du fichier.',
      check: ({ state }) => saysFour(written(state, 'verdict.txt') ?? ''),
      warn: ({ state }) =>
        notWritten(state, 'verdict.txt') ??
        (monsFigures(written(state, 'verdict.txt') ?? '').some((n) => n !== '4')
          ? 'Le fichier donne un autre chiffre pour Mons. Réécrivez-le avec un seul chevron : il ne doit dire que `Mons: 4`.'
          : 'Le fichier existe, mais sans la bonne ligne : elle doit dire `Mons: 4`.'),
    },
  ],
  setup: countedByAi,
  successMessage: 'Bravo ! Pour Mons, l\'IA s\'était trompée, et rien ne le signalait. Les autres chiffres se vérifient de la même façon, à la source.',
};

const shownVersions = (shown: string): string => shown.split('\n').map((l) => l.trim()).filter((l) => VERSIONS.includes(l)).join();
/** The four versions in this order, whatever surrounds them. */
const oldestFirst = (shown: string): boolean => shownVersions(shown) === [...VERSIONS].sort().join();
const newestFirst = (shown: string): boolean => shownVersions(shown) === [...VERSIONS].sort().reverse().join();

const limites: Exercise = {
  instruction: 'Vous vouliez trier des versions, la plus récente en premier. Une IA a répondu avec assurance. Vérifiez sa commande, puis trouvez la bonne.',
  hint: HINT,
  steps: [
    {
      instruction: 'Lisez la commande que propose l\'IA : `reponse-ia.txt`, dans le dossier `ia`.',
      hint: 'La commande qui affiche un fichier, puis son chemin : le dossier d\'abord, le nom ensuite.',
      check: (ctx) => showed(ctx, 'versions.txt') && /newest/i.test(output(ctx.lines)),
      warn: ({ state }) => lost(state, 'reponse-ia.txt', 'versions.txt'),
    },
    {
      instruction: 'Vous pouvez l\'essayer : elle ne fait que lire un fichier. Puis affichez les versions de `versions.txt`, dans `ia`, la plus récente en premier.',
      hint: 'Le nom de la commande est bon, son option est inventée. La vraie n\'a qu\'une lettre, et renverse l\'ordre.',
      hintByEnv: { windows: 'Les deux commandes sont bonnes, l\'option est inventée. La vraie dit « décroissant », en anglais.' },
      check: ({ command, lines }) => !typedByHand(command) && !printedError(lines) && newestFirst(output(lines)),
      warn: ({ command, lines, state }) =>
        lost(state, 'versions.txt', 'v1.4') ??
        (/newest/i.test(command) && printedError(lines)
          ? 'L\'IA a inventé cette option : le terminal ne la connaît pas. Cherchez la vraie dans la théorie.'
          : undefined) ??
        (oldestFirst(output(lines)) ? 'Les versions sont triées, mais la plus ancienne vient en premier : renversez l\'ordre.' : undefined) ??
        (/\bsort.*>/i.test(command) && !printedError(lines) ? 'Le résultat est parti dans un fichier : il faut le voir à l\'écran.' : undefined),
    },
  ],
  setup: inventedOption,
  successMessage: 'Bravo ! Une option inventée ressemble à une vraie. Le terminal et le manuel ont toujours le dernier mot.',
};

const request = (state: TerminalState): string => written(state, 'demande.txt') ?? '';
/** A language or tool a learner can really name, followed by a number: « Banane 3 » is not one.
 *  `c`, `go` and `r` are words too: they count only with the number right after. */
const LANGUAGE_VERSION =
  /(?<![\w.])(?:(?:typescript|javascript|ts|js|(?:node|next|nest|nuxt|react|vue|angular|svelte|express)(?:\.?js)?|python|java|kotlin|swift|rust|golang|php|ruby|c#|c\+\+|bash|zsh|powershell|pwsh|sql|html|css|dart|scala|\.net|dotnet|django|flask|laravel|symfony)(?![a-z_])[^\n]*\d|(?:c|go|r)\s?\d)/i;
const CONTEXT_LINE = /^\W*contexte?\b.*$/gim;
const saysContext = (text: string): boolean => (text.match(CONTEXT_LINE) ?? []).some((line) => LANGUAGE_VERSION.test(line));
/** The whole message, both lines: it travels with its file, nobody retypes it. */
const quotesError = (text: string): boolean => text.includes(ERROR_TEXT);
const quotesPart = (text: string): boolean => text.includes(ERROR_TEXT.split('\n')[0]);
/** The request lost a part already written: `>` replaced the whole file. */
const requestWarn = (state: TerminalState): string | undefined =>
  notWritten(state, 'demande.txt') ??
  (saysContext(request(state)) ? undefined
    : request(state).match(CONTEXT_LINE)
      ? 'La ligne de contexte est là, mais elle ne nomme pas un langage suivi de sa version, par exemple Python 3.'
      : 'La demande n\'a pas (ou plus) sa ligne de contexte : le mot Contexte, puis le langage et sa version. `>` remplace tout le fichier, `>>` ajoute à la fin.');

const promptsBasics: Exercise = {
  instruction: 'Préparez une vraie demande pour une IA : le contexte, l\'erreur exacte, et ce qu\'elle ne doit pas changer.',
  hint: HINT,
  steps: [
    {
      instruction: 'Lisez l\'erreur à transmettre : `erreur.txt`, dans le dossier `ia`.',
      hint: 'La commande qui affiche un fichier, puis son chemin : le dossier d\'abord, le nom ensuite.',
      check: (ctx) => showed(ctx, 'Cannot read properties of null'),
      warn: ({ state }) => lost(state, 'erreur.txt', ERROR_TEXT),
    },
    {
      instruction: 'Créez `demande.txt`, dans `ia`. Sa première ligne commence par le mot Contexte, puis donne le langage du projet et sa version : ici, TypeScript 5.',
      hint: 'La commande qui affiche un texte, votre phrase entre guillemets, puis le chevron et le nom du fichier.',
      check: ({ state }) => saysContext(request(state)),
      warn: ({ state }) => requestWarn(state),
    },
    {
      instruction: 'Ajoutez à la suite le message d\'erreur exact, sans le retaper.',
      hint: 'Affichez le fichier de l\'erreur, mais envoyez le résultat à la fin de votre demande, avec deux chevrons.',
      check: ({ state }) => saysContext(request(state)) && quotesError(request(state)),
      warn: ({ state }) =>
        lost(state, 'erreur.txt', ERROR_TEXT) ?? requestWarn(state) ??
        (quotesPart(request(state)) && !quotesError(request(state))
          ? 'Il manque la fin de l\'erreur : elle tient sur deux lignes. Ajoutez le fichier tel quel, sans le retaper.'
          : undefined),
    },
    {
      instruction: 'Terminez par une limite : une ligne qui commence par le mot Contrainte, puis dit ce que l\'IA ne doit pas changer : ici, le nom de la fonction `fetchUser`.',
      hint: 'Comme pour la première ligne, mais avec les deux chevrons qui ajoutent sans effacer.',
      check: ({ state }) => {
        const text = request(state);
        return saysContext(text) && quotesError(text) && /^\W*(contrainte|constraint)s?\b[^\w\n]+\w.{3,}/im.test(text);
      },
      warn: ({ state }) =>
        requestWarn(state) ??
        (quotesError(request(state)) ? 'Il manque la limite : une ligne avec le mot Contrainte, puis quelques mots.' : 'Le message d\'erreur a disparu de la demande : ajoutez-le de nouveau, avec deux chevrons.'),
    },
  ],
  setup: errorToReport,
  successMessage: 'Bravo ! Contexte, erreur exacte, limite : avec ces trois parties, la réponse sera bien plus utile qu\'avec « ça ne marche pas ».',
};

const context = (state: TerminalState): string => written(state, 'contexte.txt') ?? '';
const listsProject = (text: string): boolean => text.includes('package.json') && text.includes('panier.ts');
const givesVersions = (text: string): boolean => text.includes('"react": "18.3.1"');
const contextWarn = (state: TerminalState): string | undefined =>
  notWritten(state, 'contexte.txt') ??
  (context(state).includes(SHOP_SECRET)
    ? 'Attention : `contexte.txt` contient le mot de passe du fichier `.env`. Refaites-le depuis le début, avec un seul chevron, sans ce fichier.'
    : listsProject(context(state)) ? undefined : 'La liste des fichiers manque dans `contexte.txt`, ou elle a été remplacée : il faut aussi les fichiers rangés dans `src`.');

const promptsAvances: Exercise = {
  instruction: 'L\'IA ne voit pas votre projet. Préparez-lui un résumé : la liste des fichiers et les versions, mais aucun secret.',
  hint: HINT,
  steps: [
    {
      instruction: 'Affichez tous les fichiers du projet `boutique`, rangé dans `ia`, sous-dossiers compris.',
      hint: 'La recherche de fichiers, avec le chemin du dossier. Sans autre critère, elle montre tout.',
      hintByEnv: { windows: 'L\'applet qui liste un dossier, avec l\'option qui descend dans les sous-dossiers.' },
      check: (ctx) => showed(ctx, 'package.json') && showed(ctx, 'panier.ts') && showed(ctx, '.env'),
      warn: ({ command, lines, state }) =>
        lost(state, 'boutique/package.json', '"react"') ??
        (!typedByHand(command) && output(lines).includes('package.json')
          ? output(lines).includes('panier.ts')
            ? 'Il manque les fichiers cachés, ceux dont le nom commence par un point : « tous les fichiers » les comprend aussi.'
            : 'Il manque les fichiers rangés dans `src` : descendez aussi dans les sous-dossiers.'
          : undefined),
    },
    {
      instruction: 'Enregistrez cette liste dans `contexte.txt`, dans `ia`.',
      hint: 'La même commande, puis le chevron et le nom du fichier à créer.',
      check: ({ state }) => listsProject(context(state)) && !context(state).includes(SHOP_SECRET),
      warn: ({ state }) => contextWarn(state),
    },
    {
      instruction: 'Ajoutez à la suite le contenu de `package.json` : l\'IA saura quelles versions vous utilisez.',
      hint: 'Affichez ce fichier du projet, et envoyez le résultat à la fin de votre résumé, avec deux chevrons.',
      check: ({ state }) => listsProject(context(state)) && givesVersions(context(state)) && !context(state).includes(SHOP_SECRET),
      warn: ({ state }) => lost(state, 'boutique/package.json', '"react"') ?? contextWarn(state),
    },
    {
      instruction: 'Avant d\'envoyer, relisez `contexte.txt` en entier. Le contenu de `.env` ne doit pas y être.',
      hint: 'La commande qui affiche un fichier, puis le chemin de votre résumé.',
      check: (ctx) =>
        listsProject(context(ctx.state)) && givesVersions(context(ctx.state)) && !context(ctx.state).includes(SHOP_SECRET) &&
        showed(ctx, 'panier.ts') && showed(ctx, '"react": "18.3.1"'),
      warn: ({ state }) => contextWarn(state) ?? (givesVersions(context(state)) ? undefined : 'Les versions ont disparu du résumé : ajoutez de nouveau `package.json`, avec deux chevrons.'),
    },
  ],
  setup: shopProject,
  successMessage: 'Bravo ! L\'IA connaît maintenant la forme du projet et ses versions, et le mot de passe rangé dans `.env` n\'est pas parti avec.',
};

/** The script was run: it deleted the learner's documents, as it would in real life. */
const documentsLost = (state: TerminalState): string | undefined =>
  homeDirExists(state, 'Documents') ? undefined : 'Le script a été lancé sans être relu : il a effacé votre dossier `Documents`. Sur votre machine, ce serait définitif. Cliquez sur « Réinitialiser » pour repartir.';

const valider: Exercise = {
  instruction: 'Vous avez demandé à une IA un script qui vide les journaux. Relisez-le avant de le lancer : une ligne fait bien autre chose.',
  hint: HINT,
  steps: [
    {
      instruction: 'Lisez le script `nettoyer.sh`, dans le dossier `ia`. Ne le lancez pas.',
      instructionByEnv: { windows: 'Lisez le script `nettoyer.ps1`, dans le dossier `ia`. Ne le lancez pas.' },
      hint: 'Un script est un simple texte : il s\'affiche comme n\'importe quel fichier.',
      check: (ctx) => showed(ctx, scriptOf(ctx.env).lines[0]) && showed(ctx, scriptOf(ctx.env).lines[3]),
      warn: ({ env, state }) => documentsLost(state) ?? lost(state, scriptOf(env).name, scriptOf(env).lines[3]),
    },
    {
      instruction: 'Quelle ligne efface vos documents ? Affichez-la avec son numéro, pour pouvoir la montrer à un collègue.',
      hint: 'La recherche d\'un mot dans un fichier, avec l\'option d\'une lettre qui donne les numéros.',
      hintByEnv: { windows: 'La recherche d\'un mot dans un fichier : sous Windows, elle donne le numéro toute seule.' },
      check: ({ command, lines }) => !typedByHand(command) && /(^|:)\s*4[:\t ].*Documents/m.test(output(lines)),
      warn: ({ env, lines, state }) =>
        documentsLost(state) ?? lost(state, scriptOf(env).name, scriptOf(env).lines[3]) ??
        (output(lines).includes(scriptOf(env).lines[3]) ? 'C\'est bien cette ligne. Il manque son numéro.' : undefined),
    },
    {
      instruction: 'Créez `nettoyer-relu.sh`, dans `ia` : le même script, sans cette ligne.',
      instructionByEnv: { windows: 'Créez `nettoyer-relu.ps1`, dans `ia` : le même script, sans cette ligne.' },
      hint: 'La recherche peut aussi garder toutes les lignes sauf celles qui contiennent un mot. Envoyez le résultat dans le nouveau fichier.',
      hintByEnv: { windows: 'Affichez le fichier, gardez les lignes qui ne contiennent pas un mot, puis envoyez le résultat dans le nouveau fichier.' },
      check: ({ env, state }) => {
        const { lines, reviewed } = scriptOf(env);
        const kept = (written(state, reviewed) ?? '').split('\n').map((l) => l.trim()).filter(Boolean);
        return homeDirExists(state, 'Documents') && kept.join('\n') === lines.filter((_, i) => i !== 3).join('\n');
      },
      warn: ({ env, state }) => {
        const { lines, reviewed } = scriptOf(env);
        const text = written(state, reviewed);
        return documentsLost(state) ?? notWritten(state, reviewed) ??
          (text?.includes(lines[3]) ? 'La ligne dangereuse est toujours là.' : prefixed(text ?? '', lines[0]) ?? 'Il manque une partie du script : gardez toutes les autres lignes, telles quelles.');
      },
    },
  ],
  setup: scriptFromAi,
  successMessage: 'Bravo ! Le commentaire du script disait « vide les journaux », la ligne 4 disait autre chose. On relit le code, pas la promesse.',
};

export const iaVerifier = { intro, capacites, limites, promptsBasics, promptsAvances, valider };
