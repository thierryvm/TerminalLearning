/**
 * Épreuve du niveau 3, parcours Débuter ses études en informatique :
 * « Les copies du soir ». Un paquet de copies à ranger, contrôler et comparer sans aucune
 * commande donnée, puis un premier script essayé sur d'autres copies.
 */
import { defineExam } from '../exam';
import { Site, drawFrom, mkDir, mkFile, mkTree, norm, sameSet, withSite } from '../kit';
import { scriptFile, scriptsAllowed, tryScript } from '../trial';
import type { TerminalState } from '../../commands/types';
import { ENSEIGNANTS_LEVEL3_HELP } from './enseignantsHelp';

interface Scenario {
  site: string;
  /** What a copy must hold to be complete. */
  word: string;
  groups: string[];
  pupils: string[];
  copies: Record<string, string>;
  groupOf: Record<string, string>;
  absent: string[];
  incomplete: string[];
  twins: string[];
  rules: string;
  waiting: Record<string, string>;
  /** Copies that arrive later, never shown: only the script meets them. */
  unseen: Record<string, string>;
}

const NAMES = ['adam', 'bilal', 'chloe', 'diane', 'elias', 'fanny', 'gilles', 'hana', 'ines', 'jonas', 'kenza', 'louis', 'maya', 'nora', 'oscar', 'paula', 'rayan', 'sofia', 'tom', 'yanis'];
const GROUPS = [['rouge', 'bleu', 'vert'], ['lundi', 'mardi', 'jeudi'], ['labo-1', 'labo-2', 'labo-3']] as const;
const IDEAS = ['La plante pousse vers la lumiere.', 'Le fer rouille a l air humide.', 'Le son ne voyage pas dans le vide.', 'La glace flotte sur l eau.', 'Le sel fond la neige.', 'La lune eclaire sans bruler.', 'Le bois flotte, la pierre coule.', 'L aimant attire le fer.', 'L eau bout a cent degres.', 'Le vent tourne les ailes.', 'La levure fait gonfler le pain.', 'Le miroir renvoie la lumiere.'];

function draw(seed: string): Scenario {
  const d = drawFrom(seed);
  const word = d.pick(['Conclusion', 'Schema', 'Mesures', 'Bilan']);
  const groups = [...d.pick(GROUPS)];
  const names = d.shuffle(NAMES);
  const [handed, absent, waiting, later] = [names.slice(0, 9), names.slice(9, 9 + d.int(2, 3)), names.slice(12, 14), names.slice(14, 19)];
  const ideas = d.shuffle(IDEAS);
  const groupOf = Object.fromEntries(handed.map((n, i) => [n, groups[i % 3]]));
  const copy = (group: string, idea: string, full: boolean) =>
    [`Groupe : ${group}`, `Observation : ${idea}`, ...(full ? [`${word} : ${d.pick(['oui', 'resultat confirme', 'a refaire en juin'])}`] : [`Note : ${d.pick(['pas eu le temps', 'je n ai pas compris', 'page perdue'])}`])].join('\n');
  // The first two pupils of a group handed in the same text; the last ones stopped too early.
  const missing = d.int(2, 3);
  const copies = Object.fromEntries(handed.map((n, i) => [`${n}.txt`, copy(groupOf[n], ideas[i], i < handed.length - missing)]));
  copies[`${handed[3]}.txt`] = copies[`${handed[0]}.txt`];
  const batch = (list: string[], complete: number) => Object.fromEntries(list.map((n, i) => [`${n}.txt`, copy(d.pick(groups), d.pick(IDEAS), i < complete)]));
  return {
    site: `copies-${d.code()}`,
    word, groups, copies, groupOf, absent,
    pupils: d.shuffle([...handed, ...absent]),
    incomplete: handed.slice(-missing),
    twins: [handed[0], handed[3]],
    rules: `Rends ta copie avant le ${d.int(10, 28)} mai. Une ligne ${word} est obligatoire.`,
    waiting: batch(waiting, 1),
    unseen: batch(later, d.int(2, 3)),
  };
}

const at = (state: TerminalState, s: Scenario) => new Site(state, s.site);
/** `copies/adam.txt`, `adam.txt` and `Adam` are the same pupil. */
const pupilsIn = (lines: readonly string[]) => lines.map((l) => (l.trim().split(/[\\/]/).pop() ?? '').replace(/\.txt$/i, '').toLowerCase());
/** Each copy on a line of its own, with its state: `adam.txt complet`, `adam : incomplet`. */
function verdicts(lines: readonly string[]): string[] {
  return lines.flatMap((l) => {
    const words = l.toLowerCase().split(/[^a-z]+/);
    const [names, states] = [words.filter((w) => NAMES.includes(w)), words.filter((w) => w === 'complet' || w === 'incomplet')];
    return names.length || states.length ? [[...names, ...states].join(' ')] : [];
  });
}

