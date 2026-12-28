/** Third lesson of « Données & calculs »: sums, averages, totals by group. English in i18n/lessons/donnees-2.ts. */
import type { ExerciseCheckContext, Lesson } from '../curriculum';
import { compute, SALES } from '../donneesSetup';
import { answers, noSeparator, onScreen, pairs, trouble } from './donneesChecks';

const TOTAL = 500;
const AVERAGE = 100;
const BY_SELLER = { Lina: 180, Noah: 120, Sacha: 200 };
const lost = (ctx: ExerciseCheckContext): string | undefined => trouble(ctx, 'ventes.csv', SALES);
const glued = (ctx: ExerciseCheckContext): string | undefined =>
  onScreen(ctx).some((l) => /12075/.test(l)) ? 'Les montants se sont collés au lieu de s\'additionner : ce sont des textes. Laissez faire la commande qui mesure, ou mettez `[int]` devant.' : undefined;
const titleRow = (ctx: ExerciseCheckContext): boolean => ctx.env !== 'windows' && onScreen(ctx).some((l) => /^vendeur\b/.test(l));

export const calculer: Lesson = {
  id: 'calculer',
  title: 'Calculer — Total, moyenne, détail par personne',
  description: 'Le total d\'une colonne, la moyenne, puis un total par personne',
  blocks: [
    {
      type: 'text',
      content:
        'Combien au total ? En moyenne ? Et par personne ? Ce sont les trois questions que l\'on pose à n\'importe quel tableau. `awk` y répond parce qu\'il se souvient : une **variable** garde un nombre d\'une ligne à l\'autre.',
      contentByEnv: {
        windows:
          'Combien au total ? En moyenne ? Et par personne ? Ce sont les trois questions que l\'on pose à n\'importe quel tableau. `Measure-Object` calcule sur une colonne, et `Group-Object` rassemble les lignes qui se ressemblent.',
      },
    },
    {
      type: 'code',
      content:
        '$ cat trajets.csv\njour;chauffeur;km\nlundi;Ana;120\nlundi;Bruno;80\nmardi;Ana;190\nmercredi;Bruno;10\n$ awk -F\';\' \'{ total += $3 } END { print total }\' trajets.csv\n400',
      contentByEnv: {
        windows:
          'PS> Get-Content trajets.csv\njour;chauffeur;km\nlundi;Ana;120\nlundi;Bruno;80\nmardi;Ana;190\nmercredi;Bruno;10\nPS> $trajets = Import-Csv trajets.csv -Delimiter \';\'\nPS> ($trajets | Measure-Object km -Sum).Sum\n400',
      },
      label: 'Additionner une colonne',
    },
    {
      type: 'text',
      content:
        '**Deux moments.** Le premier bloc tourne pour chaque ligne : `total += $3` ajoute la colonne 3 à ce que `total` contient déjà. Le bloc `END` tourne une seule fois, à la fin : c\'est là qu\'on affiche.\n\nLa variable part de zéro toute seule. Et le titre ne gêne pas l\'addition : `km` n\'est pas un nombre, il compte pour zéro.',
      contentByEnv: {
        windows:
          '**Deux gestes.** La variable `$trajets` garde le tableau : inutile de relire le fichier à chaque question. Puis `Measure-Object` reçoit le nom de la colonne et ce qu\'il doit calculer : `-Sum` pour la somme. Les parenthèses suivies de `.Sum` ne gardent que le résultat.\n\nPas besoin de `[int]` ici : `Measure-Object` transforme les textes en nombres.',
      },
    },
    {
      type: 'code',
      content:
        '$ awk -F\';\' \'NR > 1 { total += $3; n++ } END { print total / n }\' trajets.csv\n100\n$ awk -F\';\' \'NR > 1 { km[$2] += $3 } END { for (nom in km) print nom, km[nom] }\' trajets.csv | sort\nAna 310\nBruno 90',
      contentByEnv: {
        windows:
          'PS> $trajets = Import-Csv trajets.csv -Delimiter \';\'\nPS> ($trajets | Measure-Object km -Average).Average\n100\nPS> $trajets | Group-Object chauffeur | ForEach-Object { "$($_.Name) $(($_.Group | Measure-Object km -Sum).Sum)" }\nAna 310\nBruno 90',
      },
      label: 'La moyenne, puis un total par chauffeur',
    },
    {
      type: 'text',
      content:
        '**La moyenne** : `n++` compte les lignes, puis on divise. Cette fois, `NR > 1` est indispensable : le titre serait compté comme un trajet, et la moyenne serait fausse sans que rien ne le montre.\n\n**Le total par personne** : `km[$2]` est une rangée de tiroirs, un par nom. Chaque ligne ajoute ses kilomètres dans le tiroir de son chauffeur. À la fin, `for (nom in km)` ouvre les tiroirs un par un, dans un ordre quelconque : d\'où le `sort`.\n\n**Les plus grands d\'abord** : avec `sort`, `-t\';\'` dit que les colonnes sont séparées par `;`, `-k 3` trie sur la troisième, `-n` compare des nombres et non des lettres, `-r` met le plus grand en tête.',
      contentByEnv: {
        windows:
          '**La moyenne** : le même outil, avec `-Average`.\n\n**Le total par personne** : `Group-Object chauffeur` fait un paquet par nom. Dans chaque paquet, `$_.Name` est le nom, `$_.Count` le nombre de lignes, et `$_.Group` les lignes elles-mêmes. On les donne à `Measure-Object`, un paquet à la fois. Dans un texte entre guillemets, `$( )` entoure tout calcul.',
      },
    },
    {
      type: 'code',
      content: '$ sort -t\';\' -k 3 -rn trajets.csv | head -2\nmardi;Ana;190\nlundi;Ana;120\n$ awk -F\';\' \'NR > 1 { n[$2]++ } END { for (nom in n) print nom, n[nom] }\' trajets.csv | sort\nAna 2\nBruno 2',
      contentByEnv: {
        windows:
          'PS> $trajets = Import-Csv trajets.csv -Delimiter \';\'\nPS> $trajets | Sort-Object { [int]$_.km } -Descending | Select-Object -First 2\n\njour  chauffeur km\n----  --------- --\nmardi Ana       190\nlundi Ana       120\n\nPS> $trajets | Group-Object chauffeur -NoElement\n\nCount Name\n----- ----\n    2 Ana\n    2 Bruno\n',
      },
      label: 'Les deux plus longs trajets, puis le nombre de trajets',
    },
    {
      type: 'warning',
      content:
        '**Un résultat faux ressemble à un résultat juste.** Une décimale écrite avec une virgule, `80,5`, devient 80 pour `awk`, sans message. Remplacez d\'abord les virgules par des points avec `sed`. Et vérifiez toujours un petit fichier à la main avant de croire le gros.',
      contentByEnv: {
        windows:
          '**Un résultat faux ressemble à un résultat juste.** Une décimale écrite avec une virgule, `80,5`, devient 805 pour PowerShell, sans message. Remplacez d\'abord les virgules par des points avec `-replace`. Et vérifiez toujours un petit fichier à la main avant de croire le gros.',
      },
    },
    {
      type: 'tip',
      content: 'Pour deux décimales, `awk` a `printf` : `printf "%.2f\\n", total / n` affiche `133.33` au lieu de `133.333`.',
      contentByEnv: {
        windows: 'Pour deux décimales, entourez le calcul de `[math]::Round( … , 2)` : `[math]::Round(133.333, 2)` donne `133.33`, écrit `133,33` sur un Windows en français.',
      },
    },
  ],
  exercise: {
    instruction: 'Voici `ventes.csv`, la semaine de la boutique. Répondez aux questions de la responsable.',
    hint: 'Regardez d\'abord les colonnes. La théorie pose les mêmes questions à des trajets.',
    steps: [
      {
        instruction: 'Affichez le montant total des ventes.',
        hint: 'Une addition ligne après ligne, affichée à la fin. Le montant est la quatrième colonne.',
        hintByEnv: { windows: 'La somme d\'une colonne. Gardez d\'abord le tableau dans une variable, avec le bon séparateur.' },
        check: (ctx) => answers(ctx, TOTAL),
        warn: (ctx) => lost(ctx) ?? noSeparator(ctx) ?? glued(ctx),
      },
      {
        instruction: 'Affichez seulement le total des ventes de Lina.',
        hint: 'La même addition, pour les seules lignes dont la deuxième colonne est ce nom.',
        hintByEnv: { windows: 'Gardez d\'abord les lignes de ce vendeur, puis faites la somme.' },
        check: (ctx) => answers(ctx, BY_SELLER.Lina) || answers(ctx, AVERAGE),
        warn: (ctx) => lost(ctx) ?? noSeparator(ctx) ?? glued(ctx),
      },
      {
        instruction: 'Affichez le montant moyen d\'une vente.',
        hint: 'Il faut compter les ventes en plus d\'additionner. Le titre n\'est pas une vente.',
        hintByEnv: { windows: 'Le même outil que pour la somme, avec un autre calcul.' },
        check: (ctx) => answers(ctx, AVERAGE),
        warn: (ctx) => lost(ctx) ?? noSeparator(ctx) ?? (onScreen(ctx).some((l) => /\b83[.,]3/.test(l)) ? 'Vous avez divisé par 6 au lieu de 5 : la ligne de titre a été comptée comme une vente.' : undefined),
      },
      {
        instruction: 'Affichez le total de chaque vendeur (`vendeur`) : son nom et son montant, une ligne par personne.',
        hint: 'Un tiroir par nom. Le vendeur est la deuxième colonne.',
        hintByEnv: { windows: 'Un paquet par vendeur, puis une somme dans chaque paquet.' },
        check: (ctx) => pairs(onScreen(ctx), BY_SELLER) && !titleRow(ctx),
        warn: (ctx) => {
          const first = lost(ctx) ?? noSeparator(ctx) ?? glued(ctx);
          if (first) return first;
          if (titleRow(ctx)) return 'Le mot `vendeur` a eu droit à son tiroir : sautez la ligne de titre.';
          return pairs(onScreen(ctx), { Lina: 2, Noah: 2, Sacha: 1 }) ? 'C\'est le nombre de ventes de chacun. Additionnez les montants.' : undefined;
        },
      },
    ],
    setup: compute,
    successMessage: 'Total, moyenne, détail par personne : le tableau croisé d\'un tableur, en quelques lignes que vous pourrez relancer la semaine prochaine.',
  },
};
