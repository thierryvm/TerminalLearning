/**
 * Two lessons of « GitHub & Collaboration »: joining a project that has a past,
 * and a push that GitHub refuses. English in i18n/lessons/git-equipe.ts.
 */
import type { ContentBlock, ExerciseCheckContext, Lesson } from '../curriculum';
import type { GitState, TerminalState } from '../commands/types';
import { projectAt } from '../commands/gitProjects';
import { nodeAt } from '../commands/gitTree';
import { branchContains, onServer, printed, printedError, pushed } from '../exerciseSteps';
import { colleagueErased, hasColleagueCommit } from '../gitChecks';
import { COLLEAGUE_HASH, gitRepoBothMoved, MY_HASH } from '../lessonSetup';

/** A terminal session, with the prompt of each system. */
const session = ({ label, content }: { label: string; content: string }): ContentBlock =>
  ({ type: 'code', label, content, contentByEnv: { windows: content.replace(/^\$ /gm, 'PS> ') } });

// ── Joining a project ──
/** The clone itself, not an empty repository whose `origin` was given the same address. */
const isLibrary = (git: GitState | undefined): boolean => {
  const project = projectAt(git?.remotes.origin ?? '');
  return project !== null && git?.objects?.[project.branches.main] !== undefined;
};
/** The drawing comes from git, under its name or an alias of the shell, not from a text the learner wrote. */
const byGit = ({ command, state }: ExerciseCheckContext): boolean =>
  !/\b(?:echo|printf|write-output|write-host)\b/i.test(command)
  && (/\bgit\b/.test(command) || Object.keys(state.aliases ?? {}).includes(command.trim().split(/\s+/)[0]));
const libraries = (state: TerminalState): GitState[] =>
  [state.git, ...(state.otherRepos ?? [])].filter((g): g is GitState => isLibrary(g) && nodeAt(state.root, [...g!.repoPath!, '.git']) !== null);
const inside = (state: TerminalState): boolean =>
  libraries(state).some((g) => g.repoPath!.every((name, i) => state.cwd[i] === name));
const MINE = 'feature/contact';
const KARIM = 'feature/agenda';
const started = (state: TerminalState): boolean => {
  const git = state.git;
  return isLibrary(git) && git?.branch === MINE && git.refs?.[MINE] !== undefined && git.refs[MINE] === git.remoteRefs?.['origin/main'];
};
const OUTSIDE = 'Vous n\'êtes pas dans le dossier du projet. Entrez-y d\'abord : Git ne travaille que là où se trouve le dépôt.';
const outside = ({ state }: ExerciseCheckContext): string | undefined => (inside(state) ? undefined : OUTSIDE);