export const enseignantsLevel3 = defineExam<Scenario>({
  id: 'enseignants-etudiants-n3',
  pathSlug: 'enseignants-etudiants',
  level: 'autonome',
  envs: ['linux', 'macos', 'windows'],
  title: { fr: 'Études en informatique : les copies du soir', en: 'Computing studies: the evening’s papers' },
  intro: {
    fr: 'Tu aides ton enseignant : les copies du TP sont arrivées en vrac. Range-les, repère ce qui manque, puis laisse un script faire le contrôle suivant. Les élèves, les groupes et les copies ont été tirés au hasard pour toi.',
    en: 'You are helping your teacher: the lab papers have arrived in a heap. Sort them, spot what is missing, then let a script make the next check. The pupils, groups and papers were drawn at random for you.',
  },
  draw,
  start: (base, s, env) => scriptsAllowed(withSite(base, env, s.site, {
    copies: mkDir(mkTree(s.copies)),
    'eleves.txt': mkFile(s.pupils.join('\n')),
    'consignes.txt': mkFile(s.rules),
    'a-corriger': mkDir(mkTree(s.waiting)),
    rendu: mkDir({}),
  }), env),
  tasks: [
    {
      id: 'absents',
      competency: 'resoudre-sans-indice',
      text: {
        fr: () => 'Dans copies/, chaque fichier porte le nom de son élève. Qui, dans eleves.txt, n’a rien rendu ? Écris ces noms dans rendu/absents.txt, un par ligne.',
        en: () => 'In copies/, each file bears the name of its pupil. Who, in eleves.txt, handed in nothing? Write those names into rendu/absents.txt, one per line.',
      },
      check: (st, s) => sameSet(pupilsIn(at(st, s).column('rendu/absents.txt')), s.absent),
    },
    {
      id: 'incompletes',
      competency: 'resoudre-sans-indice',
      text: {
        fr: (s) => `Une copie complète contient une ligne qui commence par « ${s.word} ». Écris dans rendu/incompletes.txt les fichiers de copies/ où elle manque, un par ligne.`,
        en: (s) => `A complete paper holds a line that starts with “${s.word}”. Write into rendu/incompletes.txt the files of copies/ where it is missing, one per line.`,
      },
      check: (st, s) => sameSet(pupilsIn(at(st, s).column('rendu/incompletes.txt')), s.incomplete),
    },
    {
      id: 'jumelles',
      competency: 'resoudre-sans-indice',
      text: {
        fr: () => 'Deux élèves ont rendu exactement le même texte. Écris leurs deux noms dans rendu/jumelles.txt, un par ligne.',
        en: () => 'Two pupils handed in exactly the same text. Write their two names into rendu/jumelles.txt, one per line.',
      },
      check: (st, s) => sameSet(pupilsIn(at(st, s).column('rendu/jumelles.txt')), s.twins),
    },
    {
      id: 'ranger',
      competency: 'resoudre-sans-indice',
      text: {
        fr: (s) => `La première ligne de chaque copie donne son groupe. Déplace chaque copie dans le dossier de son groupe : ${s.groups.map((g) => `groupes/${g}/`).join(', ')}. À la fin, copies/ est vide ou n’existe plus.`,
        en: (s) => `The first line of each paper gives its group. Move each paper into the folder of its group: ${s.groups.map((g) => `groupes/${g}/`).join(', ')}. In the end, copies/ is empty or no longer exists.`,
      },
      check: (st, s) => {
        const site = at(st, s);
        const want = Object.entries(s.copies).map(([file, text]) => [`${s.groupOf[file.replace('.txt', '')]}/${file}`, norm(text)] as const);
        const found = Object.keys(site.tree('groupes')).filter((p) => !p.endsWith('/consignes.txt'));
        return Object.keys(site.tree('copies')).length === 0 && sameSet(found, want.map(([p]) => p)) && want.every(([p, text]) => site.tree('groupes')[p] === text);
      },
    },
    {
      id: 'consignes',
      competency: 'resoudre-sans-indice',
      text: {
        fr: () => 'Dépose une copie de consignes.txt dans le dossier de chaque groupe. L’original reste à sa place.',
        en: () => 'Leave a copy of consignes.txt in the folder of each group. The original stays where it is.',
      },
      check: (st, s) => at(st, s).holds('consignes.txt', s.rules) && s.groups.every((g) => at(st, s).holds(`groupes/${g}/consignes.txt`, s.rules)),
    },
    {
      id: 'script',
      competency: 'ecrire-un-premier-script',
      text: {
        fr: (s, env) => `Écris ${scriptFile('controle', env)}, à côté de a-corriger/. Pour chaque fichier .txt de a-corriger/, il affiche une seule ligne, son nom puis le mot complet ou incomplet, selon que la ligne « ${s.word} » est là ou non. Il n’affiche rien d’autre. D’autres copies y seront ajoutées avant l’essai.`,
        en: (s, env) => `Write ${scriptFile('controle', env)}, next to a-corriger/. For each .txt file of a-corriger/, it prints a single line, its name then the word complet or incomplet, depending on whether the “${s.word}” line is there or not. It prints nothing else. Other papers will be added before the trial.`,
      },
      check: (st, s, env) => {
        const all = { ...s.waiting, ...s.unseen };
        const trial = tryScript(st, env, s.site, 'controle', '', Object.fromEntries(Object.entries(all).map(([n, c]) => [`a-corriger/${n}`, c])));
        const want = Object.entries(all).map(([n, c]) => `${n.replace('.txt', '')} ${c.includes(`\n${s.word}`) ? 'complet' : 'incomplet'}`);
        return trial !== null && sameSet(verdicts(trial.lines), want);
      },
    },
  ],
  help: ENSEIGNANTS_LEVEL3_HELP,
});
