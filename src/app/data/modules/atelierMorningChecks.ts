/** What the morning after at the Atelier Verdier reads: the log, the evidence, the script and the message. */
import type { EnvId, ExerciseCheckContext } from '../curriculum';
import { alteredText, LOG, nightLog, scriptFile, scriptText, SHARE, VISITOR } from '../atelierSetup';
import { nodeAt } from '../commands/gitTree';
import { aclEntries } from '../commands/icacls';
import type { FSNode, TerminalState } from '../commands/types';
import { homeFileContent, printed, systemFile } from '../exerciseSteps';
import { fingerprint } from '../offensiveSetup';
import { mentions, noteOf } from './reseauChecks';

import { flat, names, REFUSED } from './atelierChecks';

type Ctx = ExerciseCheckContext;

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
/** Verbs that also say something else: « a été changé », « la porte est fermée ». */
const WITH_ITS_OBJECT = [
  /\b(?:ferme[rz]?|close|closing)\b.{0,25}(?:compte|account|stagiaire)/i,
  /(?:compte|account)(?:(?!porte|door|script|[.\n]).)*(?:ferm|clos)/i,
  /\b(?:fermez-le|ferme-le|le fermer|close it)\b/i,
  /(?:chang|r[ée]initialis|reset)[^.\n]*(?:mot de passe|password)/i,
];
export function incidentMissing(ctx: Ctx): string | undefined {
  const text = noteOf(ctx.state, INCIDENT);
  if (!text.trim()) return 'empty';
  if (nightLog(ctx.env).split('\n').some((l) => text.includes(l))) return 'C\'est une copie du journal. Mme Verdier n\'est pas informaticienne : écrivez-lui des phrases.';
  if (!hour(text, VISITOR.wrote)) return hour(text, VISITOR.read) ? 'À cette heure-là, le script a seulement été lu. À quelle heure a-t-il été modifié ?' : 'Il manque l\'heure de la modification : elle est dans le journal.';
  if (!names(ctx.env, text, 'photos')) return 'Il manque le nom du script modifié.';
  if (!mentions(text, VISITOR.account)) return 'Il manque le compte utilisé pendant la nuit : son nom est dans le journal.';
  return ACTION.test(text) || WITH_ITS_OBJECT.some((r) => r.test(text)) ? undefined : 'Il manque ce qu\'il faut faire de ce compte. Tant qu\'il marche, le visiteur peut revenir.';
}
