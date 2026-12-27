/** Lesson « Les droits sur un dossier » in English. Guarded by src/test/i18n/lessons.test.ts. */
import type { ModuleBody } from './types';

export const FOLDER_PERMISSIONS_EN: ModuleBody['lessons'] = {
  'droits-dossiers': {
    description: 'See, change, enter: the same letters, another meaning',
    blocks: [
      {
        content:
          'For the system, a folder is a **list of names**. The letters `r`, `w` and `x` are the same as for a file, but they act on that list. So their meaning changes.',
        contentByEnv: {
          windows: 'On Windows, the rights of a folder are used twice. They say who can open it. And they decide the rights of what it contains: a file receives those of its folder. This is **inheritance**, the `(I)` you saw in `icacls`.',
        },
      },
      {
        content:
          'On a folder:\n• `r`: **see** the list of names, with `ls`.\n• `w`: **change** the list, which means create, rename or delete a file.\n• `x`: **enter**, with `cd`, and reach what is inside.\nWithout `x`, the other two are almost useless: you see names, but you cannot touch anything.',
        contentByEnv: {
          windows: 'Two marks say how far a right set on a folder goes down:\n• `(OI)`: the **files** of the folder receive it.\n• `(CI)`: the **folders inside it** receive it.\n• With no mark, the right stops at the folder itself.\nThe two are almost always written together: `(OI)(CI)`.',
        },
      },
      {
        content:
          '$ ls -ld projets\ndrwxr-xr-x 2 user user   4096 Mar 30 10:00 projets\n# -d: show the folder itself, not what it contains\n\n$ chmod u-x projets\n$ cd projets\nbash: cd: projets: Permission denied\n$ cat projets/README.md\ncat: projets/README.md: Permission denied\n$ chmod u+x projets',
        contentByEnv: {
          macos: '$ ls -ld projets\ndrwxr-xr-x 5 user staff    160 Mar 30 10:00 projets\n# -d: show the folder itself, not what it contains\n\n$ chmod u-x projets\n$ cd projets\ncd: permission denied: projets\n$ cat projets/README.md\ncat: projets/README.md: Permission denied\n$ chmod u+x projets',
          windows: 'PS> icacls projets /grant "Guests:(OI)(CI)(M)"\nprocessed file: projets\nSuccessfully processed 1 files; Failed processing 0 files\n\nPS> icacls projets\\script.sh\nprojets\\script.sh BUILTIN\\Guests:(I)(M)\n                  NT AUTHORITY\\SYSTEM:(I)(F)\n                  BUILTIN\\Administrators:(I)(F)\n                  TERMINAL-LAB\\user:(I)(F)\n\nSuccessfully processed 1 files; Failed processing 0 files\n# Given to the folder, received by the file: (I)',
        },
        label: 'Without x, the door is closed',
        labelByEnv: { windows: 'A right given to the folder goes down to the file' },
      },
      {
        content:
          '**Look at the whole path.** To open `/srv/site/index.html`, you need `x` on each folder you go through (`/`, `/srv`, `/srv/site`), then `r` on the file. One closed folder is enough to block everything. It is a classic cause of the 403 error of a website: the page can be read, but the server cannot enter the folder. When you meet “Permission denied”, check the file **and** its folders.',
        contentByEnv: {
          windows: '**Choose the smallest right that is enough.**\n• `(RX)`: open the folder and read the files.\n• `(M)`: also create, change and delete.\n• `(F)`: also change the rights themselves.\nTo let someone consult a folder, `(RX)` is enough.',
        },
      },
      {
        content:
          '$ ls -l projets/README.md\n-rw-r--r-- 1 user user    117 Mar 30 10:00 projets/README.md\n# The file is yours, and you can write to it\n\n$ chmod u-w projets\n$ rm projets/README.md\nrm: cannot remove \'projets/README.md\': Permission denied\n# It is the list of the folder that is read only\n$ chmod u+w projets',
        contentByEnv: {
          macos: '$ ls -l projets/README.md\n-rw-r--r-- 1 user staff    117 Mar 30 10:00 projets/README.md\n# The file is yours, and you can write to it\n\n$ chmod u-w projets\n$ rm projets/README.md\nrm: projets/README.md: Permission denied\n# It is the list of the folder that is read only\n$ chmod u+w projets',
          windows: 'PS> icacls projets /remove "Guests"\nprocessed file: projets\nSuccessfully processed 1 files; Failed processing 0 files\n\nPS> icacls projets\\script.sh\nprojets\\script.sh NT AUTHORITY\\SYSTEM:(I)(F)\n                  BUILTIN\\Administrators:(I)(F)\n                  TERMINAL-LAB\\user:(I)(F)\n\nSuccessfully processed 1 files; Failed processing 0 files\n# Removed from the folder, the right is gone from the file',
        },
        label: 'Deleting a file depends on its folder',
        labelByEnv: { windows: 'A right removed from the folder is gone from the file' },
      },
      {
        content:
          'The opposite is even more surprising: if you can write in a folder, you can delete a file in it that you are not allowed to change, or even to read. This is why a folder that everyone can write to is dangerous: any account can delete your files, or replace them with its own.',
        contentByEnv: {
          windows: 'Do not give `(M)` to `Everyone` on a folder “so that it works”. Everything you create or copy there later will inherit this right: any account will be able to change or delete your files, even those that do not exist yet.',
        },
      },
      {
        content:
          'The digits are worked out as for a file. For a folder, three are almost always enough:\n• `7` (4+2+1): see, change and enter.\n• `5` (4+1): see and enter, without changing anything.\n• `0`: closed door.\nSo `755`: everything for you, the others visit. And `700`: you alone.',
        contentByEnv: {
          windows: 'This terminal imitates an English Windows. On a Windows in another language, the groups have another name: in French, `Users` becomes `Utilisateurs`, `Administrators` becomes `Administrateurs`, `Everyone` becomes `Tout le monde`, `Guests` becomes `Invités`. Type the name that `icacls` displays on your PC.',
        },
      },
      {
        content:
          '`chmod -R` changes a folder and everything in it. Be careful: `chmod -R 644 site` also removes the `x` of the folders, and nobody can enter them any more. Write `chmod -R u=rwX,go=rX site` instead. The capital `X` gives folders the right to be entered, without making every file executable.',
        contentByEnv: {
          windows: 'With `icacls`, `/t` applies a command to everything in a folder. You will rarely need it: a right set with `(OI)(CI)` goes down on its own, even to the files created later.',
        },
      },
    ],
    exercise: {
      instruction: 'The schedule of your photo club refuses to open, although the file is yours. Find what blocks it, repair it, then read the schedule.',
      instructionByEnv: { windows: 'Your photo club shares this PC. You alone can open the `club` folder. Let the other accounts read the schedule, without being able to change it.' },
      hint: 'Each step says the result to reach. The theory shows the command with another example: adapt it.',
      steps: [
        {
          instruction: 'The `club` folder is what blocks. Display the rights of the folder itself, not of what it contains.',
          instructionByEnv: { windows: 'Display who has rights on the `club` folder.' },
          hint: 'The command that lists, with two letters: the long format, and the one that shows the folder itself.',
          hintByEnv: { windows: 'The tool of the theory, followed by the name of the folder only.' },
        },
        {
          instruction: 'The right to enter is missing. Set `club` with three digits: you can do everything; the group can see the list and enter, without changing anything; the others have no right.',
          instructionByEnv: { windows: 'Give the `Users` group the right to open and read, without changing anything. This right must go down to the files of `club` and to the folders inside it.' },
          hint: 'Seeing is worth 4, changing is worth 2, entering is worth 1. Do one addition for you, one for the group, one for the others.',
          hintByEnv: { windows: 'The theory gives a right to the `Guests` group on another folder. Change the folder, the group and the letter of the right. Keep the two marks and the quotes.' },
        },
        {
          instruction: 'Check your repair: display the content of the schedule, `club/planning.txt`.',
          instructionByEnv: { windows: 'Check that the right did go down: display the rights of the schedule, `club\\planning.txt`.' },
          hint: 'The command that displays a whole file, then its path.',
          hintByEnv: { windows: 'The same tool as in the first step, with the path of the file.' },
        },
      ],
      successMessage: 'Well done! Nothing was wrong with the file: its folder was closed. When you meet “Permission denied”, think of the whole path.',
      successMessageByEnv: { windows: 'Well done! One setting on the folder, and the schedule received it: the `(I)` mark proves it. The next files will receive it too.' },
    },
  },
};
