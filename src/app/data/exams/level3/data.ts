/**
 * Épreuve du niveau 3, parcours Data : « Le rapport qui se refait seul ». The
 * draw changes the shape of the case too: order of the columns, what the
 * report groups by, which sales count, largest or smallest. The script is
 * tried on an export the learner has never seen.
 */
import { defineExam } from '../exam';
import { Site, drawFrom, mkDir, mkFile, quoted, rowsOf, sameList, sameSet, untitled, withSite, type Draw } from '../kit';
import { scriptFile, scriptsAllowed, tryScript } from '../trial';
import type { TerminalEnv, TerminalState } from '../../commands/types';
import { DATA_LEVEL3_HELP } from './dataHelp';

const GROUPS = {
  ville: { names: ['Arlon', 'Dinant', 'Gand', 'Mons', 'Namur', 'Tournai'], typo: ['Namru', 'Namur'], fr: 'ville', en: 'city' },
  vendeur: { names: ['Adam', 'Claes', 'Dubois', 'Henry', 'Lambert', 'Peeters'], typo: ['Lamebrt', 'Lambert'], fr: 'vendeur', en: 'seller' },
  produit: { names: ['agenda', 'cahier', 'classeur', 'lampe', 'stylo', 'trousse'], typo: ['clasueur', 'classeur'], fr: 'produit', en: 'product' },
} as const;
type Group = keyof typeof GROUPS;
const STATUSES = ['payee', 'attente', 'annulee'] as const;

interface Export {
  lines: string[];
  clean: string[];
  /** Total of the sales that count, for each value of the group. */
  totals: Record<string, number>;
}
interface Scenario {
  site: string;
  group: Group;
  kept: string;
  order: 'largest' | 'smallest';
  figure: 'total' | 'average';
  file: string;
  first: Export;
  /** Lines without an amount. */
  holes: string[];
  wanted: number;
  top: string[];
  /** Next week's export: never shown, only the script meets it. */
  unseen: Export;
}

const sum = (list: readonly number[]) => list.reduce((a, b) => a + b, 0);

interface Sale { fields: Record<string, string>; amount: number }

function sales(d: Draw, group: Group, kept: string, month: string): Sale[] {
  const { names, typo } = GROUPS[group];
  const values = [...d.some(names.filter((n) => n !== typo[1]), 3), typo[1]];
  const count = d.int(20, 26);
  const amounts = d.some(Array.from({ length: 90 }, (_, i) => (i + 2) * 5), count);
  const others = STATUSES.filter((s) => s !== kept);
  const rows = amounts.map((amount, i): Sale => {
    // Every value has a sale that counts; the misspelled one counts too, twice.
    const value = i < values.length ? values[i] : i < values.length + 2 ? typo[0] : d.pick(values);
    const status = i < values.length + 4 || d.int(1, 3) > 1 ? kept : d.pick(others);
    const fields = { date: `2026-${month}-${String(d.int(1, 28)).padStart(2, '0')}`, ville: d.pick(GROUPS.ville.names), vendeur: d.pick(GROUPS.vendeur.names), produit: d.pick(GROUPS.produit.names), montant: String(amount), statut: status };
    return { amount, fields: { ...fields, [group]: value } };
  });
  return d.shuffle(rows);
}

function exportOf(rows: Sale[], columns: readonly string[], group: Group, kept: string): Export {
  const [wrong, right] = GROUPS[group].typo;
  const lines = [columns.join(';'), ...rows.map((r) => columns.map((c) => r.fields[c]).join(';'))];
  const totals: Record<string, number> = {};
  for (const { fields, amount } of rows) {
    if (fields.statut !== kept) continue;
    const name = fields[group] === wrong ? right : fields[group];
    totals[name] = (totals[name] ?? 0) + amount;
  }
  return { lines, clean: lines.map((l) => l.replace(wrong, right)), totals };
}

