/**
 * Last lesson of « Sécurité réseau »: a small network audit with no command
 * given. Three findings in a report, then the repair.
 * English in i18n/lessons/securite-reseau-2.ts (same blocks, same order).
 */
import type { ExerciseCheckContext, Lesson } from '../curriculum';
import { bookshop, CASE } from '../reseauSetup';
import { macFirewall } from '../commands/macFirewall';
import { ufwOf } from '../commands/ufw';
import { closed, DOORS_BLOCKED, doorsBlocked, doorsReady, mentions, misplaced, noteOf, PASTED, pasted, WIPED } from './reseauChecks';

const REPORT = 'audit.md';
const report = ({ state }: ExerciseCheckContext) => noteOf(state, REPORT);
const hasPort = (ctx: ExerciseCheckContext) => mentions(report(ctx), String(CASE.port)) && !['22', '443', '6379'].some((p) => mentions(report(ctx), p)) && !pasted(report(ctx));
const portKept = (ctx: ExerciseCheckContext) => mentions(report(ctx), String(CASE.port));
const serverKept = (ctx: ExerciseCheckContext) => mentions(report(ctx), CASE.server);
const hasServer = (ctx: ExerciseCheckContext) => serverKept(ctx) && !mentions(report(ctx), CASE.goodServer);
const hasSender = (ctx: ExerciseCheckContext) => mentions(report(ctx), CASE.sender) && !mentions(report(ctx), CASE.allowed);
const kept = (ctx: ExerciseCheckContext, facts: Array<(c: ExerciseCheckContext) => boolean>): string | undefined =>
  pasted(report(ctx)) ? PASTED : facts.every((f) => f(ctx)) ? undefined : WIPED;

