/** Options that several git commands share, said once. `newer`: not in the Git of Ubuntu 24.04. */
import type { OptionRow, UnixManual } from '../types';

export const opt = (term: string, fr: string, en: string): OptionRow => [term, term, fr, en];
export const newer = (term: string, fr: string, en: string): OptionRow => ['', term, fr, en];

/** Every page of git reads the same everywhere: only the version changes. */
export const gitSource = (command = ''): UnixManual['source'] => ({
  linux: { version: 'Git 2.43', url: `https://git-scm.com/docs/${command || 'git'}` },
  macos: { version: 'Git 2.56', url: `https://git-scm.com/docs/${command || 'git'}` },
});
export const everywhere = <T>(value: T): { linux: T; macos: T } => ({ linux: value, macos: value });

/** Said on each page whose list holds options of a recent Git. */
export const VERSION_NOTE: NonNullable<UnixManual['notes']>[number] = {
  title: ['SELON LA VERSION', 'DEPENDING ON THE VERSION'],
  text: [[
    'Git évolue : `git --version` donne la vôtre. Une option trop récente pour elle répond `unknown option`.',
    'Git changes: `git --version` gives yours. An option too recent for it answers `unknown option`.',
  ]],
};

export const QUIET = opt('-q, --quiet', 'Se tait, sauf en cas d\'erreur.', 'Says nothing, except for errors.');
export const VERBOSE = opt('-v, --verbose', 'Donne plus de détails.', 'Gives more details.');
export const DRY_RUN = opt('-n, --dry-run', 'Montre ce qui serait fait, sans le faire.', 'Shows what would be done, without doing it.');
export const SIGNOFF = opt('-s, --signoff', 'Ajoute au message une ligne `Signed-off-by` avec votre nom : certains projets la demandent.', 'Adds a `Signed-off-by` line with your name to the message: some projects ask for it.');
export const GPG_SIGN = opt('-S[<key>], --gpg-sign[=<key>], --no-gpg-sign', 'Signe le commit avec votre clé, pour prouver qu\'il vient de vous. `--no-gpg-sign` annule le réglage `commit.gpgSign`.', 'Signs the commit with your key, to prove that it comes from you. `--no-gpg-sign` cancels the `commit.gpgSign` setting.');
export const CLEANUP = opt('--cleanup=<mode>', 'Comment nettoyer le message : `strip`, `whitespace`, `verbatim`, `scissors` ou `default`.', 'How to clean the message: `strip`, `whitespace`, `verbatim`, `scissors` or `default`.');
export const RERERE = opt('--rerere-autoupdate, --no-rerere-autoupdate', 'Avec `rerere`, qui rejoue vos résolutions de conflits passées : met aussi le résultat dans l\'index, ou non.', 'With `rerere`, which replays your past conflict resolutions: also puts the result in the index, or not.');
export const STRATEGY = opt('-s <strategy>, --strategy=<strategy>', 'La méthode de fusion : `ort` (par défaut), `recursive`, `resolve`, `octopus`, `ours` ou `subtree`.', 'The merge method: `ort` (the default), `recursive`, `resolve`, `octopus`, `ours` or `subtree`.');
export const LONG_STRATEGY = opt('--strategy=<strategy>', STRATEGY[2], STRATEGY[3]);
export const STRATEGY_OPTION = opt('-X <option>, --strategy-option=<option>', 'Un réglage de cette méthode : `ours` ou `theirs` tranche les conflits en faveur d\'un côté.', 'A setting of that method: `ours` or `theirs` settles the conflicts in favour of one side.');
export const PATHSPEC_FILE = opt('--pathspec-from-file=<file>', 'Lit les chemins dans un fichier au lieu de la ligne de commande ; `-` pour l\'entrée standard.', 'Reads the paths from a file instead of the command line; `-` for the standard input.');
export const PATHSPEC_NUL = opt('--pathspec-file-nul', 'Dans ce fichier, les chemins sont séparés par un caractère nul.', 'In that file, the paths are separated by a null character.');
export const END = opt('--', 'Fin des options : tout ce qui suit est un chemin, même s\'il commence par un tiret.', 'End of the options: everything after it is a path, even if it starts with a dash.');
export const PROGRESS = opt('--progress, --no-progress', 'Montre l\'avancement, même si la sortie n\'est pas un terminal ; ou ne le montre pas.', 'Shows the progress, even if the output is not a terminal; or does not show it.');
export const LOUD_PROGRESS = opt('--progress', 'Montre l\'avancement, même si la sortie n\'est pas un terminal.', 'Shows the progress, even if the output is not a terminal.');
export const SUBMODULES = opt('--recurse-submodules, --no-recurse-submodules', 'Met aussi à jour, ou non, les sous-modules : des dépôts rangés dans le dépôt.', 'Also updates, or not, the submodules: repositories kept inside the repository.');
export const CONFLICT = opt('--conflict=<style>', 'L\'aspect des marques de conflit : `merge`, `diff3` ou `zdiff3`, qui montrent aussi la version d\'origine.', 'The look of the conflict marks: `merge`, `diff3` or `zdiff3`, which also show the original version.');
/** Since Git 2.51, the commands that choose changes piece by piece take these two. */
export const HUNKS: OptionRow[] = [
  newer('-U<n>, --unified=<n>', 'Avec `-p` : le nombre de lignes montrées autour de chaque changement (3 par défaut).', 'With `-p`: the number of lines shown around each change (3 by default).'),
  newer('--inter-hunk-context=<n>', 'Avec `-p` : réunit deux changements séparés par moins de `<n>` lignes.', 'With `-p`: joins two changes separated by fewer than `<n>` lines.'),
];

