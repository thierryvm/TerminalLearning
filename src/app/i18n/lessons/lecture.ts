/**
 * Module « Lecture de fichiers » in English. Guarded by src/test/i18n/lessons.test.ts.
 * The practice files (notes.txt, rapport.md) hold French text in every language:
 * what `cat` or `grep` prints from them is shown as it is.
 */
import { LECTURE_LESS_EN } from './lecture-less';
import { LECTURE_TEXTE_EN } from './lecture-texte';
import type { ModuleBody } from './types';

export const LECTURE_EN: ModuleBody = {
  description: 'Display, search and analyse the contents of files',
  lessons: {
    cat: {
      description: 'Read and display the contents of a file',
      blocks: [
        {
          content:
            'The `cat` command (concatenate) displays the contents of one or several files in the terminal. It is the simplest way to read a file.',
          contentByEnv: {
            windows: 'The `Get-Content` command (shortcuts: `gc`, `cat`) displays the contents of one or several files in the terminal. It is the simplest way to read a file.',
          },
        },
        {
          content:
            '$ cat Documents/rapport.md\n# Rapport Mensuel\n\n## Introduction\nCe rapport résume les activités du mois.\n\n## Section 1\nLes objectifs ont été atteints à 95%.\n\n## Conclusion\nExcellent travail de l\'équipe.',
          contentByEnv: {
            windows: 'PS> Get-Content Documents\\rapport.md\n# Rapport Mensuel\n\n## Introduction\nCe rapport résume les activités du mois.\n\n## Section 1\nLes objectifs ont été atteints à 95%.\n\n## Conclusion\nExcellent travail de l\'équipe.',
          },
          label: 'Display a file',
        },
        {
          content:
            '$ cat Documents/rapport.md projets/README.md\n# Displays rapport.md, then README.md right below, without a separation',
          contentByEnv: {
            windows: 'PS> Get-Content Documents\\rapport.md, projets\\README.md\n# Displays rapport.md, then README.md right below, without a separation',
          },
          label: 'Concatenate several files',
        },
        {
          content:
            '`cat` is ideal for small files. A long file goes by all at once: the next lesson shows `less`, which reads it page by page.',
          contentByEnv: {
            windows: '`Get-Content` is ideal for small files. A long file goes by all at once: the next lesson shows `more`, which reads it screen by screen.',
          },
        },
      ],
      exercise: {
        instruction: 'What is in `Documents/notes.txt`? Display the whole file.',
        hint: 'The command of the lesson, then the path of the file, directory included.',
        hintByEnv: { windows: 'A verb (Get) and a noun (Content), joined by a hyphen, then the path of the file.' },
        successMessage: 'Perfect! You can now read the contents of files.',
      },
    },
    'head-tail': {
      description: 'Display the beginning or the end of a file',
      blocks: [
        {
          content:
            '`head` displays the first lines of a file and `tail` displays the last ones. Very useful for large log files.',
          contentByEnv: {
            windows: 'In PowerShell, `Get-Content` reads a file, and two options choose the part to display: `-TotalCount` for the first lines, `-Tail` for the last ones. They are the equivalents of `head` and `tail`, very useful for large log files.',
          },
        },
        {
          content: '$ head Documents/rapport.md\n# Rapport Mensuel\n\n## Introduction\nCe rapport résume les activités du mois.\n\n## Section 1\nLes objectifs ont été atteints à 95%.\n\n## Conclusion\nExcellent travail de l\'équipe.',
          contentByEnv: {
            windows: 'PS> Get-Content Documents/rapport.md -TotalCount 4\n# Rapport Mensuel\n\n## Introduction\nCe rapport résume les activités du mois.',
          },
          labelByEnv: { windows: '-TotalCount (first lines)' },
          label: 'head (first 10 lines by default)',
        },
        {
          content: '$ head -n 2 Documents/notes.txt\nMes notes importantes\nTâches du jour:',
          contentByEnv: {
            windows: 'PS> Get-Content Documents/notes.txt | Select-Object -First 2\nMes notes importantes\nTâches du jour:',
          },
          labelByEnv: { windows: 'Select-Object -First (the same with a pipe)' },
          label: 'head -n (number of lines)',
        },
        {
          content: "$ tail -n 2 Documents/rapport.md\n## Conclusion\nExcellent travail de l'équipe.",
          contentByEnv: {
            windows: 'PS> Get-Content Documents/rapport.md -Tail 2\n## Conclusion\nExcellent travail de l\'équipe.',
          },
          labelByEnv: { windows: '-Tail (last lines)' },
          label: 'tail -n (last lines)',
        },
        {
          content:
            '`tail -f fichier.log` follows a file in real time — very useful for watching server logs.',
          contentByEnv: {
            windows: '`Get-Content fichier.log -Wait` follows a file in real time: very useful for watching server logs. `Ctrl+C` stops it.',
          },
        },
      ],
      exercise: {
        instruction: 'Display only the first 3 lines of `Documents/rapport.md`.',
        hint: 'Without an option, the command for the start of a file shows 10 lines. An option followed by a number changes that.',
        hintByEnv: { windows: 'Two possible ways: the option of `Get-Content` for the first lines, or a pipe to `Select-Object`.' },
        successMessage: 'Excellent! You have mastered reading part of a file.',
      },
    },
    grep: {
      description: 'Find words and patterns in your files',
      blocks: [
        {
          content:
            '`grep` (Global Regular Expression Print) searches a file for a pattern and displays every line that contains this pattern.',
          contentByEnv: {
            windows: 'In PowerShell, `Select-String` (alias `sls`) searches a file for a pattern and displays every line that contains this pattern. It is the equivalent of `grep`.',
          },
        },
        {
          content: '$ grep "notes" Documents/notes.txt\nMes notes importantes',
          contentByEnv: {
            windows: 'PS> Select-String "notes" Documents/notes.txt\nDocuments\\notes.txt:1:Mes notes importantes',
          },
          label: 'Simple search',
        },
        {
          content: '$ grep -n "Section" Documents/rapport.md\n6:## Section 1',
          contentByEnv: {
            windows: 'PS> Select-String "Section" Documents/rapport.md\nDocuments\\rapport.md:6:## Section 1',
          },
          labelByEnv: { windows: 'The result gives the file and the line number' },
          label: 'grep -n (with line numbers)',
        },
        {
          content: '$ grep -i "rapport" Documents/rapport.md\n# Rapport Mensuel\nCe rapport résume les activités du mois.',
          contentByEnv: {
            windows: 'PS> Select-String "mensuel" Documents/rapport.md\nDocuments\\rapport.md:1:# Rapport Mensuel\n\nPS> Select-String "Mensuel" Documents/rapport.md -CaseSensitive\nDocuments\\rapport.md:1:# Rapport Mensuel',
          },
          labelByEnv: { windows: 'Case ignored by default, unless you add -CaseSensitive' },
          label: 'grep -i (case-insensitive)',
        },
        {
          content:
            'You can use regular expressions with grep for very powerful searches: `grep "^#" fichier.md` finds all the lines starting with #.',
          contentByEnv: {
            windows: 'You can use regular expressions with `Select-String` for very powerful searches: `Select-String "^#" fichier.md` finds all the lines starting with #.',
          },
        },
      ],
      exercise: {
        instruction: 'In `Documents/notes.txt`, display only the lines that contain the word `important`.',
        hint: 'The word you are looking for comes first, then the file.',
        successMessage: 'Well done! Searching inside files is one of the most powerful tools in the terminal.',
      },
    },
    wc: {
      description: 'Count the lines, words and characters of a file',
      blocks: [
        {
          content:
            '`wc` (Word Count) counts the lines, words and bytes in a file. Very useful for analysing the size of the content.',
          contentByEnv: {
            windows: 'In PowerShell, `Measure-Object` counts the lines, words and characters of what it receives through the pipe. It is the equivalent of `wc` (Word Count).',
          },
        },
        {
          content: '$ wc Documents/notes.txt\n  6  22 143 Documents/notes.txt',
          contentByEnv: {
            windows: 'PS> Get-Content Documents/notes.txt | Measure-Object -Line -Word -Character\n\nLines Words Characters Property\n----- ----- ---------- --------\n    6    22        135',
          },
          labelByEnv: { windows: 'Measure-Object (lines, words, characters)' },
          label: 'Full wc (lines words bytes)',
        },
        {
          content:
            '$ wc -l Documents/notes.txt\n6 Documents/notes.txt\n\n$ wc -w Documents/notes.txt\n22 Documents/notes.txt\n\n$ wc -c Documents/notes.txt\n143 Documents/notes.txt',
          contentByEnv: {
            windows: 'PS> (Get-Content Documents/notes.txt).Count\n6',
          },
          labelByEnv: { windows: '(…).Count (only the number of lines)' },
          label: 'Options -l (lines) -w (words) -c (bytes)',
        },
        {
          content:
            'Combine `wc` with a pipe: `ls | wc -l` counts the number of files in a directory.',
          contentByEnv: {
            windows: '`(Get-ChildItem).Count` counts the number of items in a directory, like `ls | wc -l` on Linux and macOS. Careful: `Measure-Object -Line` skips blank lines, `.Count` counts them.',
          },
        },
      ],
      exercise: {
        instruction: 'How many lines are there in `Documents/rapport.md`? Make the terminal count them, and only the lines.',
        instructionByEnv: { windows: 'How many lines are there in `Documents/rapport.md`, blank lines included? Make the terminal count them, and only the lines.' },
        hint: 'The command counts three things. A one-letter option only keeps the lines.',
        hintByEnv: { windows: 'Read the file between parentheses, then ask how many items there are.' },
        successMessage: 'Perfect! You know how to analyse the size of a file.',
      },
    },
    ...LECTURE_LESS_EN,
    ...LECTURE_TEXTE_EN,
  },
};
