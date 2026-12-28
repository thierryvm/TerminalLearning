/**
 * What the terminal says during « Rejoindre un projet », « Envoi refusé » and the
 * conflict corrected by hand (data/modules/gitEquipe.ts, data/conflictChecks.ts).
 * Read by terminal.ts. Guarded by src/test/i18n/terminal.test.ts.
 */
type Entry = readonly [fr: string, en: string];

export const GIT_TEAM_TERMINAL: readonly Entry[] = [
  // Joining a project
  [
    'Vous n\'êtes pas dans le dossier du projet. Entrez-y d\'abord : Git ne travaille que là où se trouve le dépôt.',
    'You are not in the folder of the project. Go into it first: Git only works where the repository is.',
  ],
  [
    'Une copie est arrivée, mais ce n\'est pas ce projet. Vérifiez l\'adresse, lettre par lettre.',
    'A copy has arrived, but it is not this project. Check the address, letter by letter.',
  ],
  [
    'Il manque le travail de Karim : sans l\'option qui montre toutes les branches, Git n\'affiche que la vôtre.',
    'Karim\'s work is missing: without the option that shows every branch, Git only displays yours.',
  ],
  [
    'Tous les commits sont là, mais pas le dessin qui montre où les branches se séparent. Il manque une option.',
    'Every commit is there, but not the drawing that shows where the branches part. An option is missing.',
  ],
  [
    'La branche existe chez vous, mais vous n\'êtes pas dessus. Il reste à basculer.',
    'The branch exists on your machine, but you are not on it. All that is left is to switch.',
  ],
  [
    'Votre branche part de celle de Karim : elle contient son travail pas fini. Revenez sur main, supprimez {0}, puis recréez-la. Git refusera d\'abord de la supprimer, par prudence : son message dit comment insister. Vous ne perdez rien, Karim garde sa branche.',
    'Your branch starts from Karim\'s: it holds his unfinished work. Go back to main, delete {0}, then create it again. Git will first refuse to delete it, out of caution: its message says how to insist. You lose nothing, Karim keeps his branch.',
  ],
  [
    'Votre branche existe, mais vous n\'êtes pas dessus. Il reste à basculer.',
    'Your branch exists, but you are not on it. All that is left is to switch.',
  ],
  [
    'Le dossier du projet a disparu. Pas de panique : le serveur a toujours tout. On reprend à l\'étape 1.',
    'The folder of the project is gone. Don\'t panic: the server still has everything. Back to step 1.',
  ],
  // A refused push
  [
    'Dépôt Git prêt dans ~/projets, relié à GitHub. Vous avez un commit pas encore envoyé : la page contact.',
    'Git repository ready in ~/projets, linked to GitHub. You have a commit not sent yet: the contact page.',
  ],
  [
    'Votre envoi forcé a effacé le commit d\'Alice sur GitHub : son travail n\'y est plus. C\'est exactement ce que le refus voulait éviter. Cliquez sur « Réinitialiser » pour lui rendre son travail.',
    'Your forced push erased Alice\'s commit on GitHub: her work is no longer there. This is exactly what the refusal was meant to avoid. Click "Reset" to give her work back.',
  ],
  [
    'Votre page contact n\'est plus dans main : votre propre commit a été écarté. Cliquez sur « Réinitialiser » pour repartir du dépôt de départ.',
    'Your contact page is no longer in main: your own commit was set aside. Click "Reset" to start from the original repository again.',
  ],
  [
    'On ne voit que votre côté. Il manque l\'option qui montre toutes les branches, celle du serveur comprise.',
    'Only your side is visible. The option that shows every branch, the server\'s included, is missing.',
  ],
  [
    'Les deux commits sont là, mais pas le dessin qui montre la séparation. Il manque une option.',
    'Both commits are there, but not the drawing that shows where they part. An option is missing.',
  ],
  [
    'Git ne sait pas s\'il doit fusionner ou rejouer : c\'est à vous de choisir. Une option le lui dit, elle est dans la théorie.',
    'Git does not know whether to merge or to replay: the choice is yours. An option tells it, and it is in the theory.',
  ],
  // The history lesson
  [
    'Dépôt Git prêt dans ~/projets (vous êtes sur main ; main et {0} ont chacune un commit de leur côté).',
    'Git repository ready in ~/projets (you are on main; main and {0} each have a commit of their own).',
  ],
  // The conflict corrected by hand
  [
    'index.html a disparu. git merge --abort annule la fusion et remet la page : on reprend alors à l\'étape 1.',
    'index.html is gone. git merge --abort cancels the merge and puts the page back: you then start again from step 1.',
  ],
  [
    'index.html contient encore les marqueurs <<<<<<< : Git a accepté le git add sans rien dire, et le prochain commit enregistrerait le conflit tel quel. Corrigez le fichier dans l\'éditeur, puis préparez-le de nouveau.',
    'index.html still holds the <<<<<<< markers: Git accepted the git add without a word, and the next commit would record the conflict as it is. Correct the file in the editor, then stage it again.',
  ],
  [
    'Il reste des marqueurs de Git dans index.html. Les trois lignes `<<<<<<<`, `=======` et `>>>>>>>` doivent partir, en entier.',
    'Some Git markers are left in index.html. The three lines `<<<<<<<`, `=======` and `>>>>>>>` must go, whole.',
  ],
  [
    'index.html doit garder une seule ligne `<title>`. Il y en a {0}.',
    'index.html must keep a single `<title>` line. It has {0}.',
  ],
  [
    'Les marqueurs ont disparu, mais le titre ne garde pas un peu des deux versions. Rouvrez le fichier et comparez avec la consigne, à la lettre près.',
    'The markers are gone, but the title does not keep a bit of both versions. Open the file again and compare it with the instruction, letter for letter.',
  ],
  [
    'Le titre est bon, mais une autre ligne de la page a changé en route. Remettez-la, ou annulez la fusion avec git merge --abort et recommencez.',
    'The title is right, but another line of the page changed along the way. Put it back, or cancel the merge with git merge --abort and start again.',
  ],
  [
    'La fusion est terminée, mais index.html n\'a pas le titre qui réunit les deux versions. Cliquez sur « Réinitialiser » pour recommencer.',
    'The merge is finished, but index.html does not have the title that brings the two versions together. Click "Reset" to start again.',
  ],
  // Opening and reviewing a Pull Request
  [
    'Le site de la bibliothèque est déjà cloné dans ~/bibliotheque, et vous y êtes. L\'outil gh est prêt : ici, il agit sur un GitHub fictif.',
    'The library website is already cloned in ~/bibliotheque, and you are in it. The gh tool is ready: here, it acts on an invented GitHub.',
  ],
  [
    'Voilà la présentation : qui propose quoi, et pourquoi. Il reste à lire les lignes elles-mêmes.',
    'This is the introduction: who proposes what, and why. All that is left is to read the lines themselves.',
  ],
  [
    'Karim ne saurait pas quoi corriger : cette réponse demande une explication. Ajoutez-la avec --body, entre guillemets.',
    'Karim would not know what to correct: this answer asks for an explanation. Add it with --body, between quotes.',
  ],
  [
    'Vous venez d\'approuver une page qui annonce un rendez-vous un jour de fermeture. Pas grave : envoyez un nouvel avis, c\'est le dernier qui compte.',
    'You have just approved a page that announces an event on a day when the library is closed. No harm done: send a new review, the last one is the one that counts.',
  ],
  [
    'Votre remarque est partie, mais elle ne bloque rien : la page pourrait être fusionnée avec son erreur. Demandez une correction.',
    'Your remark is sent, but it blocks nothing: the page could be merged with its mistake. Request a correction.',
  ],
  [
    'Karim voit qu\'il y a un problème, mais pas lequel. Dites quel jour ne va pas, et pourquoi.',
    'Karim sees that there is a problem, but not which one. Say which day is wrong, and why.',
  ],
  [
    'Il manque le titre ou la description. Une Pull Request s\'adresse à quelqu\'un : dites en quelques mots ce qu\'elle apporte. (Sur votre ordinateur, gh vous poserait lui-même les deux questions.)',
    'The title or the description is missing. A Pull Request speaks to someone: say in a few words what it brings. (On your computer, gh would ask you the two questions itself.)',
  ],
  [
    'Vous êtes sur main, et une Pull Request part d\'une autre branche. Revenez sur feature/tarifs, puis recommencez.',
    'You are on main, and a Pull Request starts from another branch. Go back to feature/tarifs, then try again.',
  ],
  [
    'L\'option {0} de gh pr {1} n\'est pas simulée ici.',
    'The {0} option of gh pr {1} is not simulated here.',
  ],
];
