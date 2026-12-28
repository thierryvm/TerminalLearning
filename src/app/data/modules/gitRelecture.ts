/**
 * « Relire une Pull Request »: a colleague proposes a page, with a mistake that
 * only shows once compared with the rest of the site. English in
 * i18n/lessons/git-relecture.ts.
 */
import type { ExerciseCheckContext, Lesson } from '../curriculum';
import type { PullRequest } from '../commands/types';
import { printed, printedError } from '../exerciseSteps';
import { gitLibraryCloned } from '../lessonSetup';

const BRANCH = 'feature/agenda';
const pull = ({ state }: ExerciseCheckContext): PullRequest | undefined => state.git?.pulls?.find((p) => p.branch === BRANCH);
const verdict = (ctx: ExerciseCheckContext): PullRequest['reviews'][number] | undefined => pull(ctx)?.reviews.filter((r) => r.author === ctx.state.user).pop();
/** The remark says which day is wrong and why, or recalls the days of opening, in either language. */
const namesIt = (body: string): boolean => {
  const day = /\b(?:dim|sun)(?:\b|anche|day)|\b25\b|(?:ce|that) (?:jour|day)/i.test(body);
  const shut = /ferm|\bclos|\bshut|n['’]?(?:est|ouvre|sera)\b.{0,20}\bpas\b|pas ouvert|(?:not|n['’]t|never) (?:be )?open|horaires|opening|ouvert/i.test(body);
  return (day && shut) || (/\bmar(?:di|\.)|\btue/i.test(body) && /\bsam(?:edi|\.)|\bsat/i.test(body));
};
const done = (ctx: ExerciseCheckContext): boolean => {
  const last = verdict(ctx);
  return last?.state === 'CHANGES_REQUESTED' && namesIt(last.body);
};
/** On the screen, and not written there by the learner. */
const shows = ({ command, lines }: ExerciseCheckContext, words: RegExp): boolean =>
  !printedError(lines) && !/\b(?:echo|printf|write-output|write-host)\b/i.test(command) && words.test(printed(lines));
/** The list of gh, or that pull request in it. */
const listed = (ctx: ExerciseCheckContext): boolean =>
  shows(ctx, /commence la page agenda/) && /\bgh\b/.test(ctx.command) && ctx.lines.some((l) => l.text.startsWith('#2 '));

