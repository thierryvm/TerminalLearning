/**
 * Mission « Mon PC est piraté, je fais quoi ? » : cut the network, note, stop,
 * set aside, save. The advice follows the CCB (« Premiers secours en cas de
 * cyberattaque »), Safeonweb and the NCSC, read on 26 December 2026.
 * English in i18n/lessons/securite-reseau-3.ts (same blocks, same order).
 */
import type { Lesson } from '../curriculum';
import { invaded } from '../piratageSetup';
import { homeDirExists, inHomeDir, printed, printedError } from '../exerciseSteps';
import { isOffline } from '../commands/activity';
import { misplaced, PASTED, pasted } from './reseauChecks';
import {
  backOnline, dataLost, hasClue, hasTime, incident, infectedFolders, infectedKey, intruderAway, intruderLost, INCIDENT, missingOnKey, nameBack, noteOnKey, noteOverwritten, photosyncLost, onlineAgain, quarantineInStartup, quarantineIsFile, running, saved, startupFolder, startupKept, startupMoved, stoppedIntruder, stoppedOwn, wrongName,
} from './piratageChecks';

const NOTE_GONE = '`incident.md` ne dit plus le nom de l\'intrus et l\'heure. Réécrivez-les : c\'est votre preuve.';

export const missionPiratage: Lesson = {
  id: 'pc-pirate',
  title: 'Mission — Mon PC est piraté, je fais quoi ?',
  description: 'La souris bouge toute seule : couper le réseau, garder la preuve, arrêter l\'intrus et sauver ses données',
  blocks: [
    {
      type: 'text',
      content:
        'Ce matin, un « technicien » vous a appelé. Il a parlé d\'un virus, et vous a fait installer un outil d\'aide à distance : souvent un vrai logiciel, comme AnyDesk ou TeamViewer, que l\'antivirus laisse passer. Depuis, la souris bouge toute seule. C\'est une arnaque très courante. Respirez : il y a un ordre à suivre, et il tient en six mots.\n\n**Couper, noter, arrêter, sauver, prévenir, réinstaller.**\n\nLe terminal vous aide pour les quatre premiers. Il ne peut **pas** vous garantir qu\'un PC est redevenu propre : c\'est le rôle du dernier.',
    },
    {
      type: 'text',
      content:
        '**1. Couper le réseau, sans éteindre.** Sans réseau, l\'intrus ne voit plus rien et ne touche plus à rien. Le plus rapide reste la main : le bouton du Wi-Fi, ou le câble que l\'on débranche. N\'éteignez pas le PC : ce qui tourne en ce moment est une trace, et elle s\'efface à l\'arrêt.\n\nAu terminal, `nmcli` règle le réseau.\n• `nmcli networking` : dit si le réseau est allumé (`enabled`) ou coupé (`disabled`).\n• `nmcli networking on` : l\'allume. L\'inverse de `on` est `off`.',
      contentByEnv: {
        macos:
          '**1. Couper le réseau, sans éteindre.** Sans réseau, l\'intrus ne voit plus rien et ne touche plus à rien. Le plus rapide reste la main : l\'icône du Wi-Fi en haut de l\'écran, ou le câble que l\'on débranche. N\'éteignez pas le Mac : ce qui tourne en ce moment est une trace, et elle s\'efface à l\'arrêt.\n\nAu terminal, `networksetup` règle le réseau. Sur un Mac portable, la carte Wi-Fi s\'appelle presque toujours `en0`.\n• `networksetup -listallhardwareports` : donne le nom de chaque carte, à la ligne `Device`.\n• `networksetup -getairportpower en0` : dit si le Wi-Fi est allumé.\n• `networksetup -setairportpower en0 on` : l\'allume. L\'inverse de `on` est `off`.',
        windows:
          '**1. Couper le réseau, sans éteindre.** Sans réseau, l\'intrus ne voit plus rien et ne touche plus à rien. Le plus rapide reste la main : le mode avion, ou le câble que l\'on débranche. N\'éteignez pas le PC : ce qui tourne en ce moment est une trace, et elle s\'efface à l\'arrêt.\n\nTrois commandes s\'occupent des cartes réseau.\n• `Get-NetAdapter` : les montre toutes. La colonne `Status` dit `Up` pour une carte allumée.\n• `Enable-NetAdapter -Name "Ethernet"` : allume la carte qui porte ce nom.\n• `Disable-NetAdapter -Name "Ethernet"` : l\'éteint. Windows demande alors de confirmer. Recopiez le nom exact de **votre** carte.\n\nSur un vrai PC, il faut ouvrir PowerShell en administrateur.',
      },
    },
    {
      type: 'text',
      content:
        '**2. Noter qui est là.** Reprenez la leçon sur les ports. Deux signes comptent : un programme qui **attend** des ordres, et un programme qui **parle** à une adresse au loin. `sudo ss -tnp` montre les connexions en cours. Ajoutez `-l` pour voir les ports qui attendent. Après la coupure, les connexions restent affichées un moment.\n\n**Ne rien voir ne prouve rien.** Beaucoup d\'outils appellent eux-mêmes leur serveur, et sortent de la liste peu après la coupure. Regardez aussi `ps aux`, et vos logiciels récents.\n\nPour chaque nom, trois questions : est-ce que je le connais ? Est-ce moi qui l\'ai installé ? Est-ce normal qu\'on puisse l\'atteindre de l\'extérieur ? Un service en `127.0.0.1`, comme `cupsd` pour l\'imprimante, ne parle qu\'à votre machine.\n\nÉcrivez ce que vous voyez **avec l\'heure**. Rappel : `>` remplace tout le fichier, `>>` ajoute à la fin. `echo "minuteur, port 8080" > notes.txt`, puis `date >> notes.txt`. La police et votre banque demanderont cette note.',
      contentByEnv: {
        macos:
          '**2. Noter qui est là.** Reprenez la leçon sur les ports. Deux signes comptent : un programme qui **attend** des ordres (`LISTEN`), et un programme qui **parle** à une adresse au loin (`ESTABLISHED`). `sudo lsof -i -P -n` montre les deux. Après la coupure, les connexions restent affichées un moment.\n\n**Ne rien voir ne prouve rien.** Beaucoup d\'outils appellent eux-mêmes leur serveur, et sortent de la liste peu après la coupure. Regardez aussi `ps aux`, et vos logiciels récents.\n\nPour chaque nom, trois questions : est-ce que je le connais ? Est-ce moi qui l\'ai installé ? Est-ce normal qu\'on puisse l\'atteindre de l\'extérieur ? Un service en `127.0.0.1`, comme `cupsd` pour l\'imprimante, ne parle qu\'à votre machine.\n\nÉcrivez ce que vous voyez **avec l\'heure**. Rappel : `>` remplace tout le fichier, `>>` ajoute à la fin. `echo "minuteur, port 8080" > notes.txt`, puis `date >> notes.txt`. La police et votre banque demanderont cette note.',
        windows:
          '**2. Noter qui est là.** Reprenez la leçon sur les ports. Quand la carte est coupée, Windows oublie les connexions en cours : le message `No MSFT_NetTCPConnection objects found` est alors une bonne nouvelle. Un programme qui **attend** des ordres garde son port ouvert, et `Get-NetTCPConnection -State Listen` le montre encore. Sa dernière colonne est un numéro : `Get-Process -Id 1044` donne le nom du programme 1044.\n\n**Ne rien voir ne prouve rien.** Beaucoup d\'outils appellent eux-mêmes leur serveur, et sortent de la liste à la coupure. Regardez aussi vos logiciels récents, dans Paramètres > Applications.\n\nPour chaque nom, trois questions : est-ce que je le connais ? Est-ce moi qui l\'ai installé ? Est-ce normal qu\'on puisse l\'atteindre de l\'extérieur ? `svchost`, `System` et `lsass` font partie de Windows : il y en a sur tous les PC.\n\nÉcrivez ce que vous voyez **avec l\'heure**. Rappel : `>` remplace tout le fichier, `>>` ajoute à la fin. `echo "minuteur, port 8080" > notes.txt`, puis `Get-Date >> notes.txt`. La police et votre banque demanderont cette note.',
      },
    },
    {
      type: 'text',
      content:
        '**3. Arrêter, puis empêcher le retour.** Un programme se stoppe par son numéro, écrit après `pid=` dans la liste des ports. Pour `pid=4087`, c\'est `kill 4087`. Vérifiez avec `ps aux` qu\'il ne revient pas aussitôt. Beaucoup d\'intrus se relancent à chaque allumage. Les programmes qui démarrent avec votre session ont un petit fichier dans `~/.config/autostart`, un dossier caché. Par exemple, `minuteur.desktop` lance un minuteur.\n\nNe supprimez pas le fichier de l\'intrus : **déplacez-le**, il servira de preuve. Pour un minuteur gênant, on ferait `mkdir de-cote`, puis `mv ~/.config/autostart/minuteur.desktop de-cote/`.\n\nCe n\'est pas la seule cachette. `crontab -l` montre les tâches programmées, et répond `no crontab` quand il n\'y en a pas. D\'autres intrus se cachent parmi les services du système, et certains n\'apparaissent nulle part.',
      contentByEnv: {
        macos:
          '**3. Arrêter, puis empêcher le retour.** Un programme se stoppe par son numéro, dans la colonne `PID` de la liste des ports : `kill 4087` arrête le programme 4087. Vérifiez avec `ps aux` qu\'il ne revient pas aussitôt. Beaucoup d\'intrus se relancent à chaque allumage. Les programmes qui démarrent avec votre session ont un petit fichier dans `~/Library/LaunchAgents`. Par exemple, `com.minuteur.agent.plist` lance un minuteur.\n\nNe supprimez pas le fichier de l\'intrus : **déplacez-le**, il servira de preuve. Pour un minuteur gênant, on ferait `mkdir de-cote`, puis `mv ~/Library/LaunchAgents/com.minuteur.agent.plist de-cote/`.\n\nCe n\'est pas la seule cachette. Regardez aussi Réglages Système > Général > Ouverture, et sachez que certains intrus n\'apparaissent nulle part.',
        windows:
          '**3. Arrêter, puis empêcher le retour.** Un programme se stoppe par son numéro, celui de la colonne `OwningProcess` : `Stop-Process -Id 4087` arrête le programme 4087. Mais beaucoup d\'intrus se relancent à chaque allumage. Les programmes qui démarrent avec votre session ont un petit fichier dans le dossier **Démarrage**. Son chemin est long, et il contient des espaces : gardez les guillemets.\n\n`Get-ChildItem "AppData\\Roaming\\Microsoft\\Windows\\Start Menu\\Programs\\Startup"`\n\nNe supprimez pas le fichier de l\'intrus : **déplacez-le**, il servira de preuve. Pour un `minuteur.cmd` gênant, on irait dans ce dossier avec `cd`, on ferait `mkdir ~\\de-cote`, puis `Move-Item minuteur.cmd ~\\de-cote`.\n\nCe n\'est pas la seule cachette. Le Gestionnaire des tâches (onglet Démarrage) en montre d\'autres, et certains intrus n\'apparaissent nulle part.',
      },
    },
    {
      type: 'text',
      content:
        '**4. Sauver ses données.** Vous allez effacer ce PC. Copiez d\'abord vos **propres** fichiers, photos et documents, sur une clé USB **vierge**. Une clé branchée apparaît dans `/media`, sous votre nom. `cp -r musique /media/user/MA-CLE/` y copierait un dossier entier.\n\n• **Votre note aussi** : l\'effacement l\'emporterait.\n• **Pas tout votre dossier personnel** : l\'installateur de l\'intrus y dort peut-être, et il voyagerait avec le reste.\n• **Pas votre disque de sauvegarde habituel** : s\'il est branché sur un PC piraté, il peut être abîmé à son tour. Débranchez-le tout de suite.\n• Avant de rouvrir la clé ailleurs, faites-la analyser par un antivirus.',
      contentByEnv: {
        macos:
          '**4. Sauver ses données.** Vous allez effacer ce Mac. Copiez d\'abord vos **propres** fichiers, photos et documents, sur une clé USB **vierge**. Une clé branchée apparaît dans `/Volumes`, sous son nom. `cp -r musique /Volumes/MA-CLE/` y copierait un dossier entier.\n\n• **Votre note aussi** : l\'effacement l\'emporterait.\n• **Pas tout votre dossier personnel** : l\'installateur de l\'intrus y dort peut-être, et il voyagerait avec le reste.\n• **Pas votre disque Time Machine** : s\'il est branché sur un Mac piraté, il peut être abîmé à son tour. Débranchez-le tout de suite.\n• Avant de rouvrir la clé ailleurs, faites-la analyser par un antivirus.',
        windows:
          '**4. Sauver ses données.** Vous allez effacer ce PC. Copiez d\'abord vos **propres** fichiers, photos et documents, sur une clé USB **vierge**. Une clé branchée reçoit une lettre, souvent `E:`. `Get-PSDrive` montre les lettres présentes, et `Copy-Item musique E:\\ -Recurse` y copierait un dossier entier.\n\n• **Votre note aussi** : l\'effacement l\'emporterait.\n• **Pas tout votre dossier personnel** : l\'installateur de l\'intrus y dort peut-être, et il voyagerait avec le reste.\n• **Pas votre disque de sauvegarde habituel** : s\'il est branché sur un PC piraté, il peut être abîmé à son tour. Débranchez-le tout de suite.\n• Avant de rouvrir la clé ailleurs, faites-la analyser par un antivirus.',
      },
    },
    {
      type: 'text',
      content:
        '**5. Prévenir, depuis un autre appareil.** Sur le PC piraté, l\'intrus lit peut-être ce que vous tapez. Prenez votre téléphone.\n• **La banque d\'abord**, si vous avez montré un code ou ouvert votre compte. En Belgique, Fraudstop répond jour et nuit au 078 170 170. Ailleurs, le numéro est au dos de votre carte.\n• **Les mots de passe**, en commençant par celui de votre messagerie : il permet de changer tous les autres. Activez partout la **double authentification**, un second code en plus du mot de passe.\n• **La police** : déposez plainte avec vos notes, **avant** d\'effacer le PC : elle peut vouloir l\'examiner. En France, 17Cyber.gouv.fr vous guide jour et nuit.\n• **Vos proches** : l\'intrus peut leur écrire en votre nom.\n\nNe payez jamais une rançon : rien ne garantit que vous retrouverez vos fichiers.',
    },
    {
      type: 'warning',
      content:
        '**Au travail, la règle change.** Coupez le réseau, puis appelez tout de suite le service informatique. Ne touchez à rien d\'autre, même pour aider. Les traces leur diront par où l\'intrus est entré, et quelles autres machines il a visitées.',
    },
    {
      type: 'warning',
      content:
        '**6. Un PC calme n\'est pas un PC sain.** Un intrus sérieux laisse plusieurs portes. Un antivirus peut en manquer une, et le terminal aussi. La seule remise à neuf sûre : réinstaller le système et toutes ses mises à jour, **avant** de remettre vos données. Prenez une sauvegarde qui date d\'avant l\'attaque quand vous en avez une. Si c\'est trop pour vous, confiez-le à un réparateur, avec vos notes.',
    },
    {
      type: 'info',
      content:
        '**La même scène, vue par l\'attaquant.** Dans le parcours Hacking éthique, vous apprenez à chercher une entrée, puis à la prouver. Un vrai pirate ajoute une étape : la **persistance**, l\'art de rester. Un port qui attend, c\'est sa porte. Un fichier de démarrage, c\'est sa clé sous le paillasson. Voilà pourquoi vous avez cherché exactement là.',
    },
    {
      type: 'tip',
      content:
        '**La veille, plutôt que le lendemain.** Trois copies de vos données, sur deux supports différents, dont une loin de chez vous : c\'est la règle 3-2-1. Débranchez le disque de sauvegarde entre deux copies. Et retenez ceci : ni Microsoft, ni votre banque, ni la police ne vous appelle à l\'improviste pour prendre la main sur votre PC.',
    },
  ],
  exercise: {
    instruction: 'Reprenez la main, dans l\'ordre : couper, noter, arrêter, mettre de côté, sauver.',
    hint: 'Une étape à la fois. La théorie montre chaque geste sur un autre exemple.',
    steps: [
      {
        instruction: '**Couper.** Quelqu\'un tient votre souris en ce moment même. Coupez le réseau de votre PC, sans l\'éteindre.',
        hint: 'La théorie montre comment **allumer** le réseau. Faites l\'inverse.',
        hintByEnv: { macos: 'La théorie montre comment **allumer** le Wi-Fi. Faites l\'inverse, sur la même carte.', windows: 'Affichez d\'abord vos cartes pour lire leur nom. Celle qui est allumée est à éteindre.' },
        check: ({ state }) => isOffline(state),
        warn: (ctx) => {
          const { command, lines } = ctx;
          if (/Operation not permitted|permission denied/.test(printed(lines))) return 'Le système refuse : cette façon de faire demande `sudo`.';
          if (stoppedIntruder(ctx)) return 'L\'intrus est arrêté, mais trop tôt : tant que le réseau est allumé, il peut revenir. Coupez le réseau. Son nom est encore plus haut dans le terminal.';
          if (/No MSFT_NetAdapter objects/.test(printed(lines))) return 'Aucune carte ne porte ce nom. `Get-NetAdapter` montre les vrais.';
          return /^(?:sudo\s+)?(?:kill|killall|pkill|stop-process|taskkill|shutdown|poweroff|reboot|stop-computer|restart-computer)\b/i.test(command.trim()) ? 'Pas encore. D\'abord le réseau : tant qu\'il est allumé, l\'intrus peut réagir.' : undefined;
        },
      },
      {
        instruction: `**Noter.** Un programme que vous ne connaissez pas attend des ordres venus de l'extérieur. Écrivez son nom **et l'heure** dans \`${INCIDENT}\`, dans votre dossier personnel.`,
        hint: 'Listez les ports qui attendent, avec leur programme. Ignorez firefox, photosync, et tout ce qui est sur `127.0.0.1` : celui qui reste est l\'intrus.',
        hintByEnv: { windows: 'Listez les ports qui attendent, puis demandez le nom de chaque numéro. Écartez ce qui fait partie de Windows.' },
        check: (ctx) => !onlineAgain(ctx) && hasClue(ctx),
        warn: (ctx) => {
          if (onlineAgain(ctx)) return backOnline(ctx);
          const text = incident(ctx);
          if (pasted(text)) return PASTED;
          if (stoppedOwn(ctx)) return 'Vous venez d\'arrêter un programme à vous. Rien de grave : il repartira au prochain allumage. Pour l\'instant, n\'arrêtez rien : notez l\'intrus.';
          const wrong = wrongName(text);
          if (wrong === 'known') return 'Ce logiciel est à vous : le message d\'accueil le dit. Ne gardez que l\'intrus : un seul `>` réécrit toute la note.';
          if (wrong === 'system') return 'Ce programme fait partie du système. Ne gardez que l\'intrus : un seul `>` réécrit toute la note.';
          if (/tele\s?aide/i.test(text) && !hasTime(text)) return ctx.env === 'windows' ? 'C\'est lui ! Il manque l\'heure. `Get-Date` la donne, et `>>` l\'ajoute sans effacer le nom.' : 'C\'est lui ! Il manque l\'heure. `date` la donne, et `>>` l\'ajoute sans effacer le nom.';
          if (noteOverwritten(ctx)) return 'L\'heure est là, mais le nom a disparu : un seul `>` remplace tout le fichier. Ajoutez le nom avec `>>`.';
          if (text.trim()) return 'Il manque le nom du programme, tel que le système l\'affiche.';
          return misplaced(ctx, INCIDENT) ?? (running(ctx) ? undefined : 'Vous l\'avez arrêté avant de le noter : il n\'est plus dans la liste. Relisez son nom plus haut dans le terminal, ou cliquez sur « Réinitialiser ».');
        },
      },
      {
        instruction: '**Arrêter.** L\'intrus est repéré et noté. Arrêtez-le.',
        hint: 'Il faut son numéro : il était dans la même liste que son nom.',
        check: (ctx) => !onlineAgain(ctx) && hasClue(ctx) && !running(ctx),
        warn: (ctx) => (onlineAgain(ctx) ? backOnline(ctx) : !hasClue(ctx) ? NOTE_GONE : stoppedOwn(ctx) ? 'Vous venez d\'arrêter un programme à vous. Rien de grave : il repartira au prochain allumage. L\'intrus, lui, tourne encore. Relisez son numéro dans la liste des ports.' : undefined),
      },
      {
        instruction: '**Mettre de côté.** À chaque allumage, il reviendrait. Trouvez le fichier qui le relance, et rangez-le dans un nouveau dossier `quarantaine`, dans votre dossier personnel.',
        hint: 'Regardez dans le dossier des programmes qui démarrent avec votre session. Créez le dossier avant de déplacer le fichier.',
        check: (ctx) => !onlineAgain(ctx) && intruderAway(ctx) && startupKept(ctx),
        warn: (ctx) => {
          if (onlineAgain(ctx)) return backOnline(ctx);
          const file = quarantineIsFile(ctx);
          if (file === 'photosync') return `Ce fichier-là est celui de photosync, votre copie de photos, et il s'appelle maintenant \`quarantaine\`. Remettez-le à sa place avec \`${nameBack(ctx)}\`, puis créez le dossier \`quarantaine\`.`;
          if (file === 'other') return '`quarantaine` est un fichier, pas un dossier. Supprimez ce fichier, puis créez un dossier du même nom.';
          if (file) return `\`quarantaine\` est devenu un fichier : le dossier n'existait pas. Redonnez-lui son nom avec \`${nameBack(ctx)}\`, créez le dossier dans votre dossier personnel, puis rangez-le dedans.`;
          if (intruderLost(ctx)) return 'Le fichier de l\'intrus est supprimé, et la preuve avec. Cliquez sur « Réinitialiser » pour le retrouver, puis déplacez-le.';
          if (quarantineInStartup(ctx)) return 'Ce dossier `quarantaine` est à l\'intérieur du dossier de démarrage. Sortez-le de là : sa place est dans votre dossier personnel.';
          if (!startupKept(ctx) && photosyncLost(ctx)) return 'Le fichier de photosync, votre copie de photos, est supprimé. Cliquez sur « Réinitialiser » pour le retrouver : seul le fichier de l\'intrus doit bouger.';
          if (!startupKept(ctx)) return `Vous avez aussi déplacé le fichier de photosync, votre copie de photos. Remettez-le dans \`${startupFolder(ctx)}\`.`;
          if (startupMoved(ctx)) return homeDirExists(ctx.state, 'quarantaine') ? 'Le fichier n\'est plus au démarrage, mais il n\'est pas dans `quarantaine`. Rangez-le là.' : 'Le fichier a changé de place, mais le dossier `quarantaine` n\'est pas dans votre dossier personnel.';
          return homeDirExists(ctx.state, 'quarantaine') ? 'Le dossier est prêt. Le fichier qui relance l\'intrus est encore au démarrage.' : undefined;
        },
      },
      {
        instruction: '**Sauver.** Ce PC sera effacé. Copiez sur la clé USB vos dossiers `photos` et `Documents`, et votre note `incident.md`. Rien de l\'intrus.',
        hint: 'L\'adresse de la clé est dans le message d\'accueil. Une copie de dossier demande une option.',
        check: (ctx) => !onlineAgain(ctx) && saved(ctx) && noteOnKey(ctx) && !infectedKey(ctx),
        warn: (ctx) => {
          if (onlineAgain(ctx)) return backOnline(ctx);
          if (infectedKey(ctx)) return `L'intrus est arrivé sur la clé avec le reste. Supprimez-y ceci : ${infectedFolders(ctx)}. Ne copiez que vos deux dossiers et votre note.`;
          if (dataLost(ctx)) return 'Un de vos fichiers n\'existe plus, ni sur le PC, ni sur la clé. Cliquez sur « Réinitialiser » pour le retrouver, puis copiez sans rien supprimer.';
          if (saved(ctx)) return 'Vos photos et vos documents sont sur la clé. Il manque votre note `incident.md` : la police la demandera.';
          const missing = missingOnKey(ctx);
          if (missing === 'all' && noteOnKey(ctx)) return 'Votre note est sur la clé. Il manque vos photos et vos documents.';
          if (missing !== 'papers' && /\bpictures\b/i.test(ctx.command)) return 'Le dossier `Pictures` est vide : vos photos sont dans `photos`.';
          if (missing === 'all' && printedError(ctx.lines) && !inHomeDir(ctx.state)) return 'Vous êtes dans un autre dossier. `photos` et `Documents` sont dans votre dossier personnel : revenez-y avec `cd ~`.';
          return missing === 'all' ? (/^(?:sudo\s+)?(?:cp|copy|copy-item|mv|move|move-item|rsync)\b/i.test(ctx.command.trim()) ? 'Aucun de vos fichiers n\'est arrivé sur la clé. Vérifiez son adresse, puis l\'option qui copie un dossier avec son contenu.' : undefined) : missing === 'photos' ? 'Vos documents sont sur la clé. Il manque les photos.' : missing === 'papers' ? 'Vos photos sont sur la clé. Il manque les documents.' : 'La copie n\'est pas complète : il manque des fichiers sur la clé.';
        },
      },
    ],
    setup: invaded,
    successMessage: 'Bravo, vous avez repris la main ! L\'intrus est coupé, noté, arrêté, et vos photos, vos documents et votre note sont à l\'abri. Sur un vrai PC, il reste deux gestes : prévenir depuis votre téléphone, puis réinstaller avant de rebrancher le réseau.',
  },
};
