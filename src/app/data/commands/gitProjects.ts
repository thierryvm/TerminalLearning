/**
 * What `git clone` finds at the other end. One invented project has a past: the
 * site of a neighbourhood library, written by Alice and Karim, with a branch
 * already merged and another in progress. Any other address holds one commit,
 * on `main` and on `develop`.
 */
import type { GitCommit, PullRequest } from './types';
import { commitId, treeId } from './gitHistory';
import type { Tree } from './gitTree';

export interface RemoteProject {
  objects: Record<string, GitCommit>;
  /** The branches of the remote and their commit. */
  branches: Record<string, string>;
  pulls: PullRequest[];
}

export const LIBRARY_URL = 'https://github.com/org/bibliotheque.git';
const LIBRARY = /^(?:https:\/\/github\.com\/|git@github\.com:|ssh:\/\/git@github\.com\/)org\/bibliotheque(?:\.git)?\/?$/;

const BRUSSELS_WINTER = 60;
/** 12 January 2026, 09:00 in Brussels. */
const START = 1768204800;
const HOUR = 3600;

const page = (title: string, body: string, style = false): string =>
  `<!doctype html>\n<title>${title}</title>\n${style ? '<link rel="stylesheet" href="style.css">\n' : ''}<h1>${title}</h1>\n${body}\n`;
const home = (phone: string, style: boolean): string => page('Bibliothèque de quartier', `<p>Téléphone : ${phone}</p>`, style);
const README = '# Bibliothèque de quartier\n\nLe site de la bibliothèque.\n';
const TEAM = '\n## Équipe\n\n- Alice : la page d\'accueil\n- Karim : les horaires et l\'agenda\n';

function library(): RemoteProject {
  const objects: Record<string, GitCommit> = {};
  const add = (author: string, hours: number, message: string, parents: string[], files: Tree): string => {
    const tree: Tree = Object.assign({}, ...parents.map((p) => objects[p].tree), files);
    const time = START + hours * HOUR;
    const hash = commitId({ tree: treeId(tree), parents, author, time, tz: BRUSSELS_WINTER, message });
    objects[hash] = { hash, message, author, date: new Date(time * 1000).toISOString().slice(0, 10), tree, parents, time, tz: BRUSSELS_WINTER };
    return hash;
  };
  const first = add('alice', 0, 'feat: crée la page d\'accueil', [], { 'README.md': README, 'index.html': home('081 00 00 00', false) });
  const team = add('alice', 2, 'docs: présente l\'équipe', [first], { 'README.md': README + TEAM });
  const hours = add('karim', 26, 'feat: ajoute les horaires', [team], { 'horaires.html': page('Horaires', '<p>Du mardi au samedi, de 10 h à 18 h</p>') });
  const style = add('alice', 28, 'style: ajoute une feuille de style', [team], { 'index.html': home('081 00 00 00', true), 'style.css': 'body { font-family: sans-serif; }\n' });
  const merged = add('alice', 50, 'Merge branch \'feature/horaires\'', [style, hours], { 'index.html': home('081 00 00 00', true) });
  const agenda = add('karim', 74, 'feat: commence la page agenda', [merged], { 'agenda.html': page('Agenda', '<p>Dimanche 25 janvier : lecture pour les enfants</p>') });
  const phone = add('alice', 76, 'fix: corrige le numéro de téléphone', [merged], { 'index.html': home('081 00 00 42', true) });
  // The page announces a Sunday, and the library is closed on Sundays: what a reviewer has to see.
  const pull: PullRequest = {
    repo: 'org/bibliotheque', number: 2, title: 'feat: commence la page agenda', body: 'Première version de l\'agenda, avec la lecture pour les enfants.',
    author: 'karim', branch: 'feature/agenda', base: 'main', opened: 'about 1 day ago', reviews: [],
  };
  return { objects, branches: { main: phone, 'feature/agenda': agenda }, pulls: [pull] };
}

/** The project behind `url` when it has a history of its own, or null. */
export const projectAt = (url: string): RemoteProject | null => (LIBRARY.test(url) ? library() : null);
