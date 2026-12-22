/**
 * Lessons on disk space and archives of « Gestion de fichiers » in English
 * (modules/espaceDisque.ts, modules/archives.ts). The practice files keep
 * their French names in every language: outputs stay as printed.
 */
import type { ModuleBody } from './types';

export const FICHIERS_DISQUE_EN: ModuleBody['lessons'] = {
  'espace-disque': {
    description: 'See how much room is left on the disk and find what fills it',
    blocks: [
      {
        content:
          'A full disk blocks everything: no more saving, no more updates, and sometimes a website that stops. Two questions are enough to get out of it. How much room is left? `df` (disk free) answers. What takes up the room? `du` (disk usage) measures a folder.',
        contentByEnv: {
          windows:
            'A full disk blocks everything: no more saving, no more updates, and sometimes a website that stops. Two questions are enough to get out of it. How much room is left? `Get-PSDrive` answers. What takes up the room? `Measure-Object` adds up the size of the files. On Linux and macOS, these tools are called `df` and `du`.',
        },
      },
      {
        content: '$ df -h .\nFilesystem      Size  Used Avail Use% Mounted on\n/dev/sda1        40G   39G  495M  99% /',
        contentByEnv: { macos: '$ df -h .\nFilesystem      Size    Used   Avail Capacity iused ifree %iused  Mounted on\n/dev/disk3s5   228Gi   189Gi    40Gi    83%    1.6M  390M    0%   /System/Volumes/Data', windows: 'PS> Get-PSDrive C\n\nName           Used (GB)     Free (GB) Provider      Root\n----           ---------     --------- --------      ----\nC                 159.96         77.34 FileSystem    C:\\' },
        label: 'The room left on the disk you are on',
        labelByEnv: { windows: 'The room left on disk C' },
      },
      {
        content:
          '`-h` (human) writes sizes in `K`, `M` or `G`: kilo, mega and gigabytes. The dot means "here": without it, `df` also shows the small internal disks of the system. Read `Avail` first, the free room, then `Use%`, the share already taken.',
        contentByEnv: {
          macos:
            '`-h` (human) writes sizes in `Ki`, `Mi` or `Gi`: kilo, mega and gigabytes. The dot means "here": without it, `df` also shows the other volumes of the system. Read `Avail` first, the free room, then `Capacity`, the share already taken.',
          windows:
            'Read `Free (GB)` first, the free room in gigabytes. `C` is the name of the disk: without it, `Get-PSDrive` also shows the other disks.',
        },
      },
      {
        content: '$ du -sh photos\n1.5G\tphotos\n$ du -sh photos/*\n1.2G\tphotos/ete\n301M\tphotos/hiver',
        contentByEnv: { macos: '$ du -sh photos\n1.5G\tphotos\n$ du -sh photos/*\n1.2G\tphotos/ete\n300M\tphotos/hiver', windows: 'PS> (Get-ChildItem photos -Recurse | Measure-Object Length -Sum).Sum / 1MB\n1500\nPS> (Get-ChildItem photos\\ete -Recurse | Measure-Object Length -Sum).Sum / 1MB\n1200' },
        label: 'The size of a folder, then of each folder inside it',
        labelByEnv: { windows: 'The size of a folder, then of one folder inside it, in megabytes' },
      },
      {
        content:
          '`-s` (summary) gives a single line per folder, instead of one per inner folder. The star runs the measure on everything inside `photos`. If the list is long, `| sort -h` puts it in order from the smallest to the largest size: `-h` understands the `K`, `M` and `G`.',
        contentByEnv: {
          windows:
            'From left to right: `Get-ChildItem -Recurse` takes every file of the folder and of its inner folders, `Measure-Object Length -Sum` adds up their sizes, `.Sum` keeps the total and `/ 1MB` converts it to megabytes. Replace `1MB` with `1GB` for gigabytes.',
        },
      },
      {
        content: '$ du -ah photos/hiver\n300M\tphotos/hiver/ski.mp4\n301M\tphotos/hiver',
        contentByEnv: { macos: '$ du -ah photos/hiver\n300M\tphotos/hiver/ski.mp4\n300M\tphotos/hiver', windows: 'PS> Get-ChildItem photos\\hiver\n\n    Directory: C:\\Users\\user\\photos\\hiver\n\nMode                 LastWriteTime         Length Name\n----                 -------------         ------ ----\n-a---           3/30/2026 10:00 AM      314572800 ski.mp4' },
        label: 'Going down to the files (-a, all)',
        labelByEnv: { windows: 'Seeing the files: the Length column gives their size in bytes' },
      },
      {
        content:
          'Measure before you delete, and only delete what you recognise. `rm` skips the Trash or Recycle Bin, and a big file with an unknown name may belong to the system or to an application.',
        contentByEnv: {
          windows:
            'Measure before you delete, and only delete what you recognise. `Remove-Item` skips the Recycle Bin, and a big file with an unknown name may belong to the system or to an application.',
        },
      },
      {
        content:
          'On a server, the usual suspects are the logs in `/var/log` and old backups. On a computer, look at the downloads first: an installer is only useful once.',
        contentByEnv: {
          windows:
            'On a computer, look at the downloads first: an installer is only useful once. For the files of the system, let the Disk Cleanup tool of Windows do the work.',
        },
      },
    ],
    exercise: {
      instruction: 'The computer warns that the disk is filling up. Find what takes up the room in `Downloads`, and clean up without losing anything useful.',
      hint: 'Free room first, then go down: the heaviest folder, and the heaviest file in that folder.',
      successMessage: 'More than 15 GB recovered by deleting a single file. Look at the room, find the heaviest, delete, check: the same method works on a server that is down.',
      steps: [
        {
          instruction: 'How much room is left on the disk? Remember the number.',
          hint: 'The first of the two questions of the lesson, with sizes that are easy to read.',
          hintByEnv: { windows: 'The first of the two questions of the lesson, asked about disk C.' },
        },
        {
          instruction: 'Which folder of `Downloads` is the heaviest? Display the sizes to find out.',
          hint: 'Measure each folder of `Downloads`, like those of `photos` in the theory.',
          hintByEnv: { windows: 'First list the folders of `Downloads`, then measure them one by one until you reach the heaviest.' },
        },
        {
          instruction: 'In that folder, a single file takes almost all the room, and it can be downloaded again. Find it and delete it, and nothing else.',
          hint: 'Display the size of each file in the folder, then delete the biggest one by its name.',
        },
        {
          instruction: 'Check that the room is back on the disk.',
          hint: 'The same question as in the first step.',
        },
      ],
    },
  },
  tar: {
    description: 'Put a whole folder into a single file, and get it back intact',
    blocks: [
      {
        content:
          'An archive is a whole folder packed into a single file: easy to back up, copy or send. On Linux and macOS, the tool is called `tar`. Its archives end in `.tar.gz`: `tar` gathers the files, `gz` compresses them so that they take less room.',
        contentByEnv: {
          windows:
            'An archive is a whole folder packed into a single file: easy to back up, copy or send. `tar` comes from Unix, and Windows has shipped it too since Windows 10, with the same options. Its archives end in `.tar.gz`: `tar` gathers the files, `gz` compresses them so that they take less room.',
        },
      },
      {
        content: '$ tar -czf projets.tar.gz projets\n$ ls\nDocuments  Downloads  projets  projets.tar.gz',
        contentByEnv: {
          macos: '$ tar -czf projets.tar.gz projets\n$ ls\nDesktop  Documents  Downloads  Library  Movies  Music  Pictures  Public  projets  projets.tar.gz',
          windows: 'PS> tar -czf projets.tar.gz projets\nPS> Get-ChildItem *.gz -Name\nprojets.tar.gz',
        },
        label: 'Create: the name of the archive first, then what goes in it',
      },
      {
        content:
          'Each letter has a job. `c` creates, `z` compresses (gzip) and `f` announces the name of the file. `f` always comes last, right before the name. The original folder stays in place: `tar` makes a copy of it.',
      },
      {
        content: '$ tar -czf projets.tar.gz projets\n$ tar -tzf projets.tar.gz\nprojets/\nprojets/script.sh\nprojets/README.md\nprojets/.env',
        contentByEnv: { windows: 'PS> tar -czf projets.tar.gz projets\nPS> tar -tzf projets.tar.gz\nprojets/\nprojets/script.sh\nprojets/README.md\nprojets/.env' },
        label: 'Look inside without extracting anything (t, table of contents)',
      },
      {
        content: '$ tar -czf projets.tar.gz projets\n$ mkdir copie\n$ tar -xzf projets.tar.gz -C copie\n$ ls copie\nprojets',
        contentByEnv: { windows: 'PS> tar -czf projets.tar.gz projets\nPS> mkdir copie\n# PowerShell shows the details of the folder it created\nPS> tar -xzf projets.tar.gz -C copie\nPS> Get-ChildItem copie -Name\nprojets' },
        label: 'Extract (x) into a folder of your choice (-C)',
      },
      {
        content:
          'Without `-C`, everything lands in the folder you are in, and a file with the same name is replaced without a question. Get into the habit of looking at the content with `t` before extracting with `x`. And the folder given to `-C` must already exist.',
      },
      {
        content:
          'A backup that was never opened is only a hope. Extract it from time to time into a test folder: it is the only way to know that it works. Add `v` (verbose) to watch the names go by during the work.',
      },
    ],
    exercise: {
      instruction: 'Make a real backup of `Documents`: create the archive, check it, then prove that it can be restored.',
      hint: 'Three letters to remember: create, list, extract. The rest of the command hardly changes.',
      successMessage: 'Backup created, checked and restored. Many teams discover on the day of the outage that their archive was empty: not you.',
      steps: [
        {
          instruction: 'Put the whole `Documents` folder into a compressed archive named `documents.tar.gz`.',
          hint: 'Three letters: create, compress, announce the name. Then the name of the archive, then the folder.',
        },
        {
          instruction: 'Check what the archive contains, without extracting anything.',
          hint: 'A single letter changes: the one that creates becomes the one that lists.',
        },
        {
          instruction: 'Prepare the test: create an empty folder named `restauration`.',
          hint: 'The very first command of the module.',
          hintByEnv: { windows: 'The very first command of the module, the one that creates a folder.' },
        },
        {
          instruction: 'Restore the backup into `restauration`, without touching `Documents`.',
          hint: 'One letter extracts, an option in capital letters says into which folder.',
        },
      ],
    },
  },
  zip: {
    description: 'The format everyone can open, without scattering files everywhere',
    blocks: [
      {
        content:
          'To send a folder to someone, the `.zip` format is the safest: Windows, macOS and Linux all open it with a double click. In the terminal, `zip` creates the archive and `unzip` opens it.',
        contentByEnv: {
          windows:
            'To send a folder to someone, the `.zip` format is the safest: Windows, macOS and Linux all open it with a double click. In PowerShell, `Compress-Archive` creates the archive and `Expand-Archive` opens it.',
        },
      },
      {
        content: '$ zip -r photos.zip photos\n  adding: photos/ (stored 0%)\n  adding: photos/lac.jpg (stored 0%)\n  adding: photos/montagne.jpg (stored 0%)',
        contentByEnv: { windows: 'PS> Compress-Archive photos photos.zip\n# No message: all went well\nPS> Get-ChildItem *.zip -Name\nphotos.zip' },
        label: 'Create: the archive first, then the folder and everything in it (-r)',
        labelByEnv: { windows: 'Create: the folder first, then the name of the archive' },
      },
      {
        content:
          'Without `-r`, `zip` packs an empty folder. The percentage displayed is the room saved: 0% for photos, already compressed, and often more than half for text. On some Linux systems, the tool has to be installed: `sudo apt install zip unzip`.',
        contentByEnv: {
          macos:
            'Without `-r`, `zip` packs an empty folder. The percentage displayed is the room saved: 0% for photos, already compressed, and often more than half for text.',
          windows:
            'Mind the order, the opposite of `tar`: first what you pack, then the archive. If `photos.zip` already exists, PowerShell refuses to overwrite it: `-Force` replaces it, `-Update` adds to it.',
        },
      },
      {
        content: '$ unzip -l partitions.zip\nArchive:  partitions.zip\n  Length      Date    Time    Name\n---------  ---------- -----   ----\n        0  2026-03-30 10:00   partitions/\n   409600  2026-03-30 10:00   partitions/guitare.pdf\n   614400  2026-03-30 10:00   partitions/piano.pdf\n---------                     -------\n  1024000                     3 files',
        contentByEnv: { windows: 'PS> tar -tf partitions.zip\npartitions/\npartitions/guitare.pdf\npartitions/piano.pdf' },
        label: 'Look inside without extracting anything (-l, list)',
        labelByEnv: { windows: 'Look inside without extracting anything: the tar of Windows also reads zip files' },
      },
      {
        content: '$ unzip partitions.zip -d copie\nArchive:  partitions.zip\n   creating: copie/partitions/\n extracting: copie/partitions/guitare.pdf\n extracting: copie/partitions/piano.pdf',
        contentByEnv: { windows: 'PS> Expand-Archive partitions.zip copie\nPS> Get-ChildItem copie\\partitions -Name\nguitare.pdf\npiano.pdf' },
        label: 'Open the archive into a folder of your choice (-d, directory)',
        labelByEnv: { windows: 'Open the archive into a folder of your choice' },
      },
      {
        content:
          'Some archives have no folder of their own: opened without `-d`, they scatter their files among yours. Look first with `-l`. And do not open an archive sent by a stranger: it is a classic way to slip in a virus.',
        contentByEnv: {
          windows:
            'Without a destination folder, `Expand-Archive` creates one named after the archive, right where you are. Always look at the content first. And do not open an archive sent by a stranger: it is a classic way to slip in a virus.',
        },
      },
      {
        content:
          'Before sending an archive, read its list again. `zip -r` also takes hidden files: a `.env` forgotten in a project would leave with its passwords.',
        contentByEnv: {
          windows:
            'Before sending an archive, read its list again. A `.env` forgotten in a project would leave with its passwords.',
        },
      },
    ],
    exercise: {
      instruction: 'A client is waiting for their posters, and a friend sent you the photos of a trip. Prepare the first parcel, then open the second one cleanly.',
      hint: 'Create, look, open: the theory shows each move with the `photos` folder.',
      successMessage: 'The posters are ready to go and the photos are neatly stored. Create, look, open in the right place: you will never scatter 200 files over a desktop again.',
      steps: [
        {
          instruction: 'Prepare `affiches.zip`, with the `affiches` folder and all its images.',
          hint: 'The name of the archive, then the folder. One option also takes the content of the folder.',
          hintByEnv: { windows: 'The folder first, the name of the archive next.' },
        },
        {
          instruction: 'The photos of the trip are in `Downloads/voyage.zip`. Before opening it, display the list of what the archive contains.',
          hint: 'Looking is not extracting: one option of the command that opens is enough.',
          hintByEnv: { windows: 'Looking is not extracting: the tool of the previous lesson is the one that can list a zip.' },
        },
        {
          instruction: 'This archive has no folder of its own. Open it into a new folder `voyage`, to keep the photos together.',
          hint: 'Give the destination folder after the archive. It will be created for you.',
        },
      ],
    },
  },
};
