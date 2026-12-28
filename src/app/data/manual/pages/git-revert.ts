import { gitPage } from '../git/page';
import { CLEANUP, GPG_SIGN, LONG_STRATEGY, opt, RERERE, SIGNOFF, STRATEGY_OPTION } from '../git/rows';

export default gitPage('git-revert', {
  title: ['annule un commit en ajoutant son contraire', 'undoes a commit by adding its opposite'],
  brief: [
    'Crée un nouveau commit qui défait un ancien. L\'historique garde les deux : c\'est la façon sûre d\'annuler sur une branche partagée. Le dossier doit être propre avant de commencer.',
    'Creates a new commit that undoes an old one. The history keeps both: this is the safe way to undo on a shared branch. The folder must be clean before you start.',
  ],
  examples: [
    ['git revert --no-edit a1b2c3d', 'annule ce commit, avec le message proposé', 'undoes this commit, with the suggested message'],
    ['git revert -n HEAD~2..HEAD', 'défait les deux derniers sans enregistrer : un seul commit suivra', 'undoes the last two without recording: a single commit will follow'],
  ],
  usage: [
    'git revert [--[no-]edit] [-n] [-m <parent-number>] [-s] [-S[<keyid>]] <commit>...',
    'git revert (--continue | --skip | --abort | --quit)',
  ],
  options: [
    opt('-e, --edit, --no-edit', 'Ouvre l\'éditeur sur le message (par défaut), ou garde celui qui est proposé.', 'Opens the editor on the message (the default), or keeps the suggested one.'),
    opt('-n, --no-commit', 'Défait les changements dans les fichiers et l\'index, sans enregistrer.', 'Undoes the changes in the files and the index, without recording.'),
    opt('-m <parent-number>, --mainline <parent-number>', 'Pour annuler une fusion : dit quel côté garder, `1` le plus souvent.', 'To undo a merge: says which side to keep, most often `1`.'),
    opt('--continue', 'Reprend, une fois le conflit réglé et ajouté.', 'Goes on, once the conflict is settled and added.'),
    opt('--skip', 'Saute ce commit et passe au suivant.', 'Skips this commit and goes to the next.'),
    opt('--abort', 'Abandonne et revient à l\'état d\'avant.', 'Gives up and goes back to the state before.'),
    opt('--quit', 'Oublie l\'opération en cours, en laissant les fichiers tels quels.', 'Forgets the current operation, leaving the files as they are.'),
    opt('--reference', 'Écrit le commit annulé sous une forme courte : identifiant, titre et date.', 'Writes the undone commit in a short form: identifier, title and date.'),
    SIGNOFF, GPG_SIGN, CLEANUP, LONG_STRATEGY, STRATEGY_OPTION, RERERE,
  ],
  status: [['1', 'un conflit attend votre décision, ou des changements seraient écrasés', 'a conflict is waiting for your decision, or changes would be overwritten']],
  see: ['git-log', 'git-reset', 'git-restore'],
  plays: '--no-edit',
});
