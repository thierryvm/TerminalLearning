/** « Sécurité réseau », the mission of the hacked PC in English. Guarded by src/test/i18n/lessons.test.ts. */
import type { ModuleBody } from './types';

export const SECURITE_RESEAU_3_EN: ModuleBody['lessons'] = {
  'pc-pirate': {
    description: 'The mouse moves on its own: cut the network, keep the evidence, stop the intruder and save your data',
    blocks: [
      {
        content:
          'This morning, a “technician” called you. They talked about a virus, and had you install a remote help tool: often real software, such as AnyDesk or TeamViewer, that the antivirus lets through. Since then, the mouse has been moving on its own. It is a very common scam. Breathe: there is an order to follow, and it fits in six words.\n\n**Cut, note, stop, save, warn, reinstall.**\n\nThe terminal helps you with the first four. It can **not** promise you that a PC is clean again: that is the job of the last one.',
      },
      {
        content:
          '**1. Cut the network, without switching off.** Without a network, the intruder no longer sees anything and no longer touches anything. The fastest way is still your hand: the Wi-Fi button, or the cable you unplug. Do not switch the PC off: what is running right now is evidence, and it is erased at shutdown.\n\nIn the terminal, `nmcli` controls the network.\n• `nmcli networking`: says whether the network is on (`enabled`) or cut (`disabled`).\n• `nmcli networking on`: turns it on. The opposite of `on` is `off`.',
        contentByEnv: {
          macos:
            '**1. Cut the network, without switching off.** Without a network, the intruder no longer sees anything and no longer touches anything. The fastest way is still your hand: the Wi-Fi icon at the top of the screen, or the cable you unplug. Do not switch the Mac off: what is running right now is evidence, and it is erased at shutdown.\n\nIn the terminal, `networksetup` controls the network. On a Mac laptop, the Wi-Fi card is almost always called `en0`.\n• `networksetup -listallhardwareports`: gives the name of each card, on the `Device` line.\n• `networksetup -getairportpower en0`: says whether the Wi-Fi is on.\n• `networksetup -setairportpower en0 on`: turns it on. The opposite of `on` is `off`.',
          windows:
            '**1. Cut the network, without switching off.** Without a network, the intruder no longer sees anything and no longer touches anything. The fastest way is still your hand: airplane mode, or the cable you unplug. Do not switch the PC off: what is running right now is evidence, and it is erased at shutdown.\n\nThree commands deal with the network cards.\n• `Get-NetAdapter`: shows them all. The `Status` column says `Up` for a card that is on.\n• `Enable-NetAdapter -Name "Ethernet"`: turns on the card with this name.\n• `Disable-NetAdapter -Name "Ethernet"`: turns it off. Windows then asks you to confirm. Copy the exact name of **your** card.\n\nOn a real PC, you have to open PowerShell as administrator.',
        },
      },
      {
        content:
          '**2. Note who is there.** Go back to the lesson on ports. Two signs matter: a program that **waits** for orders, and a program that **talks** to a faraway address. `sudo ss -tnp` shows the current connections. Add `-l` to see the ports that wait. After the cut, the connections stay on screen for a while.\n\n**Seeing nothing proves nothing.** Many tools call their own server, and leave the list soon after the cut. Look also at `ps aux`, and at your recent software.\n\nFor each name, three questions: do I know it? Did I install it myself? Is it normal that it can be reached from outside? A service on `127.0.0.1`, such as `cupsd` for the printer, only talks to your own machine.\n\nWrite down what you see **with the time**. Reminder: `>` replaces the whole file, `>>` adds at the end. `echo "minuteur, port 8080" > notes.txt`, then `date >> notes.txt`. The police and your bank will ask for this note.',
        contentByEnv: {
          macos:
            '**2. Note who is there.** Go back to the lesson on ports. Two signs matter: a program that **waits** for orders (`LISTEN`), and a program that **talks** to a faraway address (`ESTABLISHED`). `sudo lsof -i -P -n` shows both. After the cut, the connections stay on screen for a while.\n\n**Seeing nothing proves nothing.** Many tools call their own server, and leave the list soon after the cut. Look also at `ps aux`, and at your recent software.\n\nFor each name, three questions: do I know it? Did I install it myself? Is it normal that it can be reached from outside? A service on `127.0.0.1`, such as `cupsd` for the printer, only talks to your own machine.\n\nWrite down what you see **with the time**. Reminder: `>` replaces the whole file, `>>` adds at the end. `echo "minuteur, port 8080" > notes.txt`, then `date >> notes.txt`. The police and your bank will ask for this note.',
          windows:
            '**2. Note who is there.** Go back to the lesson on ports. When the card is cut, Windows forgets the current connections: the message `No MSFT_NetTCPConnection objects found` is then good news. A program that **waits** for orders keeps its port open, and `Get-NetTCPConnection -State Listen` still shows it. Its last column is a number: `Get-Process -Id 1044` gives the name of program 1044.\n\n**Seeing nothing proves nothing.** Many tools call their own server, and leave the list at the cut. Look also at your recent software, in Settings > Apps.\n\nFor each name, three questions: do I know it? Did I install it myself? Is it normal that it can be reached from outside? `svchost`, `System` and `lsass` are part of Windows: every PC has them.\n\nWrite down what you see **with the time**. Reminder: `>` replaces the whole file, `>>` adds at the end. `echo "minuteur, port 8080" > notes.txt`, then `Get-Date >> notes.txt`. The police and your bank will ask for this note.',
        },
      },
      {
        content:
          '**3. Stop it, then prevent its return.** A program is stopped by its number, written after `pid=` in the list of ports. For `pid=4087`, it is `kill 4087`. Check with `ps aux` that it does not come back at once. Many intruders start again every time the PC is switched on. The programs that start with your session have a small file in `~/.config/autostart`, a hidden folder. For example, `minuteur.desktop` starts a timer.\n\nDo not delete the file of the intruder: **move it**, it will serve as evidence. For an annoying timer, you would do `mkdir de-cote`, then `mv ~/.config/autostart/minuteur.desktop de-cote/`.\n\nIt is not the only hiding place. `crontab -l` shows the scheduled tasks, and answers `no crontab` when there are none. Other intruders hide among the services of the system, and some appear nowhere.',
        contentByEnv: {
          macos:
            '**3. Stop it, then prevent its return.** A program is stopped by its number, in the `PID` column of the list of ports: `kill 4087` stops program 4087. Check with `ps aux` that it does not come back at once. Many intruders start again every time the Mac is switched on. The programs that start with your session have a small file in `~/Library/LaunchAgents`. For example, `com.minuteur.agent.plist` starts a timer.\n\nDo not delete the file of the intruder: **move it**, it will serve as evidence. For an annoying timer, you would do `mkdir de-cote`, then `mv ~/Library/LaunchAgents/com.minuteur.agent.plist de-cote/`.\n\nIt is not the only hiding place. Look also at System Settings > General > Login Items, and know that some intruders appear nowhere.',
          windows:
            '**3. Stop it, then prevent its return.** A program is stopped by its number, the one in the `OwningProcess` column: `Stop-Process -Id 4087` stops program 4087. But many intruders start again every time the PC is switched on. The programs that start with your session have a small file in the **Startup** folder. Its path is long, and it contains spaces: keep the quotes.\n\n`Get-ChildItem "AppData\\Roaming\\Microsoft\\Windows\\Start Menu\\Programs\\Startup"`\n\nDo not delete the file of the intruder: **move it**, it will serve as evidence. For an annoying `minuteur.cmd`, you would go to this folder with `cd`, do `mkdir ~\\de-cote`, then `Move-Item minuteur.cmd ~\\de-cote`.\n\nIt is not the only hiding place. The Task Manager (Startup apps tab) shows others, and some intruders appear nowhere.',
        },
      },
      {
        content:
          '**4. Save your data.** You are going to erase this PC. First copy your **own** files, photos and documents, to a **blank** USB key. A key that is plugged in appears in `/media`, under your name. `cp -r musique /media/user/MA-CLE/` would copy a whole folder to it.\n\n• **Your note too**: erasing the PC would take it away.\n• **Not your whole home folder**: the installer of the intruder may be sleeping there, and it would travel with the rest.\n• **Not your usual backup disk**: plugged into a hacked PC, it can be damaged in turn. Unplug it right away.\n• Before opening the key again elsewhere, have it scanned by an antivirus.',
        contentByEnv: {
          macos:
            '**4. Save your data.** You are going to erase this Mac. First copy your **own** files, photos and documents, to a **blank** USB key. A key that is plugged in appears in `/Volumes`, under its name. `cp -r musique /Volumes/MA-CLE/` would copy a whole folder to it.\n\n• **Your note too**: erasing the PC would take it away.\n• **Not your whole home folder**: the installer of the intruder may be sleeping there, and it would travel with the rest.\n• **Not your Time Machine disk**: plugged into a hacked Mac, it can be damaged in turn. Unplug it right away.\n• Before opening the key again elsewhere, have it scanned by an antivirus.',
          windows:
            '**4. Save your data.** You are going to erase this PC. First copy your **own** files, photos and documents, to a **blank** USB key. A key that is plugged in gets a letter, often `E:`. `Get-PSDrive` shows the letters in use, and `Copy-Item musique E:\\ -Recurse` would copy a whole folder to it.\n\n• **Your note too**: erasing the PC would take it away.\n• **Not your whole home folder**: the installer of the intruder may be sleeping there, and it would travel with the rest.\n• **Not your usual backup disk**: plugged into a hacked PC, it can be damaged in turn. Unplug it right away.\n• Before opening the key again elsewhere, have it scanned by an antivirus.',
        },
      },
      {
        content:
          '**5. Warn, from another device.** On the hacked PC, the intruder may be reading what you type. Take your phone.\n• **The bank first**, if you showed a code or opened your account. In Belgium, Fraudstop answers day and night on 078 170 170. Elsewhere, the number is on the back of your card.\n• **The passwords**, starting with the one of your email: it lets you change all the others. Turn on **two-factor authentication** everywhere, a second code on top of the password.\n• **The police**: file a complaint with your notes, **before** you erase the PC: they may want to examine it. In France, 17Cyber.gouv.fr guides you day and night.\n• **Your friends and family**: the intruder may write to them in your name.\n\nNever pay a ransom: nothing guarantees that you will get your files back.',
      },
      {
        content:
          '**At work, the rule changes.** Cut the network, then call the IT department right away. Touch nothing else, even to help. The traces will tell them how the intruder got in, and which other machines they visited.',
      },
      {
        content:
          '**6. A quiet PC is not a healthy PC.** A serious intruder leaves several doors. An antivirus can miss one, and so can the terminal. The only safe fresh start: reinstall the system and all its updates, **before** putting your data back. Use a backup from before the attack when you have one. If this is too much for you, leave it to a repair shop, with your notes.',
      },
      {
        content:
          '**The same scene, seen by the attacker.** In the Ethical hacking path, you learn to look for a way in, then to prove it. A real criminal adds one step: **persistence**, the art of staying. A port that waits is their door. A startup file is their key under the doormat. That is why you searched exactly there.',
      },
      {
        content:
          '**The day before, rather than the day after.** Three copies of your data, on two different media, one of them far from home: this is the 3-2-1 rule. Unplug the backup disk between two copies. And remember this: neither Microsoft, nor your bank, nor the police calls you out of the blue to take control of your PC.',
      },
    ],
    exercise: {
      instruction: 'Take back control, in order: cut, note, stop, set aside, save.',
      hint: 'One step at a time. The theory shows each move on another example.',
      steps: [
        {
          instruction: '**Cut.** Someone is holding your mouse at this very moment. Cut the network of your PC, without switching it off.',
          hint: 'The theory shows how to turn the network **on**. Do the opposite.',
          hintByEnv: { macos: 'The theory shows how to turn the Wi-Fi **on**. Do the opposite, on the same card.', windows: 'First show your cards to read their name. The one that is on has to be turned off.' },
        },
        {
          instruction: '**Note.** A program you do not know is waiting for orders from outside. Write its name **and the time** in `incident.md`, in your home folder.',
          hint: 'List the ports that wait, with their program. Ignore firefox, photosync, and everything on `127.0.0.1`: the one that remains is the intruder.',
          hintByEnv: { windows: 'List the ports that wait, then ask for the name of each number. Rule out what is part of Windows.' },
        },
        {
          instruction: '**Stop.** The intruder is spotted and noted. Stop it.',
          hint: 'You need its number: it was in the same list as its name.',
        },
        {
          instruction: '**Set aside.** At every start-up, it would come back. Find the file that starts it again, and put it in a new folder `quarantaine`, in your home folder.',
          hint: 'Look in the folder of the programs that start with your session. Create the folder before moving the file.',
        },
        {
          instruction: '**Save.** This PC will be erased. Copy to the USB key your `photos` and `Documents` folders, and your note `incident.md`. Nothing of the intruder.',
          hint: 'The address of the key is in the welcome message. Copying a folder needs an option.',
        },
      ],
      successMessage: 'Well done, you are back in control! The intruder is cut off, noted, stopped, and your photos, your documents and your note are safe. On a real PC, two moves remain: warn from your phone, then reinstall before plugging the network back in.',
    },
  },
};
