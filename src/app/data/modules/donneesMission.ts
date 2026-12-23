/** Mission of « Données & calculs »: a weekly report, with no command given. English in i18n/lessons/donnees-2.ts. */
import type { ExerciseCheckContext, Lesson } from '../curriculum';
import { WEEK_10, WEEK_11, weeks } from '../donneesSetup';
import { fileOf, linesOf, onScreen, pairs, rowsOf, same, trouble } from './donneesChecks';

const CLEAN = WEEK_10.map((l) => l.replace('Liege', 'Liège'));
const COUNTS = { Liege: 2, 'Liège': 2, Namur: 3, Mons: 1 };
const REPORT_10 = { 'Liège': 225, Namur: 245, Mons: 310 };
const REPORT_11 = { 'Liège': 250, Namur: 130, Mons: 80 };
const TOP = ['310', '150', '120'];
const AMOUNTS = new Set(WEEK_10.slice(1).map((l) => l.split(';')[3]));

const lost = (ctx: ExerciseCheckContext): string | undefined => trouble(ctx, 'ventes-s10.csv', WEEK_10) ?? trouble(ctx, 'ventes-s11.csv', WEEK_11);
const isClean = (ctx: ExerciseCheckContext): boolean => same(rowsOf(ctx.state, 'propre.csv'), CLEAN);
/** Amounts of sales on screen, in order; the figures of a date are not amounts. */
const amounts = (ctx: ExerciseCheckContext): string[] => onScreen(ctx).flatMap((l) => (l.match(/(?<![\d-])\d+(?![\d-])/g) ?? []).filter((n) => AMOUNTS.has(n)));

function reportTrouble(ctx: ExerciseCheckContext, name: string, withCancelled: Record<string, number>, right: Record<string, number>): string | undefined {
  const lines = linesOf(ctx.state, name);
  if (!lines.length && fileOf(ctx.state, name) !== undefined) return 'Le rapport est vide : aucune ligne n\'est passée. Dans ce fichier, le statut s\'écrit `payee`, sans accent.';
  if (!lines.length) return pairs(onScreen(ctx), right) ? `C'est le bon résultat, mais à l'écran seulement : enregistrez-le dans \`${name}\`.` : undefined;
  if (lines.some((l) => l.includes('Liege'))) return 'Liège apparaît encore sous deux noms : il faut corriger l\'orthographe avant de compter.';
  if (pairs(lines, withCancelled)) return 'Ces totaux comptent aussi les ventes annulées : cet argent n\'est jamais entré dans la caisse.';
  return `\`${name}\` n'est pas encore juste : une ligne par ville, avec le total des ventes payées.`;
}

