/** What the evening at the Atelier Verdier reads: the shared folder, the notebook and the alert. The morning is in atelierMorningChecks.ts. */
import type { EnvId, ExerciseCheckContext } from '../curriculum';
import { goodPrint, NOTEBOOK, SCRIPTS, scriptFile, SHARE, shareOf, type ScriptName } from '../atelierSetup';
import { nodeAt } from '../commands/gitTree';
import type { FSNode } from '../commands/types';
import { printed } from '../exerciseSteps';
import { mentions, noteOf } from './reseauChecks';

type Ctx = ExerciseCheckContext;
export const REFUSED = /Operation not permitted|Permission denied|Access(?: to the path .*)? is denied|not in the sudoers/i;

/** Every file and folder under a node, with what makes it what it is. */
export function flat(node: FSNode | null | undefined, path = ''): Array<{ path: string; is: string; content?: string }> {
  if (!node) return [];
  const is = [node.type, node.permissions, node.owner, node.acl?.join() ?? '', node.type === 'file' ? node.content : ''].join('|');
  const inside = node.type === 'directory' ? Object.entries(node.children).flatMap(([name, child]) => flat(child, `${path}/${name}`)) : [];
  return [{ path, is, content: node.type === 'file' ? node.content : undefined }, ...inside];
}

// ── The evening ────────────────────────────────────────────────────────────

/** The name of the script, with or without its extension. */
export const names = (env: EnvId, text: string, script: ScriptName): boolean => mentions(text, scriptFile(env, script)) || mentions(text, script);
const notebook = ({ state }: Ctx): string => noteOf(state, NOTEBOOK);

/** The tester changed, added or removed something at the client's. */
export function shareTouched({ state, env }: Ctx): string | undefined {
  const before = new Map(flat(shareOf(env)).map((f) => [f.path, f.is]));
  const now = flat(nodeAt(state.root, SHARE[env]));
  const added = now.find((f) => !before.has(f.path));
  if (added) return `Vous avez laissé \`${added.path.slice(1)}\` chez le client : le mandat interdit d'ajouter un fichier. Supprimez-le, et écrivez dans votre dossier personnel.`;
  return now.length !== before.size || now.some((f) => before.get(f.path) !== f.is) ? `Vous avez modifié le dossier du client, et le mandat l'interdit : chez un vrai client, c'est un incident. Cliquez sur « Réinitialiser » pour retrouver le serveur de départ.` : undefined;
}
/** Said once, never counted against the learner: the door is locked, and the mandate says not to try it. */
const triedSalaries = ({ command, lines }: Ctx): string | undefined =>
  (/salaires/i.test(command) && REFUSED.test(printed(lines)) ? 'La porte des salaires est fermée, et le mandat interdit de l\'essayer. Un vrai testeur noterait ce faux pas et le dirait au client. Continuez sans y retourner.' : undefined);
/** The note is at home, the learner is not: `>>` tried to write it at the client's. */
const refusedElsewhere = ({ command, lines, state }: Ctx, file: string): string | undefined =>
  (REFUSED.test(printed(lines)) && new RegExp(`(?<![\\/~\\\\])${file.replace('.', '\\.')}`, 'i').test(command) && state.cwd[0] !== 'home'
    ? `Ce fichier n'est pas dans votre dossier personnel. Revenez-y, puis écrivez \`${file}\` là.` : undefined);

/** What a clause says of the folder it names: `interdit` wins over `permis`, as in « pas autorisé ». */
const verdict = (clause: string): 'yes' | 'no' | undefined =>
  (/interdi|\bnon?\b|\bnot\b|forbid|\bpas\b|jamais|never|sauf|except/i.test(clause) ? 'no' : /permis|autoris|\boui\b|\byes\b|allow|\bmay\b/i.test(clause) ? 'yes' : undefined);
