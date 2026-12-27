/** « Dépanner un poste », lesson 3: a service that stopped, started again, and the proof that it runs. */
import type { Lesson } from '../curriculum';
import { printerDown } from '../depannageSetup';
import { printsAgain, startTrouble, stateShown } from './depannageChecks';

export const services: Lesson = {
  id: 'services',
  title: 'Les services — Relancer ce qui s\'est arrêté',
  description: 'L\'imprimante ne sort plus rien : trouver le programme de fond qui s\'est arrêté, le relancer, et prouver qu\'il tourne',
  blocks: [
    {
      type: 'text',
      content:
        'Un **service** est un programme sans fenêtre, lancé par la machine elle-même. Personne ne le voit, jusqu\'au jour où il s\'arrête : plus d\'impression, plus de son, plus de sauvegarde. L\'utilisateur dit « l\'imprimante est cassée ». Le technicien, lui, commence par regarder le service.',
    },
    {
      type: 'text',
      content:
        '**Un seul outil : `systemctl`.** On lui donne une action, puis un service.\n• `systemctl status cron` : comment va-t-il, depuis quand, et ses dernières lignes de journal.\n• `systemctl --failed` : tous les services tombés en erreur.\n• `sudo systemctl start cron` le démarre, `stop` l\'arrête, `restart` l\'arrête puis le redémarre.\n• `sudo systemctl enable cron` : il démarrera tout seul avec la machine. `enable --now` le démarre aussi tout de suite.\n\nLire est permis à tous. Agir demande `sudo`. L\'impression, sous Linux, s\'appelle `cups`.',
      contentByEnv: {
        macos:
          '**Un seul outil : `launchctl`.** Les services du système se lisent et se relancent en administrateur.\n• `sudo launchctl list` : une ligne par service. D\'abord son numéro de processus, ou un tiret `-` s\'il ne tourne pas ; puis comment il s\'est terminé la dernière fois, `0` quand tout va bien ; enfin son nom. La liste est longue : filtrez-la avec `grep`. Un tiret seul n\'est pas une panne : macOS lance certains services à la demande. Un tiret suivi d\'un autre nombre que `0`, oui.\n• `sudo launchctl kickstart -k system/com.openssh.sshd` relance un service, ici celui des connexions SSH. `-k` arrête l\'ancien s\'il tourne encore, et le nom s\'écrit après `system/`. macOS protège quelques services et refuse d\'y toucher.\n\nL\'impression s\'appelle `cups`, sur un Mac comme sous Linux. Son nom complet est `org.cups.cupsd`.',
        windows:
          '**Une famille de commandes, `…-Service`.** On leur donne le nom du service.\n• `Get-Service W32Time` : tourne-t-il ? `Running` veut dire oui, `Stopped` non.\n• `Start-Service W32Time` le démarre, `Stop-Service` l\'arrête, `Restart-Service` fait les deux.\n• `Set-Service W32Time -StartupType Automatic` : il démarrera tout seul avec Windows. Avec `-Status Running` en plus, il démarre aussi tout de suite. Un service `Disabled`, lui, refuse de démarrer.\n\nLire est permis à tous. Agir demande un PowerShell ouvert **en administrateur** : c\'est le cas ici. L\'impression, sous Windows, s\'appelle `Spooler`.',
      },
    },
    {
      type: 'code',
      content: '$ systemctl is-active cron\nactive\n\n$ systemctl is-enabled cron\nenabled',
      contentByEnv: {
        macos: '$ sudo launchctl list | grep timed\n131\t0\tcom.apple.timed',
        windows: 'PS> Get-Service W32Time\n\nStatus   Name               DisplayName\n------   ----               -----------\nStopped  W32Time            Windows Time\n\nPS> Get-Service W32Time | Select-Object Name, StartType\n\nName    StartType\n----    ---------\nW32Time    Manual',
      },
      label: 'Tourne-t-il ? Démarre-t-il tout seul ?',
      labelByEnv: { macos: 'Un service qui tourne : numéro 131, aucune erreur' },
    },
    {
      type: 'info',
      content:
        '**Deux questions différentes.** « Tourne-t-il maintenant ? » et « démarrera-t-il au prochain allumage ? ». Un service relancé mais pas activé marche aujourd\'hui, et la même personne vous rappelle demain matin.',
      contentByEnv: {
        macos:
          '**Deux questions différentes.** « Tourne-t-il maintenant ? » et « pourquoi s\'est-il arrêté ? ». macOS relance seul la plupart de ses services. Quand l\'un d\'eux retombe chaque jour, le relancer ne suffit plus : l\'application Console montre ce qu\'il a écrit juste avant de s\'arrêter.',
      },
    },
    {
      type: 'text',
      content:
        '**Tourner n\'est pas répondre.** Un service peut être actif et ne servir à rien : un site peut tourner et refuser tout le monde. Sur un serveur, on pose donc la question comme un visiteur : `curl localhost` demande la page d\'accueil du site de la machine elle-même, dont le nom est toujours `localhost`. La page s\'affiche en texte : le site répond. `Failed to connect` : personne n\'écoute, le service est arrêté. `403 Forbidden` : il répond, mais n\'a pas le droit de lire la page.',
      contentByEnv: {
        windows:
          '**Tourner n\'est pas répondre.** Un service peut être actif et ne servir à rien : l\'impression tourne, mais la file est bloquée. Après l\'état du service, faites toujours l\'essai que ferait l\'utilisateur : imprimer une page, ouvrir le site, envoyer le message.',
      },
    },
    {
      type: 'warning',
      content:
        'Un service qui retombe n\'est pas réparé. Lisez toujours **pourquoi** il s\'est arrêté : `systemctl status` montre ses dernières lignes, `sudo journalctl -u cron` toutes les autres. Et n\'arrêtez jamais un service que vous ne connaissez pas : d\'autres en dépendent peut-être.',
      contentByEnv: {
        macos:
          'N\'arrêtez jamais un service que vous ne connaissez pas : d\'autres en dépendent peut-être. Et prévenez la personne avant de relancer l\'impression : les documents en cours d\'envoi devront parfois être renvoyés.',
        windows:
          'Un service qui retombe n\'est pas réparé. Lisez toujours **pourquoi** il s\'est arrêté : le journal `System` garde une erreur du `Service Control Manager` à l\'heure exacte de la panne. Et n\'arrêtez jamais un service que vous ne connaissez pas : d\'autres en dépendent peut-être.',
      },
    },
    {
      type: 'tip',
      content:
        'Si l\'impression retombe aussitôt relancée, un document abîmé bloque souvent la file d\'attente. Videz la file, puis relancez le service. C\'est l\'une des pannes les plus fréquentes d\'un bureau.',
    },
  ],
  exercise: {
    instruction: 'À l\'état civil, plus rien ne sort de l\'imprimante depuis 8 h 41. Le câble et le papier sont bons. Occupez-vous du service d\'impression.',
    hint: 'Regardez, agissez, vérifiez : trois étapes, trois commandes.',
    steps: [
      {
        instruction: 'Dans quel état est le service d\'impression ? Affichez-le.',
        hint: 'La théorie montre comment lire l\'état d\'un service, et comment s\'appelle celui de l\'impression.',
        check: (ctx) => stateShown(ctx) !== undefined,
        warn: (ctx) =>
          ctx.env === 'macos' && /launchctl list/.test(ctx.command) && !/sudo/.test(ctx.command)
            ? 'Sans les droits d\'administrateur, vous ne voyez que vos propres programmes. Recommencez avec `sudo` devant.'
            : startTrouble(ctx),
      },
      {
        instruction: 'Il s\'est arrêté à 8 h 41. Remettez-le en marche.',
        instructionByEnv: { macos: 'Il est arrêté, sur une erreur. Remettez-le en marche.', windows: 'Il est arrêté. Remettez-le en marche.' },
        hint: 'Une action, puis le nom du service. Agir demande les droits d\'administrateur.',
        hintByEnv: { macos: 'L\'action qui relance un service attend son nom complet, après `system/`.', windows: 'Même famille de commandes, un autre verbe au début.' },
        check: ({ state, env }) => printsAgain(state, env),
        warn: startTrouble,
      },
      {
        instruction: 'Aucun message ? C\'est bon signe, mais ce n\'est pas une preuve. Affichez de nouveau l\'état du service.',
        hint: 'La commande de la première étape : la flèche du haut la rappelle.',
        check: (ctx) => printsAgain(ctx.state, ctx.env) && stateShown(ctx) === 'on',
        warn: (ctx) => (printsAgain(ctx.state, ctx.env) ? startTrouble(ctx) : 'Le service est de nouveau arrêté. Relancez-le, puis affichez son état.'),
      },
    ],
    setup: printerDown,
    successMessage: 'L\'imprimante repart ! Vous avez regardé avant d\'agir, puis vérifié après : c\'est ce qui sépare une réparation d\'un coup de chance. Si le service retombe demain, la prochaine question sera : pourquoi ?',
  },
};