export const clonerProjet: Lesson = {
  id: 'cloner-projet',
  addedLater: true,
  title: 'Rejoindre un projet — Cloner, explorer, commencer',
  description: 'Votre premier jour dans une équipe : récupérer le projet, comprendre où il en est, créer votre branche',
  blocks: [
    {
      type: 'text',
      content:
        'Premier jour dans une équipe. Le projet existe déjà, d\'autres y travaillent, et on vous donne une adresse. Tout commence par les mêmes gestes : **récupérer** une copie, **regarder** où en est le travail, puis **créer sa branche** pour ne gêner personne.',
    },
    session({
      label: '1. Récupérer le projet',
      content: '# Depuis l\'endroit où vous rangez vos projets\n$ git clone https://github.com/org/projet.git\nCloning into \'projet\'...\n\n# Git a créé un dossier au nom du projet : on y entre\n$ cd projet\n\n# Et il a retenu d\'où vient la copie\n$ git remote -v\norigin\thttps://github.com/org/projet.git (fetch)\norigin\thttps://github.com/org/projet.git (push)',
    }),
    {
      type: 'info',
      content:
        'Un clone n\'est pas un simple téléchargement de fichiers. Vous recevez **tout le passé** du projet : chaque commit, son auteur, sa date. C\'est pour cela que `git log` marche aussitôt, même sans Internet.',
    },
    {
      type: 'text',
      content:
        '**2. Regarder où en est le travail.** La carte vue dans « Lire l\'historique » (`git log --oneline --graph --all` : une ligne par commit, le dessin, toutes les branches) prend ici tout son sens. Une ligne `*` est un commit. Quand deux traits se séparent, deux personnes ont travaillé en même temps. Quand ils se rejoignent, une branche a été fusionnée. Les noms entre parenthèses disent où chaque branche s\'arrête : `origin/…` est une branche du serveur.',
    },
    {
      type: 'code',
      content: '* 9d1c4e7 (HEAD -> main, origin/main) fix: corrige le menu\n| * 4b8a2f0 (origin/develop) feat: ajoute les photos\n|/\n* 2e6f9a3 feat: première version',
      label: 'Une carte se lit de bas en haut : ici, deux travaux partis du même commit',
    },
    session({
      label: '3. Voir une branche du serveur, puis créer la vôtre',
      content: '# -a : vos branches, puis celles du serveur (remotes/origin/…)\n$ git branch -a\n* main\n  remotes/origin/HEAD -> origin/main\n  remotes/origin/develop\n  remotes/origin/main\n\n# Passer sur celle d\'un collègue : son nom suffit, sans « origin/ »\n$ git switch develop\nbranch \'develop\' set up to track \'origin/develop\'.\nSwitched to a new branch \'develop\'\n\n# Commencer la vôtre à partir de main : on revient d\'abord dessus\n$ git switch main\nSwitched to branch \'main\'\nYour branch is up to date with \'origin/main\'.\n$ git switch -c feature/photos\nSwitched to a new branch \'feature/photos\'',
    }),
    {
      type: 'warning',
      content:
        'Une nouvelle branche part de **l\'endroit où vous êtes**. Créée depuis la branche d\'un collègue, elle emporte son travail pas fini. Avant de créer la vôtre, revenez sur `main`.',
    },
    {
      type: 'tip',
      content:
        'Ouvrez ensuite le `README.md` : une équipe y écrit comment installer et lancer le projet. Et si le projet demande une clé ou un mot de passe, ils ne sont **pas** dans le dépôt : demandez-les à l\'équipe.',
    },
  ],
  exercise: {
    instruction: 'Vous rejoignez l\'équipe d\'Alice et Karim, qui fait le site d\'une bibliothèque. Récupérez le projet, faites le tour, puis préparez votre branche.',
    hint: 'Chaque étape dit le résultat à obtenir. La théorie montre les mêmes gestes sur un autre projet.',
    steps: [
      {
        instruction: 'Récupérez le projet sur votre machine, avec tout son passé. Son adresse : `https://github.com/org/bibliotheque.git`.',
        hint: 'Le verbe de la leçon veut dire « faire une copie identique ». Il attend l\'adresse, rien d\'autre.',
        check: ({ state }) => libraries(state).length > 0,
        warn: ({ command, lines }) => (/\bclone\b/.test(command) && !printedError(lines) ? 'Une copie est arrivée, mais ce n\'est pas ce projet. Vérifiez l\'adresse, lettre par lettre.' : undefined),
      },
      {
        instruction: 'Entrez dans le dossier du projet.',
        hint: 'Git a donné au dossier le nom du projet, sans `.git`. Affichez la liste des fichiers si vous l\'avez oublié.',
        check: ({ state }) => inside(state),
      },
      {
        instruction: 'Regardez la carte du projet : tous les commits, sur toutes les branches, avec le dessin.',
        hint: 'La commande de l\'historique, avec trois options : une ligne par commit, le dessin, toutes les branches. Voir la leçon « Lire l\'historique ».',
        check: (ctx) => started(ctx.state) || (inside(ctx.state) && byGit(ctx) && /^[| ]*\*.*commence la page agenda/m.test(drawn(ctx)) && /crée la page d'accueil/.test(printed(ctx.lines))),
        warn: (ctx) => outside(ctx) ?? (!/^git\s.*\blog\b/.test(ctx.command.trim()) || printedError(ctx.lines) ? undefined
          : !/commence la page agenda/.test(printed(ctx.lines)) ? 'Il manque le travail de Karim : sans l\'option qui montre toutes les branches, Git n\'affiche que la vôtre.'
            : !/^[| ]*\*/m.test(printed(ctx.lines)) ? 'Tous les commits sont là, mais pas le dessin qui montre où les branches se séparent. Il manque une option.' : undefined),
      },
      {
        instruction: `Karim prépare une page sur sa branche \`${KARIM}\`. Passez dessus, pour avoir ses fichiers chez vous.`,
        hint: 'La commande qui change de branche, puis le nom de la branche tel que Karim l\'appelle, sans `origin/`.',
        check: ({ state }) => started(state) || (isLibrary(state.git) && Boolean(state.git?.refs?.[KARIM]) && state.git?.branch === KARIM),
        warn: (ctx) => outside(ctx) ?? (ctx.state.git?.refs?.[KARIM] && ctx.state.git.branch !== KARIM ? 'La branche existe chez vous, mais vous n\'êtes pas dessus. Il reste à basculer.' : undefined),
      },
      {
        instruction: `À vous : créez votre branche \`${MINE}\`, à partir de \`main\`, et restez dessus.`,
        hint: 'Deux temps : revenir sur `main`, puis créer la branche et basculer dessus.',
        check: ({ state }) => started(state),
        warn: (ctx) => {
          const git = ctx.state.git;
          const far = outside(ctx);
          if (far) return far;
          if (git?.refs?.[MINE] && git.refs[MINE] === git.refs[KARIM]) return `Votre branche part de celle de Karim : elle contient son travail pas fini. Revenez sur main, supprimez ${MINE}, puis recréez-la. Git refusera d'abord de la supprimer, par prudence : son message dit comment insister. Vous ne perdez rien, Karim garde sa branche.`;
          return git?.refs?.[MINE] && git.branch !== MINE ? 'Votre branche existe, mais vous n\'êtes pas dessus. Il reste à basculer.' : undefined;
        },
      },
    ],
    restart: ({ state, prevState }) => (libraries(prevState).length > 0 && libraries(state).length === 0
      ? 'Le dossier du projet a disparu. Pas de panique : le serveur a toujours tout. On reprend à l\'étape 1.' : undefined),
    successMessage: 'Vous êtes prêt à travailler : le projet est chez vous avec tout son passé, vous savez qui fait quoi, et votre branche part de `main`. Ces cinq gestes ouvrent le premier jour sur n\'importe quel projet.',
  },
};

/** What the command displayed; its own line is not part of it. */
function drawn({ lines }: ExerciseCheckContext): string {
  return printedError(lines) ? '' : printed(lines);
}

// ── A refused push ──
const mineKept = (state: TerminalState): boolean => state.git?.head?.['contact.html'] !== undefined;
const bothIn = (state: TerminalState): boolean => state.git?.branch === 'main' && hasColleagueCommit(state) && mineKept(state) && !state.git.merge;
const damage = ({ state }: ExerciseCheckContext): string | undefined => {
  if (colleagueErased(state)) return 'Votre envoi forcé a effacé le commit d\'Alice sur GitHub : son travail n\'y est plus. C\'est exactement ce que le refus voulait éviter. Cliquez sur « Réinitialiser » pour lui rendre son travail.';
  return state.git?.objects?.[MY_HASH] && state.git.branch === 'main' && !mineKept(state) && !state.git.merge
    ? 'Votre page contact n\'est plus dans main : votre propre commit a été écarté. Cliquez sur « Réinitialiser » pour repartir du dépôt de départ.' : undefined;
};
const seen = ({ state }: ExerciseCheckContext): boolean => state.git?.remoteRefs?.['origin/main'] === COLLEAGUE_HASH || hasColleagueCommit(state);

export const envoiRefuse: Lesson = {
  id: 'envoi-refuse',
  addedLater: true,
  title: 'Envoi refusé — Quand une collègue a été plus rapide',
  description: 'Lire le refus de GitHub, comprendre ce qui manque, réunir les deux travaux et renvoyer',
  blocks: [
    {
      type: 'text',
      content:
        'Vous avez travaillé, enregistré, et GitHub refuse votre envoi, en rouge. Rien n\'est cassé et vous n\'avez rien fait de mal. Une collègue a publié juste avant vous. GitHub a donc un commit que vous n\'avez pas, et il refuse de l\'écraser. Il **protège** son travail.',
    },
    {
      type: 'code',
      content: ' ! [rejected]        main -> main (fetch first)\nerror: failed to push some refs to \'https://github.com/org/projet.git\'\nhint: Updates were rejected because the remote contains work that you do not\nhint: have locally.',
      label: 'Lire le refus : « rejected » = refusé, « fetch first » = récupérez d\'abord',
    },
    {
      type: 'text',
      content:
        '**Quatre temps pour s\'en sortir.**\n1. **Récupérer** sans rien changer chez vous : `git fetch`.\n2. **Regarder** la carte de toutes les branches. Les deux histoires se séparent : la vôtre d\'un côté, `origin/main` de l\'autre.\n3. **Réunir** les deux.\n4. **Renvoyer** avec `git push` : cette fois, vous avez tout ce que GitHub a, et il accepte.',
    },
    {
      type: 'code',
      content: '# Après un fetch : deux histoires\n* 7a1b2c3 (HEAD -> main) votre commit\n| * 3f9d8e7 (origin/main) le sien\n|/\n* 1d0a5b6 point de départ\n\n# git merge : un commit de plus réunit les deux\n*   c4e9f01 (HEAD -> main) Merge…\n|\\\n| * 3f9d8e7 (origin/main) le sien\n* | 7a1b2c3 votre commit\n|/\n* 1d0a5b6 point de départ\n\n# git rebase : votre commit est reposé après le sien, avec un nouveau numéro\n* 8b2c4d6 (HEAD -> main) votre commit\n* 3f9d8e7 (origin/main) le sien\n* 1d0a5b6 point de départ',
      label: 'Deux façons de réunir, un même contenu à la fin',
    },
    {
      type: 'info',
      content:
        '**Laquelle choisir ?** `git merge origin/main` garde les deux histoires et ajoute un commit qui les réunit. `git rebase origin/main` repose votre commit **après** celui de votre collègue : l\'histoire reste en ligne droite, mais votre commit change de numéro. Les deux sont justes : suivez l\'habitude de l\'équipe. `git pull --no-rebase` et `git pull --rebase` font la récupération et la réunion d\'un coup.\n\nSur votre ordinateur, `git merge` peut ouvrir un éditeur pour le message du commit : il est déjà rempli, enregistrez et fermez. L\'option `--no-edit` l\'évite.',
    },
    {
      type: 'warning',
      content:
        'Quand un envoi est refusé, beaucoup de pages conseillent `git push --force`. Sur une branche partagée, cela **efface le travail des autres** du serveur, sans leur demander. Ne le faites jamais sur `main`.',
    },
    {
      type: 'tip',
      content:
        'Un `git pull` tout seul s\'arrête ici sur `Need to specify how to reconcile divergent branches` : Git vous demande de choisir entre les deux façons. S\'il fusionne sans rien demander, c\'est que ce choix est déjà fait dans vos réglages : l\'installeur de Git pour Windows le propose. Pour qu\'il fusionne toujours sans demander : `git config --global pull.rebase false`.',
    },
  ],
  exercise: {
    instruction: 'Votre page contact est enregistrée, il ne reste qu\'à l\'envoyer. Sauf qu\'Alice a publié un changement il y a cinq minutes.',
    hint: 'Chaque étape dit le résultat à obtenir. Lisez les messages de Git : ils disent souvent la suite.',
    setup: gitRepoBothMoved,
    steps: [
      {
        instruction: 'Envoyez votre travail sur GitHub. Il va être refusé : c\'est prévu. Lisez sa réponse.',
        hint: 'La commande qui « pousse », sans option.',
        check: (ctx) => !damage(ctx) && ((byGit(ctx) && /\[rejected\]/.test(printed(ctx.lines))) || seen(ctx)),
        warn: damage,
      },
      {
        instruction: 'Récupérez ce que GitHub a et que vous n\'avez pas, sans rien changer à vos fichiers.',
        hint: 'Le refus donne le mot lui-même, entre parenthèses.',
        check: (ctx) => !damage(ctx) && seen(ctx),
        warn: damage,
      },
      {
        instruction: 'Regardez la carte de toutes les branches : votre commit et celui d\'Alice partent du même point.',
        hint: 'La commande de l\'historique, avec trois options : une ligne par commit, le dessin, toutes les branches.',
        check: (ctx) => bothIn(ctx.state) || (byGit(ctx) && /\|[/\\]/.test(drawn(ctx)) && /page contact/.test(printed(ctx.lines)) && /section Installation/.test(printed(ctx.lines))),
        warn: (ctx) => damage(ctx) ?? (!/^git\s.*\blog\b/.test(ctx.command.trim()) || printedError(ctx.lines) ? undefined
          : !/section Installation/.test(printed(ctx.lines)) ? 'On ne voit que votre côté. Il manque l\'option qui montre toutes les branches, celle du serveur comprise.'
            : /\|[/\\]/.test(printed(ctx.lines)) ? undefined : 'Les deux commits sont là, mais pas le dessin qui montre la séparation. Il manque une option.'),
      },
      {
        instruction: 'Réunissez les deux travaux dans votre branche `main`, de la façon que vous voulez.',
        hint: 'Fusionner ou rejouer : la théorie montre les deux. Le nom à donner est celui de la branche du serveur.',
        check: (ctx) => bothIn(ctx.state),
        warn: (ctx) => damage(ctx) ?? (/divergent branches/.test(printed(ctx.lines)) ? 'Git ne sait pas s\'il doit fusionner ou rejouer : c\'est à vous de choisir. Une option le lui dit, elle est dans la théorie.' : undefined),
      },
      {
        instruction: 'Envoyez de nouveau. Cette fois, GitHub accepte.',
        hint: 'La même commande qu\'à la première étape. Rien à forcer.',
        check: (ctx) => bothIn(ctx.state) && pushed(ctx.state, 'main') && branchContains(ctx.state, 'main', onServer(ctx.state, 'origin/main')),
        warn: damage,
      },
    ],
    successMessage: 'Les deux travaux sont en ligne, et personne n\'a rien perdu. Un refus n\'est pas une erreur : c\'est GitHub qui vous dit « récupérez d\'abord ». Récupérer, regarder, réunir, renvoyer : vous referez ce geste toutes les semaines.',
  },
};
