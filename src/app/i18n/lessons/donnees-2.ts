/** Last two lessons of « Données & calculs » in English. Guarded by src/test/i18n/lessons.test.ts. */
import type { ModuleBody } from './types';

export const DONNEES_2_EN: ModuleBody['lessons'] = {
  calculer: {
    description: 'The total of a column, the average, then a total per person',
    blocks: [
      {
        content:
          'How much in total? On average? And per person? These are the three questions people ask any table. `awk` can answer them because it remembers: a **variable** keeps a number from one line to the next.',
        contentByEnv: {
          windows:
            'How much in total? On average? And per person? These are the three questions people ask any table. `Measure-Object` calculates on a column, and `Group-Object` gathers the lines that look alike.',
        },
      },
      {
        content:
          '$ cat trajets.csv\njour;chauffeur;km\nlundi;Ana;120\nlundi;Bruno;80\nmardi;Ana;190\nmercredi;Bruno;10\n$ awk -F\';\' \'{ total += $3 } END { print total }\' trajets.csv\n400',
        contentByEnv: {
          windows:
            'PS> Get-Content trajets.csv\njour;chauffeur;km\nlundi;Ana;120\nlundi;Bruno;80\nmardi;Ana;190\nmercredi;Bruno;10\nPS> $trajets = Import-Csv trajets.csv -Delimiter \';\'\nPS> ($trajets | Measure-Object km -Sum).Sum\n400',
        },
        label: 'Adding up a column',
      },
      {
        content:
          '**Two moments.** The first block runs for each line: `total += $3` adds column 3 to what `total` already holds. The `END` block runs only once, at the end: that is where you print.\n\nThe variable starts from zero by itself. And the heading does not disturb the sum: `km` is not a number, it counts as zero.',
        contentByEnv: {
          windows:
            '**Two moves.** The variable `$trajets` keeps the table: no need to read the file again for each question. Then `Measure-Object` receives the name of the column and what it must calculate: `-Sum` for the sum. The parentheses followed by `.Sum` keep only the result.\n\nNo need for `[int]` here: `Measure-Object` turns the texts into numbers.',
        },
      },
      {
        content:
          '$ awk -F\';\' \'NR > 1 { total += $3; n++ } END { print total / n }\' trajets.csv\n100\n$ awk -F\';\' \'NR > 1 { km[$2] += $3 } END { for (nom in km) print nom, km[nom] }\' trajets.csv | sort\nAna 310\nBruno 90',
        contentByEnv: {
          windows:
            'PS> $trajets = Import-Csv trajets.csv -Delimiter \';\'\nPS> ($trajets | Measure-Object km -Average).Average\n100\nPS> $trajets | Group-Object chauffeur | ForEach-Object { "$($_.Name) $(($_.Group | Measure-Object km -Sum).Sum)" }\nAna 310\nBruno 90',
        },
        label: 'The average, then a total per driver',
      },
      {
        content:
          '**The average**: `n++` counts the lines, then you divide. This time, `NR > 1` is essential: the heading would count as a trip, and the average would be wrong with nothing to show it.\n\n**The total per person**: `km[$2]` is a row of drawers, one per name. Each line adds its kilometres to the drawer of its driver. At the end, `for (nom in km)` opens the drawers one by one, in no particular order: hence the `sort`.\n\n**The largest first**: with `sort`, `-t\';\'` says the columns are separated by `;`, `-k 3` sorts on the third one, `-n` compares numbers and not letters, `-r` puts the largest at the top.',
        contentByEnv: {
          windows:
            '**The average**: the same tool, with `-Average`.\n\n**The total per person**: `Group-Object chauffeur` makes one bundle per name. In each bundle, `$_.Name` is the name, `$_.Count` the number of lines, and `$_.Group` the lines themselves. You give them to `Measure-Object`, one bundle at a time. In a text between double quotes, `$( )` goes around any calculation.',
        },
      },
      {
        content: '$ sort -t\';\' -k 3 -rn trajets.csv | head -2\nmardi;Ana;190\nlundi;Ana;120\n$ awk -F\';\' \'NR > 1 { n[$2]++ } END { for (nom in n) print nom, n[nom] }\' trajets.csv | sort\nAna 2\nBruno 2',
        contentByEnv: {
          windows:
            'PS> $trajets = Import-Csv trajets.csv -Delimiter \';\'\nPS> $trajets | Sort-Object { [int]$_.km } -Descending | Select-Object -First 2\n\njour  chauffeur km\n----  --------- --\nmardi Ana       190\nlundi Ana       120\n\nPS> $trajets | Group-Object chauffeur -NoElement\n\nCount Name\n----- ----\n    2 Ana\n    2 Bruno\n',
        },
        label: 'The two longest trips, then the number of trips',
      },
      {
        content:
          '**A wrong result looks like a right one.** A decimal written with a comma, `80,5`, becomes 80 for `awk`, without a message. Replace the commas with dots first, with `sed`. And always check a small file by hand before believing the big one.',
        contentByEnv: {
          windows:
            '**A wrong result looks like a right one.** A decimal written with a comma, `80,5`, becomes 805 for PowerShell, without a message. Replace the commas with dots first, with `-replace`. And always check a small file by hand before believing the big one.',
        },
      },
      {
        content: 'For two decimals, `awk` has `printf`: `printf "%.2f\\n", total / n` prints `133.33` instead of `133.333`.',
        contentByEnv: {
          windows: 'For two decimals, put `[math]::Round( … , 2)` around the calculation: `[math]::Round(133.333, 2)` gives `133.33`, written `133,33` on a Windows in French.',
        },
      },
    ],
    exercise: {
      instruction: 'Here is `ventes.csv`, the shop\'s week of sales. Answer the manager\'s questions.',
      hint: 'Look at the columns first. The theory asks trips the same questions.',
      steps: [
        {
          instruction: 'Show the total amount of the sales.',
          hint: 'An addition line after line, printed at the end. The amount is the fourth column.',
          hintByEnv: { windows: 'The sum of a column. Keep the table in a variable first, with the right separator.' },
        },
        {
          instruction: 'Show only the total of the sales made by Lina.',
          hint: 'The same addition, for the lines whose second column is this name, and no other.',
          hintByEnv: { windows: 'Keep the lines of this seller first, then take the sum.' },
        },
        {
          instruction: 'Show the average amount of a sale.',
          hint: 'You have to count the sales as well as add them up. The heading is not a sale.',
          hintByEnv: { windows: 'The same tool as for the sum, with another calculation.' },
        },
        {
          instruction: 'Show the total of each seller (`vendeur`): their name and their amount, one line per person.',
          hint: 'One drawer per name. The seller is the second column.',
          hintByEnv: { windows: 'One bundle per seller, then a sum in each bundle.' },
        },
      ],
      successMessage: 'Total, average, detail per person: the pivot table of a spreadsheet, in a few lines that you can run again next week.',
    },
  },
  'mission-donnees': {
    description: 'With no command given: a badly filled export, cancelled sales, and a report expected at 9 o\'clock',
    blocks: [
      {
        content:
          'Every Monday, the manager wants the same report: how much each city sold, and the biggest sales. The file comes from the tills. A shop assistant noticed that “the total of Liège is odd”. Nobody will tell you what to type: the three previous lessons are enough.',
      },
      {
        content:
          '**The method, in order.**\n• **Look**: how many lines per city? That is where mistakes show.\n• **Clean**: correct a copy, never the file you received.\n• **Calculate**: only on the lines that count.\n• **Do it again**: the week after, the same work must take one minute.',
      },
      {
        content:
          'The file you received is your only proof of what you were sent. If someone disputes the report, you must be able to compare it with the original. So change neither `ventes-s10.csv` nor `ventes-s11.csv`.',
      },
      {
        content:
          'Commands are chained with `|`: a replacement, then a filter, then a calculation. Add one step at a time, and look at the result before going on. In `awk`, two conditions are joined with `&&`.',
        contentByEnv: {
          windows:
            'Commands are chained with `|`: a filter, then bundles, then a calculation. Add one step at a time, and look at the result before going on.\n\nTo go from a corrected text to a table without creating a file, `ConvertFrom-Csv -Delimiter \';\'` does the same work as `Import-Csv`, but on what comes out of the `|`.',
        },
      },
      {
        content:
          'Write down what you clean. In a real report, add a sentence: “Liege corrected to Liège, two cancelled sales left out”. The reader must know what you changed.',
      },
    ],
    exercise: {
      instruction: 'Find what is wrong in `ventes-s10.csv`, correct a copy, write the report, then do it again for week 11.',
      hint: 'Look at the columns first: date, seller, city (`ville`), amount (`montant`), status (`statut`).',
      steps: [
        {
          instruction: 'Show each city of `ventes-s10.csv` with its number of lines. One mistake should jump out at you.',
          hint: 'The third column, grouped and counted. You know at least two ways to do it.',
          hintByEnv: { windows: 'One bundle per city. The theory of the previous lesson counts trips the same way.' },
        },
        {
          instruction: 'One till writes “Liege” without its accent. Create `propre.csv`: the same content, with “Liège” everywhere.',
          hint: 'A replacement, saved in another file. The original does not move.',
        },
        {
          instruction: 'Write `rapport.txt`: one line per city, with its name and its total. Cancelled sales do not count.',
          hint: 'A total per city, but only for the lines whose status is `payee` (paid). Start from `propre.csv`.',
        },
        {
          instruction: 'Show the three biggest paid sales of week 10, from the biggest to the smallest.',
          hint: 'Keep the paid sales, sort on the amount, take the first three. A sort of numbers, not of words.',
        },
        {
          instruction: 'The next Monday. The same report for `ventes-s11.csv`, in `rapport-s11.txt`. The till has not been repaired.',
          hint: 'Nothing new: correct, keep the paid sales, add up per city. Take your commands back with the up arrow.',
        },
      ],
      successMessage: 'Mission accomplished! A typing mistake found, cancelled sales left out, two right reports and an untouched original. Put these lines in a script, and the Monday report will write itself over coffee.',
    },
  },
};
