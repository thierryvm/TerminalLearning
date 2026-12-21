/**
 * Module « Lecture de fichiers » in English. Guarded by src/test/i18n/lessons.test.ts.
 * The practice files (notes.txt, rapport.md) hold French text in every language:
 * what `cat` or `grep` prints from them is shown as it is.
 */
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
        },
        {
          content:
            '$ cat documents/notes.txt\nMes notes importantes\nTâches du jour:\n1. Apprendre les commandes bash\n2. Pratiquer la navigation\n3. Maîtriser les permissions\nFin du fichier',
          label: 'Display a file',
        },
        {
          content:
            '$ cat documents/notes.txt documents/rapport.md\n# Shows notes.txt, then rapport.md right below it, with nothing in between',
          label: 'Concatenate several files',
        },
        {
          content:
            'For large files, prefer `less` (not available in this simulator), which lets you move through them page by page. `cat` is ideal for small files.',
        },
      ],
      exercise: {
        instruction: 'Display the contents of the file `documents/notes.txt` with `cat`.',
        instructionByEnv: {
          windows: 'Display the contents of `documents/notes.txt` with `Get-Content documents/notes.txt`.',
        },
        hint: 'Type "cat documents/notes.txt"',
        hintByEnv: {
          windows: 'Type "Get-Content documents/notes.txt" or its alias "gc documents/notes.txt"',
        },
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
          content: '$ head documents/rapport.md\n# Rapport Mensuel\n\n## Introduction\nCe rapport résume les activités du mois.',
          contentByEnv: {
            windows: 'PS> Get-Content documents/rapport.md -TotalCount 4\n# Rapport Mensuel\n\n## Introduction\nCe rapport résume les activités du mois.',
          },
          labelByEnv: { windows: '-TotalCount (first lines)' },
          label: 'head (first 10 lines by default)',
        },
        {
          content: '$ head -n 3 documents/rapport.md\n# Rapport Mensuel\n\n## Introduction',
          contentByEnv: {
            windows: 'PS> Get-Content documents/rapport.md | Select-Object -First 3\n# Rapport Mensuel\n\n## Introduction',
          },
          labelByEnv: { windows: 'Select-Object -First (the same with a pipe)' },
          label: 'head -n (number of lines)',
        },
        {
          content: "$ tail -n 2 documents/rapport.md\n\n## Conclusion\nExcellent travail de l'équipe.",
          contentByEnv: {
            windows: 'PS> Get-Content documents/rapport.md -Tail 2\n## Conclusion\nExcellent travail de l\'équipe.',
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
        instruction: 'Display the first 3 lines of `documents/rapport.md` with `head -n 3`.',
        instructionByEnv: {
          windows: 'Display the first 3 lines with `Get-Content documents/rapport.md | Select-Object -First 3`.',
        },
        hint: 'Type "head -n 3 documents/rapport.md"',
        hintByEnv: {
          windows: 'Type "Get-Content documents/rapport.md | Select-Object -First 3"',
        },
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
          content: '$ grep "notes" documents/notes.txt\nMes notes importantes',
          contentByEnv: {
            windows: 'PS> Select-String "notes" documents/notes.txt\ndocuments\\notes.txt:1:Mes notes importantes',
          },
          label: 'Simple search',
        },
        {
          content: '$ grep -n "Section" documents/rapport.md\n6:## Section 1',
          contentByEnv: {
            windows: 'PS> Select-String "Section" documents/rapport.md\ndocuments\\rapport.md:6:## Section 1',
          },
          labelByEnv: { windows: 'The result gives the file and the line number' },
          label: 'grep -n (with line numbers)',
        },
        {
          content: '$ grep -i "rapport" documents/rapport.md\n# Rapport Mensuel',
          contentByEnv: {
            windows: 'PS> Select-String "mensuel" documents/rapport.md\ndocuments\\rapport.md:1:# Rapport Mensuel\n\nPS> Select-String "Mensuel" documents/rapport.md -CaseSensitive\ndocuments\\rapport.md:1:# Rapport Mensuel',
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
        instruction: 'Search for the word "important" in `documents/notes.txt` with `grep`.',
        instructionByEnv: {
          windows: 'Search for "important" in `documents/notes.txt` with `Select-String "important" documents/notes.txt`.',
        },
        hint: 'Type "grep important documents/notes.txt" (or with quotes)',
        hintByEnv: {
          windows: 'Type "Select-String \\"important\\" documents/notes.txt"',
        },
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
          content: '$ wc documents/notes.txt\n  6  22 143 documents/notes.txt',
          contentByEnv: {
            windows: 'PS> Get-Content documents/notes.txt | Measure-Object -Line -Word -Character\n\nLines Words Characters Property\n----- ----- ---------- --------\n    6    22        135',
          },
          labelByEnv: { windows: 'Measure-Object (lines, words, characters)' },
          label: 'Full wc (lines words bytes)',
        },
        {
          content:
            '$ wc -l documents/notes.txt\n6 documents/notes.txt\n\n$ wc -w documents/notes.txt\n22 documents/notes.txt\n\n$ wc -c documents/notes.txt\n143 documents/notes.txt',
          contentByEnv: {
            windows: 'PS> (Get-Content documents/notes.txt).Count\n6',
          },
          labelByEnv: { windows: '(…).Count (only the number of lines)' },
          label: 'Options -l (lines) -w (words) -c (bytes)',
        },
        {
          content:
            'Combine `wc` with a pipe: `ls | wc -l` counts the number of files in a directory.',
          contentByEnv: {
            windows: '`(Get-ChildItem).Count` counts the number of items in a directory, like `ls | wc -l` on Linux and macOS.',
          },
        },
      ],
      exercise: {
        instruction: 'Count the number of lines in `documents/rapport.md` with `wc -l`.',
        instructionByEnv: {
          windows: 'Count the lines with `(Get-Content documents/rapport.md).Count`.',
        },
        hint: 'Type "wc -l documents/rapport.md"',
        hintByEnv: {
          windows: 'Type "(Get-Content documents/rapport.md).Count"',
        },
        successMessage: 'Perfect! You know how to analyse the size of a file.',
      },
    },
  },
};
