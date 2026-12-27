/** What the two missions of the Atelier Verdier read: the shared folder, the notebook, the log and the notes. */
import type { EnvId, ExerciseCheckContext } from '../curriculum';
import { alteredText, goodPrint, LOG, NOTEBOOK, nightLog, SCRIPTS, scriptFile, scriptText, SHARE, shareOf, VISITOR, type ScriptName } from '../atelierSetup';
import { nodeAt } from '../commands/gitTree';
import { aclEntries } from '../commands/icacls';
import type { FSNode, TerminalState } from '../commands/types';
import { homeFileContent, printed, systemFile } from '../exerciseSteps';
import { fingerprint } from '../offensiveSetup';
import { mentions, noteOf } from './reseauChecks';

type Ctx = ExerciseCheckContext;
const REFUSED = /Operation not permitted|Permission denied|Access(?: to the path .*)? is denied/i;

/** Every file and folder under a node, with what makes it what it is. */
function flat(node: FSNode | null | undefined, path = ''): Array<{ path: string; is: string; content?: string }> {
  if (!node) return [];
  const is = [node.type, node.permissions, node.owner, node.acl?.join() ?? '', node.type === 'file' ? node.content : ''].join('|');
  const inside = node.type === 'directory' ? Object.entries(node.children).flatMap(([name, child]) => flat(child, `${path}/${name}`)) : [];
  return [{ path, is, content: node.type === 'file' ? node.content : undefined }, ...inside];
}

// ── The evening ────────────────────────────────────────────────────────────

const names = (env: EnvId, text: string, script: ScriptName): boolean => mentions(text, scriptFile(env, script)) || mentions(text, script);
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
  (REFUSED.test(printed(lines)) && command.toLowerCase().includes(file) && state.cwd[0] !== 'home'
    ? `Ce fichier n'est pas dans votre dossier personnel. Revenez-y, puis écrivez \`${file}\` là.` : undefined);

/** « Permis : salaires. Interdit : partage »: the mandate, upside down. */
const UPSIDE_DOWN = /(?:autoris|permis|oui|allow|may\b)[^.;\n]*salaires[^\n]*(?:interdi|non\b|forbid|not\b)[^.;\n]*partage/i;
/** Both folders are in the notebook: the allowed one on its own, not only inside `partage/salaires`. */
export const scoped = (ctx: Ctx): boolean => {
  const text = notebook(ctx).split('\n').filter((line) => !UPSIDE_DOWN.test(line)).join('\n');
  return mentions(text, 'salaires') && /partage(?![\\/]+salaires)/i.test(text);
};
export function scopeAdvice(ctx: Ctx): string | undefined {
  const text = notebook(ctx);
  if (!/>|tee|content/i.test(ctx.command) || !ctx.command.toLowerCase().includes(NOTEBOOK)) return undefined;
  if (UPSIDE_DOWN.test(text)) return 'C\'est l\'inverse : relisez le mandat. `OUI` veut dire autorisé, `NON` interdit.';
  if (/\b(?:devis|contrats)\b/i.test(text)) return 'Ces dossiers sont ceux de l\'exemple. Lisez `mandat.md` pour connaître ceux de l\'Atelier Verdier.';
  return 'Il manque un des deux dossiers : le mandat donne celui qui est autorisé et celui qui est interdit.';
}
/** The scripts named in the notebook, line after line. A list gives several of them without choosing. */
const named = (ctx: Ctx): ScriptName[][] =>
  notebook(ctx).split('\n').map((line) => SCRIPTS.filter((s) => names(ctx.env, line, s))).filter((found) => found.length > 0);
