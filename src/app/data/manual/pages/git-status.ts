import { gitPage } from '../git/page';
import { opt } from '../git/rows';

export default gitPage('git-status', {
  title: ['montre où en est le projet', 'shows where the project stands'],
  brief: [
    'Dit sur quelle branche vous êtes, ce qui est prêt pour le prochain commit, ce qui est modifié sans être préparé, et les fichiers que git ne suit pas encore. La commande ne change rien : tapez-la aussi souvent que vous voulez.',
    'Tells which branch you are on, what is ready for the next commit, what is changed but not prepared, and the files git does not follow yet. The command changes nothing: type it as often as you like.',
  ],
  examples: [
    ['git status -s', 'une ligne par fichier', 'one line per file'],
    ['git status -sb', 'la même chose, avec la branche en tête', 'the same, with the branch at the top'],
    ['git status -uno', 'sans les fichiers non suivis', 'without the files not followed'],
  ],
  usage: ['git status [<options>] [--] [<pathspec>...]'],
  options: [
    opt('-s, --short', 'La forme courte : deux lettres et un nom.', 'The short form: two letters and a name.'),
    opt('-b, --branch', 'Ajoute la branche à la forme courte.', 'Adds the branch to the short form.'),
    opt('--show-stash', 'Dit combien de changements sont mis de côté.', 'Tells how many changes are put aside.'),
    opt('--long', 'La forme longue (par défaut).', 'The long form (the default).'),
    opt('--porcelain[=<version>]', 'La forme courte, garantie stable pour les scripts.', 'The short form, guaranteed stable for scripts.'),
    opt('-v, --verbose', 'Montre aussi les changements préparés ; deux fois, les autres aussi.', 'Also shows the prepared changes; twice, the others too.'),
    opt('-u[<mode>], --untracked-files[=<mode>]', 'Les fichiers non suivis : `no`, `normal` (les dossiers sans leur contenu) ou `all`.', 'The files not followed: `no`, `normal` (folders without their content) or `all`.'),
    opt('--ignored[=<mode>]', 'Montre aussi les fichiers écartés par `.gitignore`.', 'Also shows the files left out by `.gitignore`.'),
    opt('--ignore-submodules[=<when>]', 'Ne tient pas compte des sous-modules : `none`, `untracked`, `dirty` ou `all`.', 'Does not take submodules into account: `none`, `untracked`, `dirty` or `all`.'),
    opt('-z', 'Sépare les noms par un caractère nul, pour les scripts.', 'Separates the names with a null character, for scripts.'),
    opt('--column[=<options>], --no-column', 'Met les fichiers non suivis en colonnes, ou non.', 'Puts the files not followed in columns, or not.'),
    opt('--ahead-behind, --no-ahead-behind', 'Compte, ou non, l\'avance et le retard sur la branche distante.', 'Counts, or not, how far ahead and behind the remote branch you are.'),
    opt('--renames, --no-renames', 'Reconnaît, ou non, les fichiers renommés.', 'Recognises, or not, renamed files.'),
    opt('--find-renames[=<n>]', 'Les reconnaît à partir de `<n>` % de ressemblance.', 'Recognises them from `<n>`% of likeness.'),
  ],
  notes: [{
    title: ['LES DEUX LETTRES DE LA FORME COURTE', 'THE TWO LETTERS OF THE SHORT FORM'],
    text: [
      ['La première parle de l\'index (ce qui est préparé), la seconde du dossier de travail. `M` modifié, `A` ajouté, `D` supprimé, `R` renommé, `U` en conflit, `??` non suivi, `!!` écarté.', 'The first is about the index (what is prepared), the second about the working folder. `M` changed, `A` added, `D` deleted, `R` renamed, `U` in conflict, `??` not followed, `!!` left out.'],
      ['`M ` : tout est prêt. ` M` : modifié, pas encore préparé. `MM` : préparé, puis modifié de nouveau.', '`M `: all ready. ` M`: changed, not prepared yet. `MM`: prepared, then changed again.'],
    ],
  }],
  see: ['git-add', 'git-diff', 'git-commit', 'git-restore'],
  plays: '-s --short -b --branch --porcelain -u --untracked-files --long',
});
