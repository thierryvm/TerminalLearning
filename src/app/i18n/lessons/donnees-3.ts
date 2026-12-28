/** Python lesson of « Données & calculs » in English. Guarded by src/test/i18n/lessons.test.ts. */
import { PIECES_PY } from '@/app/data/donneesSetup';
import type { ModuleBody } from './types';

export const DONNEES_3_EN: ModuleBody['lessons'] = {
  python: {
    description: 'A real program, in a real Python: read its error messages, repair it, save its result',
    blocks: [
      {
        content:
          'The tools of the terminal are often enough. Then comes a table where a client is called “Petit; Anne”, with the separator inside the name: `awk` cuts in the wrong place. It is time for a programming language. **Python** is the most used one for data.\n\nYou are not going to learn Python in one lesson. You are going to run a program, understand what it says when it stops, and repair it. At work, that is what people do most of the time.',
        contentByEnv: {
          windows:
            '`Import-Csv` reads a table very well. But to clean, cross and draw data, most teams take a programming language. **Python** is the most used one.\n\nYou are not going to learn Python in one lesson. You are going to run a program, understand what it says when it stops, and repair it. At work, that is what people do most of the time.',
        },
      },
      {
        content:
          '**Here, it is the real Python**, not an imitation. It loads in your browser with the first program you run: about 6 MB, once. Your files go nowhere.\n\nOn your own machine, `python3 --version` tells you whether it is installed. On Linux it almost always is. On macOS, the system offers to install it.',
        contentByEnv: {
          windows:
            '**Here, it is the real Python**, not an imitation. It loads in your browser with the first program you run: about 6 MB, once. Your files go nowhere.\n\nOn your own machine, `python --version` tells you whether it is installed. Windows does not come with it: download it from python.org or install it with `winget`.',
        },
      },
      { content: PIECES_PY.join('\n'), label: 'The file pieces.py' },
      {
        content:
          '**Read it aloud.** “Take the `csv` tool. The sum starts at 0. Open the file. For each line of the table, show the product and add the quantity to the sum. At the end, show the sum.”\n• `delimiter=";"` gives the separator.\n• `ligne["quantite"]` is the cell of the `quantite` column. The first line of the file gives the names.\n• `int(…)` turns a text into a whole number: in a CSV, everything is text.',
      },
      {
        content: '$ cat stock.csv\nproduit;quantite\n"vis; acier";40\nclous;12\n$ python3 pieces.py\nvis; acier\nclous\nSomme : 52',
        contentByEnv: { windows: 'PS> Get-Content stock.csv\nproduit;quantite\n"vis; acier";40\nclous;12\nPS> python pieces.py\nvis; acier\nclous\nSomme : 52' },
        label: 'Run the program',
      },
      {
        content:
          '**When a program stops, read the message from the end.** The last line says what is wrong, the ones above say where: the file, then `line` and the line number.\n• `KeyError: \'prix\'`: no column is called `prix`. The name is misspelled, or the columns were cut in the wrong place.\n• `TypeError: unsupported operand type(s) for +: \'int\' and \'str\'`: the program adds a number (`int`) and a text (`str`).\n• `FileNotFoundError`: the file to read is not in this folder.',
      },
      {
        content:
          '**The spaces at the start of a line count.** The lines moved to the right under the `for` are inside the loop: they repeat. A line against the left edge comes after it: it runs once. Elsewhere, that is layout. In Python, it is the meaning of the program.',
      },
      {
        content:
          '**To correct a file**, open it in an editor: `nano pieces.py`. The arrows move the cursor. `Ctrl+O` then `Enter` saves, `Ctrl+X` closes. To change a single word, `sed -i.bak` does the job too, with a copy of the old file. The second time, take another ending, such as `-i.v2`, or that copy is replaced. In that case, square brackets have a special meaning: to search for `[` or `]` as they are, write `\\[` and `\\]`.',
        contentByEnv: {
          windows:
            '**To correct a file**, open it in an editor: `edit pieces.py`. The arrows move the cursor. `Ctrl+S` saves, `Ctrl+Q` closes. To change a single word, `-replace` followed by `Set-Content` does the job too. In that case, square brackets have a special meaning: to search for `[` or `]` as they are, write `\\[` and `\\]`.',
        },
      },
      {
        content:
          'A Python program is a command like any other: `|` and `>` work with it. To go further, install Python on your own machine and add `pandas`, the module analysts use. It is not available here.',
      },
    ],
    exercise: {
      instruction: 'A colleague leaves you `total.py`, which should add up the amounts of `commandes.csv`. It does not work. Repair it, without touching the table.',
      hint: 'Open the two files side by side: the table first, then the program. Compare with `pieces.py`, which works.',
      steps: [
        {
          instruction: 'Run `total.py`, and read the last line of its answer.',
          hint: 'The program of the theory runs the same way, with another file name.',
        },
        {
          instruction: 'Python cannot find the column `montant`, and yet it exists. Correct `total.py`, then run it again: the message must change.',
          hint: 'Look at what separates the columns in `commandes.csv`, then at what the program expects.',
        },
        {
          instruction: 'A new error, so you are getting somewhere. Repair the addition: the program must show the total of the four lines of the table.',
          hint: 'In a CSV, everything is text. `pieces.py` transforms its quantity before adding it.',
        },
        {
          instruction: 'Save what the program shows in `total.txt`.',
          hint: 'A Python program is a command like any other: its output can be redirected.',
        },
      ],
      successMessage: 'Two errors read, two errors repaired, and a total saved. Tomorrow the table will have four hundred lines: the same command will give the right total.',
    },
  },
};
