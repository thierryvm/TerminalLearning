/** Module « Fichiers & Dossiers » in English. Guarded by src/test/i18n/lessons.test.ts. */
import { FICHIERS_DISQUE_EN } from './fichiers-disque';
import type { ModuleBody } from './types';

export const FICHIERS_EN: ModuleBody = {
  description: 'Create, copy, move and delete files and directories',
  lessons: {
    mkdir: {
      description: 'Create new folders in the file system',
      blocks: [
        {
          content:
            'The `mkdir` command (Make Directory) creates a new directory. You can create one or several directories at once.',
          contentByEnv: {
            windows: 'The `mkdir` command (Make Directory) creates a new directory. You can create one or several directories at a time. In PowerShell, `mkdir` is a short form of `New-Item -ItemType Directory`.',
          },
        },
        {
          content: '$ mkdir mon-dossier\n$ ls\nDocuments  Downloads  mon-dossier  projets',
          contentByEnv: {
            macos: '$ mkdir mon-dossier\n$ ls\nDesktop  Documents  Downloads  Library  Movies  Music  Pictures  Public  mon-dossier  projets',
            windows: 'PS> mkdir mon-dossier\n# PowerShell shows the details of the folder it created\nPS> Get-ChildItem -Directory -Name\nContacts\nDesktop\nDocuments\nDownloads\nFavorites\nLinks\nmon-dossier\nMusic\nPictures\nprojets\nSaved Games\nSearches\nVideos',
          },
          label: 'Create a directory',
        },
        {
          content: '$ mkdir -p projets/web/css\n$ ls projets/web\ncss',
          contentByEnv: {
            windows: 'PS> mkdir projets\\web\\css\n# PowerShell shows the details of the folder it created\nPS> Get-ChildItem projets\\web -Name\ncss',
          },
          label: 'Create nested directories (-p)',
          labelByEnv: {
            windows: 'Create nested directories',
          },
        },
        {
          content:
            'The `-p` option (parents) automatically creates all the intermediate directories if they do not exist yet.',
          contentByEnv: {
            windows: 'In PowerShell, `mkdir` creates all the intermediate directories by itself if they do not exist yet: no option to add.',
          },
        },
        {
          content:
            'Avoid spaces in the names of files and folders. Prefer hyphens `-` or underscores `_`.',
        },
      ],
      exercise: {
        instruction: 'Create a new directory named `test`.',
        hint: 'The short form of “Make Directory”, then the name to give it.',
        successMessage: 'Great! You have created your first directory.',
      },
    },
    touch: {
      description: 'Create new empty files',
      blocks: [
        {
          content:
            'The `touch` command creates an empty file if it does not exist. If the file already exists, the command updates the modification date of that file.',
          contentByEnv: {
            windows: 'In PowerShell, `New-Item` (alias `ni`) creates an empty file. If the file already exists, the command displays an error instead of overwriting it. It is the equivalent of `touch` on Linux and macOS.',
          },
        },
        {
          content: '$ touch fichier.txt\n$ ls\nDocuments  Downloads  fichier.txt  projets',
          contentByEnv: {
            macos: '$ touch fichier.txt\n$ ls\nDesktop  Documents  Downloads  Library  Movies  Music  Pictures  Public  fichier.txt  projets',
            windows: 'PS> New-Item fichier.txt\nPS> Get-ChildItem -Name -Filter *.txt\nfichier.txt',
          },
          label: 'Create a file',
        },
        {
          content: '$ touch a.txt b.txt c.txt\n$ ls\na.txt  b.txt  c.txt  Documents  Downloads  projets',
          contentByEnv: {
            macos: '$ touch a.txt b.txt c.txt\n$ ls\nDesktop  Documents  Downloads  Library  Movies  Music  Pictures  Public  a.txt  b.txt  c.txt  projets',
            windows: 'PS> New-Item a.txt, b.txt, c.txt\nPS> Get-ChildItem -Name -Filter *.txt\na.txt\nb.txt\nc.txt',
          },
          label: 'Create several files',
        },
        {
          content:
            'To create a file with some content, use `echo "contenu" > fichier.txt` or a text editor such as `nano`.',
          contentByEnv: {
            windows:
              'To create a file with some content, use `echo "contenu" > fichier.txt` or a text editor such as Notepad: `notepad fichier.txt`. On a real PC it opens in its own window; here, the file opens in the terminal\'s editor.',
          },
        },
      ],
      exercise: {
        instruction: 'Create an empty file named `memo.txt`.',
        hint: 'The command of the lesson, then the name of the file to create.',
        hintByEnv: { windows: 'A verb (New) and a noun (Item), joined by a hyphen, then the name of the file to create.' },
        successMessage: 'Perfect! You know how to create files from the terminal.',
      },
    },
    cp: {
      description: 'Copy files and directories',
      blocks: [
        {
          content:
            'The `cp` command (copy) copies a file to a new destination. The source file is not modified.',
          contentByEnv: {
            windows: 'The `Copy-Item` command (shortcuts: `cp`, `copy`) copies a file to a new destination. The source file is not modified.',
          },
        },
        {
          content: '$ cp Documents/rapport.md Documents/rapport-backup.md\n$ ls Documents\nnotes.txt  rapport-backup.md  rapport.md',
          contentByEnv: {
            windows: 'PS> Copy-Item Documents\\rapport.md Documents\\rapport-backup.md\nPS> Get-ChildItem Documents -Name\nnotes.txt\nrapport-backup.md\nrapport.md',
          },
          label: 'Copy a file',
        },
        {
          content: '$ cp -r Documents documents-backup\n$ ls\nDocuments  documents-backup  Downloads  projets',
          contentByEnv: {
            macos: '$ cp -r Documents documents-backup\n$ ls\nDesktop  Documents  Downloads  Library  Movies  Music  Pictures  Public  documents-backup  projets',
            windows: 'PS> Copy-Item -Recurse Documents documents-backup\nPS> Get-ChildItem -Directory -Name\nContacts\nDesktop\nDocuments\ndocuments-backup\nDownloads\nFavorites\nLinks\nMusic\nPictures\nprojets\nSaved Games\nSearches\nVideos',
          },
          label: 'Copy a directory (-r)',
          labelByEnv: {
            windows: 'Copy a directory (-Recurse)',
          },
        },
        {
          content:
            'To copy a directory, you must use the `-r` option (recursive). Without it, `cp` will fail with an error message.',
          contentByEnv: {
            windows: 'To copy a directory with its contents, add `-Recurse`. Without it, `Copy-Item` creates an empty directory, without a word.',
          },
        },
        {
          content:
            'You can also copy a file into a directory: `cp fichier.txt dossier/` will copy the file into that folder and keep its name.',
          contentByEnv: {
            windows: 'You can also copy a file to a directory: `Copy-Item fichier.txt dossier` will copy the file into that folder, keeping its name.',
          },
        },
      ],
      exercise: {
        instruction: 'Make a copy of `Documents/notes.txt`. It must be called `notes-copy.txt` and stay in `Documents`.',
        hint: 'Two paths to give: first the file to copy, then the path of the copy, directory and name included.',
        successMessage: 'Excellent! You have mastered copying files.',
      },
    },
    mv: {
      description: 'Move or rename files and directories',
      blocks: [
        {
          content:
            'The `mv` command (move) moves a file or a directory. It is also used to rename files.',
          contentByEnv: {
            windows: 'The `Move-Item` command (shortcuts: `mv`, `move`) moves a file or a directory. It is also used to rename files.',
          },
        },
        {
          content: '$ mv Documents/notes.txt .\n$ ls\nDocuments  Downloads  notes.txt  projets',
          label: 'Move a file',
          contentByEnv: {
            macos: '$ mv Documents/notes.txt .\n$ ls\nDesktop  Documents  Downloads  Library  Movies  Music  Pictures  Public  notes.txt  projets',
            windows: 'PS> Move-Item Documents\\notes.txt .\n# notes.txt is now in C:\\Users\\user (the dot "." = here)',
          },
        },
        {
          content: '$ mv Documents/notes.txt Documents/mes-notes.txt\n$ ls Documents\nmes-notes.txt  rapport.md',
          label: 'Rename a file',
          contentByEnv: {
            windows: 'PS> Move-Item Documents\\notes.txt Documents\\mes-notes.txt\n# Same folder, new name: the file is renamed',
          },
        },
        {
          content:
            '`mv` moves without copying: the original file no longer exists at its original location. Unlike `cp`, there is no need for `-r` with directories.\n\nIf the destination is a folder that exists, the file is put inside it under the same name. Otherwise it takes that name: it is renamed. From a sibling folder, `..` goes up one level: `../Documents` is the `Documents` next door.',
        },
        {
          content:
            'If the destination file already exists, `mv` will overwrite it without warning. Be careful!',
          contentByEnv: {
            windows: 'If the destination file already exists, `Move-Item` refuses and shows an error. The `-Force` parameter replaces it, with no warning and no way back: check before you add it.',
          },
        },
      ],
      exercise: {
        instruction: 'Rename `Documents/rapport.md`: it must be called `rapport-final.md` and stay in `Documents`.',
        hint: 'Renaming is moving to a new name. Give the old path, then the new one, directory included.',
        successMessage: 'Well done! You now know how to move and rename files.',
      },
    },
    rm: {
      description: 'Delete files and directories',
      blocks: [
        {
          content:
            'The `rm` command (remove) deletes files. Careful: the deletion is permanent, there is no Trash or Recycle Bin to get the file back from!',
          contentByEnv: {
            windows: 'The `Remove-Item` command (shortcuts: `rm`, `del`) deletes files. Careful: the deletion is permanent, there is no Trash or Recycle Bin to get the file back from!',
          },
        },
        {
          content: '$ touch brouillon.txt\n$ rm brouillon.txt\n$ ls\nDocuments  Downloads  projets',
          label: 'Delete a file',
          contentByEnv: {
            macos: '$ touch brouillon.txt\n$ rm brouillon.txt\n$ ls\nDesktop  Documents  Downloads  Library  Movies  Music  Pictures  Public  projets',
            windows:
              'PS> New-Item brouillon.txt\n# PowerShell shows the details of the file created\nPS> Remove-Item brouillon.txt\n# No message: the file is deleted, without going through the Recycle Bin',
          },
        },
        {
          content: '$ mkdir -p archives/2025\n$ rm -r archives\n$ ls\nDocuments  Downloads  projets',
          label: 'Delete a directory (-r)',
          labelByEnv: {
            windows: 'Delete a folder (-Recurse)',
          },
          contentByEnv: {
            macos: '$ mkdir -p archives/2025\n$ rm -r archives\n$ ls\nDesktop  Documents  Downloads  Library  Movies  Music  Pictures  Public  projets',
            windows:
              'PS> mkdir archives\\2025\n# PowerShell shows the details of the folder created\nPS> Remove-Item -Recurse archives\n# The folder and everything in it are deleted',
          },
        },
        {
          content:
            'The `rm -rf /` or `rm -rf *` command can destroy your entire system! Never use it unless you are absolutely certain of what you are doing.',
          contentByEnv: {
            windows:
              '`Remove-Item -Recurse -Force *` deletes everything in the current folder, with no confirmation and no Recycle Bin. Run from `C:\\` with administrator rights, it can make Windows unusable. Never use it unless you are absolutely certain of what you are doing.',
          },
        },
        {
          content:
            'Use `rm -i` to be asked for confirmation before each deletion. It is a good safety habit.',
          contentByEnv: {
            windows:
              'Add `-Confirm` (`Remove-Item brouillon.txt -Confirm`) so that PowerShell asks for confirmation before deleting. It is a good safety habit.',
          },
        },
      ],
      exercise: {
        instruction: 'Delete `Documents/notes.txt`, and nothing else.',
        hint: 'The command that deletes, then the path of the file. No option: one is only needed to delete a folder.',
        hintByEnv: { windows: 'A verb (Remove) and a noun (Item), joined by a hyphen, then the path of the file.' },
        successMessage: 'Perfect! You know how to delete files. Use this command with care!',
      },
    },
    arborescence: {
      description: 'Create a whole tree in one go, copy an entire folder and safely delete empty folders',
      blocks: [
        {
          content:
            'Tidying up a computer is mostly about whole folders: creating `archives/2026` in one go, copying an entire folder to back it up, then deleting the folders left empty. Three commands are enough: `mkdir -p`, `cp -r` and `rmdir`.',
          contentByEnv: {
            windows:
              'Tidying up a computer is mostly about whole folders: creating `archives\\2026` in one go, copying an entire folder to back it up, then deleting the folders left empty. In PowerShell: `mkdir`, `Copy-Item -Recurse` and `Remove-Item`.',
          },
        },
        {
          content: '$ mkdir -p photos/2024 photos/2025\n$ ls photos\n2024  2025',
          label: 'Create several nested folders (-p)',
          contentByEnv: {
            windows: '# mkdir also creates the missing parent folders; the comma separates several paths\nPS> mkdir photos\\2024, photos\\2025\n# PowerShell shows the details of the folders it created\nPS> Get-ChildItem photos -Name\n2024\n2025',
          },
        },
        {
          content: '$ mkdir sauvegarde\n$ cp -r projets sauvegarde\n$ ls sauvegarde/projets\nREADME.md  script.sh',
          label: 'Copy a folder with everything in it (-r)',
          labelByEnv: { windows: 'Copy a folder with everything in it (-Recurse)' },
          contentByEnv: {
            windows: 'PS> mkdir sauvegarde\n# PowerShell shows the details of the folder it created\nPS> Copy-Item -Recurse projets sauvegarde\nPS> Get-ChildItem sauvegarde\\projets -Name\n.env\nREADME.md\nscript.sh',
          },
        },
        {
          content: '$ mkdir brouillons\n$ rmdir brouillons\n$ rmdir Documents\nrmdir: failed to remove \'Documents\': Directory not empty',
          label: 'rmdir: delete an empty folder, and only an empty one',
          labelByEnv: { windows: 'Remove-Item: an empty folder goes without a question' },
          contentByEnv: {
            macos: '$ mkdir brouillons\n$ rmdir brouillons\n$ rmdir Documents\nrmdir: Documents: Directory not empty',
            windows: 'PS> mkdir brouillons\nPS> Remove-Item brouillons\n# brouillons was empty: deleted without a question\nPS> Remove-Item Documents\n# Documents contains files: PowerShell asks for a confirmation first',
          },
        },
        {
          content:
            '`rmdir` refuses to delete a folder that still holds something. That is on purpose: it is the safety net of the command. A full folder needs `rm -r`, which deletes everything, with no Recycle Bin.',
          contentByEnv: {
            windows:
              'An empty folder goes without a question. For a full folder, PowerShell asks for a confirmation, unless you add `-Recurse`, which deletes everything, with no Recycle Bin. Get into the habit of looking at the content with `Get-ChildItem` first.',
          },
        },
        {
          content:
            'Without `-r`, `cp` refuses to copy a folder: it shows an error and copies nothing. With `-r`, it copies the folder AND everything in it, inner folders included.',
          contentByEnv: {
            windows:
              'Without `-Recurse`, `Copy-Item` copies the folder… empty, without a word. Always check the result with `Get-ChildItem`.',
          },
        },
        {
          content:
            'Before deleting a folder, list it: `ls dossier`. If you expected it to be empty, `rmdir` protects you; if you know it is full, read your `rm -r` twice.',
          contentByEnv: {
            windows:
              'Before deleting a folder, list it: `Get-ChildItem dossier`. Add `-WhatIf` to `Remove-Item` to see what would be deleted, without deleting anything.',
          },
        },
      ],
      exercise: {
        instruction: 'Prepare a backup: create `archives/2026`, copy the whole `Documents` folder into it, then delete the empty `temporaire` folder.',
        instructionByEnv: { windows: 'Prepare a backup: create `archives\\2026`, copy the whole `Documents` folder into it, then delete the empty `temporaire` folder.' },
        hint: 'Each step says the result to reach. The theory shows the command with another example: adapt it.',
        successMessage: 'You know how to organise a tree: create in one go, copy a whole folder and carefully delete the empty folders.',
        steps: [
          {
            instruction: 'Create `archives/2026` in a single command. Careful: `archives` does not exist yet.',
            instructionByEnv: { windows: 'Create `archives\\2026` in a single command. Careful: `archives` does not exist yet.' },
            hint: 'One option of `mkdir` also creates the missing parents.',
            hintByEnv: { windows: 'PowerShell creates the missing parents by itself: give the full path to the command that creates a folder.' },
          },
          {
            instruction: 'Copy the whole `Documents` folder into `archives/2026`, with its files.',
            instructionByEnv: { windows: 'Copy the whole `Documents` folder into `archives\\2026`, with its files.' },
            hint: 'For a folder, the copy needs an option. Then what you copy, then where to put it.',
          },
          {
            instruction: 'The `temporaire` folder is empty: delete it.',
            hint: 'One command only deletes empty folders: it is the safest one here.',
            hintByEnv: { windows: 'The command that deletes a file also deletes an empty folder, without an option.' },
          },
        ],
      },
    },
    find: {
      description: 'Search a folder and every folder inside it, by name, by type or by size',
      blocks: [
        {
          content:
            '`ls` shows a single folder. `find` goes down into every folder below it and prints each path that matches your criteria. The form is always the same: first the place to search, then the criteria. The dot `.` means "here, and everything below".',
          contentByEnv: {
            windows:
              '`Get-ChildItem` alone shows a single folder. With `-Recurse`, it goes down into every folder below it; `-Filter` keeps the matching names, and `-Name` prints the paths alone, without the table. On Linux and macOS, the same search is written `find`.',
          },
        },
        {
          content: '$ find . -name \'*.txt\' | sort\n./Documents/notes.txt\n$ find . -iname \'readme*\'\n./projets/README.md',
          label: 'Search by name (-name, -iname)',
          labelByEnv: { windows: 'Search by name (-Filter)' },
          contentByEnv: {
            windows: 'PS> Get-ChildItem -Recurse -Filter *.txt -Name\nDocuments\\notes.txt\n# On Windows, capital letters do not matter\nPS> Get-ChildItem -Recurse -Filter readme* -Name\nprojets\\README.md',
          },
        },
        {
          content: '$ find projets -type d\nprojets\n$ find projets -type f | sort\nprojets/.env\nprojets/README.md\nprojets/script.sh',
          label: 'Search by type: d = folder, f = file',
          labelByEnv: { windows: 'Only the folders (-Directory) or the files (-File)' },
          contentByEnv: {
            windows: 'PS> mkdir projets\\web\\css\nPS> Get-ChildItem projets -Recurse -Directory -Name\nweb\nweb\\css\nPS> Get-ChildItem projets -Recurse -File -Name\n.env\nREADME.md\nscript.sh',
          },
        },
        {
          content:
            'Criteria combine: `find . -type f -name \'*.txt\'` keeps only the text files. Other useful criteria: `-size +1M` (more than one megabyte), `-maxdepth 1` (do not go down), `-empty` (empty). `find` prints the paths in the order of the disk: add `| sort` for a sorted list.',
          contentByEnv: {
            windows:
              'Parameters combine: `Get-ChildItem -Recurse -File -Filter *.txt` keeps only the text files. `-Depth 1` limits how deep it goes. Without `-Name`, you get the full table, with the size (`Length`) and the date of each file.',
          },
        },
        {
          content:
            'Put the pattern between single quotes: `find . -name \'*.txt\'`. Without them, the shell replaces `*.txt` with the `.txt` files of the current folder BEFORE running `find`, and the search no longer uses the right pattern.',
          contentByEnv: {
            windows:
              'PowerShell does not replace `*.md` before running the command: `-Filter` reads it. Quotes are still useful as soon as a name holds a space: `-Filter \'mes notes*\'`.',
          },
        },
        {
          content:
            'To search the whole system, start from `/` and hide the errors of forbidden folders: `find / -name \'sshd_config\' 2>/dev/null`. It is also the first reflex of a security audit: finding forgotten `.env` files or keys.',
          contentByEnv: {
            windows:
              'To search a whole drive without drowning in access errors: `Get-ChildItem C:\\ -Recurse -Filter hosts -ErrorAction SilentlyContinue`. It is also the first reflex of a security audit: finding forgotten `.env` files or keys.',
          },
        },
      ],
      exercise: {
        instruction: 'Search your home folder: find the Markdown files, list the folders, then track down a forgotten `.env` file.',
        hint: 'Each step says the result to reach. The theory shows the command with another example: adapt it.',
        successMessage: 'You can find any file, even buried three folders down. Keep the reflex: a stray `.env` is the first thing an attacker looks for.',
        steps: [
          {
            instruction: 'Find all the `.md` files, here and in every folder below.',
            hint: 'First the place to search (the dot), then the name criterion. The star replaces the start of the name.',
            hintByEnv: { windows: 'Three parameters: one to go down into the folders, one to filter the names, one to display only the paths.' },
          },
          {
            instruction: 'Now list all the folders, and only the folders.',
            hint: 'Search by type instead of name: one letter stands for folders.',
            hintByEnv: { windows: 'One parameter only keeps the folders. Keep going down everywhere.' },
          },
          {
            instruction: 'A `.env` file (passwords, in real life) is lying around somewhere: find it.',
            hint: 'As in the first step, with the exact name of the file.',
          },
        ],
      },
    },
    'mission-fichiers': {
      description: 'No command given: sort invoices, photos and notes, then clean up',
      blocks: [
        {
          content:
            'Last lesson of the module, and this time nobody gives you the command. The `Downloads` folder is a mess: two invoices, two photos, meeting notes and an old empty folder. You have seen everything in this module: your move.',
        },
        {
          content: '$ ls Downloads\nancien  facture-fevrier.pdf  facture-janvier.pdf  notes-reunion.txt  photo-chat.jpg  photo-plage.jpg',
          label: 'The starting point',
          contentByEnv: {
            windows: 'PS> Get-ChildItem Downloads -Name\nancien\nfacture-fevrier.pdf\nfacture-janvier.pdf\nnotes-reunion.txt\nphoto-chat.jpg\nphoto-plage.jpg',
          },
        },
        {
          content:
            'The wildcard `*` stands for any run of characters: `*.pdf` means every file whose name ends in `.pdf`. So a single command can move several files at once, as long as the destination is a folder.',
        },
        {
          content:
            'Move forward with small checks: after each command, an `ls` shows where you are. Mistakes break nothing: if a file is gone for good, "Reset" brings back the starting folder.',
          contentByEnv: {
            windows:
              'Move forward with small checks: after each command, a `Get-ChildItem` shows where you are. Mistakes break nothing: if a file is gone for good, "Reset" brings back the starting folder.',
          },
        },
      ],
      exercise: {
        instruction: 'Tidy up `Downloads`: a `factures` folder for the PDFs, a `photos` folder for the JPGs, the notes in `Documents`, and no more empty folder. No command is given.',
        hint: 'Each step gives a lead, not the command.',
        successMessage: 'Mission accomplished: a tidy folder, nothing lost, and everything checked. That is exactly what you do at work with a messy server.',
        steps: [
          {
            instruction: 'In `Downloads`, create two folders: `factures` and `photos`.',
            hint: 'A single command that creates a folder accepts several names in a row.',
            hintByEnv: { windows: 'mkdir accepts several paths separated by a comma.' },
          },
          {
            instruction: 'Move both invoices (`.pdf`) into `factures`, in a single command.',
            hint: 'The wildcard `*.pdf` means every PDF of the folder, and the command that moves is also the one that renames.',
            hintByEnv: { windows: 'The wildcard `*.pdf` means every PDF of the folder; the equivalent of mv is called Move-Item.' },
          },
          {
            instruction: 'Now the photos: both `.jpg` go into `photos`.',
            hint: 'Same command, another wildcard.',
          },
          {
            instruction: 'Put `notes-reunion.txt` away in the `Documents` folder.',
            hint: 'Same verb as for the invoices, towards another folder. From `Downloads`, `..` goes up one level.',
          },
          {
            instruction: 'Delete the empty folder `ancien`, without touching anything else.',
            hint: 'One command deletes ONLY empty folders: it is the safest one here.',
            hintByEnv: { windows: 'An empty folder goes without a question with the command that deletes.' },
          },
          {
            instruction: 'Check the result: show every file of `Downloads` in one command, inner folders included.',
            hint: 'The command of the previous lesson searches a folder and everything below it.',
            hintByEnv: { windows: 'Get-ChildItem can go down into the folders below, and -Name keeps the paths alone.' },
          },
        ],
      },
    },
    ...FICHIERS_DISQUE_EN,
  },
};
