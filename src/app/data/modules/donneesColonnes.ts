/** Second lesson of « Données & calculs »: columns of a table. English in i18n/lessons/donnees.ts. */
import type { ExerciseCheckContext, Lesson } from '../curriculum';
import { columns, ORDERS } from '../donneesSetup';
import { linesOf, noSeparator, onScreen, rowsOf, same, trouble } from './donneesChecks';

const HEAD = ORDERS[0];
const orders = ORDERS.slice(1).map((l) => l.split(';'));
const BIG = orders.filter(([, , , amount]) => Number(amount) > 100).map(([, client]) => client);
const LIEGE = [HEAD, ...ORDERS.filter((l) => l.includes('Liège'))];
const lost = (ctx: ExerciseCheckContext): string | undefined => trouble(ctx, 'factures.csv', ORDERS);

/** Clients on screen, in order. */
const clients = (ctx: ExerciseCheckContext): string[] => onScreen(ctx).flatMap((l) => orders.map(([, c]) => c).filter((c) => new RegExp(`\\b${c}\\b`).test(l)));
const extra = (ctx: ExerciseCheckContext): boolean => onScreen(ctx).some((l) => /Liège|Namur|Mons|ville|\b10[1-6]\b/.test(l));
const twoColumns = (ctx: ExerciseCheckContext): boolean =>
  same([...clients(ctx)].sort(), orders.map(([, c]) => c).sort()) && !extra(ctx) && orders.every(([, client, , amount]) => onScreen(ctx).some((l) => l.includes(client) && new RegExp(`\\b${amount}\\b`).test(l)));
const titled = (ctx: ExerciseCheckContext): boolean => ctx.env !== 'windows' && onScreen(ctx).some((l) => /client|montant|numero/.test(l));

