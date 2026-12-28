# Tâches en arrière-plan : une leçon que l'on vit

> 28 décembre 2026. Demande de Thierry : ajouter ce qui manque au terminal, hors Git, après une étude et un regard socratique.

## Le constat

La leçon `processus/background` montrait `&`, `jobs`, `fg` et `bg`, mais le terminal ne les jouait pas. L'exercice demandait d'afficher une liste vide.

## Ce qui est joué

- **bash et zsh** : `&`, `jobs` (`-l`, `-p`), `fg`, `bg`, `wait`, `kill %1`, `$!`, `sleep`, et les tâches dans `ps`. Les réponses viennent de bash 5.2 et de zsh 5.9, lus dans un vrai terminal.
- **PowerShell** : `Start-Job`, `Get-Job`, `Receive-Job`, `Stop-Job`, `Remove-Job`, `Wait-Job` et `commande &`, comparés à PowerShell 7.7.
- **Une commande longue garde le terminal** : l'invite disparaît, jusqu'à Ctrl+C ou Ctrl+Z (pas de Ctrl+Z en PowerShell). Sur téléphone, les deux touches apparaissent dans la barre.
- **Le temps** : une ligne envoyée vaut 5 secondes, Entrée seule aussi tant qu'une tâche existe. Une pause de moins de 20 secondes se termine tout de suite. Une plus longue rend la main d'elle-même quand son temps est passé, puis joue la suite de sa ligne (`sleep 30 && echo fini`). La leçon le dit.

## Le rejeu du serveur

La page envoie Ctrl+C, Ctrl+Z et Entrée comme des lignes (`^C`, `^Z`, ligne vide). Le serveur les rejoue avec le même moteur, sans horloge réelle. Bornes : 20 tâches à la fois, 20 Entrées de suite au plus dans la transcription, et les limites déjà en place (200 lignes, taille de l'état, délai de l'ouvrier).

Une tâche tourne dans un shell à elle : elle ne voit pas les autres et ne peut pas s'attendre elle-même. L'exercice demande une pause d'au moins 300 secondes, sinon elle finirait seule et l'étape « arrêtez-la » serait réussie sans rien faire.

Écart connu : une longue pause dans une boucle (`for … do sleep 60; done`) ou derrière `sudo` ne garde pas le terminal. Après Ctrl+Z, bash joue encore ce qui suit un `;` : ici, la suite est abandonnée. Une ligne tapée pendant une pause n'est jamais jouée, alors qu'un vrai terminal la garde et la joue ensuite.

## Écarté, et pourquoi

- `nohup` et `disown` joués : rien à voir dans un terminal qui ne se ferme pas. Une phrase dans la leçon suffit.
- Un titre de leçon par système : quarante titres à changer pour peu de gain.
- Un vrai compte à rebours : le serveur ne pourrait pas rejouer la même chose.

## Laissé pour plus tard

`ps` en macOS (`pts/0`, `/sbin/init`), `New-Item` et `mkdir` sous Windows, les cinq processus demandés par la leçon `top`, et les étapes à venir visibles dans les missions.
