/** Module « Administrer un système » in English. Guarded by src/test/i18n/lessons.test.ts. */
import { SYSTEME_2_EN } from './systeme-2';
import type { ModuleBody } from './types';

export const SYSTEME_EN: ModuleBody = {
  description: 'Install and update software, manage accounts and groups, change a setting with nano or vim: the daily life of whoever looks after a server',
  lessons: {
    paquets: {
      description: 'Install a piece of software without going through a random website, then update all the others in one line',
      blocks: [
        {
          content:
            'To install a piece of software, many people search for its name on the web and click on the first result. That is how viruses get installed. An administrator goes through a **package manager**: a checked catalogue that downloads, installs, updates and removes. A **package** is a piece of software wrapped with the list of what it needs.',
        },
        {
          content:
            '**On Ubuntu and Debian: `apt`.**\n• `sudo apt update` refreshes the **list** of software and versions. It installs nothing.\n• `apt search word` searches, `apt show name` describes.\n• `sudo apt install name` installs, `sudo apt remove name` removes.\n• `apt list --upgradable` shows the updates that are waiting, `sudo apt upgrade` installs them all.\n\nEveryone may search. Installing changes the system: it takes `sudo`.',
          contentByEnv: {
            macos:
              '**On a Mac: Homebrew, the `brew` command.** Apple does not provide it: you install it once, from brew.sh.\n• `brew update` refreshes the **list** of software and versions.\n• `brew search word` searches, `brew info name` describes.\n• `brew install name` installs, `brew uninstall name` removes.\n• `brew outdated` shows the updates that are waiting, `brew upgrade` installs them all.\n\nNo `sudo` here: Homebrew keeps everything in its own folder, and refuses to work as administrator.',
            windows:
              '**On Windows: `winget`.** It comes with Windows 11.\n• `winget search word` searches. The `Id` column gives the **exact identifier**, such as `Mozilla.Firefox`: that is what you give next.\n• `winget install identifier` installs, `winget uninstall identifier` removes.\n• `winget list` shows what is installed.\n• `winget upgrade`, alone, shows the updates that are waiting. `winget upgrade --all` installs them all.\n\nWindows may ask for a confirmation when it installs.',
          },
        },
        {
          content: '$ sudo apt install cowsay\nThe following NEW packages will be installed:\n  cowsay libtext-charwidth-perl\n0 upgraded, 2 newly installed, 0 to remove and 0 not upgraded.\n\n# Where was the program put?\n$ which cowsay\n/usr/games/cowsay',
          contentByEnv: {
            macos: '$ brew install cowsay\n==> Fetching cowsay\n==> Pouring cowsay--3.8.4.arm64_sequoia.bottle.tar.gz\n\n# Where was the program put?\n$ which cowsay\n/opt/homebrew/bin/cowsay',
            windows: 'PS> winget search vlc\nName             Id           Version Source\n--------------------------------------------\nVLC media player VideoLAN.VLC 3.0.21  winget\n\nPS> winget install VideoLAN.VLC\nSuccessfully verified installer hash\nSuccessfully installed',
          },
          label: 'An installation, from start to finish',
          labelByEnv: { linux: 'Two packages for one: apt adds what the software needs' },
        },
        {
          content:
            '**Why update?** Most attacks go through a flaw that is already known, and already fixed. As long as the update is waiting, the door stays open. On a server, it is done every week, never on a Friday evening: if something breaks, someone has to be there to repair it.',
        },
        {
          content:
            'Beware of tutorials that make you paste `curl https://… | sudo bash`. This line gives the keys of the machine to a stranger, without checking anything. Look in the catalogue first; otherwise, go to the official website of the software.',
          contentByEnv: {
            windows:
              'Beware of tutorials that make you paste `iwr https://… | iex` into a PowerShell. This line downloads an unknown program and starts it, without checking anything. Look in the catalogue first; otherwise, go to the official website of the software.',
          },
        },
        {
          content:
            'The other families of Linux have their own tool: `dnf` on Fedora and Red Hat, `pacman` on Arch, `apk` on Alpine. The names change, the gestures stay: refresh, search, install, update.',
          contentByEnv: {
            macos: 'An application with a window can also be installed through Homebrew, with one more option: `brew install --cask firefox`. Handy for preparing a new Mac in ten lines.',
            windows: 'A new computer to prepare? Put ten `winget install` lines in a script: the same coffee is enough for one computer or for twenty.',
          },
        },
      ],
      exercise: {
        instruction: 'The computer at the reception desk is running late, and it lacks a tool: `tree`, which draws a folder in the shape of a tree.',
        instructionByEnv: { windows: 'The computer at the reception desk is running late, and it lacks a tool: 7-Zip, which opens archives.' },
        hint: 'The list first, the software next, all the rest at the end.',
        steps: [
          {
            instruction: 'The software list of the computer is out of date. Refresh it.',
            instructionByEnv: { windows: 'Find the exact identifier of 7-Zip in the catalogue.' },
            hint: 'Refreshing the list installs nothing: it is the first command of the theory.',
            hintByEnv: { windows: 'Search for a piece of the name, without a space.' },
          },
          {
            instruction: 'Install `tree`.',
            instructionByEnv: { windows: 'Install 7-Zip with its identifier.' },
            hint: 'The name of the package is that of the tool.',
            hintByEnv: { windows: 'The identifier is in the second column of the previous result.' },
          },
          {
            instruction: 'Updates are waiting on this computer. Install them all.',
            hint: 'Do not mix up refreshing the list and installing the new versions: two words that look alike.',
            hintByEnv: { windows: 'The command that shows the updates installs them too, with an option that means all of them.' },
          },
        ],
        successMessage: 'Computer up to date, tool installed, and no shady website visited. Three commands you will type every week of your life as an administrator.',
      },
    },
    comptes: {
      description: 'Create an account for a new colleague, and close that of a colleague who left without losing their work',
      blocks: [
        {
          content:
            '**One person, one account.** The day a file disappears, the log answers "it was `pmartin`", not "it was `office`, so one of six people". Sharing an account means giving up on knowing. And when someone leaves, you close a single account, without changing everyone\'s password.',
        },
        {
          content:
            '**Create.** `sudo adduser pmartin` creates the account and its home folder, then asks for a password.\n\n**Check.** `getent passwd pmartin` shows the record of the account: its name, its number, its folder, its shell. `id pmartin` shows its number and its groups.\n\n**Lock.** `sudo passwd -l pmartin` locks its password (`-l` for “lock”). `-u` unlocks it, and `sudo passwd -S pmartin` shows the state: `P` for active, `L` for locked.\n\n**Delete.** `sudo deluser pmartin` removes the account and leaves its folder. You only do it weeks later, once the work has been recovered.',
          contentByEnv: {
            macos:
              '**Create.** `sudo sysadminctl -addUser pmartin -fullName "Paul Martin" -password -` creates the account and its home folder. The dash after `-password` means "ask me for the password", so it is never written in the command. The Mac asks for yours first (`Password:`), then for the one of the new account. Nothing shows while you type; this simulated terminal skips these prompts.\n\n**Check.** `id pmartin` shows its number and its groups. `dscl . -list /Users` lists all the accounts; those that start with `_` belong to the system, as do `daemon`, `nobody` and `root`.\n\n**Close.** `sudo sysadminctl -deleteUser pmartin -keepHome` removes the account and **keeps its folder**. Without `-keepHome`, their work leaves with it.',
            windows:
              '**Create.** `New-LocalUser pmartin -FullName "Paul Martin"` creates the account and asks for a password. So it is never written in the command. The prompt reads `Password:`.\n\n**Check.** `Get-LocalUser pmartin` shows its record. The `Enabled` column says whether it is active.\n\n**Lock.** `Disable-LocalUser pmartin` closes the account without erasing anything. `Enable-LocalUser` opens it again.\n\n**Delete.** `Remove-LocalUser pmartin` removes it for good. You only do it weeks later, once the work has been recovered.\n\nAll this requires a PowerShell opened **as administrator**: that is the case here.',
          },
        },
        {
          content: '$ sudo adduser pmartin\ninfo: Adding user `pmartin\' ...\ninfo: Creating home directory `/home/pmartin\' ...\n\n$ sudo passwd -l pmartin\npasswd: password changed.\n\n$ sudo passwd -S pmartin\npmartin L 2026-12-23 0 99999 7 -1',
          contentByEnv: {
            macos: '$ sudo sysadminctl -addUser pmartin -fullName "Paul Martin" -password -\nCreating home directory at /Users/pmartin\n\n$ id pmartin\nuid=503(pmartin) gid=20(staff) groups=20(staff)',
            windows: 'PS> New-LocalUser pmartin -FullName "Paul Martin"\n\nName    Enabled Description\n----    ------- -----------\npmartin True\n\nPS> Disable-LocalUser pmartin\n\nPS> Get-LocalUser pmartin\n\nName    Enabled Description\n----    ------- -----------\npmartin False',
          },
          label: 'The same account, created then locked',
          labelByEnv: { macos: 'An account created, then checked' },
        },
        {
          content:
            '**Lock first, delete later.** On the day someone leaves, you close the door right away. But you keep the account: their files carry their name, and the boss will often want "just Marc\'s last spreadsheet" three weeks later.',
          contentByEnv: {
            macos:
              '**Close the door, keep the work.** On the day someone leaves, you remove the account right away, never the folder: the boss will often want "just Marc\'s last spreadsheet" three weeks later.',
          },
        },
        {
          content:
            'A locked password does not stop an **SSH key**: the person can still come in remotely. `sudo usermod -e 1 pmartin` makes the whole account expire, key included. And never give the `sudo` group "so that it works": it makes someone master of the machine.',
          contentByEnv: {
            macos: 'Adding `-admin` to the creation command gives all the rights on the Mac. Only do it for someone whose job it is. "It does not work without it" is rarely a good reason.',
            windows: 'On Windows, an account created this way is not in any group yet: it also takes `Add-LocalGroupMember Users pmartin` for it to open a session. Never add someone to `Administrators` "so that it works". On a French Windows, these groups are called `Utilisateurs` and `Administrateurs`.',
          },
        },
        {
          content:
            'Choose a rule for the names, and keep it: the first letter of the first name, then the surname, without accents or spaces. Paul Martin becomes `pmartin`. The next administrator will guess the account without calling you.',
        },
      ],
      exercise: {
        instruction: 'In accounting, Inès Bernard arrives this morning and Marc Dupont left last night.',
        hint: 'The account name follows the house rule: the first letter of the first name, then the surname.',
        steps: [
          {
            instruction: 'Create the account of Inès Bernard, `ibernard`, with its home folder.',
            instructionByEnv: { windows: 'Create the account of Inès Bernard, `ibernard`.' },
            hint: 'The first paragraph of the theory shows the same thing for Paul Martin.',
          },
          {
            instruction: 'No error is not a proof. Show the record of the `ibernard` account.',
            hint: 'The theory gives a command to check.',
          },
          {
            instruction: 'Marc has left. Lock his account, `mdupont`, without erasing anything: his boss still needs his files.',
            instructionByEnv: { macos: 'Marc has left. Remove his account, `mdupont`, but keep his folder: his boss still needs his files.' },
            hint: 'Locking is not deleting: look for the option that locks.',
            hintByEnv: { macos: 'One option keeps the home folder. Without it, everything disappears.', windows: 'The same family of commands, with the verb that means to turn off.' },
          },
        ],
        successMessage: 'Inès can work, Marc can no longer come in, and the 2027 budget is still there. An arrival and a departure done well fit in three commands.',
        successMessageByEnv: { windows: 'Inès has her account, Marc can no longer come in, and the 2027 budget is still there. For Inès to open a session on this computer, she would still need to be added to the `Users` group, as the warning says.' },
      },
    },
    groupes: {
      description: 'Share a folder with a team: the group, its members, its rights, then the proof',
      blocks: [
        {
          content:
            'Five people have to work in the same folder. Giving rights to each of them means five settings today, and one forgotten the day one of them leaves. Instead, you create a **group**: the folder is open to the group, and people join the group or leave it. The folder itself never changes again.',
        },
        {
          content:
            '**The group and its members.**\n• `sudo addgroup photo` creates a group.\n• `sudo usermod -aG photo pmartin` adds an account to it. `-G` means “groups”, `-a` means *add*.\n• `groups pmartin` shows their groups, `getent group photo` the members.\n• `sudo gpasswd -d pmartin photo` takes them out.\n\n**The folder.** You already know both gestures.\n• `sudo chown root:photo /srv/photo` gives the folder to the group.\n• `sudo chmod 770 /srv/photo`: everything for the owner and the group, nothing for the others.\n\n**The proof.** `sudo -u pmartin command` runs a command **in Paul\'s place**, with his own rights.',
          contentByEnv: {
            macos:
              '**The group and its members.** One command, `dseditgroup`, and an action after `-o`.\n• `sudo dseditgroup -o create photo` creates a group.\n• `sudo dseditgroup -o edit -a pmartin -t user photo` adds an account to it. `-d` instead of `-a` takes it out.\n• `dseditgroup -o checkmember -m pmartin photo` answers yes or no.\n\n**The folder.** You already know both gestures.\n• `sudo chown root:photo /Users/Shared/photo` gives the folder to the group.\n• `sudo chmod 770 /Users/Shared/photo`: everything for the owner and the group, nothing for the others.\n\n**The proof.** `sudo -u pmartin command` runs a command **in Paul\'s place**, with his own rights.',
            windows:
              '**The group and its members.**\n• `New-LocalGroup photo` creates a group.\n• `Add-LocalGroupMember photo pmartin` adds an account to it, `Remove-LocalGroupMember` takes it out.\n• `Get-LocalGroupMember photo` lists its members.\n\n**The folder.** `icacls C:\\Photo` shows who has which right. To give one:\n`icacls C:\\Photo /grant "photo:(OI)(CI)M"`\n• `M` means “modify”: read, write, delete. `RX` only allows reading.\n• `(OI)(CI)` extends this right to the files and folders created inside.\n• The quotes are required: without them, PowerShell reads the parentheses its own way.',
          },
        },
        {
          content: '$ sudo addgroup photo\ninfo: Adding group `photo\' (GID 1003) ...\n\n$ sudo usermod -aG photo ibernard\n\n$ groups ibernard\nibernard : ibernard users accueil photo',
          contentByEnv: {
            macos: '$ sudo dseditgroup -o create photo\n\n$ sudo dseditgroup -o edit -a ibernard -t user photo\n\n$ dseditgroup -o checkmember -m ibernard photo\nyes ibernard is a member of photo',
            windows: 'PS> New-LocalGroup photo\n\nName  Description\n----  -----------\nphoto\n\nPS> Add-LocalGroupMember photo ibernard\n\nPS> Get-LocalGroupMember photo\n\nObjectClass Name                  PrincipalSource\n----------- ----                  ---------------\nUser        TERMINAL-LAB\\ibernard Local',
          },
          label: 'A group, a member, a check',
        },
        {
          content:
            '**Never forget the `-a`.** `usermod -G photo pmartin` does not add the group: it **replaces** the whole list. Typed on your own account, this line takes you out of `sudo`, and you are no longer administrator of your machine.',
          contentByEnv: {
            macos: '**Mind the last place.** `dseditgroup` expects the name of the **group** at the end, after all the options. And do not add anyone to the `admin` group to open a simple folder: it opens all the rest with it.',
            windows: '**Giving is not closing.** A folder created at the root of `C:` inherits rights: every account can read in it. To keep it for the group, you cut the inheritance while keeping the administrators: `icacls C:\\Photo /inheritance:r /grant "Administrators:(OI)(CI)F"`. Without this last part, nobody gets in any more.',
          },
        },
        {
          content:
            '**A brand-new group counts from the next login.** If Paul is already logged in, he has to close his session and open it again. It is the number one cause of the "it still does not work" that follows this operation.',
        },
        {
          content:
            'In a team folder, everyone creates files in their own name, which the others cannot always change. The SGID bit, seen with the special permissions, solves half of the problem: with `chmod 2770`, every new file takes the group of the folder.',
          contentByEnv: {
            macos: 'Good news: on a Mac, a new file already takes the group of the folder where it is born. On a Linux server, you have to ask for it, with the SGID bit seen with the special permissions.',
            windows: 'Name the groups after the job, not after the people: `compta` will survive three reorganisations, `pauls-team` none.',
          },
        },
      ],
      exercise: {
        instruction: 'Accounting wants a folder of its own: `/srv/compta`. Its team writes in it, nobody else gets in.',
        instructionByEnv: {
          macos: 'Accounting wants a folder of its own: `/Users/Shared/compta`. Its team writes in it, nobody else gets in.',
          windows: 'Accounting wants a folder where its team can write: `C:\\Compta`.',
        },
        hint: 'The group, the person, the folder, then the proof.',
        steps: [
          {
            instruction: 'Create the `compta` group.',
            hint: 'First line of the theory, with another name.',
          },
          {
            instruction: 'Put Inès (`ibernard`) in it, without taking away her current group, `accueil`.',
            hint: 'Add, do not replace: a single letter makes the difference.',
            hintByEnv: { macos: 'The action is called `edit`, and the name of the group comes last.', windows: 'The group first, the person next.' },
          },
          {
            instruction: 'Give the folder to the `compta` group.',
            instructionByEnv: { windows: 'Give the `compta` group the right to modify `C:\\Compta` and everything created in it.' },
            hint: 'You change the group of the folder, not its rights: it is the command of owners.',
            hintByEnv: { windows: 'One option gives a right, `M` means modify, and two parts in parentheses extend it to the contents.' },
          },
          {
            instruction: 'Set its rights: everything for the owner and the group, nothing for the others.',
            instructionByEnv: { windows: 'Who is in the `compta` group? Show its members.' },
            hint: 'Three digits: 7 means everything, 0 means nothing.',
            hintByEnv: { windows: 'The same family of commands as for adding, with the verb that reads.' },
          },
          {
            instruction: 'Prove it: in Inès\'s place, create a file `essai.txt` in the folder.',
            instructionByEnv: { windows: 'Finally, show the rights of `C:\\Compta`: the group must appear there.' },
            hint: 'One option of `sudo` runs a command under another account. And `touch` creates an empty file.',
            hintByEnv: { windows: 'The command of rights, with the folder alone.' },
          },
        ],
        successMessage: 'A group, a folder, a proof. You no longer get in yourself without administrator rights: that is intended, you are not in the group. Next month, a new colleague will arrive in accounting: a single line will be enough, and you will not touch the folder again.',
      },
    },
    ...SYSTEME_2_EN,
  },
};
