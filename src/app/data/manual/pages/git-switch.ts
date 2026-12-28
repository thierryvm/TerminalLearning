import { gitPage } from '../git/page';
import { CONFLICT, opt, PROGRESS, QUIET, SUBMODULES } from '../git/rows';

export default gitPage('git-switch', {
  title: ['change de branche', 'changes branch'],
  brief: [
    'Vous emmène sur une autre branche : les fichiers du dossier deviennent les siens. Vos changements non enregistrés vous suivent ; si la branche d\'arrivée les écraserait, git refuse et ne touche à rien.',
    'Takes you to another branch: the files of the folder become its own. Your unrecorded changes follow you; if the target branch would overwrite them, git refuses and touches nothing.',
  ],
  examples: [
    ['git switch -', 'revient à la branche d\'avant', 'goes back to the previous branch'],
    ['git switch -c correction HEAD~1', 'crée une branche un commit en arrière, et y va', 'creates a branch one commit back, and goes there'],
  ],
  usage: [
    'git switch [<options>] [--no-guess] <branch>',
    'git switch [<options>] --detach [<start-point>]',
    'git switch [<options>] (-c | -C) <new-branch> [<start-point>]',
    'git switch [<options>] --orphan <new-branch>',
  ],
  options: [
    opt('-c <new-branch>, --create <new-branch>', 'Crée la branche, puis y va.', 'Creates the branch, then goes there.'),
    opt('-C <new-branch>, --force-create <new-branch>', 'La même chose ; si elle existe déjà, la replace ici. Ses commits à elle peuvent être perdus.', 'The same; if it already exists, moves it here. Its own commits may be lost.'),
    opt('-d, --detach', 'Va sur un commit précis sans branche, pour regarder ou essayer.', 'Goes to a given commit without a branch, to look or to try.'),
    opt('--guess, --no-guess', 'Si la branche n\'existe que sur le dépôt distant, la crée ici et la relie (par défaut) ; ou refuse.', 'If the branch exists only on the remote repository, creates it here and links it (the default); or refuses.'),
    opt('-f, --force, --discard-changes', 'Change de branche même s\'il faut perdre vos changements non enregistrés. Sans retour.', 'Changes branch even if your unrecorded changes must be lost. No way back.'),
    opt('-m, --merge', 'Emporte vos changements en les fusionnant avec les fichiers de la branche d\'arrivée.', 'Takes your changes along, merging them with the files of the target branch.'),
    CONFLICT,
    opt('-t, --track[=(direct|inherit)], --no-track', 'Avec `-c`, relie, ou non, la nouvelle branche à celle d\'où elle part.', 'With `-c`, links, or not, the new branch to the one it starts from.'),
    opt('--orphan <new-branch>', 'Crée une branche sans aucun passé et retire les fichiers suivis.', 'Creates a branch with no past at all and removes the files followed.'),
    opt('--ignore-other-worktrees', 'Accepte une branche déjà ouverte dans un autre dossier de travail.', 'Accepts a branch already open in another working folder.'),
    SUBMODULES, QUIET, PROGRESS,
  ],
  see: ['git-branch', 'git-checkout', 'git-stash'],
  plays: '-c -C --create --force-create -q --quiet -t --track',
});