export const colonnes: Lesson = {
  id: 'colonnes',
  title: 'Choisir des colonnes — Lire un fichier CSV',
  description: 'Un export de tableur dans le terminal : garder deux colonnes, puis seulement les lignes utiles',
  blocks: [
    {
      type: 'text',
      content:
        'Presque tous les logiciels savent exporter un fichier **CSV** : une ligne par enregistrement, et un séparateur entre les colonnes. C\'est du texte, donc le terminal sait le lire. `awk` découpe chaque ligne en colonnes et vous laisse choisir.\n\nEn français, le séparateur est souvent le point-virgule, parce que la virgule sert aux décimales. Ouvrez toujours le fichier avant : la première ligne vous dit tout.',
      contentByEnv: {
        windows:
          'Presque tous les logiciels savent exporter un fichier **CSV** : une ligne par enregistrement, et un séparateur entre les colonnes. `Import-Csv` en fait un vrai tableau : la première ligne donne le nom des colonnes, et vous les appelez par leur nom.\n\nEn français, le séparateur est souvent le point-virgule, parce que la virgule sert aux décimales. Ouvrez toujours le fichier avant : la première ligne vous dit tout.',
      },
    },
    {
      type: 'code',
      content:
        '$ cat stock.csv\nproduit;rayon;quantite\nfarine;epicerie;12\nsavon;hygiene;40\nhuile;epicerie;7\n$ awk -F\';\' \'{ print $1, $3 }\' stock.csv\nproduit quantite\nfarine 12\nsavon 40\nhuile 7',
      contentByEnv: {
        windows:
          'PS> Get-Content stock.csv\nproduit;rayon;quantite\nfarine;epicerie;12\nsavon;hygiene;40\nhuile;epicerie;7\nPS> Import-Csv stock.csv -Delimiter \';\' | Select-Object produit, quantite\n\nproduit quantite\n------- --------\nfarine  12\nsavon   40\nhuile   7\n',
      },
      label: 'Garder deux colonnes sur trois',
    },
    {
      type: 'text',
      content:
        '**Lisez-la à voix haute.** « Avec `;` comme séparateur (`-F`), affiche (`print`) la colonne 1 et la colonne 3. »\n• `$1` est la première colonne, `$2` la deuxième. `$0` est la ligne entière.\n• L\'ordre se met entre accolades, et le tout entre apostrophes.\n• Sans `-F`, `awk` coupe aux espaces.',
      contentByEnv: {
        windows:
          '**Lisez-la à voix haute.** « Importe ce fichier, dont le séparateur est `;`, puis garde les colonnes produit et quantite. »\n• `-Delimiter` donne le séparateur. Sans lui, PowerShell attend des virgules, et tout le tableau tient dans une seule colonne.\n• `Select-Object` choisit les colonnes, par leur nom, séparées par des virgules.',
      },
    },
    {
      type: 'code',
      content:
        '$ awk -F\';\' \'NR > 1 && $3 > 10\' stock.csv\nfarine;epicerie;12\nsavon;hygiene;40\n$ awk -F\';\' \'NR > 1 && $3 > 10 { print $1 }\' stock.csv\nfarine\nsavon\n$ awk -F\';\' \'NR == 1 || $2 == "epicerie"\' stock.csv\nproduit;rayon;quantite\nfarine;epicerie;12\nhuile;epicerie;7',
      contentByEnv: {
        windows:
          'PS> Import-Csv stock.csv -Delimiter \';\' | Where-Object { [int]$_.quantite -gt 10 }\n\nproduit rayon    quantite\n------- -----    --------\nfarine  epicerie 12\nsavon   hygiene  40\n\nPS> Import-Csv stock.csv -Delimiter \';\' | Where-Object rayon -eq \'epicerie\' | Export-Csv epicerie.csv -Delimiter \';\'\nPS> Get-Content epicerie.csv\n"produit";"rayon";"quantite"\n"farine";"epicerie";"12"\n"huile";"epicerie";"7"',
      },
      label: 'Garder seulement certaines lignes',
    },
    {
      type: 'warning',
      content:
        '**La ligne de titre est une ligne comme les autres.** `quantite` n\'est pas un nombre : `awk` compare alors deux textes, et le titre passe le filtre `$3 > 10`. `NR` est le numéro de la ligne : `NR > 1` saute le titre, `NR == 1` ne prend que lui. `&&` veut dire « et », `||` veut dire « ou ». Un texte se met entre guillemets, avec deux signes égal : `$2 == "epicerie"`.',
      contentByEnv: {
        windows:
          '**Dans un CSV, tout est du texte, même les nombres.** Sans `[int]`, PowerShell compare « 7 » et « 10 » comme des mots : 7 vient après 1, donc 7 serait plus grand que 10. `[int]` transforme le texte en nombre entier. `$_` est la ligne en cours, et `-gt` veut dire « plus grand que ».',
      },
    },
    {
      type: 'info',
      content:
        'Pour enregistrer, une redirection suffit : `> epicerie.csv`. Le fichier garde le séparateur, et s\'ouvre dans un tableur.\n\nLa limite d\'`awk` : certains CSV mettent des guillemets autour d\'une valeur qui contient le séparateur, comme `"Petit; Anne"`. `awk` ne les comprend pas et coupe dedans. Dans ce cas, il faut un outil fait pour le CSV, ou un langage comme Python.',
      contentByEnv: {
        windows:
          'Pour enregistrer un tableau, prenez `Export-Csv`, et non `>` : la redirection écrirait le dessin de l\'écran, avec ses tirets, et plus rien ne saurait le relire. `Export-Csv` met des guillemets autour de chaque valeur : c\'est normal, et `Import-Csv` les enlève.',
      },
    },
    {
      type: 'tip',
      content: 'Rien ne s\'affiche, ou tout est dans une seule colonne ? Neuf fois sur dix, c\'est le séparateur. Regardez la première ligne du fichier avant de chercher plus loin.',
    },
  ],
  exercise: {
    instruction: 'La boutique vous envoie `factures.csv`. Tirez-en ce qu\'il faut, sans tableur.',
    hint: 'Regardez d\'abord la première ligne du fichier : elle donne les colonnes et le séparateur.',
    steps: [
      {
        instruction: 'Affichez deux colonnes seulement, le client (`client`) et le montant (`montant`), pour toutes les factures.',
        hint: 'Comptez les colonnes : le client est la deuxième, le montant la quatrième.',
        hintByEnv: { windows: 'Même suite que dans la théorie, avec les noms des colonnes de ce fichier.' },
        check: twoColumns,
        warn: (ctx) => {
          if (lost(ctx)) return lost(ctx);
          if (ctx.env === 'windows' && /^\s*(?:get-content|gc|cat|type)\b[^|]*\|/i.test(ctx.command)) return '`Get-Content` donne des lignes de texte, sans colonnes. Lisez le fichier avec la commande faite pour les CSV.';
          if (noSeparator(ctx)) return noSeparator(ctx);
          if (clients(ctx).length < orders.length) return undefined;
          return extra(ctx) ? 'Tout le monde est là, avec des colonnes en trop. Gardez le client et le montant.' : orders.every(([, , , amount]) => onScreen(ctx).some((l) => new RegExp(`\\b${amount}\\b`).test(l))) ? 'Le client et son montant doivent être sur la même ligne.' : 'Les clients sont là : ajoutez le montant.';
        },
      },
      {
        instruction: 'Affichez les factures de plus de 100 euros. La ligne de titre ne doit pas passer.',
        instructionByEnv: { windows: 'Affichez les factures de plus de 100 euros.' },
        hint: 'Deux conditions à la fois : après la première ligne, et le montant plus grand que 100.',
        hintByEnv: { windows: 'Un filtre sur le montant. Relisez l\'avertissement : dans un CSV, 80 est un texte.' },
        check: (ctx) => same([...clients(ctx)].sort(), [...BIG].sort()) && !titled(ctx),
        warn: (ctx) => {
          if (lost(ctx)) return lost(ctx);
          if (noSeparator(ctx)) return noSeparator(ctx);
          const seen = clients(ctx);
          if (!seen.length && ['101', '104', '105', '106'].every((n) => onScreen(ctx).some((l) => l.includes(n))) && !onScreen(ctx).some((l) => /\b10[23]\b/.test(l))) return 'Ce sont les bonnes factures : affichez aussi le client.';
          if (same([...seen].sort(), [...BIG].sort())) return 'Les bonnes factures, avec la ligne de titre en plus : dites à `awk` de sauter la ligne 1.';
          if (ctx.env === 'windows' && seen.length === orders.length && /-gt|-ge/i.test(ctx.command)) return '80 et 45 sont passés : PowerShell a comparé des textes. Transformez le montant en nombre avant de comparer.';
          return seen.length > 0 && seen.length < BIG.length ? 'Il manque des factures : quatre dépassent 100 euros.' : undefined;
        },
      },
      {
        instruction: 'Créez `liege.csv` : la ligne de titre, puis les factures de Liège, avec toutes leurs colonnes et le même séparateur.',
        hint: 'Première ligne **ou** ville égale à Liège. Puis enregistrez le résultat dans un fichier.',
        hintByEnv: { windows: 'Un filtre sur la ville, puis l\'export. Le titre s\'écrit tout seul ; le séparateur, il faut le dire.' },
        check: (ctx) => same(rowsOf(ctx.state, 'liege.csv'), LIEGE),
        warn: (ctx) => {
          if (lost(ctx)) return lost(ctx);
          const rows = rowsOf(ctx.state, 'liege.csv');
          if (!rows.length) return same([...clients(ctx)].sort(), ['Adam', 'Durand', 'Lopez']) && (ctx.env === 'windows' || onScreen(ctx).length === LIEGE.length) ? 'C\'est le bon résultat, mais à l\'écran seulement : enregistrez-le dans `liege.csv`.' : undefined;
          if (ctx.env !== 'windows' && !rows.some((l) => l.includes(';'))) return 'Les points-virgules ont disparu : dans `print`, la virgule met une espace. Sans `{ print … }`, `awk` garde la ligne entière.';
          if (linesOf(ctx.state, 'liege.csv').some((l) => /^-+ |^\s*numero\s+(?:client|:)/.test(l))) return 'Le fichier contient le dessin de l\'écran, pas un CSV. Utilisez la commande d\'export de la théorie.';
          if (rows[0].includes(',')) return 'Le séparateur est devenu une virgule : indiquez le point-virgule à l\'export aussi.';
          return same(rows, LIEGE.slice(1)) ? 'Les factures sont là, mais sans la ligne de titre : un tableur ne saurait plus nommer les colonnes.' : '`liege.csv` n\'est pas encore juste : une ligne de titre, puis trois factures, avec leurs quatre colonnes.';
        },
      },
    ],
    setup: columns,
    successMessage: 'Vous avez choisi des colonnes, filtré des lignes et créé un nouveau fichier, prêt pour un tableur. Avec six factures ou six cent mille, la ligne est la même.',
  },
};
