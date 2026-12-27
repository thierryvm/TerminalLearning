/** What the step checks of the mission « Mon PC est piraté » read: the note, the startup folder, the quarantine and the USB key. */
import type { ExerciseCheckContext } from '../curriculum';
import { isOffline } from '../commands/activity';
import { unpack } from '../commands/archivePack';
import { nodeAt } from '../commands/gitTree';
import { processRunning } from '../commands/processes';
import type { FSNode } from '../commands/types';
import { homeFileContent } from '../exerciseSteps';
import { INTRUDER, INTRUDER_TEXT, intruderFile, KEY, KNOWN, PAPERS, PHOTOS, STARTUP } from '../piratageSetup';
import { mentions, noteOf, pasted } from './reseauChecks';

export const INCIDENT = 'incident.md';
type Ctx = ExerciseCheckContext;

export const onlineAgain = ({ state }: Ctx): boolean => !isOffline(state);
/** Said when the network comes back and at each action after that, not at every look around. */
export const backOnline = ({ state, prevState }: Ctx): string | undefined =>
  isOffline(prevState) || state.root !== prevState.root || state.processes !== prevState.processes ? 'Le réseau est rallumé : l\'intrus peut revenir. Coupez-le à nouveau, puis reprenez.' : undefined;
export const incident = ({ state }: Ctx): string => noteOf(state, INCIDENT);
/** `14:20`, `14h20`, `14 h 20`, `2:20 PM`; not a port (`0.0.0.0:5900`). */
const TIME = /(?<![\d.:])(?:[01]?\d|2[0-3])\s?[:hH]\s?[0-5]\d(?!\d)/;
/** A name in the note that is not the intruder's. */
export const wrongName = (text: string): 'known' | 'system' | undefined =>
  KNOWN.some((n) => mentions(text, n)) ? 'known' : ['cupsd', 'svchost', 'init', 'bash', 'powershell'].some((n) => mentions(text, n)) ? 'system' : undefined;
/** Windows shows a program with or without `.exe`. */
export const namesIntruder = (text: string): boolean => mentions(text, INTRUDER.name) || mentions(text, `${INTRUDER.name}.exe`);
export const hasTime = (text: string): boolean => TIME.test(text);
export const hasClue = (ctx: Ctx): boolean => {
  const text = incident(ctx);
  return namesIntruder(text) && TIME.test(text) && !wrongName(text) && !pasted(text);
};
export const running = ({ state }: Ctx): boolean => processRunning(state, INTRUDER.name);
/** The command stopped the intruder. */
export const stoppedIntruder = (ctx: Ctx): boolean => processRunning(ctx.prevState, INTRUDER.name) && !running(ctx);
/** `date > incident.md` replaced the line that held the name. */
export const noteOverwritten = (ctx: Ctx): boolean => namesIntruder(noteOf(ctx.prevState, INCIDENT)) && !namesIntruder(incident(ctx)) && hasTime(incident(ctx));
/** The command stopped one of the learner's own programs. */
export const stoppedOwn = ({ state, prevState }: Ctx): boolean => KNOWN.some((n) => processRunning(prevState, n) && !processRunning(state, n));

/** Every file under a node with its name; an archive also gives what it holds. */
function filesUnder(node: FSNode | null | undefined, name = ''): Array<{ name: string; content: string }> {
  if (!node) return [];
  if (node.type === 'directory') return Object.entries(node.children).flatMap(([child, n]) => filesUnder(n, `${name}/${child}`));
  const entries = unpack(node.content)?.entries ?? [];
  return [{ name, content: node.content }, ...entries.flatMap((e) => (e.content === undefined ? [] : [{ name: `${name}/${e.name}`, content: e.content }]))];
}
const under = ({ state }: Ctx, path: string[]) => filesUnder(nodeAt(state.root, path));
const home = (path: string): string[] => ['home', 'user', ...path.split('/')];
const holdsIntruder = (ctx: Ctx, path: string[]): boolean => under(ctx, path).some((f) => f.content === INTRUDER_TEXT(ctx.env));