export const relirePr: Lesson = {
  id: 'relire-pull-request',
  addedLater: true,
  title: 'Relire une Pull Request — Lire, essayer, répondre',
  description: 'Une collègue ou un collègue propose un changement : le lire, l\'essayer chez vous, puis dire ce qui ne va pas',
  blocks: [
    {
      type: 'text',
      content:
        'Une Pull Request attend votre avis. Relire, ce n\'est pas chercher des fautes d\'orthographe. C\'est répondre à une question : **si on ajoute ceci au projet, est-ce que tout reste juste ?** Une machine vérifie que le code tourne. Vous, vous vérifiez qu\'il dit vrai et qu\'il va avec le reste.',
    },
    {
      type: 'text',
      content:
        '**Sur le site de GitHub**, tout se passe dans l\'onglet « Pull requests » du projet. « Files changed » montre les lignes changées. Le bouton vert « Review changes » (ou « Submit review ») envoie votre avis. C\'est le chemin le plus courant, et il ne demande rien à installer.',
    },
    {
      type: 'code',
      content:
        '# Le même travail dans le terminal, avec l\'outil gh.\n# L\'exemple relit la Pull Request numéro 42.\n\n#   gh pr list              les Pull Requests ouvertes, avec leur numéro\n#   gh pr view 42           qui propose quoi, et pourquoi\n#   gh pr diff 42           les lignes ajoutées (+) et retirées (-)\n#   gh pr checkout 42       sa branche chez vous, pour ouvrir les fichiers\n\n# Puis votre avis, un seul des trois :\n#   gh pr review 42 --approve\n#   gh pr review 42 --comment --body "Une question : ..."\n#   gh pr review 42 --request-changes --body "Il manque ..."',
      label: 'Relire depuis le terminal : tapez la ligne sans le # du début',
    },
    {
      type: 'info',
      content:
        '**Trois réponses possibles.** « Approve » : c\'est bon, on peut fusionner. « Comment » : une remarque ou une question, sans bloquer. « Request changes » : il y a une erreur à corriger avant de fusionner. Cette dernière demande toujours une explication.',
    },
    {
      type: 'warning',
      content:
        'Le diff ne montre que ce qui **change**. L\'erreur se cache souvent dans ce qu\'il ne montre pas : une autre page qui dit le contraire. C\'est pour cela que l\'on récupère la branche, et que l\'on ouvre aussi les fichiers voisins.',
    },
    {
      type: 'tip',
      content:
        'Une bonne remarque parle du travail, jamais de la personne. Elle dit **où**, **quoi** et **pourquoi**. « Le prix de la page tarifs est de 5 €, celui de l\'accueil de 6 € : lequel est juste ? » aide. « C\'est faux » n\'aide pas.',
    },
  ],
  exercise: {
    instruction: 'Karim propose une page pour le site de la bibliothèque, et vous demande votre avis avant de la mettre en ligne. Une erreur s\'y cache. Trouvez-la, et dites-le-lui.',
    hint: 'La théorie montre chaque geste sur la Pull Request 42. La vôtre a un autre numéro.',
    setup: gitLibraryCloned,
    steps: [
      {
        instruction: 'Affichez la liste des Pull Requests ouvertes, pour trouver le numéro de celle de Karim.',
        hint: 'L\'outil de la théorie, puis `pr`, puis le mot anglais pour « liste ».',
        check: (ctx) => done(ctx) || listed(ctx),
      },
      {
        instruction: 'Lisez les lignes que Karim ajoute au projet.',
        hint: 'Le mot « diff » veut dire « différences ». Il attend le numéro lu à l\'étape 1.',
        check: (ctx) => done(ctx) || shows(ctx, /^\+.*Dimanche 25 janvier/m),
        warn: (ctx) => (shows(ctx, /karim wants to merge/) ? 'Voilà la présentation : qui propose quoi, et pourquoi. Il reste à lire les lignes elles-mêmes.' : undefined),
      },
      {
        instruction: 'Récupérez sa branche chez vous, pour ouvrir les fichiers.',
        hint: 'Le même mot que celui qui changeait de branche dans les anciennes commandes Git : « checkout ».',
        check: (ctx) => done(ctx) || ctx.state.git?.branch === BRANCH,
      },
      {
        instruction: 'Une autre page du site dit quand la bibliothèque est ouverte. Affichez-la, et comparez avec le jour annoncé par Karim.',
        hint: 'Listez les fichiers : le nom de la page le dit. Puis affichez son contenu.',
        check: (ctx) => done(ctx) || shows(ctx, /Du mardi au samedi/),
      },
      {
        instruction: 'Répondez à Karim : demandez une correction, et expliquez en une phrase ce qui ne va pas.',
        hint: 'La théorie montre trois réponses possibles : ici, il y a une erreur à corriger avant de fusionner. L\'explication se met entre guillemets, après `--body`.',
        check: done,
        warn: (ctx) => {
          if (/body cannot be blank/.test(printed(ctx.lines))) return 'Karim ne saurait pas quoi corriger : cette réponse demande une explication. Ajoutez-la avec --body, entre guillemets.';
          const last = verdict(ctx);
          if (!last || !/\breview\b/.test(ctx.command)) return undefined;
          if (last.state === 'APPROVED') return 'Vous venez d\'approuver une page qui annonce un rendez-vous un jour de fermeture. Pas grave : envoyez un nouvel avis, c\'est le dernier qui compte.';
          if (last.state === 'COMMENTED') return 'Votre remarque est partie, mais elle ne bloque rien : la page pourrait être fusionnée avec son erreur. Demandez une correction.';
          return 'Karim voit qu\'il y a un problème, mais pas lequel. Dites quel jour ne va pas, et pourquoi.';
        },
      },
    ],
    successMessage: 'Karim sait quoi corriger, et pourquoi. Aucune machine n\'aurait vu cette erreur : la page s\'affichait très bien, elle disait juste une chose fausse. C\'est à cela que sert une relecture.',
  },
};
