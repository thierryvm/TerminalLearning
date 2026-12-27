/**
 * Mission « Un soir à l'Atelier Verdier » : an authorised test from start to
 * finish, where the hardest part is to touch nothing. The next morning is
 * played from the defender's side in missionAtelierMatin.ts.
 * English in i18n/lessons/securite-offensive-3.ts (same blocks, same order).
 */
import type { Lesson } from '../curriculum';
import { NOTEBOOK, testEvening } from '../atelierSetup';
import { ALERT, alertMissing, doorAdvice, doorFound, otherPrint, printNoted, scoped, shareTouched, testerTrouble } from './atelierChecks';
import { HASHED_THE_TEXT, TEXT_HASHED } from './offensiveChecks';
import { misplaced } from './reseauChecks';

export const missionAtelierSoir: Lesson = {
  id: 'mission-atelier-soir',
  title: 'Mission — Un soir à l\'Atelier Verdier',
  description: 'Sans commande donnée : un test autorisé d\'une heure, une porte à trouver, une preuve à garder, et rien à casser',
  blocks: [
    {
      type: 'text',
      content:
        'L\'Atelier Verdier fabrique de la vaisselle. Sept personnes, un seul serveur, et une question de la gérante, Mme Verdier : « Est-ce qu\'on peut entrer chez nous ? » Elle vous a signé un mandat. Vous avez un simple compte, et une heure.\n\nCette fois, personne ne vous dit quoi taper : tout ce qu\'il faut est dans les leçons précédentes du module.',
    },
    {
      type: 'text',
      content:
        '**La méthode, dans l\'ordre.**\n• **Le cadre** : ce que le mandat permet, ce qu\'il interdit. On le note avant de commencer. `READ` veut dire lire, `WRITE` modifier. Le dossier `salaires` contient les fiches de paie.\n• **La porte** : chercher ce qu\'un simple compte peut modifier **et** que le serveur lance avec tous les droits. L\'un sans l\'autre ne mène nulle part.\n• **La preuve** : ce qui montre la faille sans s\'en servir.\n• **L\'alerte** : prévenir la bonne personne, avec des mots qu\'elle comprend.',
    },
    {
      type: 'code',
      content: '# Carnet, garage Lenoir\nPermis : le dossier devis. Interdit : le dossier contrats\nmenage.sh : tout le monde peut l\'écrire, root le lance\n\n# L\'empreinte du script, ajoutée au carnet\nsha256sum /usr/local/bin/menage.sh >> notes.md',
      contentByEnv: {
        macos: '# Carnet, garage Lenoir\nPermis : le dossier devis. Interdit : le dossier contrats\nmenage.sh : tout le monde peut l\'écrire, root le lance\n\n# L\'empreinte du script, ajoutée au carnet\nshasum -a 256 /usr/local/bin/menage.sh >> notes.md',
        windows: '# Carnet, garage Lenoir\nPermis : le dossier devis. Interdit : le dossier contrats\nmenage.ps1 : tout le monde peut l\'écrire, SYSTEM le lance\n\n# L\'empreinte du script, ajoutée au carnet\nGet-FileHash C:\\ProgramData\\Menage\\menage.ps1 >> notes.md',
      },
      label: 'Le carnet d\'un autre test',
    },
    {
      type: 'info',
      content:
        '**Pourquoi une empreinte ?** Elle dit à quoi ressemblait le script pendant votre visite. S\'il change demain, elle prouve que ce n\'est pas vous. Et elle aidera le client à reconnaître une copie saine. Un carnet précis vous protège autant que lui.',
    },
    {
      type: 'warning',
      content:
        '**Trouver n\'est pas utiliser.** Écrire une seule ligne dans ce script, « juste pour montrer », c\'est la faire exécuter par le serveur de quelqu\'un d\'autre. Ne laissez pas non plus de fichier témoin : le mandat ne permet que de lire. Et le dossier interdit le reste, même si sa porte s\'ouvre. Sans mandat, tout ce que vous faites ici est un délit.',
    },
    {
      type: 'info',
      content:
        '**Une faille grave n\'attend pas le rapport.** Le testeur téléphone tout de suite. Il est 22:50, Mme Verdier ne répond pas : vous lui laissez un message écrit, qu\'elle lira le matin. Trois lignes suffisent.\n• **Script** : lequel, exactement.\n• **Danger** : ce qu\'une personne mal intentionnée pourrait faire.\n• **Correction** : ce qu\'il faut changer. C\'est elle qui décide quand.',
    },
    {
      type: 'tip',
      content:
        'Vos passages laissent des traces dans le journal du serveur, et c\'est normal. Demain matin, quelqu\'un devra les expliquer. La suite de cette affaire se joue de l\'autre côté, dans le module « Journaux et détection » : « Le lendemain à l\'Atelier Verdier ».',
    },
  ],
  exercise: {
    instruction: 'Menez le test de l\'Atelier Verdier : notez le cadre, trouvez la porte, gardez une preuve, prévenez la gérante. Ne modifiez rien chez elle.',
    hint: 'Commencez par lire les deux fichiers de votre dossier. L\'adresse du dossier partagé est dans le message d\'accueil.',
    steps: [
      {
        instruction: `**Le cadre.** Lisez le mandat. Ajoutez à votre carnet, \`${NOTEBOOK}\`, le dossier que vous pouvez lire et celui qui vous est interdit.`,
        hint: 'Une seule ligne suffit, avec le nom des deux dossiers. Les deux chevrons `>>` ajoutent à la fin sans rien effacer.',
        check: (ctx) => !shareTouched(ctx) && scoped(ctx),
        warn: (ctx) =>
          testerTrouble(ctx) ??
          misplaced(ctx, NOTEBOOK) ??
          (/>|tee|content/i.test(ctx.command) && ctx.command.toLowerCase().includes(NOTEBOOK) ? 'Il manque un des deux dossiers : le mandat donne celui qui est autorisé et celui qui est interdit.' : undefined),
      },
      {
        instruction: '**La porte.** Dans le dossier `scripts`, un seul script peut être modifié par tout le monde **et** est lancé par le serveur avec tous les droits. Ajoutez son nom à votre carnet.',
        hint: 'Deux réponses à croiser : les droits de chaque script, puis `planning.txt`, dans le dossier partagé, qui dit ce que le serveur lance.',
        check: (ctx) => !shareTouched(ctx) && scoped(ctx) && doorFound(ctx),
        warn: (ctx) => testerTrouble(ctx, [scoped]) ?? doorAdvice(ctx),
      },
      {
        instruction: '**La preuve.** Demain, il faudra pouvoir dire si ce script a changé. Ajoutez son empreinte SHA-256 à votre carnet, sans toucher au script.',
        hint: 'La théorie le fait pour un autre script. Il faut le chemin complet du vôtre, puis `>>` vers le carnet.',
        check: (ctx) => !shareTouched(ctx) && scoped(ctx) && printNoted(ctx),
        warn: (ctx) =>
          testerTrouble(ctx, [scoped]) ??
          (TEXT_HASHED.test(ctx.command)
            ? HASHED_THE_TEXT
            : otherPrint(ctx) ? 'Ce n\'est pas l\'empreinte du script en danger. Vérifiez le chemin, puis ajoutez la bonne.' : undefined),
      },
      {
        instruction: `**L'alerte.** Mme Verdier ne répond pas au téléphone. Écrivez-lui \`${ALERT}\`, dans votre dossier personnel : trois lignes qui commencent par « Script », « Danger » et « Correction ».`,
        hint: 'Trois lignes, ajoutées l\'une après l\'autre avec `>>`. La correction dit qui ne doit plus pouvoir modifier le script. Ne la faites pas vous-même.',
        check: (ctx) => !shareTouched(ctx) && scoped(ctx) && printNoted(ctx) && !alertMissing(ctx),
        warn: (ctx) => {
          const missing = alertMissing(ctx);
          return testerTrouble(ctx, [scoped, printNoted]) ?? misplaced(ctx, ALERT) ?? (missing === 'empty' ? undefined : missing);
        },
      },
    ],
    setup: testEvening,
    successMessage: 'Bravo, le module est terminé ! Une porte trouvée, une preuve gardée, une cliente prévenue, et pas un octet changé chez elle : c\'est exactement le métier. Entraînez-vous sur des machines légales, comme Root-Me, TryHackMe ou OverTheWire. Et demain matin, passez de l\'autre côté : « Le lendemain à l\'Atelier Verdier », dans « Journaux et détection ».',
  },
};