/** The file that starts the intruder left the startup folder. */
export const startupMoved = (ctx: Ctx): boolean => !holdsIntruder(ctx, home(STARTUP[ctx.env]));
export const intruderAway = (ctx: Ctx): boolean => startupMoved(ctx) && nodeAt(ctx.state.root, home('quarantaine'))?.type === 'directory' && holdsIntruder(ctx, home('quarantaine'));
/** It is nowhere any more: the learner deleted the evidence. */
export const intruderLost = (ctx: Ctx): boolean => !holdsIntruder(ctx, []);
/** Made while standing in the startup folder: the file is still on the way of the next start. */
export const quarantineInStartup = (ctx: Ctx): boolean => holdsIntruder(ctx, home(`${STARTUP[ctx.env]}/quarantaine`));
/** `mv … quarantaine` before the folder exists renames the file. */
export const quarantineIsFile = ({ state, env }: Ctx): boolean =>
  homeFileContent(state, 'quarantaine') !== undefined || homeFileContent(state, ...STARTUP[env].split('/'), 'quarantaine') !== undefined;
/** Full paths, so that it works from any folder. */
export const nameBack = ({ state, env }: Ctx): string => {
  const slash = env === 'windows' ? '\\' : '/';
  const folder = ['~', ...(homeFileContent(state, 'quarantaine') !== undefined ? [] : STARTUP[env].split('/'))].join(slash);
  const quote = folder.includes(' ') ? '"' : '';
  const path = (name: string): string => `${quote}${folder}${slash}${name}${quote}`;
  return `mv ${path('quarantaine')} ${path(intruderFile(env))}`;
};
export const startupFolder = ({ env }: Ctx): string => (env === 'windows' ? STARTUP[env].split('/').join('\\') : `~/${STARTUP[env]}`);
/** The learner's own program still starts with the session. */
export const startupKept = (ctx: Ctx): boolean => under(ctx, home(STARTUP[ctx.env])).some((f) => /photosync/.test(f.name));

const onKey = (ctx: Ctx) => under(ctx, KEY[ctx.env]);
const missing = (ctx: Ctx, wanted: Record<string, string>): number => {
  const copied = onKey(ctx).map((f) => f.content);
  return Object.values(wanted).filter((content) => !copied.includes(content)).length;
};
export const saved = (ctx: Ctx): boolean => missing(ctx, PHOTOS) + missing(ctx, PAPERS) === 0;
/** The note is evidence too: erasing the PC would take it away. */
export const noteOnKey = (ctx: Ctx): boolean => onKey(ctx).some((f) => namesIntruder(f.content) && hasTime(f.content));
/** The installer, the startup file or the quarantine came along. The note about it may. */
const infected = (ctx: Ctx) => onKey(ctx).filter((f) => new RegExp(INTRUDER.name, 'i').test(f.name) || f.content === INTRUDER_TEXT(ctx.env) || f.content.includes(`installateur de ${INTRUDER.name}`));
export const infectedKey = (ctx: Ctx): boolean => infected(ctx).length > 0;
/** What to delete from the key, by the name shown at its top. */
export const infectedFolders = (ctx: Ctx): string => [...new Set(infected(ctx).map((f) => `\`${f.name.split('/')[1]}\``))].join(', ');
export function missingOnKey(ctx: Ctx): 'all' | 'photos' | 'papers' | 'some' {
  const [photos, papers] = [missing(ctx, PHOTOS), missing(ctx, PAPERS)];
  const [allPhotos, allPapers] = [Object.keys(PHOTOS).length, Object.keys(PAPERS).length];
  if (photos === allPhotos && papers === allPapers) return 'all';
  return papers === 0 && photos === allPhotos ? 'photos' : photos === 0 && papers === allPapers ? 'papers' : 'some';
}
