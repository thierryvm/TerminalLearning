/**
 * Mission « Le lendemain à l'Atelier Verdier » : the morning after the
 * authorised test of missionAtelierSoir.ts, from the defender's side. Playable
 * on its own: the tester's notebook is in the learner's folder.
 * English in i18n/lessons/journaux-3.ts (same blocks, same order).
 */
import type { Lesson } from '../curriculum';
import { LOG, morningAfter } from '../atelierSetup';
import {
  closeAdvice, closed, EVIDENCE, INCIDENT, incidentMissing, keepAdvice, kept, logTouched, ODD, restoreAdvice, restored, sortAdvice, sorted,
} from './atelierMorningChecks';
import { misplaced } from './reseauChecks';

export const missionAtelierMatin: Lesson = {
  id: 'mission-atelier-matin',
  title: 'Mission — Le lendemain à l\'Atelier Verdier',
  description: 'Sans commande donnée : dans les traces de la nuit, séparer le testeur de l\'autre visiteur, garder la preuve, puis réparer',
  blocks: [
    {
      type: 'text',
      content:
        'L\'Atelier Verdier fabrique de la vaisselle : sept personnes, un seul serveur. Hier soir, de 22:00 à 23:00, un testeur l\'a examiné avec l\'accord de la gérante, Mme Verdier. Il a trouvé un script que tout le monde peut modifier, et lui a laissé un message. Elle vient de le lire, et vous appelle : « Est-ce que quelqu\'un d\'autre l\'a trouvé avant nous ? »\n\nVous avez le journal de la nuit et le carnet du testeur. Personne ne vous dit quoi taper.',
    },
    {
      type: 'text',
      content:
        '**Une trace n\'est pas une attaque.** La plupart des lignes d\'un journal ont une bonne raison d\'être là. Expliquez chacune : une tâche prévue ? une visite autorisée ? Ce qui reste, quand tout le reste est expliqué, mérite votre attention.\n\nChaque ligne se lit dans l\'ordre : la date, l\'heure, l\'adresse, le **compte**, l\'action, le fichier. `READ` : lu. `WRITE` : modifié. `RUN` : lancé. Le carnet et le planning utilisent les mêmes mots, avec `COPY` pour une sauvegarde.',
    },
    {
      type: 'code',
      content: '# Retirer du journal deux comptes déjà expliqués\ngrep -vE "caisse|stock" visites.log > reste.txt\n\n# Garder une copie, puis son empreinte\nmkdir scelles\ncp /srv/devis/tarif.sh scelles/\nsha256sum scelles/tarif.sh > scelles/empreinte.txt\n\n# Fermer un script : seul root peut encore l\'écrire\nsudo chmod 755 /srv/devis/tarif.sh',
      contentByEnv: {
        macos: '# Retirer du journal deux comptes déjà expliqués\ngrep -vE "caisse|stock" visites.log > reste.txt\n\n# Garder une copie, puis son empreinte\nmkdir scelles\ncp /Volumes/devis/tarif.sh scelles/\nshasum -a 256 scelles/tarif.sh > scelles/empreinte.txt\n\n# Fermer un script : seul root peut encore l\'écrire\nsudo chmod 755 /Volumes/devis/tarif.sh',
        windows: '# Retirer du journal deux comptes déjà expliqués\nGet-Content visites.log | Where-Object { $_ -notmatch "caisse|stock" } > reste.txt\n\n# Garder une copie, puis son empreinte\nmkdir scelles\nCopy-Item C:\\Devis\\tarif.ps1 scelles\nGet-FileHash scelles\\tarif.ps1 > scelles\\empreinte.txt\n\n# Fermer un script : retirer au groupe Users le droit de le modifier\nicacls C:\\Devis\\tarif.ps1 /remove:g Users',
      },
      label: 'Les gestes du matin, dans une autre entreprise',
    },
    {
      type: 'info',
      content:
        '**Garder avant de réparer.** Remettre le bon fichier efface le mauvais, et la preuve avec lui. Copiez d\'abord ce que vous avez trouvé, avec son empreinte. La police, l\'assurance ou un expert pourront le demander.\n\nDans une vraie entreprise, on bloque aussi tout de suite le compte du visiteur, avant même de réparer. Ici, ce sera votre conseil à la fin.',
    },
    {
      type: 'info',
      content:
        '**Quelle sauvegarde choisir ?** Pas la plus récente : la dernière **d\'avant** la modification. Une sauvegarde faite après a copié le problème avec le reste. L\'empreinte tranche : si elle est la même que celle du fichier sain, la copie est saine.',
    },
    {
      type: 'warning',
      content:
        '**Et si le script avait déjà tourné ?** Ici, il est lancé à 23:30, et il a été modifié plus tard dans la nuit : la ligne ajoutée n\'a pas encore servi. Une seule exécution avec tous les droits aurait tout changé. On ne répare plus un fichier : on isole la machine, et on la réinstalle.',
    },
    {
      type: 'warning',
      content:
        '**Prévenir.** La gérante d\'abord. Puis la police : une intrusion se signale par une plainte, avec vos preuves. Si des données personnelles ont pu être vues ou volées, et que cela crée un risque pour les personnes, l\'entreprise a 72 heures après l\'avoir découvert pour prévenir l\'autorité : l\'APD en Belgique, la CNIL en France.',
    },
  ],
  exercise: {
    instruction: 'Triez les traces de la nuit, gardez la preuve, remettez le bon script, fermez la porte, puis écrivez à Mme Verdier.',
    hint: 'Commencez par lire les deux fichiers de votre dossier. L\'adresse du dossier partagé est dans le message d\'accueil.',
    steps: [
      {
        instruction: `**Trier.** Le carnet du testeur et \`planning.txt\`, dans le dossier partagé, expliquent presque tout le journal \`${LOG}\`. Enregistrez les deux lignes qui restent dans \`${ODD}\`, dans votre dossier personnel.`,
        hint: 'Quels comptes sont expliqués ? La théorie retire deux noms d\'un autre journal, et range le reste dans un fichier.',
        check: (ctx) => sorted(ctx),
        warn: (ctx) => logTouched(ctx) ?? misplaced(ctx, ODD) ?? sortAdvice(ctx),
      },
      {
        instruction: `**Garder.** Quelqu'un a modifié un script cette nuit. Avant toute réparation, mettez dans un nouveau dossier \`${EVIDENCE}\`, dans votre dossier personnel, une copie de ce script et un fichier avec son empreinte SHA-256.`,
        hint: 'Trois gestes : créer le dossier, y copier le script tel qu\'il est ce matin, puis envoyer son empreinte dans un fichier à côté.',
        check: (ctx) => kept(ctx),
        warn: (ctx) => logTouched(ctx) ?? keepAdvice(ctx),
      },
      {
        instruction: '**Restaurer.** Le serveur garde deux sauvegardes des scripts, dans `sauvegardes`. Une seule est saine. Remettez-la à la place du script modifié.',
        hint: 'Le carnet du testeur contient l\'empreinte du script sain. Comparez-la avec celle de chaque sauvegarde avant de copier.',
        check: (ctx) => kept(ctx) && restored(ctx),
        warn: (ctx) => logTouched(ctx) ?? restoreAdvice(ctx),
      },
      {
        instruction: '**Fermer.** Le bon script est revenu, mais tout le monde peut encore le modifier. Ne laissez ce droit qu\'à `root`, et gardez le script exécutable.',
        instructionByEnv: { windows: '**Fermer.** Le bon script est revenu, mais tout le monde peut encore le modifier. Retirez ce droit au groupe `Users`.' },
        hint: 'La théorie ferme un autre script. Vérifiez ensuite les droits du vôtre.',
        check: (ctx) => kept(ctx) && closed(ctx),
        warn: (ctx) => logTouched(ctx) ?? closeAdvice(ctx),
      },
      {
        instruction: `**Dire.** Ce script est fermé, mais le visiteur a toujours un compte. Écrivez \`${INCIDENT}\` pour Mme Verdier, dans votre dossier personnel : l'heure de la modification, le nom du script, le compte utilisé, et ce qu'il faut faire de ce compte.`,
        hint: 'Une ou deux phrases simples. Tout est déjà dans `a-expliquer.txt`, sauf le conseil : que feriez-vous d\'un compte que personne ne surveille ?',
        check: (ctx) => kept(ctx) && closed(ctx) && !incidentMissing(ctx),
        warn: (ctx) => {
          const missing = incidentMissing(ctx);
          return logTouched(ctx) ?? misplaced(ctx, INCIDENT) ?? closeAdvice(ctx) ?? (missing === 'empty' ? undefined : missing);
        },
      },
    ],
    setup: morningAfter,
    successMessage: 'Affaire bouclée, et le module avec ! La ligne ajoutée aurait copié les fiches de paie parmi les photos du site, ce soir à 23:30. Le compte `stagiaire` datait d\'un ancien stage : personne ne l\'avait fermé. Il reste deux choses : garder la sauvegarde de 06:00 à part, pour ne jamais la remettre, et fermer aussi l\'ancien script de ménage. Pour vivre la soirée du testeur, jouez « Un soir à l\'Atelier Verdier », dans « Sécurité offensive ».',
  },
};
