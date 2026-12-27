# Mission « Mon PC est piraté, je fais quoi ? »

> Décision du 26 décembre 2026. Origine : Thierry demande si une leçon apprend à réagir quand on est piraté. Il n'y en avait pas.

- **Pas de troisième parcours.** La mission est la dernière leçon du module Sécurité réseau (`securite-reseau/pc-pirate`). Elle sert aux deux parcours existants, Cybersécurité et Hacking éthique : la défense et l'attaque se répondent.
- **L'ordre vient des autorités**, lues le 26 décembre 2026 : Centre pour la Cybersécurité Belgique et Safeonweb, 17Cyber (France), NCSC (Royaume-Uni). Couper le réseau, ne pas éteindre, noter, arrêter, sauver ses données, prévenir, réinstaller.
- **Défense seulement.** L'intrus est un outil d'aide à distance inventé. La leçon n'explique pas comment en installer un.
- **Ce que le terminal ne peut pas faire est écrit** : il ne prouve pas qu'un PC est propre. La réinstallation reste la seule remise à neuf sûre. Au travail, on coupe le réseau et on appelle le service informatique, rien d'autre.
- **La preuve se déplace, elle ne se supprime pas.** Un élève qui efface le fichier de l'intrus doit recommencer.
- **Moteur** (`src/app/data/commands/networkSwitch.ts`) : `nmcli`, `ip link set`, `networksetup`, `Disable-NetAdapter`. Une fois coupé, plus rien ne sort : `ping`, `curl`, `ssh` et les noms de domaine répondent comme sur une vraie machine hors ligne. Les sorties Linux sont des captures (Ubuntu 24.04). Celles de macOS et de Windows suivent leur documentation : aucune machine de ces systèmes n'était à portée.
- **Clé USB** : `/media/user/…`, `/Volumes/…` ou `E:`.
- **Limites** : pas de `Get-CimInstance Win32_StartupCommand` ni de registre, pas d'analyse antivirus simulée. `ip link set` ne coupe qu'une carte.

## Essai par des élèves débutants (26 et 27 décembre 2026)

Mission réussie sans aide sous Linux et sous Windows. Leurs erreurs volontaires ont montré des messages trompeurs, corrigés : « Réinitialiser » proposé après une bonne action, `date >` qui efface le nom sans explication, un programme arrêté sans le dire, une réponse qui ne marchait que depuis le dossier personnel, les vérifications hors ligne comptées comme des échecs. La théorie dit aussi que ne rien voir dans la liste des ports ne prouve rien.

Gardé exprès : une heure tapée à la main est acceptée, car une montre donne aussi l'heure. Le fichier de démarrage pointe vers un programme absent du PC simulé.

Sous macOS (terminal simulé, aucun vrai Mac), mission réussie aussi. Le vrai trou touchait les trois systèmes : la note restait sur un PC promis à l'effacement. L'étape « Sauver » demande maintenant de la copier sur la clé, et la théorie conseille de porter plainte avant d'effacer. Corrigés aussi : le message faux quand on copie la note en premier, le silence quand on arrête son propre logiciel avant la note, la réparation de `quarantaine` donnée sans chemin complet.

Gardé exprès : tout le dossier personnel copié puis nettoyé de l'intrus est accepté, car les données sont sauvées et la clé est propre. Non traité ici : sous macOS, `mv` et `cp` affichent des erreurs dans le style de Linux, dans toutes les leçons.

## La suite

La même affaire jouée des deux côtés : l'élève du Hacking éthique entre dans une machine fictive avec l'accord de son propriétaire, puis celui de la Cybersécurité retrouve ses traces, minute par minute, sur la même machine. Demandé par Thierry (« les 2 parcours dans les 2 sens ») : à commencer quand cette mission est en ligne.
