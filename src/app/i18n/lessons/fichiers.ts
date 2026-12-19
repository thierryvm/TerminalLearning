/** Module « Fichiers & Dossiers » in English. Guarded by src/test/i18n/lessons.test.ts. */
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
        },
        {
          content: '$ mkdir mon-dossier\n$ ls\ndocuments  downloads  mon-dossier  projets',
          label: 'Create a directory',
        },
        {
          content: '$ mkdir -p projets/web/css\n$ ls projets/web\ncss',
          label: 'Create nested directories (-p)',
        },
        {
          content:
            'The `-p` option (parents) automatically creates all the intermediate directories if they do not exist yet.',
        },
        {
          content:
            'Avoid spaces in the names of files and folders. Prefer hyphens `-` or underscores `_`.',
        },
      ],
      exercise: {
        instruction: 'Create a new directory called `test` with `mkdir test`.',
        instructionByEnv: {
          windows: 'Create a `test` directory with `New-Item -ItemType Directory -Name test` or simply `mkdir test`.',
        },
        hint: 'Type "mkdir test" and press Enter',
        hintByEnv: {
          windows: 'Type "mkdir test" (it also works in PowerShell) or "New-Item -ItemType Directory -Name test"',
        },
        successMessage: 'Great! You have created your first directory.',
      },
    },
    touch: {
      description: 'Create new empty files',
      blocks: [
        {
          content:
            'The `touch` command creates an empty file if it does not exist. If the file already exists, the command updates the modification date of that file.',
        },
        {
          content: '$ touch fichier.txt\n$ ls\ndocuments  downloads  fichier.txt  projets',
          label: 'Create a file',
        },
        {
          content: '$ touch a.txt b.txt c.txt\n$ ls\na.txt  b.txt  c.txt  documents  downloads  projets',
          label: 'Create several files',
        },
        {
          content:
            'To create a file with some content, use `echo "contenu" > fichier.txt` or a text editor such as `nano`.',
        },
      ],
      exercise: {
        instruction: 'Create a file named `memo.txt` with `touch memo.txt`.',
        instructionByEnv: {
          windows: 'Create a `memo.txt` file with `New-Item -ItemType File -Name memo.txt`.',
        },
        hint: 'Type "touch memo.txt" and press Enter',
        hintByEnv: {
          windows: 'Type "New-Item -ItemType File -Name memo.txt" or its alias "ni memo.txt"',
        },
        successMessage: 'Perfect! You know how to create files from the terminal.',
      },
    },
    cp: {
      description: 'Copy files and directories',
      blocks: [
        {
          content:
            'The `cp` command (copy) copies a file to a new destination. The source file is not modified.',
        },
        {
          content: '$ cp documents/notes.txt documents/notes-backup.txt\n$ ls documents\nnotes-backup.txt  notes.txt  rapport.md',
          label: 'Copy a file',
        },
        {
          content: '$ cp -r documents documents-backup\n$ ls\ndocuments  documents-backup  downloads  projets',
          label: 'Copy a directory (-r)',
        },
        {
          content:
            'To copy a directory, you must use the `-r` option (recursive). Without it, `cp` will fail with an error message.',
        },
        {
          content:
            'You can also copy a file into a directory: `cp fichier.txt dossier/` will copy the file into that folder and keep its name.',
        },
      ],
      exercise: {
        instruction: 'Copy the file `documents/notes.txt` to `documents/notes-copy.txt`.',
        instructionByEnv: {
          windows: 'Copy `documents/notes.txt` to `documents/notes-copy.txt` with `Copy-Item`.',
        },
        hint: 'Use "cp documents/notes.txt documents/notes-copy.txt"',
        hintByEnv: {
          windows: 'Type "Copy-Item documents/notes.txt documents/notes-copy.txt"',
        },
        successMessage: 'Excellent! You have mastered copying files.',
      },
    },
    mv: {
      description: 'Move or rename files and directories',
      blocks: [
        {
          content:
            'The `mv` command (move) moves a file or a directory. It is also used to rename files.',
        },
        {
          content: '$ mv documents/notes.txt .\n$ ls\ndocuments  downloads  notes.txt  projets',
          label: 'Move a file',
          contentByEnv: {
            windows: 'PS> Move-Item documents\\notes.txt .\n# notes.txt is now in C:\\Users\\user (the dot "." = here)',
          },
        },
        {
          content: '$ mv documents/notes.txt documents/mes-notes.txt\n$ ls documents\nmes-notes.txt  rapport.md',
          label: 'Rename a file',
          contentByEnv: {
            windows: 'PS> Move-Item documents\\notes.txt documents\\mes-notes.txt\n# Same folder, new name: the file is renamed',
          },
        },
        {
          content:
            '`mv` moves without copying: the original file no longer exists at its original location. Unlike `cp`, there is no need for `-r` with directories.',
        },
        {
          content:
            'If the destination file already exists, `mv` will overwrite it without warning. Be careful!',
        },
      ],
      exercise: {
        instruction: 'Rename `documents/rapport.md` to `documents/rapport-final.md`.',
        instructionByEnv: {
          windows: 'Rename the file with `Move-Item documents/rapport.md documents/rapport-final.md`.',
        },
        hint: 'Use "mv documents/rapport.md documents/rapport-final.md"',
        hintByEnv: {
          windows: 'Type "Move-Item documents/rapport.md documents/rapport-final.md"',
        },
        successMessage: 'Well done! You now know how to move and rename files.',
      },
    },
    rm: {
      description: 'Delete files and directories',
      blocks: [
        {
          content:
            'The `rm` command (remove) deletes files. Careful: the deletion is permanent, there is no Trash or Recycle Bin to get the file back from!',
        },
        {
          content: '$ touch brouillon.txt\n$ rm brouillon.txt\n$ ls\ndocuments  downloads  projets',
          label: 'Delete a file',
          contentByEnv: {
            windows:
              'PS> New-Item brouillon.txt\n# PowerShell shows the details of the file created\nPS> Remove-Item brouillon.txt\n# No message: the file is deleted, without going through the Recycle Bin',
          },
        },
        {
          content: '$ mkdir -p archives/2025\n$ rm -r archives\n$ ls\ndocuments  downloads  projets',
          label: 'Delete a directory (-r)',
          labelByEnv: {
            windows: 'Delete a folder (-Recurse)',
          },
          contentByEnv: {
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
        instruction: 'Delete the file `documents/notes.txt` with `rm`.',
        instructionByEnv: {
          windows: 'Delete `documents/notes.txt` with `Remove-Item documents/notes.txt`.',
        },
        hint: 'Type "rm documents/notes.txt"',
        hintByEnv: {
          windows: 'Type "Remove-Item documents/notes.txt" or its alias "del documents/notes.txt"',
        },
        successMessage: 'Perfect! You know how to delete files. Use this command with care!',
      },
    },
  },
};