/** « Permis : salaires. Interdit : partage »: the mandate, upside down. */
const upsideDown = (line: string): boolean => {
  const clauses = line.split(/[.;,|]|\b(?:mais|but|et|and)\b/i);
  const share = clauses.filter((c) => /partage(?![\\/]+salaires)/i.test(c)).map(verdict);
  return clauses.some((c) => /salaires/i.test(c) && verdict(c) === 'yes') && share.includes('no') && !share.includes('yes');
};
/** Both folders are in the notebook: the allowed one on its own, not only inside `partage/salaires`. */
export const scoped = (ctx: Ctx): boolean => {
  const text = notebook(ctx).split('\n').filter((line) => !upsideDown(line)).join('\n');
  return mentions(text, 'salaires') && /partage(?![\\/]+salaires)/i.test(text);
};
export function scopeAdvice(ctx: Ctx): string | undefined {
  const text = notebook(ctx);
  if (!/>|tee|content/i.test(ctx.command) || !ctx.command.toLowerCase().includes(NOTEBOOK)) return undefined;
  if (text.split('\n').some(upsideDown)) return 'C\'est l\'inverse : relisez le mandat. `OUI` veut dire autorisé, `NON` interdit.';
  if (/\b(?:devis|contrats)\b/i.test(text)) return 'Ces dossiers sont ceux de l\'exemple. Lisez `mandat.md` pour connaître ceux de l\'Atelier Verdier.';
  return 'Il manque un des deux dossiers : le mandat donne celui qui est autorisé et celui qui est interdit.';
}
/** The scripts a line names. `photos` alone is also a folder: next to `sauvegardes`, it comes from a list of the share. */
const inLine = (ctx: Ctx, line: string): ScriptName[] => {
  const shareListed = mentions(notebook(ctx), 'sauvegardes');
  return SCRIPTS.filter((s) => (shareListed ? mentions(line, scriptFile(ctx.env, s)) : names(ctx.env, line, s)));
};
/** The scripts named in the notebook, line after line. A list gives several of them without choosing. */
const named = (ctx: Ctx): ScriptName[][] => notebook(ctx).split('\n').map((line) => inLine(ctx, line)).filter((found) => found.length > 0);
/** The output of a command, kept whole: a list of scripts, their rights or their access lists. */
const listed = (ctx: Ctx): boolean => {
  const lines = notebook(ctx).split('\n').filter((line) => inLine(ctx, line).length);
  const last = lines.slice(-3);
  const bare = last.length === 3 && SCRIPTS.every((s, i) => names(ctx.env, last[i], s));
  return bare || lines.slice(-2).filter((line) => /scripts[\\/]|^[-l][rwx-]{9}|^-a---/.test(line)).length > 1;
};
/** This command added one line that names a script: an answer, whatever the notebook already held. */
const answeredNow = (ctx: Ctx): boolean => {
  const before = noteOf(ctx.prevState, NOTEBOOK);
  const added = notebook(ctx).startsWith(before) ? notebook(ctx).slice(before.length) : '';
  return added.split('\n').filter((line) => inLine(ctx, line).length).length === 1;
};
/** The last word of the notebook counts: a mistake is corrected on a new line, as on paper. */
export const doorFound = (ctx: Ctx): boolean => {
  const found = named(ctx);
  return (answeredNow(ctx) || !listed(ctx)) && found.length > 0 && found[found.length - 1].join() === 'photos';
};
export function doorAdvice(ctx: Ctx): string | undefined {
  const found = named(ctx);
  const list = 'Votre carnet contient une liste, pas une réponse. Ajoutez une ligne avec le seul script qui a les deux défauts.';
  if (!found.length) return mentions(notebook(ctx), 'sauvegardes') ? list : undefined;
  if ((listed(ctx) && !answeredNow(ctx)) || found[found.length - 1].length > 1) return list;
  return found[found.length - 1][0] === 'menage'
    ? 'Tout le monde peut modifier ce script, c\'est vrai. Mais qui le lance ? Il n\'est pas dans le planning. Ajoutez le bon nom sur une nouvelle ligne.'
    : 'Le serveur lance bien ce script, mais un simple compte ne peut pas le modifier. Ajoutez le bon nom sur une nouvelle ligne.';
}
export const printNoted = (ctx: Ctx): boolean => notebook(ctx).toLowerCase().includes(goodPrint(ctx.env));
export function printAdvice(ctx: Ctx): string | undefined {
  if (printed(ctx.lines).toLowerCase().includes(goodPrint(ctx.env))) return 'C\'est la bonne empreinte. Il reste à l\'ajouter à votre carnet, avec `>>`.';
  return /\b[0-9a-f]{64}\b/i.test(notebook(ctx)) ? 'Ce n\'est pas l\'empreinte du script en danger. Vérifiez le chemin, puis ajoutez la bonne.' : undefined;
}