export const missionReseau: Lesson = {
  id: 'mission-reseau',
  title: 'Mission — L\'audit de la librairie',
  description: 'Sans commande donnée : trois failles à trouver, une à réparer, et un rapport que le client peut lire',
  blocks: [
    {
      type: 'text',
      content:
        'La Librairie du Port vous confie son serveur pour une matinée. « Tout marche, mais on aimerait dormir tranquille. » Votre mission : trouver ce qui dépasse, l\'écrire, et fermer ce qui peut l\'être tout de suite. Tout ce qu\'il faut est dans les cinq leçons précédentes.',
    },
    {
      type: 'text',
      content:
        '**La méthode, dans l\'ordre.**\n• **La machine** : quels ports sont ouverts, et à qui ? Seuls le site (443) et SSH (22) sont voulus.\n• **Les voisins** : les serveurs auxquels elle se connecte sont-ils les bons ?\n• **Le nom** : quelqu\'un écrit-il à la place de la librairie ?\n• **La réparation** : une chose à la fois, puis une vérification.',
    },
    {
      type: 'info',
      content:
        '**Un bon constat a trois parties** : ce que vous avez vu, ce que cela permet, ce qu\'il faut faire. « Le port 5900 est ouvert à tous. N\'importe qui peut tenter de prendre la main sur l\'écran. À fermer aujourd\'hui. » Le client n\'a pas besoin de plus.',
    },
    {
      type: 'warning',
      content:
        'Un audit se fait **avec un accord écrit**, qui dit quelles machines vous pouvez toucher et jusqu\'à quand. Ici, on vous confie un seul serveur. Les deux autres noms de la fiche servent à comparer des empreintes, pas à entrer.',
    },
    {
      type: 'tip',
      content:
        'Les vrais auditeurs utilisent aussi des outils comme `nmap`, qui cartographie un réseau entier. Pour vous exercer sans risque, il existe des laboratoires en ligne faits pour cela, comme TryHackMe, Hack The Box ou Root-Me. Les réflexes de ce module y servent dès le premier jour.',
    },
  ],
  exercise: {
    instruction: 'Trouvez les trois failles et notez-les dans `audit.md`, dans votre dossier personnel. Puis protégez la machine.',
    hint: 'Une faille par leçon : les ports, les empreintes, les courriels. Reprenez les mêmes gestes.',
    steps: [
      {
        instruction: '**La machine.** Un service est visible de tous, alors qu\'il ne sert qu\'au site. Écrivez son numéro de port dans `audit.md`.',
        hint: 'Listez les ports qui attendent, puis regardez l\'adresse devant chacun.',
        check: hasPort,
        warn: (ctx) => {
          const text = report(ctx);
          if (pasted(text)) return PASTED;
          if (mentions(text, '6379')) return 'Ce service écoute sur `127.0.0.1` : il est à l\'abri. Cherchez celui que tout le monde peut atteindre, et ne gardez que lui.';
          return ['22', '443'].some((p) => mentions(text, p)) ? 'Ce port est ouvert exprès. Ne gardez que l\'intrus.' : misplaced(ctx, REPORT);
        },
      },
      {
        instruction: '**Les voisins.** `fiche.txt` donne les empreintes de deux serveurs. Lequel n\'est pas celui qu\'il prétend être ? Ajoutez son nom complet à `audit.md`.',
        hint: 'Demandez leur clé aux deux serveurs, calculez les empreintes, comparez avec la fiche.',
        check: (ctx) => !pasted(report(ctx)) && portKept(ctx) && hasServer(ctx),
        warn: (ctx) => kept(ctx, [portKept]) ?? (mentions(report(ctx), CASE.goodServer) ? 'L\'empreinte de la caisse est la bonne. Ne gardez que le serveur qui ne correspond pas.' : /\bstock\b/i.test(report(ctx)) ? 'C\'est le bon. Écrivez son nom complet, comme sur la fiche.' : undefined),
      },
      {
        instruction: '**Le nom.** Deux courriels se disent envoyés par `librairie.example`. L\'un vient d\'un serveur qui n\'en a pas le droit. Ajoutez l\'adresse de ce serveur à `audit.md`.',
        hint: 'Le domaine publie la liste de ses expéditeurs. Comparez-la avec l\'origine de chaque message.',
        // The honest server must not slip into the report after step 2.
        check: (ctx) => !pasted(report(ctx)) && portKept(ctx) && hasServer(ctx) && hasSender(ctx),
        warn: (ctx) => kept(ctx, [portKept, serverKept])
          ?? (mentions(report(ctx), CASE.goodServer) ? 'L\'empreinte de la caisse est la bonne. Ne gardez que le serveur qui ne correspond pas.' : undefined)
          ?? (mentions(report(ctx), CASE.allowed) ? 'Cette adresse a le droit d\'écrire : elle est dans la liste du domaine. Ne gardez que l\'autre.' : undefined),
      },
      {
        instruction: '**La réparation.** Fermez le port de la première faille avec le pare-feu. Le site et SSH doivent rester ouverts.',
        instructionByEnv: { macos: '**La réparation.** Le pare-feu d\'un Mac ne ferme pas un port précis : la base devra écouter sur `127.0.0.1`. En attendant, protégez la machine : pare-feu allumé et mode furtif.', windows: '**La réparation.** Ajoutez une règle qui bloque le port de la première faille, en entrée.' },
        hint: 'D\'abord les règles, ensuite l\'interrupteur.',
        hintByEnv: { macos: 'Deux réglages, avec les droits d\'administrateur.', windows: 'Une règle qui bloque gagne contre celle qui autorise.' },
        check: (ctx) => closed(ctx.state, ctx.env, CASE.port),
        warn: (ctx) => {
          if (ctx.env === 'macos') return macFirewall(ctx.state).enabled !== macFirewall(ctx.state).stealth ? 'Un des deux réglages est fait. Il manque l\'autre.' : undefined;
          if (ctx.env === 'windows') return doorsBlocked(ctx.state) ? DOORS_BLOCKED : /netfirewallrule/i.test(ctx.command) && !/^get/i.test(ctx.command.trim()) ? 'Le port n\'est pas encore bloqué. Il faut une règle active, en entrée, en TCP, sur ce port, avec l\'action `Block`.' : undefined;
          const { active, rules } = ufwOf(ctx.state);
          if (active && !doorsReady(ctx.state)) return 'Le pare-feu est allumé, mais SSH ou le site est coupé. Ajoutez vite la règle qui manque.';
          if (active) return 'Une règle ou le réglage par défaut laisse encore passer ce port. Relisez les règles.';
          return rules.length ? 'Les règles se préparent, mais le pare-feu est encore éteint.' : undefined;
        },
      },
    ],
    setup: bookshop,
    successMessage: 'Audit terminé ! Une base de données trop visible, un serveur à contrôler, une fraude à signaler, et une machine mieux protégée. Trois lignes claires valent mieux que trente pages : la librairie peut agir dès ce midi.',
  },
};
