/** Lessons effacer-large and ecraser in English (modules/verifierGestes.ts). The files of the exercises keep their French names. */
import type { ModuleBody } from './types';

export const HINT_EN = 'Each step says the result to reach. The theory shows the command with another example: adapt it.';
export const READ_EN = 'The command that displays a file, then its path: the folder first, the name next.';

export const VERIFIER_GESTES_EN: ModuleBody['lessons'] = {
  'effacer-large': {
    description: 'See what a command is about to delete, before you run it',
    blocks: [
      {
        content:
          'You will find commands everywhere: in a course, on a forum, in the answer of an AI. Many are right. Some do more than expected. In this module, you learn to read a command before you run it, wherever it comes from. Three questions help: **what does it touch?** **What will be lost?** **Where does it come from?**',
      },
      {
        content:
          'First question: what does it touch? The wildcard `*` stands for any run of characters. So `f*` means **everything** that starts with f, not only the files you have in mind. And `*.log` means everything that ends in .log. And `rm` deletes with no recycle bin.',
        contentByEnv: {
          windows:
            'First question: what does it touch? The wildcard `*` stands for any run of characters. So `f*` means **everything** that starts with f, not only the files you have in mind. And `*.log` means everything that ends in .log. And `Remove-Item` deletes with no recycle bin.',
        },
      },
      {
        content:
          '# The goal: delete the sheets (fiche), and nothing else\n\n# ✗ Too wide: f* also takes the invoice (facture)\nrm bureau/f*\n\n# ✓ Right: fiche* only takes the sheets\nrm bureau/fiche*\n#         ^^^^^ the difference',
        contentByEnv: {
          windows:
            '# The goal: delete the sheets (fiche), and nothing else\n\n# ✗ Too wide: f* also takes the invoice (facture)\nRemove-Item bureau\\f*\n\n# ✓ Right: fiche* only takes the sheets\nRemove-Item bureau\\fiche*\n#                  ^^^^^ the difference',
        },
        label: 'Too wide or right?',
      },
      {
        content:
          '# A folder to try things in\n$ mkdir bureau\n$ touch bureau/facture.pdf bureau/fiche-1.txt bureau/fiche-2.txt\n\n# The same path, with ls instead of rm: nothing is deleted\n$ ls bureau/f*\nbureau/facture.pdf  bureau/fiche-1.txt  bureau/fiche-2.txt\n$ ls bureau/fiche*\nbureau/fiche-1.txt  bureau/fiche-2.txt\n\n# The list is the right one: you can delete\n$ rm bureau/fiche*',
        contentByEnv: {
          windows:
            '# A folder to try things in\nPS> mkdir bureau\nPS> New-Item bureau\\facture.pdf, bureau\\fiche-1.txt, bureau\\fiche-2.txt\n\n# The same path, with Get-ChildItem: nothing is deleted\nPS> Get-ChildItem bureau\\f* -Name\nfacture.pdf\nfiche-1.txt\nfiche-2.txt\nPS> Get-ChildItem bureau\\fiche* -Name\nfiche-1.txt\nfiche-2.txt\n\n# The list is the right one: you can delete\nPS> Remove-Item bureau\\fiche*',
        },
        label: 'Look, then delete',
      },
      {
        content:
          'A single extra space changes everything. `rm bureau/fiche *` has two targets: `bureau/fiche`, then `*`, which means every file of the folder you are in. Read the line one last time before you press Enter.',
        contentByEnv: {
          windows:
            'Read the line one last time before you press Enter: one letter less before the star, and the command aims at more files. PowerShell can also do a dry run: add `-WhatIf` at the end, and `Remove-Item` says what it would delete, without deleting anything.',
        },
      },
    ],
    exercise: {
      instruction: 'You want to clean up the folder `menage`. An AI suggests two commands. Check each one before you run it.',
      hint: HINT_EN,
      steps: [
        { instruction: 'Read the two commands it suggests: `reponse-ia.txt`, in the folder `menage`. Do not run them yet.', hint: READ_EN },
        {
          instruction: 'The first one must delete the drafts (brouillon), and only them. Without deleting anything, display the files it would aim at.',
          hint: 'Take the path and the wildcard of the command, without changing them. Only the first word changes: the one that lists, instead of the one that deletes.',
        },
        {
          instruction: 'Does the list show a file to keep? Delete the two drafts, and nothing else.',
          hint: 'A more precise wildcard: before the star, write the word that the two drafts share.',
        },
        {
          instruction: 'The second command must delete the temporary files, the ones that end in `.tmp`. Check it the same way. If it is right, run it. If not, correct it.',
          hint: 'First list what it aims at, with the same path and the same wildcard. The list tells you whether the command is right.',
        },
      ],
      successMessage: 'Well done! One command corrected, one command accepted. You decided by looking at the list, not by trusting.',
    },
  },
  ecraser: {
    description: 'Know whether a command replaces a file, and keep a copy',
    blocks: [
      {
        content:
          'Second question: what will be lost? A single chevron `>` empties the file before writing to it. If the file already existed, its old content disappears, with no question and no recycle bin.',
      },
      {
        content:
          '# The goal: add butter (beurre) to the shopping list\n\n# ✗ The list is replaced: only the butter is left\necho "beurre" > courses.txt\n\n# ✓ The butter goes at the end, the rest is kept\necho "beurre" >> courses.txt\n#             ^^ the difference',
        label: 'Replace or add?',
      },
      {
        content:
          '$ echo "pain" > courses.txt\n\n# Does this file already exist, and what is in it?\n$ cat courses.txt\npain\n\n# A copy before changing it\n$ cp courses.txt courses-copie.txt\n\n# After a mistake, the copy takes its place back\n$ cp courses-copie.txt courses.txt',
        contentByEnv: {
          windows:
            'PS> Write-Output "pain" > courses.txt\n\n# Does this file already exist, and what is in it?\nPS> Get-Content courses.txt\npain\n\n# A copy before changing it\nPS> Copy-Item courses.txt courses-copie.txt\n\n# After a mistake, the copy takes its place back\nPS> Copy-Item courses-copie.txt courses.txt',
        },
        label: 'Look, then copy',
      },
      {
        content:
          'A single chevron is not a mistake in itself. To create a **new** file, it is the right choice: there is nothing to lose. `sort courses.txt > courses-triees.txt` reads one file and fills another. Always look at the name written **after** the chevron: that is the file it empties.',
        contentByEnv: {
          windows:
            'A single chevron is not a mistake in itself. To create a **new** file, it is the right choice: there is nothing to lose. `Get-Content courses.txt | Sort-Object > courses-triees.txt` reads one file and fills another. Always look at the name written **after** the chevron: that is the file it empties.',
        },
      },
      {
        content:
          'Copying and moving replace files too. If the destination already exists, `cp` and `mv` take its place without a warning. So the same check works everywhere: list the destination first, with `ls bureau` for example. And if your files are in a folder, write it before each name: `cp bureau/a.txt bureau/b.txt`.',
        contentByEnv: {
          windows:
            'Copying replaces files too. If the destination already exists, `Copy-Item` takes its place without a warning. `Move-Item` refuses, unless you add `-Force`. So the same check works everywhere: list the destination first, with `Get-ChildItem bureau -Name` for example. And if your files are in a folder, write it before each name: `Copy-Item bureau\\a.txt bureau\\b.txt`.',
        },
      },
    ],
    exercise: {
      instruction: 'A list of people who signed up needs one more name, then an alphabetical sort. An AI suggests a command for each task. Check them.',
      hint: HINT_EN,
      steps: [
        { instruction: 'Read the two commands it suggests: `reponse-ia.txt`, in the folder `atelier`. Do not run them yet.', hint: READ_EN },
        {
          instruction: 'The first one must add Lina. It writes to `inscrits.txt`, in the same place. Does this file already contain something? Display it.',
          hint: READ_EN,
        },
        {
          instruction: 'Look at the chevron of the command: what would happen to these names? Before you change the list, make a copy of it, `inscrits-copie.txt`, in `atelier`.',
          hint: 'The command that copies, then two paths: the original file, and the name of the copy.',
        },
        {
          instruction: 'Now add Lina at the end of `inscrits.txt`, without losing the three other names.',
          hint: 'The command of the AI is almost right. Read the theory again: a single character is missing.',
        },
        {
          instruction: 'The second command must write the sorted list to `inscrits-tries.txt`, without touching `inscrits.txt`. Does it replace a file that already exists? Check. If it is right, run it. If not, correct it.',
          hint: 'List the folder: is the name written after the chevron already there?',
        },
      ],
      successMessage: 'Well done! The same chevron was dangerous in the first command, and right in the second. The difference: the file already existed, or not.',
    },
  },
};