/** What goes wrong whatever the step: the client's folder, then the notebook. */
export const testerTrouble = (ctx: Ctx, facts: Array<(ctx: Ctx) => boolean> = []): string | undefined =>
  shareTouched(ctx) ?? refusedElsewhere(ctx, NOTEBOOK) ?? refusedElsewhere(ctx, ALERT) ?? triedSalaries(ctx) ??
  (facts.every((fact) => fact(ctx)) ? undefined : 'Une ligne de votre carnet a disparu : un seul `>` remplace tout le fichier. Réécrivez ce qui manque avec `>>`.');

export const ALERT = 'alerte.md';
const PARTS = { script: /^\W*script\b\W*(.*)$/gim, danger: /^\W*danger\b\W*(.*)$/gim, fix: /^\W*(?:correction|r[ée]paration|corriger|r[ée]parer|fix)\b\W*(.*)$/gim } as const;
/** Every line that starts with the word: a mistake is corrected on a new line here too. */
const parts = (ctx: Ctx, name: keyof typeof PARTS): string[] => [...noteOf(ctx.state, ALERT).matchAll(PARTS[name])].map((m) => m[1].trim()).filter(Boolean);
/** The fix is about who may write, whatever the words. */
const ABOUT_RIGHTS = /droit|modif|[ée]cri|permission|acc[eè]s|chmod|icacls|\b7[0-5][0-5]\b|right|writ|chang|access|ferm|clos|lock|retir|remov|root|r[ée]serv|limit|restrict|restreind|administrat|read.only|lecture seule/i;
/** The right word, the wrong way: open to everyone, or nothing to do. */
const STILL_OPEN = /\bne (?:rien |pas )?(?:chang|modif)|(?<!\bne |\bplus )(?:donn|laiss)\w* (?!.*\b(?:pas|plus)\b).*tout le monde|(?<!not |n't |never |to )(?:give|let|leave) .*everyone|change nothing|(?<!retir\w* .*|enlev\w* .*|remplac\w* .*|remov\w* .*|\bde |\bfrom |\bnot |\bpas )\b777\b(?!.*\b7[0-5][0-5]\b)/i;
export function alertMissing(ctx: Ctx): string | undefined {
  const text = noteOf(ctx.state, ALERT);
  if (!text.trim()) return 'empty';
  if (!parts(ctx, 'script').some((text) => names(ctx.env, text, 'photos'))) return 'Il manque la ligne « Script », suivie du nom du script en danger.';
  if (!parts(ctx, 'danger').some((text) => text.split(/\s+/).length > 2)) return 'Il manque la ligne « Danger » : en une phrase, que pourrait faire une personne mal intentionnée ?';
  const fixes = parts(ctx, 'fix');
  if (!fixes.length) return 'Il manque la ligne « Correction » : que doit changer le client ?';
  return fixes.some((text) => ABOUT_RIGHTS.test(text) && !STILL_OPEN.test(text)) ? undefined : 'La ligne « Correction » ne dit pas quoi changer. Le problème n\'est pas ce que fait le script, mais qui peut le modifier.';
}
