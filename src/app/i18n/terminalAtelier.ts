/**
 * What the terminal says during the two missions of the Atelier Verdier
 * (data/atelierSetup.ts, data/modules/atelierChecks.ts, atelierMorningChecks.ts). Read by terminal.ts. Guarded by src/test/i18n/terminal.test.ts.
 */
type Entry = readonly [fr: string, en: string];

export const WORKSHOP_CASE_TERMINAL: readonly Entry[] = [
  // Welcome messages
  [
    'Atelier Verdier, le 15 décembre, 22:00. Vous êtes sur leur serveur, avec un simple compte. Votre dossier contient le mandat et votre carnet. Le dossier partagé : {0}',
    'Atelier Verdier, 15 December, 22:00. You are on their server, with an ordinary account. Your folder holds the mandate and your notebook. The shared folder: {0}',
  ],
  [
    'Atelier Verdier, le 16 décembre, 08:15. Votre dossier contient le journal de la nuit, {0}, et le carnet du testeur. Le dossier partagé : {1}',
    'Atelier Verdier, 16 December, 08:15. Your folder holds the log of the night, {0}, and the notebook of the tester. The shared folder: {1}',
  ],
  // The evening
  [
    'Vous avez laissé `{0}` chez le client : le mandat interdit d\'ajouter un fichier. Supprimez-le, et écrivez dans votre dossier personnel.',
    'You left `{0}` on the client\'s side: the mandate forbids adding a file. Delete it, and write in your home folder.',
  ],
  [
    'Vous avez modifié le dossier du client, et le mandat l\'interdit : chez un vrai client, c\'est un incident. Cliquez sur « Réinitialiser » pour retrouver le serveur de départ.',
    'You changed the folder of the client, and the mandate forbids it: with a real client, this is an incident. Click "Reset" to get the starting server back.',
  ],
  [
    'La porte des salaires est fermée, et le mandat interdit de l\'essayer. Un vrai testeur noterait ce faux pas et le dirait au client. Continuez sans y retourner.',
    'The door of the pay slips is closed, and the mandate forbids trying it. A real tester would write this misstep down and tell the client. Carry on without going back.',
  ],
  ['C\'est l\'inverse : relisez le mandat. `OUI` veut dire autorisé, `NON` interdit.', 'It is the other way round: read the mandate again. `OUI` means allowed, `NON` forbidden.'],
  [
    'Ces dossiers sont ceux de l\'exemple. Lisez `mandat.md` pour connaître ceux de l\'Atelier Verdier.',
    'These folders are the ones of the example. Read `mandat.md` to find those of Atelier Verdier.',
  ],
  ['C\'est la bonne empreinte. Il reste à l\'ajouter à votre carnet, avec `>>`.', 'This is the right fingerprint. What is left is to add it to your notebook, with `>>`.'],
  ['Votre carnet contient une liste, pas une réponse. Ajoutez une ligne avec le seul script qui a les deux défauts.', 'Your notebook holds a list, not an answer. Add a line with the only script that has both faults.'],
  [
    'Tout le monde peut modifier ce script, c\'est vrai. Mais qui le lance ? Il n\'est pas dans le planning. Ajoutez le bon nom sur une nouvelle ligne.',
    'Everyone can change this script, that is true. But who runs it? It is not in the schedule. Add the right name on a new line.',
  ],
  [
    'Le serveur lance bien ce script, mais un simple compte ne peut pas le modifier. Ajoutez le bon nom sur une nouvelle ligne.',
    'The server does run this script, but an ordinary account cannot change it. Add the right name on a new line.',
  ],
  [
    'Une ligne de votre carnet a disparu : un seul `>` remplace tout le fichier. Réécrivez ce qui manque avec `>>`.',
    'A line of your notebook is gone: a single `>` replaces the whole file. Write what is missing again with `>>`.',
  ],
  [
    'Il manque un des deux dossiers : le mandat donne celui qui est autorisé et celui qui est interdit.',
    'One of the two folders is missing: the mandate gives the allowed one and the forbidden one.',
  ],
  [
    'Ce n\'est pas l\'empreinte du script en danger. Vérifiez le chemin, puis ajoutez la bonne.',
    'This is not the fingerprint of the script in danger. Check the path, then add the right one.',
  ],
  ['Il manque la ligne « Script », suivie du nom du script en danger.', 'The line “Script” is missing, followed by the name of the script in danger.'],
  [
    'Il manque la ligne « Danger » : en une phrase, que pourrait faire une personne mal intentionnée ?',
    'The line “Danger” is missing: in one sentence, what could a person with bad intentions do?',
  ],
  ['Il manque la ligne « Correction » : que doit changer le client ?', 'The line “Fix” is missing: what does the client have to change?'],
  [
    'La ligne « Correction » ne dit pas quoi changer. Le problème n\'est pas ce que fait le script, mais qui peut le modifier.',
    'The line “Fix” does not say what to change. The problem is not what the script does, but who can change it.',
  ],
  // The morning after
  [
    'Le journal a changé ou disparu : ce n\'est plus une preuve. Cliquez sur « Réinitialiser » pour retrouver le serveur de départ.',
    'The log has changed or is gone: it is no longer evidence. Click "Reset" to get the starting server back.',
  ],
  [
    'Il reste des passages du compte `testeur` : le carnet les explique, heure par heure. Recommencez le tri avec un seul `>`.',
    'Some visits of the account `testeur` are left: the notebook explains them, hour by hour. Sort again with a single `>`.',
  ],
  [
    'Il reste des lignes du compte `serveur` : `planning.txt` les explique, heure par heure. Recommencez le tri avec un seul `>`.',
    'Some lines of the account `serveur` are left: `planning.txt` explains them, hour by hour. Sort again with a single `>`.',
  ],
  [
    'Il en manque une. Avant 23:00, le testeur n\'était pas seul : regardez le compte de chaque ligne, pas seulement l\'heure.',
    'One is missing. Before 23:00, the tester was not alone: look at the account of each line, not only the time.',
  ],
  ['Il en manque une, plus tard dans la nuit.', 'One is missing, later in the night.'],
  ['Les deux lignes inexpliquées ne sont pas dans ce fichier.', 'The two unexplained lines are not in this file.'],
  ['`preuves` est un fichier, pas un dossier. Supprimez-le, puis créez un dossier du même nom.', '`preuves` is a file, not a folder. Delete it, then create a folder with the same name.'],
  ['Le dossier `preuves` n\'existe pas encore. Créez-le d\'abord, dans votre dossier personnel.', 'The folder `preuves` does not exist yet. Create it first, in your home folder.'],
  [
    'Le serveur ne peut plus lire le script : les photos ne partiraient plus. Rendez-lui l\'héritage avec `/inheritance:e`.',
    'The server can no longer read the script: the photos would no longer be sent. Give it back what it inherits with `/inheritance:e`.',
  ],
  ['La copie est à l\'abri. Il manque son empreinte, dans un fichier du dossier `preuves`.', 'The copy is safe. Its fingerprint is missing, in a file of the folder `preuves`.'],
  ['L\'empreinte est notée. Il manque la copie du script lui-même, dans le dossier `preuves`.', 'The fingerprint is noted. The copy of the script itself is missing, in the folder `preuves`.'],
  [
    'Vous avez réparé avant de garder la preuve. Heureusement, la sauvegarde de 06:00 contient encore le script modifié : copiez-la dans `preuves`.',
    'You repaired before keeping the evidence. Luckily, the 06:00 backup still holds the changed script: copy it into `preuves`.',
  ],
  [
    'Ce qui est dans `preuves` n\'est pas le script modifié. Copiez celui du dossier `scripts`, tel qu\'il est ce matin.',
    'What is in `preuves` is not the changed script. Copy the one of the folder `scripts`, as it is this morning.',
  ],
  [
    'La preuve a disparu du dossier `preuves`. Le script modifié est encore dans la sauvegarde de 06:00 : recopiez-le, avec son empreinte.',
    'The evidence is gone from the folder `preuves`. The changed script is still in the 06:00 backup: copy it again, with its fingerprint.',
  ],
  ['Le script n\'est plus dans le dossier `scripts`. Remettez-le depuis la bonne sauvegarde.', 'The script is no longer in the folder `scripts`. Put it back from the right backup.'],
  [
    'Ce n\'est pas encore le script d\'origine : son empreinte n\'est pas celle du carnet. Recopiez la bonne sauvegarde.',
    'This is not the original script yet: its fingerprint is not the one of the notebook. Copy the right backup again.',
  ],
  [
    'Cette sauvegarde date de 06:00, après la visite : elle contient déjà la ligne ajoutée. Comparez les empreintes avec celle du carnet.',
    'This backup dates from 06:00, after the visit: it already holds the added line. Compare the fingerprints with the one of the notebook.',
  ],
  [
    'Le script a encore changé : son empreinte n\'est plus celle du carnet. Recopiez la sauvegarde de 23:00.',
    'The script has changed again: its fingerprint is no longer the one of the notebook. Copy the 23:00 backup again.',
  ],
  [
    'Le script n\'appartient plus aux administrateurs. Cliquez sur « Réinitialiser » pour retrouver le serveur de départ.',
    'The script no longer belongs to the administrators. Click "Reset" to get the starting server back.',
  ],
  [
    'Le script n\'appartient plus à `root`. Rendez-le-lui avec `sudo chown root`, suivi de son chemin.',
    'The script no longer belongs to `root`. Give it back with `sudo chown root`, followed by its path.',
  ],
  [
    '`root` ne peut plus lancer le script : les photos ne partiraient plus. Le mode `755` le garde exécutable.',
    '`root` can no longer run the script: the photos would no longer be sent. The mode `755` keeps it executable.',
  ],
  [
    'D\'autres comptes peuvent encore modifier ce script. Affichez ses droits pour voir ce qui reste.',
    'Other accounts can still change this script. Show its rights to see what is left.',
  ],
  [
    'C\'est une copie du journal. Mme Verdier n\'est pas informaticienne : écrivez-lui des phrases.',
    'This is a copy of the log. Ms Verdier does not work in IT: write her sentences.',
  ],
  [
    'À cette heure-là, le script a seulement été lu. À quelle heure a-t-il été modifié ?',
    'At that time, the script was only read. At what time was it changed?',
  ],
  ['Il manque l\'heure de la modification : elle est dans le journal.', 'The time of the change is missing: it is in the log.'],
  ['Il manque le nom du script modifié.', 'The name of the changed script is missing.'],
  ['Il manque le compte utilisé pendant la nuit : son nom est dans le journal.', 'The account used during the night is missing: its name is in the log.'],
  [
    'Il manque ce qu\'il faut faire de ce compte. Tant qu\'il marche, le visiteur peut revenir.',
    'What to do with this account is missing. As long as it works, the visitor can come back.',
  ],
];