export const missionDonnees: Lesson = {
  id: 'mission-donnees',
  title: 'Mission — Le rapport du lundi',
  description: 'Sans commande donnée : un export mal rempli, des ventes annulées, et un rapport attendu à 9 heures',
  blocks: [
    {
      type: 'text',
      content:
        'Chaque lundi, la responsable veut le même rapport : combien chaque ville a vendu, et les plus grosses ventes. Le fichier vient des caisses. Une vendeuse a remarqué que « le total de Liège est bizarre ». Personne ne vous dira quoi taper : les trois leçons précédentes suffisent.',
    },
    {
      type: 'text',
      content:
        '**La méthode, dans l\'ordre.**\n• **Regarder** : combien de lignes par ville ? C\'est là que les fautes se voient.\n• **Nettoyer** : corriger dans une copie, jamais dans le fichier reçu.\n• **Calculer** : seulement sur les lignes qui comptent.\n• **Refaire** : la semaine suivante, le même travail doit prendre une minute.',
    },
    {
      type: 'warning',
      content:
        'Le fichier reçu est votre seule preuve de ce qu\'on vous a envoyé. Si quelqu\'un conteste le rapport, vous devez pouvoir le comparer à l\'original. Ne modifiez donc ni `ventes-s10.csv` ni `ventes-s11.csv`.',
    },
    {
      type: 'info',
      content:
        'Les commandes s\'enchaînent avec `|` : un remplacement, puis un filtre, puis un calcul. Ajoutez une étape à la fois, et regardez le résultat avant de passer à la suivante. Dans `awk`, deux conditions se relient avec `&&`.',
      contentByEnv: {
        windows:
          'Les commandes s\'enchaînent avec `|` : un filtre, puis des paquets, puis un calcul. Ajoutez une étape à la fois, et regardez le résultat avant de passer à la suivante.\n\nPour passer d\'un texte corrigé à un tableau sans créer de fichier, `ConvertFrom-Csv -Delimiter \';\'` fait le même travail qu\'`Import-Csv`, mais sur ce qui sort du `|`.',
      },
    },
    {
      type: 'tip',
      content:
        'Un nettoyage se note. Dans un vrai rapport, écrivez une phrase : « Liege corrigé en Liège, deux ventes annulées exclues ». Le lecteur doit savoir ce que vous avez changé.',
    },
  ],
  exercise: {
    mission: true,
    instruction: 'Trouvez ce qui cloche dans `ventes-s10.csv`, corrigez une copie, écrivez le rapport, puis refaites-le pour la semaine 11.',
    hint: 'Regardez d\'abord les colonnes : date, vendeur, ville (`ville`), montant (`montant`), statut (`statut`).',
    steps: [
      {
        instruction: 'Affichez chaque ville de `ventes-s10.csv` avec son nombre de lignes. Une faute doit vous sauter aux yeux.',
        hint: 'La troisième colonne, regroupée et comptée. Vous connaissez au moins deux façons de le faire.',
        hintByEnv: { windows: 'Un paquet par ville. La théorie de la leçon précédente compte des trajets de la même façon.' },
        check: (ctx) => pairs(onScreen(ctx).map((l) => l.replace(/\{.*$/, '')), COUNTS) || (isClean(ctx) && !lost(ctx)),
        warn: lost,
      },
      {
        instruction: 'Une caisse écrit « Liege » sans accent. Créez `propre.csv` : le même contenu, avec « Liège » partout.',
        hint: 'Un remplacement, enregistré dans un autre fichier. L\'original ne bouge pas.',
        check: (ctx) => isClean(ctx) && !lost(ctx),
        warn: (ctx) => lost(ctx) ?? (linesOf(ctx.state, 'propre.csv').length ? '`propre.csv` n\'est pas encore juste : toutes les lignes du fichier, titre compris, avec « Liège » partout et rien d\'autre de changé.' : undefined),
      },
      {
        instruction: 'Écrivez `rapport.txt` : une ligne par ville, avec son nom et son total. Les ventes annulées ne comptent pas.',
        hint: 'Un total par ville, mais seulement pour les lignes dont le statut est `payee`. Partez de `propre.csv`.',
        check: (ctx) => pairs(linesOf(ctx.state, 'rapport.txt'), REPORT_10),
        warn: (ctx) => lost(ctx) ?? reportTrouble(ctx, 'rapport.txt', { 'Liège': 315, Namur: 445, Mons: 310 }, REPORT_10),
      },
      {
        instruction: 'Affichez les trois plus grosses ventes payées de la semaine 10, de la plus grosse à la plus petite.',
        hint: 'Garder les ventes payées, trier sur le montant, prendre les trois premières. Un tri de nombres, pas de mots.',
        check: (ctx) => same(amounts(ctx), TOP),
        warn: (ctx) => {
          if (lost(ctx)) return lost(ctx);
          const seen = amounts(ctx);
          if (same(seen, ['310', '200', '150'])) return 'La vente de 200 euros a été annulée : écartez-la avant de trier.';
          if (same([...seen].reverse(), TOP)) return 'Les bonnes ventes, à l\'envers : la plus grosse d\'abord.';
          if (seen.length === 3 && seen[0] === '95') return 'Le tri a comparé des mots : 95 passe devant 310. Demandez un tri de nombres.';
          return seen.length > 3 && seen.slice(0, 3).join() === TOP.join() ? 'Le bon ordre : ne gardez que les trois premières.' : undefined;
        },
      },
      {
        instruction: 'Lundi suivant. Même rapport pour `ventes-s11.csv`, dans `rapport-s11.txt`. La caisse n\'a pas été réparée.',
        hint: 'Rien de nouveau : corriger, garder les ventes payées, additionner par ville. Reprenez vos commandes avec la flèche du haut.',
        check: (ctx) => pairs(linesOf(ctx.state, 'rapport-s11.txt'), REPORT_11),
        warn: (ctx) => lost(ctx) ?? (pairs(linesOf(ctx.state, 'rapport.txt'), REPORT_11) ? 'Ce rapport est allé dans `rapport.txt`, à la place de celui de la semaine 10. Écrivez-le dans `rapport-s11.txt`, puis refaites le premier.' : undefined) ?? reportTrouble(ctx, 'rapport-s11.txt', { 'Liège': 250, Namur: 130, Mons: 580 }, REPORT_11),
      },
    ],
    setup: weeks,
    successMessage: 'Mission accomplie ! Une faute de saisie trouvée, des ventes annulées écartées, deux rapports justes et un original intact. Mettez ces lignes dans un script, et le rapport du lundi s\'écrira pendant le café.',
  },
};