function draw(seed: string): Scenario {
  const d = drawFrom(seed);
  const group = d.pick(['ville', 'vendeur', 'produit'] as const);
  const kept = d.pick(['payee', 'attente'] as const);
  const columns = d.shuffle(['date', 'ville', 'vendeur', 'produit', 'montant', 'statut']);
  const rows = sales(d, group, kept, '03');
  // The average falls on a whole number, so no rounding is argued about.
  const counted = rows.filter((r) => r.fields.statut === kept);
  const last = counted.reduce((a, b) => (a.amount > b.amount ? a : b));
  last.amount += (counted.length - (sum(counted.map((r) => r.amount)) % counted.length)) % counted.length;
  last.fields.montant = String(last.amount);
  // Holes sit on sales that do not count: no figure depends on how they are read.
  const holes = d.some(rows.filter((r) => r.fields.statut !== kept), 2);
  while (holes.length < 2) {
    const extra: Sale = { amount: 0, fields: { ...rows[holes.length].fields, date: `2026-03-${29 + holes.length}`, statut: 'annulee' } };
    rows.push(extra);
    holes.push(extra);
  }
  for (const h of holes) { h.amount = 0; h.fields.montant = ''; }
  const order = d.pick(['largest', 'smallest'] as const);
  const figure = d.pick(['total', 'average'] as const);
  const row = (r: Sale) => columns.map((c) => r.fields[c]).join(';').replace(GROUPS[group].typo[0], GROUPS[group].typo[1]);
  const sorted = [...counted].sort((a, b) => (order === 'largest' ? b.amount - a.amount : a.amount - b.amount));
  const total = sum(counted.map((r) => r.amount));
  const code = d.code();
  return {
    site: `rapport-${code}`,
    group, kept, order, figure,
    file: 'ventes-mars.csv',
    first: exportOf(rows, columns, group, kept),
    holes: rows.filter((r) => holes.includes(r)).map(row),
    wanted: figure === 'total' ? total : total / counted.length,
    top: sorted.slice(0, 3).map(row),
    unseen: exportOf(sales(d, group, kept, '04'), columns, group, kept),
  };
}

const at = (state: TerminalState, s: Scenario) => new Site(state, s.site);
const intact = (state: TerminalState, s: Scenario) => at(state, s).holds(s.file, s.first.lines.join('\n'));

