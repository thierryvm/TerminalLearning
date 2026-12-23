/**
 * What the terminal says during the final missions of the first modules
 * (data/modules/missions*.ts): the notes of their setups, then their warnings.
 * Read by terminal.ts. Guarded by src/test/i18n/terminal.test.ts.
 */
type Entry = readonly [fr: string, en: string];

export const MISSION_TERMINAL: readonly Entry[] = [
  // Navigation
  ['Un dossier `archives` attend dans votre dossier personnel. Personne ne sait plus ce qu\'il contient.', 'A folder named `archives` is waiting in your home folder. Nobody knows any more what it contains.'],
  ['Vous avez quitté les archives : retournez-y, puis descendez dans la bonne année.', 'You left the archives: go back there, then down into the right year.'],
  ['Vous avez quitté le dossier `clients` de 2024 : c\'est là que la note est cachée.', 'You left the `clients` folder of 2024: that is where the note is hidden.'],
  ['Placez-vous d\'abord dans `archives/2024/clients` : la réponse dépend de l\'endroit où vous êtes.', 'Go into `archives/2024/clients` first: the answer depends on where you are.'],
  ['C\'est trop haut : votre dossier personnel est plus bas dans l\'arbre.', 'That is too high: your home folder is further down the tree.'],
  // Permissions
  ['Vous êtes dans ~/partage, que toute l\'équipe peut ouvrir.', 'You are in ~/partage, which the whole team can open.'],
  ['`{0}` n\'est plus dans `partage`. Cliquez sur « Réinitialiser » pour retrouver le dossier de départ.', '`{0}` is no longer in `partage`. Click "Reset" to get the starting folder back.'],
  ['Les droits ont changé, mais ce n\'est pas encore ça : relisez-les. Vous : lire et écrire. Les autres : rien.', 'The rights changed, but that is not it yet: read them again. You: read and write. The others: nothing.'],
  ['Vous pouvez le lancer, mais d\'autres peuvent maintenant l\'écrire : ils décideraient de ce que vous exécutez.', 'You can run it, but others can now write to it: they would decide what you run.'],
  ['Refusé : le fichier est à `root`, et vous êtes un compte ordinaire. Demandez à passer administrateur, pour cette commande seulement.', 'Refused: the file belongs to `root`, and you are an ordinary account. Ask to act as administrator, for this command only.'],
  ['Le dossier a changé, mais relisez ses droits : vous gardez tout, le groupe et les autres peuvent lire et entrer, sans écrire.', 'The folder changed, but read its rights again: you keep everything, the group and the others can read and enter, without writing.'],
  // Processus
  ['Cette machine rame. Le serveur `node` du site, lui, doit rester allumé.', 'This machine crawls. The `node` server of the site must stay on.'],
  ['Le serveur `node` est arrêté aussi : le site ne répond plus. Cliquez sur « Réinitialiser » pour repartir de la machine de départ.', 'The `node` server is stopped too: the site no longer answers. Click "Reset" to start again from the original machine.'],
  ['Les deux programmes sont là, mais le plus gourmand n\'est pas en tête : triez la liste par processeur.', 'Both programs are there, but the greediest is not on top: sort the list by processor.'],
  ['Le logiciel de votre collègue est arrêté, et son travail avec. Cliquez sur « Réinitialiser » pour repartir de la machine de départ.', 'Your colleague\'s software is stopped, and their work with it. Click "Reset" to start again from the original machine.'],
  ['Il en reste. En vrai, on finirait à la main ; essayez de viser les autres d\'un coup.', 'Some are left. In real life, you would finish by hand; try to aim at the others all at once.'],
  // Redirection
  ['Vous êtes dans ~/caisse, avec les journaux de la caisse : lundi.log et mardi.log.', 'You are in ~/caisse, with the logs of the till: lundi.log and mardi.log.'],
  ['Un journal de la caisse n\'est plus celui du départ : une redirection a pu l\'écraser. Cliquez sur « Réinitialiser » pour le retrouver.', 'A log of the till is no longer the original one: a redirection may have overwritten it. Click "Reset" to get it back.'],
  ['Le fichier est vide : les journaux écrivent le mot en majuscules.', 'The file is empty: the logs write the word in upper case.'],
  ['Il doit y avoir quatre lignes, deux par jour. Relisez `erreurs.txt` : vérifiez que les deux journaux y sont, une seule fois chacun.', 'There must be four lines, two per day. Read `erreurs.txt` again: check that both logs are in it, once each.'],
  ['La liste des pannes a disparu : un seul chevron remplace tout le fichier. Refaites la liste, puis ajoutez le nombre à la suite.', 'The list of faults is gone: a single angle bracket replaces the whole file. Make the list again, then add the number at the end.'],
  ['Quelque chose s\'est ajouté, mais pas le bon nombre : il y a quatre pannes en tout.', 'Something was added, but not the right number: there are four faults in all.'],
  ['Le message d\'erreur est parti dans `tout.txt`, avec le reste. Il lui faut son propre fichier.', 'The error message went into `tout.txt`, with the rest. It needs its own file.'],
  ['Le message d\'erreur s\'affiche encore : `>` ne détourne que la sortie normale.', 'The error message still shows: `>` only diverts the normal output.'],
  ['Les pannes sont dans le fichier, mais rien ne s\'est affiché : une redirection vide l\'écran. Une commande sait faire les deux.', 'The faults are in the file, but nothing was displayed: a redirection leaves the screen empty. One command can do both.'],
  // Variables
  ['Vous êtes dans ~/bilan, un dossier vide.', 'You are in ~/bilan, an empty folder.'],
  ['Le nom de l\'équipe est écrit en dur dans le script. Entre guillemets doubles, le terminal remplace la variable avant d\'écrire : entourez votre ligne d\'apostrophes.', 'The name of the team is written in the script itself. Between double quotes, the terminal replaces the variable before writing: put your line between single quotes.'],
  ['Windows refuse les scripts sur ce poste. Autorisez les vôtres : la première leçon sur les scripts montre comment.', 'Windows refuses scripts on this computer. Allow yours: the first lesson on scripts shows how.'],
  ['Le fichier existe, mais il n\'a pas encore le droit d\'être lancé. Donnez-le-lui, ou passez le fichier à `bash`.', 'The file exists, but it may not be run yet. Give it that right, or pass the file to `bash`.'],
  ['La variable existe, mais elle reste dans votre terminal : un script ne la verrait pas.', 'The variable exists, but it stays in your terminal: a script would not see it.'],
  ['Le script répond, mais sans nom : il ne reçoit pas la variable. Vérifiez comment vous l\'avez créée, et son nom exact.', 'The script answers, but without a name: it does not receive the variable. Check how you created it, and its exact name.'],
  ['Vos autres réglages ont disparu du fichier : un seul chevron remplace tout. Cliquez sur « Réinitialiser » pour les retrouver.', 'Your other settings are gone from the file: a single angle bracket replaces everything. Click "Reset" to get them back.'],
  ['La ligne est dans le fichier, mais elle ne fera pas ce que vous voulez. Relisez-la : elle doit être écrite comme celle que vous taperiez pour transmettre la variable.', 'The line is in the file, but it will not do what you want. Read it again: it must be written like the one you would type to pass the variable on.'],
  // Réseau
  ['Le dossier ~/site-club contient les pages du club, prêtes à partir.', 'The ~/site-club folder contains the pages of the club, ready to go.'],
  ['Le dossier `site-club` n\'est plus complet. Cliquez sur « Réinitialiser » pour le retrouver.', 'The `site-club` folder is no longer complete. Click "Reset" to get it back.'],
  ['Le fichier est dans `site-club` : il partirait avec le site. Mettez-le dans votre dossier personnel.', 'The file is in `site-club`: it would leave with the site. Put it in your home folder.'],
  ['Le fichier existe, mais l\'adresse du serveur n\'y est pas.', 'The file exists, but the address of the server is not in it.'],
  ['Le logo est téléchargé, mais dans votre dossier personnel. Déplacez-le dans `site-club`.', 'The logo is downloaded, but into your home folder. Move it into `site-club`.'],
  ['Un dossier ne part pas comme un fichier : demandez une copie de tout ce qu\'il contient.', 'A folder does not travel like a file: ask for a copy of everything it contains.'],
  ['Quelque chose est parti, mais pas ce qui était demandé. Relisez la source (`site-club`, en entier) et la destination (`/var/www` sur `serveur.example.com`).', 'Something was sent, but not what was asked. Read the source (`site-club`, as a whole) and the destination (`/var/www` on `serveur.example.com`) again.'],
  // Git
  ['Vous êtes dans ~/projets, un dépôt Git (branche main, 1 commit). Quelqu\'un y a travaillé un peu vite.', 'You are in ~/projets, a Git repository (main branch, 1 commit). Someone worked there a little too fast.'],
  ['Le dépôt Git a disparu. Cliquez sur « Réinitialiser » pour le retrouver.', 'The Git repository is gone. Click "Reset" to get it back.'],
  ['`equipe.html` a disparu, et Git ne l\'avait jamais enregistré. Cliquez sur « Réinitialiser » pour le retrouver.', '`equipe.html` is gone, and Git had never recorded it. Click "Reset" to get it back.'],
  ['`essai.log` est entré dans un commit : l\'ignorer maintenant ne l\'en sort pas. Cliquez sur « Réinitialiser » et ignorez-le avant d\'enregistrer.', '`essai.log` went into a commit: ignoring it now does not take it out. Click "Reset" and ignore it before recording.'],
  ['La règle qui protégeait `.env` a disparu : ce fichier garde des secrets. Remettez-la, sur sa propre ligne.', 'The rule that protected `.env` is gone: that file keeps secrets. Put it back, on its own line.'],
  ['Le journal est supprimé, alors qu\'on voulait seulement que Git l\'ignore. Cliquez sur « Réinitialiser » pour le retrouver.', 'The log is deleted, when Git only had to ignore it. Click "Reset" to get it back.'],
  ['`essai.log` est déjà dans la zone de préparation : Git le suit. Retirez-l\'en d\'abord.', '`essai.log` is already in the staging area: Git tracks it. Take it out first.'],
  ['La branche existe, mais vous êtes encore sur `main`. Basculez dessus.', 'The branch exists, but you are still on `main`. Move to it.'],
  ['Le commit est parti sur `main`, pas sur la branche. Cliquez sur « Réinitialiser » pour repartir du dépôt de départ.', 'The commit went to `main`, not to the branch. Click "Reset" to start again from the original repository.'],
  ['La page est enregistrée, mais pas la nouvelle règle de `.gitignore`. Ajoutez-la dans un commit.', 'The page is recorded, but not the new rule of `.gitignore`. Add it in a commit.'],
  ['`.gitignore` est enregistré, mais pas la page. Ajoutez-la dans un commit.', '`.gitignore` is recorded, but not the page. Add it in a commit.'],
  ['La branche est supprimée, mais son travail n\'était pas dans `main`. Cliquez sur « Réinitialiser » pour repartir du dépôt de départ.', 'The branch is deleted, but its work was not in `main`. Click "Reset" to start again from the original repository.'],
  ['La page est dans `main`. Il reste à vous placer sur `main` et à supprimer la branche.', 'The page is in `main`. All that remains is to move to `main` and delete the branch.'],
  // GitHub
  ['Vous êtes dans ~/projets, relié à GitHub. Vous avez un commit pas encore envoyé, et Alice a publié le sien entre-temps.', 'You are in ~/projets, connected to GitHub. You have a commit not pushed yet, and Alice published hers in the meantime.'],
  ['Votre envoi forcé a effacé le commit d\'Alice sur GitHub. C\'est exactement ce qu\'il ne faut jamais faire sur une branche partagée. Cliquez sur « Réinitialiser » pour lui rendre son travail.', 'Your forced push erased Alice\'s commit on GitHub. That is exactly what you must never do on a shared branch. Click "Reset" to give her work back.'],
  ['Votre commit n\'est plus dans `main`. Cliquez sur « Réinitialiser » pour repartir du dépôt de départ.', 'Your commit is no longer in `main`. Click "Reset" to start again from the original repository.'],
  ['GitHub refuse : il a un commit que vous n\'avez pas. Commencez par le recevoir.', 'GitHub refuses: it has a commit that you do not have. Start by receiving it.'],
  ['Ce n\'est pas le titre d\'Alice qui est prêt à être enregistré. Corrigez `index.html` et préparez-le de nouveau.', 'The title ready to be recorded is not Alice\'s. Fix `index.html` and prepare it again.'],
  ['Le fichier contient encore les marques de Git (`<<<<<<<`, `=======`, `>>>>>>>`). Retirez-les, puis préparez-le de nouveau.', 'The file still contains Git\'s marks (`<<<<<<<`, `=======`, `>>>>>>>`). Remove them, then prepare it again.'],
  ['La fusion est annulée : le travail d\'Alice n\'est plus en cours d\'intégration. Relancez-la.', 'The merge is cancelled: Alice\'s work is no longer being brought in. Start it again.'],
  ['Le titre est bon, mais votre propre commit n\'est plus dans l\'historique. Cliquez sur « Réinitialiser » pour repartir du dépôt de départ.', 'The title is right, but your own commit is no longer in the history. Click "Reset" to start again from the original repository.'],
  ['La fusion est enregistrée, mais `index.html` n\'a pas le bon titre, ou garde des marques de Git. Corrigez le fichier et faites un nouveau commit.', 'The merge is recorded, but `index.html` does not have the right title, or keeps marks from Git. Fix the file and make a new commit.'],
];