/** `merge`, and `pull` which merges. */
export const MERGE_ROWS: OptionRow[] = [
  opt('--ff', 'Si la branche actuelle n\'a rien de nouveau, avance simplement son étiquette, sans commit de fusion. C\'est le comportement par défaut.', 'If the current branch has nothing new, just moves its label forward, with no merge commit. This is the default.'),
  opt('--no-ff', 'Crée toujours un commit de fusion : l\'historique garde la trace de la branche.', 'Always creates a merge commit: the history keeps a trace of the branch.'),
  opt('--ff-only', 'Refuse la fusion si l\'étiquette ne peut pas simplement avancer.', 'Refuses the merge if the label cannot simply move forward.'),
  opt('--commit, --no-commit', 'Termine la fusion par un commit (par défaut), ou s\'arrête juste avant pour vous laisser regarder.', 'Ends the merge with a commit (the default), or stops just before to let you look.'),
  opt('-e, --edit, --no-edit', 'Ouvre l\'éditeur sur le message proposé, ou le garde tel quel.', 'Opens the editor on the suggested message, or keeps it as it is.'),
  opt('--squash, --no-squash', 'Met tous les changements dans l\'index, sans commit ni trace de la branche : le commit reste à faire.', 'Puts all the changes in the index, with no commit and no trace of the branch: the commit is left to you.'),
  STRATEGY, STRATEGY_OPTION,
  opt('--stat, --no-stat, -n', 'Montre à la fin les fichiers touchés, ou non.', 'Shows the files touched at the end, or not.'),
  newer('--compact-summary', 'Montre à la fin un résumé court, avec les fichiers créés et supprimés.', 'Shows a short summary at the end, with the files created and deleted.'),
  opt('--summary, --no-summary', 'Anciens noms de `--stat` et `--no-stat`, à éviter.', 'Old names of `--stat` and `--no-stat`, to avoid.'),
  opt('--log[=<n>], --no-log', 'Ajoute au message le titre des commits fusionnés, `<n>` au plus.', 'Adds the titles of the merged commits to the message, `<n>` at most.'),
  opt('--signoff, --no-signoff', 'Ajoute au message une ligne `Signed-off-by` avec votre nom, ou non.', 'Adds a `Signed-off-by` line with your name to the message, or not.'),
  GPG_SIGN, CLEANUP,
  opt('--verify, --no-verify', 'Lance (par défaut), ou saute, les contrôles automatiques du dépôt, appelés hooks.', 'Runs (the default), or skips, the automatic checks of the repository, called hooks.'),
  opt('--verify-signatures, --no-verify-signatures', 'Refuse la fusion si le dernier commit d\'en face n\'est pas signé par une clé de confiance.', 'Refuses the merge if the last commit of the other side is not signed by a trusted key.'),
  opt('--autostash, --no-autostash', 'Met de côté vos changements en cours avant, et les remet après.', 'Puts your current changes aside before, and back after.'),
  opt('--allow-unrelated-histories', 'Accepte de fusionner deux historiques qui n\'ont aucun commit en commun.', 'Accepts to merge two histories that have no commit in common.'),
];