/** One line for each name, with its own total and no other number; `Namur;1250`, `Namur : 1250` or a PowerShell table. */
function reports(lines: readonly string[], { totals }: Export): boolean {
  const rows = untitled(lines).filter((l) => /\d/.test(l));
  const found = rows.map((row) => {
    const words = row.replace(/"/g, '').replace(/(\d)[.,]00?(?!\d)/g, '$1').split(/[^\p{L}\p{N}]+/u).filter(Boolean);
    const [names, numbers] = [words.filter((w) => w in totals), words.filter((w) => /^\d+$/.test(w))];
    return names.length === 1 && numbers.length === 1 ? `${names[0]} ${numbers[0]}` : row;
  });
  return sameSet(found, Object.entries(totals).map(([n, t]) => `${n} ${t}`));
}
const wrongOf = (s: Scenario) => GROUPS[s.group].typo[0];
const rightOf = (s: Scenario) => GROUPS[s.group].typo[1];
const sameRows = (lines: string[], s: Scenario, rows: string[]) => quoted(rowsOf(lines, s.first.lines[0]), rows).map((l) => l.replace(wrongOf(s), rightOf(s)));
const run = (st: TerminalState, env: TerminalEnv, s: Scenario, argument: string, added: Record<string, string>) => tryScript(st, env, s.site, 'rapport', argument, added);

export const dataLevel3 = defineExam<Scenario>({
  id: 'data-n3',
  pathSlug: 'data',
  level: 'autonome',
  envs: ['linux', 'macos', 'windows'],
  title: { fr: 'Data : le rapport qui se refait seul', en: 'Data: the report that redoes itself' },
  intro: {
    fr: 'Les ventes de mars sont mal remplies et la direction attend son rapport. Elle voudra le même en avril. Le fichier, la question posée et ses pièges ont été tirés au hasard pour toi.',
    en: 'The March sales are badly filled in and management wants its report. It will want the same one in April. The file, the question and its traps were drawn at random for you.',
  },
  draw,
  start: (base, s, env) => scriptsAllowed(withSite(base, env, s.site, { [s.file]: mkFile(s.first.lines.join('\n')), rendu: mkDir({}) }), env),
  tasks: [
    {
      id: 'trous',
      competency: 'transformer-des-champs',
      text: {
        fr: (s) => `Dans ${s.file}, deux ventes n’ont pas de montant. Mets ces deux lignes dans rendu/a-verifier.csv, sans les modifier. ${s.file} ne doit jamais changer.`,
        en: (s) => `In ${s.file}, two sales have no amount (montant). Put these two lines into rendu/a-verifier.csv, unchanged. ${s.file} must never change.`,
      },
      check: (st, s) => intact(st, s) && sameSet(sameRows(at(st, s).lines('rendu/a-verifier.csv'), s, s.holes), s.holes),
    },
    {
      id: 'propre',
      competency: 'transformer-des-champs',
      text: {
        fr: (s) => `« ${wrongOf(s)} » est une faute de frappe pour « ${rightOf(s)} ». Crée propre.csv : le même contenu que ${s.file}, avec la faute corrigée partout.`,
        en: (s) => `“${wrongOf(s)}” is a typing mistake for “${rightOf(s)}”. Create propre.csv: the same content as ${s.file}, with the mistake corrected everywhere.`,
      },
      check: (st, s) => intact(st, s) && sameList(at(st, s).lines('propre.csv').map((l) => (l.includes(';') ? l : l.replace(/,/g, ';'))), s.first.clean),
    },
    {
      id: 'chiffre',
      competency: 'transformer-des-champs',
      text: {
        fr: (s) => `${s.figure === 'total' ? 'Quel est le total' : 'Quelle est la moyenne'} des montants, pour les seules ventes au statut ${s.kept} ? Écris ce nombre, seul, dans rendu/chiffre.txt.`,
        en: (s) => `What is the ${s.figure} of the amounts, only for the sales whose status (statut) is ${s.kept}? Write that number, alone, into rendu/chiffre.txt.`,
      },
      check: (st, s) => at(st, s).column('rendu/chiffre.txt').map((l) => l.trim().replace(/[.,]00?$/, '')).filter(Boolean).join('|') === String(s.wanted),
    },
    {
      id: 'extremes',
      competency: 'mission-rapport-du-lundi',
      text: {
        fr: (s) => `Mets dans rendu/trois.csv les 3 ${s.order === 'largest' ? 'plus grosses' : 'plus petites'} ventes au statut ${s.kept}, lignes entières, de la ${s.order === 'largest' ? 'plus grosse à la plus petite' : 'plus petite à la plus grosse'}.`,
        en: (s) => `Put into rendu/trois.csv the 3 ${s.order} sales whose status is ${s.kept}, whole lines, from the ${s.order === 'largest' ? 'largest to the smallest' : 'smallest to the largest'}.`,
      },
      check: (st, s) => sameList(sameRows(at(st, s).lines('rendu/trois.csv'), s, s.top), s.top),
    },
    {
      id: 'rapport',
      competency: 'mission-rapport-du-lundi',
      text: {
        fr: (s) => `Écris rendu/rapport.txt : une ligne par ${GROUPS[s.group].fr}, avec son nom et le total de ses ventes au statut ${s.kept}. La faute de frappe ne doit pas couper un total en deux.`,
        en: (s) => `Write rendu/rapport.txt: one line per ${GROUPS[s.group].en} (${s.group}), with its name and the total of its sales whose status is ${s.kept}. The typing mistake must not split a total in two.`,
      },
      check: (st, s) => reports(at(st, s).lines('rendu/rapport.txt'), s.first),
    },
    {
      id: 'script',
      competency: 'rejouer-une-analyse',
      text: {
        fr: (s, env) => `Écris ${scriptFile('rapport', env)}, à côté de ${s.file}. Il reçoit le nom d’un fichier de ventes et affiche le même rapport pour ce fichier : une ligne par ${GROUPS[s.group].fr}. Il sera essayé sur les ventes d’avril, que tu ne vois pas : mêmes colonnes, même faute de frappe possible, mais pas forcément les mêmes noms.`,
        en: (s, env) => `Write ${scriptFile('rapport', env)}, next to ${s.file}. It receives the name of a sales file and prints the same report for that file: one line per ${GROUPS[s.group].en}. It will be tried on the April sales, which you cannot see: same columns, same possible typing mistake, but not always the same names.`,
      },
      check: (st, s, env) => {
        const result = run(st, env, s, 'ventes-avril.csv', { 'ventes-avril.csv': s.unseen.lines.join('\n') });
        return result !== null && reports(result.lines, s.unseen);
      },
    },
    {
      id: 'garde',
      competency: 'rejouer-une-analyse',
      text: {
        fr: (_, env) => `${scriptFile('rapport', env)} doit refuser un fichier qui n’existe pas : il affiche un message à lui et s’arrête avec un code de retour différent de zéro. Avec un vrai fichier, il rend le code zéro.`,
        en: (_, env) => `${scriptFile('rapport', env)} must refuse a file that does not exist: it prints a message of its own and stops with an exit code other than zero. With a real file, it returns the code zero.`,
      },
      check: (st, s, env) => {
        const [refused, served] = [run(st, env, s, 'absent.csv', {}), run(st, env, s, 'ventes-avril.csv', { 'ventes-avril.csv': s.unseen.lines.join('\n') })];
        return refused !== null && refused.code !== 0 && served?.code === 0 && [...refused.lines, ...refused.raised].some((l) => !served.lines.includes(l));
      },
    },
  ],
  help: DATA_LEVEL3_HELP,
});
