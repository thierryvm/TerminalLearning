import { gitPage } from '../git/page';
import { MERGE_ROWS, opt, PROGRESS, QUIET, RERERE, VERBOSE } from '../git/rows';

export default gitPage('git-merge', {
  title: ['réunit une autre branche à la vôtre', 'joins another branch to yours'],
  brief: [
    'Apporte dans la branche actuelle les commits d\'une autre. Placez-vous d\'abord sur la branche qui doit recevoir. Si les deux ont changé les mêmes lignes, git s\'arrête et marque le conflit dans le fichier : vous choisissez, puis `git add` et `git commit`.',
    'Brings the commits of another branch into the current one. First go to the branch that must receive. If both changed the same lines, git stops and marks the conflict in the file: you choose, then `git add` and `git commit`.',
  ],
  examples: [
    ['git merge --no-ff essai', 'garde dans l\'historique la trace de la branche', 'keeps a trace of the branch in the history'],
    ['git merge --squash essai', 'prépare tout en un seul paquet : le commit reste à faire', 'gets everything ready as one bundle: the commit is left to you'],
  ],
  usage: [
    'git merge [<options>] [<commit>...]',
    'git merge --abort',
    'git merge --quit',
    'git merge --continue',
  ],
  options: [
    opt('--abort', 'Pendant un conflit, abandonne et revient à l\'état d\'avant.', 'During a conflict, gives up and goes back to the state before.'),
    opt('--continue', 'Termine la fusion, une fois les conflits réglés et ajoutés.', 'Ends the merge, once the conflicts are settled and added.'),
    opt('--quit', 'Oublie la fusion en cours, en laissant les fichiers tels quels.', 'Forgets the current merge, leaving the files as they are.'),
    opt('-m <msg>', 'Le message du commit de fusion.', 'The message of the merge commit.'),
    ...MERGE_ROWS,
    opt('-F <file>, --file=<file>', 'Lit ce message dans un fichier.', 'Reads that message from a file.'),
    opt('--into-name <branch>', 'Le nom de branche à écrire dans le message.', 'The branch name to write in the message.'),
    RERERE,
    opt('--overwrite-ignore, --no-overwrite-ignore', 'Écrase en silence les fichiers écartés par `.gitignore` (par défaut), ou refuse.', 'Silently overwrites the files left out by `.gitignore` (the default), or refuses.'),
    QUIET, VERBOSE, PROGRESS,
  ],
  notes: [{
    title: ['LES MARQUES D\'UN CONFLIT', 'THE MARKS OF A CONFLICT'],
    text: [
      ['Entre `<<<<<<<` et `=======` : votre version. Entre `=======` et `>>>>>>>` : celle de la branche fusionnée. Gardez ce qu\'il faut, effacez les trois lignes de marques, puis `git add`.', 'Between `<<<<<<<` and `=======`: your version. Between `=======` and `>>>>>>>`: that of the merged branch. Keep what is needed, erase the three mark lines, then `git add`.'],
    ],
  }],
  status: [['1', 'un conflit attend votre décision', 'a conflict is waiting for your decision']],
  see: ['git-switch', 'git-rebase', 'git-status', 'git-pull'],
  plays: '-m --no-ff --ff --ff-only --squash --no-squash --abort --quit --continue -q --quiet -n --no-stat --stat --commit --no-edit',
});