/** `fetch`, and `pull` which starts with it. */
export const FETCH_ROWS: OptionRow[] = [
  opt('--all', 'Va voir tous les dépôts distants, pas seulement `origin`.', 'Visits every remote repository, not only `origin`.'),
  newer('--no-all', 'Annule le réglage `fetch.all`, qui fait la même chose que `--all`.', 'Cancels the `fetch.all` setting, which does the same as `--all`.'),
  opt('-p, --prune', 'Oublie d\'abord les branches distantes qui ont été supprimées là-bas.', 'First forgets the remote branches that were deleted over there.'),
  opt('-t, --tags', 'Rapporte aussi toutes les étiquettes de version.', 'Also brings back every version tag.'),
  opt('--dry-run', 'Montre ce qui serait fait, sans le faire.', 'Shows what would be done, without doing it.'),
  opt('-f, --force', 'Accepte de remplacer une branche locale même si elle n\'avance pas simplement.', 'Accepts to replace a local branch even if it does not simply move forward.'),
  opt('--set-upstream', 'Retient d\'où vient la branche : `git pull` seul saura ensuite où aller.', 'Remembers where the branch comes from: `git pull` alone will then know where to go.'),
  opt('--depth=<n>', 'Ne rapporte que les `<n>` derniers commits de chaque branche.', 'Brings back only the last `<n>` commits of each branch.'),
  opt('--deepen=<n>', 'Dans un dépôt incomplet, rapporte `<n>` commits plus anciens.', 'In an incomplete repository, brings back `<n>` older commits.'),
  opt('--shallow-since=<date>', 'Ne garde que l\'historique plus récent que cette date.', 'Keeps only the history more recent than this date.'),
  opt('--shallow-exclude=<ref>', 'Ne garde pas les commits accessibles depuis cette branche ou cette étiquette.', 'Does not keep the commits reachable from this branch or tag.'),
  opt('--unshallow', 'Rapporte tout l\'historique qui manquait.', 'Brings back all the history that was missing.'),
  opt('--update-shallow', 'Accepte les branches qui obligent à changer la limite de l\'historique incomplet.', 'Accepts branches that force the limit of the incomplete history to change.'),
  opt('-a, --append', 'Ajoute à la fin du fichier `.git/FETCH_HEAD` au lieu de le remplacer.', 'Adds at the end of the `.git/FETCH_HEAD` file instead of replacing it.'),
  opt('--atomic', 'Met à jour toutes les branches, ou aucune.', 'Updates every branch, or none.'),
  opt('--porcelain', 'Écrit un résultat fait pour les scripts, stable d\'une version à l\'autre.', 'Writes a result made for scripts, stable from one version to the next.'),
  opt('-k, --keep', 'Garde le paquet téléchargé tel quel.', 'Keeps the downloaded pack as it is.'),
  opt('-j <n>, --jobs=<n>', 'Le nombre de téléchargements faits en même temps.', 'The number of downloads done at the same time.'),
  opt('--prefetch', 'Télécharge à l\'avance, sans toucher aux branches visibles : sert à la maintenance.', 'Downloads ahead of time, without touching the visible branches: used by maintenance.'),
  opt('--refmap=<refspec>', 'Remplace la règle qui dit où ranger les branches rapportées.', 'Replaces the rule that says where to put the branches brought back.'),
  opt('--negotiation-tip=<commit>', 'Ne parle au serveur que des commits accessibles depuis celui-ci, pour aller plus vite.', 'Only tells the server about the commits reachable from this one, to go faster.'),
  newer('--negotiation-restrict=<commit>', 'Nouveau nom de `--negotiation-tip`.', 'New name of `--negotiation-tip`.'),
  newer('--negotiation-include=<commit>', 'Annonce toujours ce commit au serveur.', 'Always announces this commit to the server.'),
  opt('--negotiate-only', 'Demande seulement quels commits sont communs avec le serveur, sans rien rapporter.', 'Only asks which commits are shared with the server, without bringing anything back.'),
  newer('--filter=<filter>', 'Laisse certains gros fichiers sur le serveur, jusqu\'à ce qu\'ils servent.', 'Leaves some big files on the server, until they are needed.'),
  opt('--upload-pack <path>', 'Où se trouve le programme `git-upload-pack` sur le serveur.', 'Where the `git-upload-pack` program is on the server.'),
  opt('-o <option>, --server-option=<option>', 'Transmet un réglage au serveur, s\'il le comprend.', 'Passes a setting to the server, if it understands it.'),
  opt('--show-forced-updates, --no-show-forced-updates', 'Vérifie, ou non, si une branche distante a été réécrite.', 'Checks, or not, whether a remote branch was rewritten.'),
  opt('-4, --ipv4', 'N\'utilise que des adresses IPv4.', 'Uses only IPv4 addresses.'),
  opt('-6, --ipv6', 'N\'utilise que des adresses IPv6.', 'Uses only IPv6 addresses.'),
];
