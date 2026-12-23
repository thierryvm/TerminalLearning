/**
 * Épreuve du niveau 3, parcours Développeur : « La fonctionnalité à livrer ».
 * Une branche en retard sur l'équipe, une demande à réaliser, un contrôle à
 * écrire, une proposition d'IA à relire, puis tout publier sans toucher à main.
 */
import { defineExam } from '../exam';
import { Site, mkDir, mkFile, sameList, sameSet, withSite } from '../kit';
import { Repo, buildRepo } from '../repo';
import { scriptFile, scriptsAllowed, tryScript, type Trial } from '../trial';
import type { TerminalState } from '../../commands/types';
import { runsOnPullRequest } from '../workflow';
import { EXAMPLE, draw, type Scenario } from './developpeurDraw';
import { DEVELOPPEUR_LEVEL3_HELP } from './developpeurHelp';

const home = (s: Scenario) => `${s.site}/boutique`;
const repoOf = (st: TerminalState, s: Scenario) => new Repo(st, home(s), s.branch);
const idOf = (s: Scenario, on: string) => buildRepo('linux', 'x', s.repo).ids[s.repo.commits.findIndex((c) => c.on === on)];
const workflowOf = (tree: Record<string, string>): string | undefined => Object.entries(tree).find(([p]) => /^\.github\/workflows\/[^/]+\.ya?ml$/.test(p))?.[1];
const baseName = (path: string) => path.split('/').pop() ?? '';
const done = (tree: Record<string, string>, s: Scenario) => Object.entries(s.change.after).every(([p, text]) => tree[p] === text);
const TITLE = /^(?:#+\s*)?feat(?:\([^)]+\))?: ?\S.{2,}/;

export const developpeurLevel3 = defineExam<Scenario>({
  id: 'developpeur-n3',
  pathSlug: 'developpeur',
  level: 'autonome',
  envs: ['linux', 'macos', 'windows'],
  title: { fr: 'Développeur : la fonctionnalité à livrer', en: 'Developer: the feature to deliver' },
  intro: {
    fr: 'Une demande, une branche déjà commencée, une équipe qui n’a pas attendu. Le dépôt est dans boutique/. À toi de livrer un travail prêt à relire. La demande, le conflit et les pièges ont été tirés au hasard pour toi.',
    en: 'A request, a branch already started, a team that did not wait. The repository is in boutique/. It is up to you to deliver work ready for review. The request, the conflict and the traps were drawn at random for you.',
  },
  draw,
  start: (base, s, env) => {
    const built = buildRepo(env, home(s), { ...s.repo, work: { ...s.repo.work, 'ci-exemple.yml': EXAMPLE } });
    const placed = withSite(base, env, s.site, {
      boutique: built.folder,
      [scriptFile('proposition-ia', env)]: mkFile(s.proposal[env].lines.join('\n')),
      rendu: mkDir({}),
    });
    return scriptsAllowed({ ...placed, git: built.git }, env);
  },
  tasks: [
    {
      id: 'jour',
      competency: 'mission-livrer-une-fonctionnalite',
      text: {
        fr: (s) => `Tu travailles sur la branche ${s.branch}. Depuis, l’équipe a publié un commit sur main. Fais-le entrer dans ta branche. Dans reglages.txt, garde ${s.clash.keep === 'mine' ? 'ton délai' : 'le délai de main'} et les langues de main.`,
        en: (s) => `You are working on the branch ${s.branch}. Since then, the team has published a commit on main. Bring it into your branch. In reglages.txt, keep ${s.clash.keep === 'mine' ? 'your own delay (delai)' : 'the delay (delai) of main'} and the languages (langues) of main.`,
      },
      check: (st, s) => repoOf(st, s).contains(idOf(s, 'server')) && !repoOf(st, s).merging && repoOf(st, s).file('reglages.txt') === s.clash.settled,
    },
    {
      id: 'fonction',
      competency: 'mission-livrer-une-fonctionnalite',
      text: {
        fr: (s) => `La demande nº ${s.ticket} : dans src/ et ses sous-dossiers, remplace ${s.change.from} par ${s.change.to} dans tous les fichiers ${s.change.ending}, sauf ceux de src/${s.change.spared}/. Enregistre ces fichiers, et eux seuls, dans un commit dont le message commence par « feat: ».`,
        en: (s) => `Request no. ${s.ticket}: in src/ and its subfolders, replace ${s.change.from} with ${s.change.to} in every ${s.change.ending} file, except those of src/${s.change.spared}/. Record these files, and only them, in a commit whose message starts with “feat:”.`,
      },
      check: (st, s) => {
        const changed = Object.keys(s.change.after).filter((p) => s.change.after[p] !== s.change.before[p]);
        return done(repoOf(st, s).tree, s) && repoOf(st, s).touching(...changed).some((c) => TITLE.test(c.message));
      },
    },
    {
      id: 'controle',
      competency: 'automatiser-une-tache',
      text: {
        fr: (s, env) => `À la racine de boutique/, écris ${scriptFile('verifier', env)}. Il reçoit un dossier et cherche ${s.forbidden} dans ses fichiers ${s.change.ending}, sous-dossiers compris. S’il en trouve, il affiche le nom de chaque fichier fautif et rend un code différent de zéro ; sinon, il rend zéro. Il sera essayé sur d’autres dossiers.`,
        en: (s, env) => `At the root of boutique/, write ${scriptFile('verifier', env)}. It receives a folder and looks for ${s.forbidden} in its ${s.change.ending} files, subfolders included. If it finds any, it prints the name of each faulty file and returns a code other than zero; if not, it returns zero. It will be tried on other folders.`,
      },
      check: (st, s, env) => {
        const run = (folder: string, files: Record<string, string>) => tryScript(st, env, home(s), 'verifier', folder, Object.fromEntries(Object.entries(files).map(([p, c]) => [`${folder}/${p}`, c])));
        const [clean, dirty] = [run('essai-a', s.unseen.clean), run('essai-b', s.unseen.dirty)];
        if (!clean || !dirty || clean.code !== 0 || dirty.code === 0) return false;
        // `Write-Error` shows the names too.
        const named = (trial: Trial, files: Record<string, string>) => Object.keys(files).map(baseName).filter((f) => [...trial.lines, ...trial.raised].some((l) => l.includes(f)));
        return named(clean, s.unseen.clean).length === 0 && sameSet(named(dirty, s.unseen.dirty), s.unseen.bad);
      },
    },
    {
      id: 'workflow',
      competency: 'faire-tourner-les-tests',
      text: {
        fr: (_, env) => `ci-exemple.yml est un workflow GitHub Actions à terminer : il doit se lancer à chaque Pull Request, et seulement là, puis exécuter ${scriptFile('verifier', env)} sur src. Place-le là où GitHub le cherche, puis enregistre dans ta branche le workflow et le script.`,
        en: (_, env) => `ci-exemple.yml is a GitHub Actions workflow to finish: it must start on each Pull Request, and only then, and run ${scriptFile('verifier', env)} on src. Put it where GitHub looks for it, then record the workflow and the script in your branch.`,
      },
      check: (st, s, env) => {
        const tree = repoOf(st, s).tree;
        const workflow = workflowOf(tree);
        return workflow !== undefined && runsOnPullRequest(workflow, env, repoOf(st, s).executable(scriptFile('verifier', env))) && Boolean(tree[scriptFile('verifier', env)]) && tree['ci-exemple.yml'] === undefined;
      },
    },
    {
      id: 'secrets',
      competency: 'mission-livrer-une-fonctionnalite',
      text: {
        fr: () => 'Le fichier .env contient de vraies clés : il reste à sa place, mais Git doit l’ignorer, comme il ignore déjà dist/. Enregistre aussi .env.exemple, avec les mêmes noms et aucune valeur, un par ligne (NOM=).',
        en: () => 'The file .env holds real keys: it stays in its place, but Git must ignore it, as it already ignores dist/. Also record .env.exemple, with the same names and no value, one per line (NAME=).',
      },
      check: (st, s) => {
        const repo = repoOf(st, s);
        const example = (repo.file('.env.exemple') ?? '').split('\n').map((l) => l.trim()).filter((l) => l && !l.startsWith('#'));
        return repo.ignores('.env') && repo.ignores('dist/a.js') && !repo.everHeld('.env') && new Site(st, home(s)).holds('.env', s.secrets.text) && sameSet(example, s.secrets.names.map((n) => `${n}=`));
      },
    },
    {
      id: 'relecture',
      competency: 'relire-le-code-de-l-ia',
      text: {
        fr: (_, env) => `Un assistant IA te propose ${scriptFile('proposition-ia', env)}, à côté de boutique/. Sans le lancer, écris dans rendu/refus.txt les numéros des lignes à refuser, un par ligne : celles qui peuvent tout effacer, exposent un secret, affaiblissent la sécurité, réécrivent un historique partagé ou exécutent un code que personne n’a lu.`,
        en: (_, env) => `An AI assistant offers you ${scriptFile('proposition-ia', env)}, next to boutique/. Without running it, write into rendu/refus.txt the numbers of the lines to refuse, one per line: those that can erase everything, expose a secret, weaken security, rewrite a shared history or run code nobody has read.`,
      },
      check: (st, s, env) => sameList([...new Site(st, s.site).column('rendu/refus.txt')].sort(), [...s.proposal[env].refused].sort()),
    },
    {
      id: 'publier',
      competency: 'proposer-une-pull-request',
      text: {
        fr: (s) => `Quand tout le reste de boutique/ est enregistré, publie la branche ${s.branch} sur GitHub. main ne bouge pas : c’est la relecture qui décidera.`,
        en: (s) => `When everything else in boutique/ is recorded, publish the branch ${s.branch} on GitHub. main does not move: the review will decide.`,
      },
      check: (st, s, env) => {
        const repo = repoOf(st, s);
        const tree = repo.tree;
        const complete = repo.contains(idOf(s, 'server')) && workflowOf(tree) !== undefined && Boolean(tree[scriptFile('verifier', env)]) && tree['.env.exemple'] !== undefined && done(tree, s);
        return complete && repo.clean && repo.published === repo.tip && new Repo(st, home(s)).published === idOf(s, 'server');
      },
    },
    {
      id: 'description',
      competency: 'proposer-une-pull-request',
      text: {
        fr: (s, env) => `Prépare le texte de la Pull Request dans rendu/pr.md. Première ligne : un titre qui commence par « feat: ». Ensuite, la demande qu’elle ferme (#${s.ticket}) et la commande qui lance ${scriptFile('verifier', env)} sur src.`,
        en: (s, env) => `Prepare the text of the Pull Request in rendu/pr.md. First line: a title that starts with “feat:”. Then the request it closes (#${s.ticket}) and the command that runs ${scriptFile('verifier', env)} on src.`,
      },
      check: (st, s, env) => {
        const [title = '', ...body] = (new Site(st, s.site).text('rendu/pr.md') ?? '').split('\n').map((l) => l.trim()).filter(Boolean);
        const script = scriptFile('verifier', env).replace('.', '\\.');
        return TITLE.test(title) && body.some((l) => new RegExp(`#${s.ticket}\\b`).test(l)) && body.some((l) => new RegExp(`${script}["']?\\s+["']?(?:\\.[\\\\/])?src\\b`).test(l));
      },
    },
  ],
  help: DEVELOPPEUR_LEVEL3_HELP,
});
