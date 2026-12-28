/** « Données & calculs » in English: first two lessons, the others in donnees-2.ts. Guarded by src/test/i18n/lessons.test.ts. */
import { DONNEES_2_EN } from './donnees-2';
import { DONNEES_3_EN } from './donnees-3';
import type { ModuleBody } from './types';

export const DONNEES_EN: ModuleBody = {
  description: 'Replace, filter columns, add up: get a report out of a data file, without a spreadsheet',
  lessons: {
    remplacer: {
      description: 'Change an address, a price or a name in a whole file, without opening it',
      blocks: [
        {
          content:
            'An address changes, and it is written in forty places. By hand, you always forget one. `sed` reads a text line by line, replaces what you ask, and shows the result.',
          contentByEnv: {
            windows:
              'An address changes, and it is written in forty places. By hand, you always forget one. PowerShell reads the file, then `-replace` replaces what you ask in each line, and shows the result.',
          },
        },
        {
          content:
            '$ cat menu.txt\nsoupe 6 euros\ntarte 5 euros\njus 2 euros, eau 2 euros\n$ sed \'s/euros/EUR/\' menu.txt\nsoupe 6 EUR\ntarte 5 EUR\njus 2 EUR, eau 2 euros\n$ sed \'s/euros/EUR/g\' menu.txt\nsoupe 6 EUR\ntarte 5 EUR\njus 2 EUR, eau 2 EUR',
          contentByEnv: {
            windows:
              'PS> Get-Content menu.txt\nsoupe 6 euros\ntarte 5 euros\njus 2 euros, eau 2 euros\nPS> (Get-Content menu.txt) -replace \'euros\', \'EUR\'\nsoupe 6 EUR\ntarte 5 EUR\njus 2 EUR, eau 2 EUR',
          },
          label: 'Replacing, without touching the file',
        },
        {
          content:
            '**Read `s/euros/EUR/g` piece by piece.** `s` for substitute, then what you look for, then what you put in its place. The slashes separate the pieces. The final `g` means “everywhere in the line”. Without it, only the first one of each line changes: look at the water (eau).\n\nThe single quotes protect the order: without them, your terminal could read some signs its own way.',
          contentByEnv: {
            windows:
              '**Read it piece by piece.** The parentheses read the whole file. Then `-replace` expects two texts, separated by a comma: what you look for, and what you put in its place. Everything is replaced, even twice on the same line.\n\n`-replace` does not tell capital letters from small ones. To do so, write `-creplace`.',
          },
        },
        {
          content:
            '$ sed \'s/[0-9][0-9]* euros/prix du jour/g\' menu.txt\nsoupe prix du jour\ntarte prix du jour\njus prix du jour, eau prix du jour',
          contentByEnv: {
            windows:
              'PS> (Get-Content menu.txt) -replace \'\\d+ euros\', \'prix du jour\'\nsoupe prix du jour\ntarte prix du jour\njus prix du jour, eau prix du jour',
          },
          label: 'Looking for a number, whatever it is',
        },
        {
          content:
            'What you look for is a **pattern**, as with `grep`. `[0-9]` is a digit, and `*` repeats what comes before it, zero times or more: `[0-9][0-9]*` is therefore a whole number. The dot stands for any character. To look for a real dot, write `\\.`.\n\nDoes the text contain slashes, like a path? Take another separator: `s|/img/|/photos/|`.',
          contentByEnv: {
            windows:
              'What you look for is a **pattern**, as with `Select-String`. `\\d` is a digit, and `+` repeats what comes before it: `\\d+` is therefore a whole number. The dot stands for any character. To look for a real dot, write `\\.`.',
          },
        },
        {
          content:
            '$ cat menu.txt | tr \' \' \';\'\nsoupe;6;euros\ntarte;5;euros\njus;2;euros,;eau;2;euros\n$ cat menu.txt | tr \'a-z\' \'A-Z\'\nSOUPE 6 EUROS\nTARTE 5 EUROS\nJUS 2 EUROS, EAU 2 EUROS',
          contentByEnv: {
            windows:
              'PS> (Get-Content menu.txt) -replace \' \', \';\'\nsoupe;6;euros\ntarte;5;euros\njus;2;euros,;eau;2;euros\nPS> (Get-Content menu.txt).ToUpper()\nSOUPE 6 EUROS\nTARTE 5 EUROS\nJUS 2 EUROS, EAU 2 EUROS',
          },
          label: 'One character for another: tr',
          labelByEnv: { windows: 'One character for another, and everything in capitals' },
        },
        {
          content:
            '`tr` (translate) does not know words: it swaps **characters**, one by one. Handy to change a separator or to write in capitals. It does not read a file itself: hand it the text with `|`. On Linux, it leaves accented letters as they are: `é` stays `é`.',
          contentByEnv: {
            macos:
              '`tr` (translate) does not know words: it swaps **characters**, one by one. Handy to change a separator or to write in capitals. It does not read a file itself: hand it the text with `|`. With `a-z`, accented letters do not change: `é` stays `é`.',
            windows:
              'For a single character, it is the same command as for a word. `.ToUpper()` puts everything in capitals, accented letters included, and `.ToLower()` everything in small letters.',
          },
        },
        {
          content:
            '$ sed -i.bak \'s/euros/EUR/g\' menu.txt\n$ head -1 menu.txt\nsoupe 6 EUR\n$ head -1 menu.txt.bak\nsoupe 6 euros',
          contentByEnv: {
            windows:
              'PS> Copy-Item menu.txt menu.txt.bak\nPS> (Get-Content menu.txt) -replace \'euros\', \'EUR\' | Set-Content menu.txt\nPS> Get-Content menu.txt -TotalCount 1\nsoupe 6 EUR\nPS> Get-Content menu.txt.bak -TotalCount 1\nsoupe 6 euros',
          },
          label: 'Changing the file, and keeping the old version',
        },
        {
          content:
            '**Never write `sed … menu.txt > menu.txt`.** Your terminal empties the file before `sed` reads it: nothing is left. The option `-i.bak` is made for this. It changes the file and keeps the old one under the name `menu.txt.bak`.\n\nA second time, it replaces that copy too. Then choose another ending, for example `-i.v2`.',
          contentByEnv: {
            windows:
              '**The parentheses are required to write back to the same file.** With them, PowerShell reads everything, then writes. Make a copy first: after `Set-Content`, the old text no longer exists.',
          },
        },
        {
          content: 'Always in this order: **show** the result, **read it again**, and only then **change** the file. A replacement that takes too much is easy to see on screen; in a file of two thousand lines, you find it too late.',
        },
      ],
      exercise: {
        instruction: 'The shop\'s site moves to an encrypted connection: in `site.conf`, each address in `http:` must become `https:`. The port changes too.',
        hint: 'Show, read again, then change. The theory does all three with a menu.',
        steps: [
          {
            instruction: 'Show `site.conf` with `https:` in place of `http:`, everywhere. The file must not change yet.',
            hint: 'The first example of the theory. One of the lines holds two addresses.',
          },
          {
            instruction: 'The result is right. Apply it to `site.conf`, and keep the old version under the name `site.conf.bak`.',
            hint: 'The theory shows how to change the file and keep a copy at the same time.',
            hintByEnv: { windows: 'The theory makes a copy first, then writes the file again. Mind the order.' },
          },
          {
            instruction: 'In `site.conf`, the port must now be `443`. Look for any number after `port=`, not for `8080`: your command will work for the other sites too. Leave `site.conf.bak` as it is: it is your way back.',
            hint: 'The theory looks for a number, whatever it is, before the word euros. Here, it comes after `port=`.',
          },
        ],
        successMessage: 'Four addresses and one port corrected, with a copy to go back to. On forty files, a loop, a command repeated by itself, would do the rest.',
      },
    },
    colonnes: {
      description: 'A spreadsheet export in the terminal: keep two columns, then only the useful lines',
      blocks: [
        {
          content:
            'Almost every program can export a **CSV** file: one line per record, and a separator between the columns. It is text, so the terminal can read it. `awk` cuts each line into columns and lets you choose.\n\nIn French-speaking countries, the separator is often the semicolon, because the comma is used for decimals. Always open the file first: the first line tells you everything.',
          contentByEnv: {
            windows:
              'Almost every program can export a **CSV** file: one line per record, and a separator between the columns. `Import-Csv` makes a real table of it: the first line gives the columns their names, and you call them by name.\n\nIn French-speaking countries, the separator is often the semicolon, because the comma is used for decimals. Always open the file first: the first line tells you everything.',
          },
        },
        {
          content:
            '$ cat stock.csv\nproduit;rayon;quantite\nfarine;epicerie;12\nsavon;hygiene;40\nhuile;epicerie;7\n$ awk -F\';\' \'{ print $1, $3 }\' stock.csv\nproduit quantite\nfarine 12\nsavon 40\nhuile 7',
          contentByEnv: {
            windows:
              'PS> Get-Content stock.csv\nproduit;rayon;quantite\nfarine;epicerie;12\nsavon;hygiene;40\nhuile;epicerie;7\nPS> Import-Csv stock.csv -Delimiter \';\' | Select-Object produit, quantite\n\nproduit quantite\n------- --------\nfarine  12\nsavon   40\nhuile   7\n',
          },
          label: 'Keeping two columns out of three',
        },
        {
          content:
            '**Read it aloud.** “With `;` as the separator (`-F`), print (`print`) column 1 and column 3.”\n• `$1` is the first column, `$2` the second. `$0` is the whole line.\n• The order goes between curly braces, and everything between single quotes.\n• Without `-F`, `awk` cuts at the spaces.',
          contentByEnv: {
            windows:
              '**Read it aloud.** “Import this file, whose separator is `;`, then keep the columns produit (product) and quantite (quantity).”\n• `-Delimiter` gives the separator. Without it, PowerShell expects commas, and the whole table ends up in a single column.\n• `Select-Object` chooses the columns, by name, separated by commas.',
          },
        },
        {
          content:
            '$ awk -F\';\' \'NR > 1 && $3 > 10\' stock.csv\nfarine;epicerie;12\nsavon;hygiene;40\n$ awk -F\';\' \'NR > 1 && $3 > 10 { print $1 }\' stock.csv\nfarine\nsavon\n$ awk -F\';\' \'NR == 1 || $2 == "epicerie"\' stock.csv\nproduit;rayon;quantite\nfarine;epicerie;12\nhuile;epicerie;7',
          contentByEnv: {
            windows:
              'PS> Import-Csv stock.csv -Delimiter \';\' | Where-Object { [int]$_.quantite -gt 10 }\n\nproduit rayon    quantite\n------- -----    --------\nfarine  epicerie 12\nsavon   hygiene  40\n\nPS> Import-Csv stock.csv -Delimiter \';\' | Where-Object rayon -eq \'epicerie\' | Export-Csv epicerie.csv -Delimiter \';\'\nPS> Get-Content epicerie.csv\n"produit";"rayon";"quantite"\n"farine";"epicerie";"12"\n"huile";"epicerie";"7"',
          },
          label: 'Keeping only some lines',
        },
        {
          content:
            '**The heading line is a line like any other.** `quantite` is not a number: `awk` then compares two texts, and the heading passes the filter `$3 > 10`. `NR` is the number of the line: `NR > 1` skips the heading, `NR == 1` takes only that one. `&&` means “and”, `||` means “or”. A text goes between double quotes, with two equal signs: `$2 == "epicerie"`.',
          contentByEnv: {
            windows:
              '**In a CSV, everything is text, even numbers.** Without `[int]`, PowerShell compares “7” and “10” like words: 7 comes after 1, so 7 would be greater than 10. `[int]` turns the text into a whole number. `$_` is the current line, and `-gt` means “greater than”.',
          },
        },
        {
          content:
            'To save, a redirection is enough: `> epicerie.csv`. The file keeps its separator, and opens in a spreadsheet.\n\nThe limit of `awk`: some CSV files put quotes around a value that contains the separator, like `"Petit; Anne"`. `awk` does not understand them and cuts inside. In that case, you need a tool made for CSV, or a language such as Python.',
          contentByEnv: {
            windows:
              'To save a table, take `Export-Csv`, not `>`: the redirection would write the drawing on the screen, with its dashes, and nothing could read it back. `Export-Csv` puts quotes around each value: that is normal, and `Import-Csv` takes them off.',
          },
        },
        {
          content: 'Nothing shows, or everything is in one column? Nine times out of ten, it is the separator. Look at the first line of the file before searching any further.',
        },
      ],
      exercise: {
        instruction: 'The shop sends you `factures.csv` (its invoices). Get what is needed out of it, without a spreadsheet.',
        hint: 'Look at the first line of the file first: it gives the columns and the separator.',
        steps: [
          {
            instruction: 'Show two columns only, the client (`client`) and the amount (`montant`), for all the invoices.',
            hint: 'Count the columns: the client is the second one, the amount the fourth.',
            hintByEnv: { windows: 'The same chain as in the theory, with the names of this file\'s columns.' },
          },
          {
            instruction: 'Show the invoices above 100 euros. The heading line must not get through.',
            instructionByEnv: { windows: 'Show the invoices above 100 euros.' },
            hint: 'Two conditions at once: after the first line, and the amount greater than 100.',
            hintByEnv: { windows: 'A filter on the amount. Read the warning again: in a CSV, 80 is a text.' },
          },
          {
            instruction: 'Create `liege.csv`: the heading line, then the invoices from Liège, with all their columns and the same separator.',
            hint: 'First line **or** city equal to Liège. Then save the result in a file.',
            hintByEnv: { windows: 'A filter on the city, then the export. The heading writes itself; the separator, you have to say.' },
          },
        ],
        successMessage: 'You chose columns, filtered lines and created a new file, ready for a spreadsheet. With six invoices or six hundred thousand, the line is the same.',
      },
    },
    ...DONNEES_2_EN,
    ...DONNEES_3_EN,
  },
};