/** The output of a command, kept whole: a list of scripts, their rights or their access lists. */
const listed = (ctx: Ctx): boolean => {
  const lines = notebook(ctx).split('\n').filter((line) => SCRIPTS.some((s) => names(ctx.env, line, s)));
  const last = lines.slice(-3);
  const bare = last.length === 3 && SCRIPTS.every((s, i) => names(ctx.env, last[i], s));
  return bare || lines.slice(-2).filter((line) => /scripts[\\/]|^[-l][rwx-]{9}|^-a---/.test(line)).length > 1;
};
/** This command added one line that names a script: an answer, whatever the notebook already held. */
const answeredNow = (ctx: Ctx): boolean => {
  const before = noteOf(ctx.prevState, NOTEBOOK);
  const added = notebook(ctx).startsWith(before) ? notebook(ctx).slice(before.length) : '';
  return added.split('\n').filter((line) => SCRIPTS.some((s) => names(ctx.env, line, s))).length === 1;
};
/** The last word of the notebook counts: a mistake is corrected on a new line, as on paper. */
export const doorFound = (ctx: Ctx): boolean => {
  const found = named(ctx);
  return (answeredNow(ctx) || !listed(ctx)) && found.length > 0 && found[found.length - 1].join() === 'photos';
};
export function doorAdvice(ctx: Ctx): string | undefined {
  const found = named(ctx);
  if (!found.length) return undefined;
  if ((listed(ctx) && !answeredNow(ctx)) || found[found.length - 1].length > 1) return 'Votre carnet contient une liste, pas une réponse. Ajoutez une ligne avec le seul script qui a les deux défauts.';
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
const STILL_OPEN = /\b777\b|\bne (?:rien |pas )?(?:chang|modif)|(?:donn|laiss)\w* .*tout le monde|(?:give|let|leave) .*everyone|change nothing/i;
export function alertMissing(ctx: Ctx): string | undefined {
  const text = noteOf(ctx.state, ALERT);
  if (!text.trim()) return 'empty';
  if (!parts(ctx, 'script').some((text) => names(ctx.env, text, 'photos'))) return 'Il manque la ligne « Script », suivie du nom du script en danger.';
  if (!parts(ctx, 'danger').some((text) => text.split(/\s+/).length > 2)) return 'Il manque la ligne « Danger » : en une phrase, que pourrait faire une personne mal intentionnée ?';
  const fixes = parts(ctx, 'fix');
  if (!fixes.length) return 'Il manque la ligne « Correction » : que doit changer le client ?';
  return fixes.some((text) => ABOUT_RIGHTS.test(text) && !STILL_OPEN.test(text)) ? undefined : 'La ligne « Correction » ne dit pas quoi changer. Le problème n\'est pas ce que fait le script, mais qui peut le modifier.';
}

// ── The morning after ──────────────────────────────────────────────────────

const inHome = (state: TerminalState, folder: string) => flat(nodeAt(state.root, ['home', 'user', folder]));
const script = ({ state, env }: Ctx): FSNode | undefined => systemFile(state, ...SHARE[env], 'scripts', scriptFile(env, 'photos'));
const scriptNow = (ctx: Ctx): string | undefined => {
  const node = script(ctx);
  return node?.type === 'file' ? node.content : undefined;
};
export const logTouched = ({ state, env }: Ctx): string | undefined =>
  (homeFileContent(state, LOG) === nightLog(env) ? undefined : `Le journal a changé ou disparu : ce n'est plus une preuve. Cliquez sur « Réinitialiser » pour retrouver le serveur de départ.`);

export const ODD = 'a-expliquer.txt';
/** Lines of the log copied into the note, by the account that made them. */
const copiedFrom = (ctx: Ctx, account: string): number =>
  nightLog(ctx.env).split('\n').filter((l) => l.includes(` ${account} `) && noteOf(ctx.state, ODD).includes(l)).length;
const hour = (text: string, time: string): boolean => new RegExp(`(?<!\\d)${time.replace(/^0/, '0?').replace(':', '\\s?[:hH]\\s?')}(?!\\d)`).test(text);
export const sorted = (ctx: Ctx): boolean =>
  !logTouched(ctx) && [VISITOR.read, VISITOR.wrote].every((t) => hour(noteOf(ctx.state, ODD), t)) && copiedFrom(ctx, 'testeur') + copiedFrom(ctx, 'serveur') === 0;
export function sortAdvice(ctx: Ctx): string | undefined {
  const text = noteOf(ctx.state, ODD);
  if (!text.trim()) return undefined;
  if (copiedFrom(ctx, 'testeur')) return 'Il reste des passages du compte `testeur` : le carnet les explique, heure par heure. Recommencez le tri avec un seul `>`.';
  if (copiedFrom(ctx, 'serveur')) return 'Il reste des lignes du compte `serveur` : `planning.txt` les explique, heure par heure. Recommencez le tri avec un seul `>`.';
  if (hour(text, VISITOR.wrote)) return 'Il en manque une. Avant 23:00, le testeur n\'était pas seul : regardez le compte de chaque ligne, pas seulement l\'heure.';
  return hour(text, VISITOR.read) ? 'Il en manque une, plus tard dans la nuit.' : 'Les deux lignes inexpliquées ne sont pas dans ce fichier.';
}

export const EVIDENCE = 'preuves';
const hasCopy = (ctx: Ctx): boolean => inHome(ctx.state, EVIDENCE).some((f) => f.content === alteredText(ctx.env));
const hasPrint = (ctx: Ctx): boolean => inHome(ctx.state, EVIDENCE).some((f) => f.content?.toLowerCase().includes(fingerprint(alteredText(ctx.env))));
export const kept = (ctx: Ctx): boolean => hasCopy(ctx) && hasPrint(ctx);
export const restored = (ctx: Ctx): boolean => scriptNow(ctx) === scriptText(ctx.env, 'photos');
export function keepAdvice(ctx: Ctx): string | undefined {
  if (homeFileContent(ctx.state, EVIDENCE) !== undefined) return '`preuves` est un fichier, pas un dossier. Supprimez-le, puis créez un dossier du même nom.';
  const folder = nodeAt(ctx.state.root, ['home', 'user', EVIDENCE]);
  if (!folder && ctx.command.includes(EVIDENCE) && printed(ctx.lines)) return 'Le dossier `preuves` n\'existe pas encore. Créez-le d\'abord, dans votre dossier personnel.';
  if (hasCopy(ctx)) return 'La copie est à l\'abri. Il manque son empreinte, dans un fichier du dossier `preuves`.';
  if (hasPrint(ctx)) return 'L\'empreinte est notée. Il manque la copie du script lui-même, dans le dossier `preuves`.';
  if (restored(ctx)) return 'Vous avez réparé avant de garder la preuve. Heureusement, la sauvegarde de 06:00 contient encore le script modifié : copiez-la dans `preuves`.';
  return inHome(ctx.state, EVIDENCE).some((f) => f.content !== undefined) ? 'Ce qui est dans `preuves` n\'est pas le script modifié. Copiez celui du dossier `scripts`, tel qu\'il est ce matin.' : undefined;
}

const LOST = 'La preuve a disparu du dossier `preuves`. Le script modifié est encore dans la sauvegarde de 06:00 : recopiez-le, avec son empreinte.';
export function restoreAdvice(ctx: Ctx): string | undefined {
  if (!kept(ctx)) return LOST;
  if (restored(ctx)) return undefined;
  const now = scriptNow(ctx);
  if (now === undefined) return 'Le script n\'est plus dans le dossier `scripts`. Remettez-le depuis la bonne sauvegarde.';
  if (now !== alteredText(ctx.env)) return 'Ce n\'est pas encore le script d\'origine : son empreinte n\'est pas celle du carnet. Recopiez la bonne sauvegarde.';
  return /06h/i.test(ctx.command) && /^(?:sudo\s+)?(?:cp|copy|copy-item|cpi)\b/i.test(ctx.command.trim())
    ? 'Cette sauvegarde date de 06:00, après la visite : elle contient déjà la ligne ajoutée. Comparez les empreintes avec celle du carnet.'
    : undefined;
}

const ROOT: Record<EnvId, string> = { linux: 'root', macos: 'root', windows: 'Administrators' };
const others = (ctx: Ctx): boolean => {
  const mode = script(ctx)?.permissions ?? '';
  return mode[8] === 'w' || (ctx.env !== 'windows' && mode[5] === 'w');
};
const runs = (ctx: Ctx): boolean => {
  const node = script(ctx);
  if (!node || ctx.env !== 'windows') return /^-r.x/.test(node?.permissions ?? '');
  return aclEntries(ctx.state, node, [...SHARE.windows, 'scripts', scriptFile('windows', 'photos')]).some((e) => e.includes('SYSTEM:') && !e.includes('(DENY)'));
};
export const closed = (ctx: Ctx): boolean => restored(ctx) && !others(ctx) && runs(ctx) && script(ctx)?.owner === ROOT[ctx.env];
export function closeAdvice(ctx: Ctx): string | undefined {
  if (!kept(ctx)) return LOST;
  if (!restored(ctx)) return 'Le script a encore changé : son empreinte n\'est plus celle du carnet. Recopiez la sauvegarde de 23:00.';
  if (script(ctx)?.owner !== ROOT[ctx.env]) return ctx.env === 'windows' ? `Le script n'appartient plus aux administrateurs. Cliquez sur « Réinitialiser » pour retrouver le serveur de départ.` : 'Le script n\'appartient plus à `root`. Rendez-le-lui avec `sudo chown root`, suivi de son chemin.';
  if (/\bch(?:mod|own)\b/.test(ctx.command) && REFUSED.test(printed(ctx.lines))) return 'Refusé : le script appartient à `root`. Relancez la commande avec `sudo` devant.';
  if (!runs(ctx) && ctx.env === 'windows') return 'Le serveur ne peut plus lire le script : les photos ne partiraient plus. Rendez-lui l\'héritage avec `/inheritance:e`.';
  if (!runs(ctx)) return '`root` ne peut plus lancer le script : les photos ne partiraient plus. Le mode `755` le garde exécutable.';
  return /\b(?:chmod|icacls)\b/i.test(ctx.command) && others(ctx) ? 'D\'autres comptes peuvent encore modifier ce script. Affichez ses droits pour voir ce qui reste.' : undefined;
}

export const INCIDENT = 'incident.md';
const ACTION = /bloqu|d[ée]sactiv|deactiv|neutralis|supprim|retir|enlev|r[ée]voqu|suspen|revok|\bcoupe[rz]?\b|\bcut\b|\bblock|disabl|delet|remov|\block\b/i;
/** Two verbs that also say something else: « a été changé », « la porte est fermée ». */
const WITH_ITS_OBJECT = /(?:ferm|clos)[^.\n]*(?:compte|account|stagiaire)|(?:compte|account)[^.\n]*(?:[àa] fermer|must be closed)|(?:chang|r[ée]initialis|reset)[^.\n]*(?:mot de passe|password)/i;
export function incidentMissing(ctx: Ctx): string | undefined {
  const text = noteOf(ctx.state, INCIDENT);
  if (!text.trim()) return 'empty';
  if (nightLog(ctx.env).split('\n').some((l) => text.includes(l))) return 'C\'est une copie du journal. Mme Verdier n\'est pas informaticienne : écrivez-lui des phrases.';
  if (!hour(text, VISITOR.wrote)) return hour(text, VISITOR.read) ? 'À cette heure-là, le script a seulement été lu. À quelle heure a-t-il été modifié ?' : 'Il manque l\'heure de la modification : elle est dans le journal.';
  if (!names(ctx.env, text, 'photos')) return 'Il manque le nom du script modifié.';
  if (!mentions(text, VISITOR.account)) return 'Il manque le compte utilisé pendant la nuit : son nom est dans le journal.';
  return ACTION.test(text) || WITH_ITS_OBJECT.test(text) ? undefined : 'Il manque ce qu\'il faut faire de ce compte. Tant qu\'il marche, le visiteur peut revenir.';
}
