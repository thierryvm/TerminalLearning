import { gitPage } from '../git/page';
import { CLEANUP, GPG_SIGN, LONG_STRATEGY, newer, opt, RERERE, SIGNOFF, STRATEGY_OPTION } from '../git/rows';

export default gitPage('git-cherry-pick', {
  title: ['copie un commit d\'une autre branche', 'copies a commit from another branch'],
  brief: [
    'Refait sur votre branche le changement d\'un commit précis, sans fusionner le reste. Utile pour reprendre une seule correction. Le nouveau commit a son propre identifiant.',
    'Makes the change of one given commit again on your branch, without merging the rest. Useful to take a single fix. The new commit has its own identifier.',
  ],
  examples: [
    ['git cherry-pick a1b2c3d', 'reprend ce commit ici', 'takes this commit here'],
    ['git cherry-pick -n a1b2c3d', 'reprend le changement sans l\'enregistrer', 'takes the change without recording it'],
  ],
  usage: [
    'git cherry-pick [--edit] [-n] [-m <parent-number>] [-s] [-x] [--ff] [-S[<keyid>]] <commit>...',
    'git cherry-pick (--continue | --skip | --abort | --quit)',
  ],
  options: [
    opt('-n, --no-commit', 'Applique le changement aux fichiers et à l\'index, sans enregistrer.', 'Applies the change to the files and the index, without recording.'),
    opt('-e, --edit', 'Ouvre l\'éditeur pour changer le message.', 'Opens the editor to change the message.'),
    opt('-x', 'Écrit dans le message de quel commit vient la copie.', 'Writes in the message which commit the copy comes from.'),
    opt('-m <parent-number>, --mainline <parent-number>', 'Pour copier une fusion : dit par rapport à quel côté compter les changements.', 'To copy a merge: says against which side to count the changes.'),
    opt('--continue', 'Reprend, une fois le conflit réglé et ajouté.', 'Goes on, once the conflict is settled and added.'),
    opt('--skip', 'Saute ce commit et passe au suivant.', 'Skips this commit and goes to the next.'),
    opt('--abort', 'Abandonne et revient à l\'état d\'avant.', 'Gives up and goes back to the state before.'),
    opt('--quit', 'Oublie l\'opération en cours, en laissant les fichiers tels quels.', 'Forgets the current operation, leaving the files as they are.'),
    opt('--ff', 'Si le commit suit déjà le vôtre, avance simplement l\'étiquette.', 'If the commit already follows yours, just moves the label forward.'),
    opt('--allow-empty', 'Accepte de copier un commit vide au départ.', 'Accepts to copy a commit that was empty from the start.'),
    opt('--keep-redundant-commits', 'Garde aussi un commit devenu vide parce que le changement est déjà là.', 'Also keeps a commit that became empty because the change is already there.'),
    newer('--empty=(drop|keep|stop)', 'Que faire d\'un commit devenu vide : le retirer, le garder ou s\'arrêter.', 'What to do with a commit that became empty: remove it, keep it or stop.'),
    opt('--allow-empty-message', 'Accepte un commit sans message.', 'Accepts a commit without a message.'),
    opt('-r', 'Sans effet aujourd\'hui, gardée pour les anciens scripts.', 'No effect today, kept for old scripts.'),
    SIGNOFF, GPG_SIGN, CLEANUP, LONG_STRATEGY, STRATEGY_OPTION, RERERE,
  ],
  status: [['1', 'un conflit attend votre décision, ou des changements seraient écrasés', 'a conflict is waiting for your decision, or changes would be overwritten']],
  see: ['git-log', 'git-merge', 'git-revert'],
  plays: '',
});
