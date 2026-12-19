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
        },
        {
          content: '$ head documents/rapport.md\n# Rapport Mensuel\n\n## Introduction\nCe rapport résume les activités du mois.',
          label: 'head (first 10 lines by default)',
        },
        {
          content: '$ head -n 3 documents/rapport.md\n# Rapport Mensuel\n\n## Introduction',
          label: 'head -n (number of lines)',
        },
        {
          content: "$ tail -n 2 documents/rapport.md\n\n## Conclusion\nExcellent travail de l'équipe.",
          label: 'tail -n (last lines)',
        },
        {
          content:
            '`tail -f fichier.log` follows a file in real time — very useful for watching server logs.',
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
        },
        {
          content: '$ grep "notes" documents/notes.txt\nMes notes importantes',
          label: 'Simple search',
        },
        {
          content: '$ grep -n "Section" documents/rapport.md\n6:## Section 1',
          label: 'grep -n (with line numbers)',
        },
        {
          content: '$ grep -i "rapport" documents/rapport.md\n# Rapport Mensuel',
          label: 'grep -i (case-insensitive)',
        },
        {
          content:
            'You can use regular expressions with grep for very powerful searches: `grep "^#" fichier.md` finds all the lines starting with #.',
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
        },
        {
          content: '$ wc documents/notes.txt\n  6  22 143 documents/notes.txt',
          label: 'Full wc (lines words bytes)',
        },
        {
          content:
            '$ wc -l documents/notes.txt\n6 documents/notes.txt\n\n$ wc -w documents/notes.txt\n22 documents/notes.txt\n\n$ wc -c documents/notes.txt\n143 documents/notes.txt',
          label: 'Options -l (lines) -w (words) -c (bytes)',
        },
        {
          content:
            'Combine `wc` with a pipe: `ls | wc -l` counts the number of files in a directory.',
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
