/**
 * Lessons sort, uniq, cut, diff and the mission of « Lecture de fichiers » in
 * English (modules/texteTrier.ts, texteDecouper.ts, missionLecture.ts). The
 * practice files hold French words in every language: outputs stay as printed.
 */
import type { ModuleBody } from './types';

export const LECTURE_TEXTE_EN: ModuleBody['lessons'] = {
  sort: {
    description: 'Put a list back in alphabetical or numerical order',
    blocks: [
      {
        content: '`sort` reads a file and displays its lines in alphabetical order. The file itself does not change: only the display is sorted.',
        contentByEnv: {
          windows:
            '`Sort-Object` puts the lines it receives in alphabetical order. So you first read the file with `Get-Content`, then hand it the text with `|`, the "pipe". The file itself does not change: only the display is sorted.',
        },
      },
      {
        content: '$ sort Documents/prenoms.txt\nAdam\nAdam\nLina\nNora\nVictor\n$ sort -r Documents/prenoms.txt\nVictor\nNora\nLina\nAdam\nAdam',
        contentByEnv: {
          windows: 'PS> Get-Content Documents/prenoms.txt | Sort-Object\nAdam\nAdam\nLina\nNora\nVictor\nPS> Get-Content Documents/prenoms.txt | Sort-Object -Descending\nVictor\nNora\nLina\nAdam\nAdam',
        },
        label: 'From A to Z, then backwards (-r, reverse)',
        labelByEnv: { windows: 'From A to Z, then backwards (-Descending)' },
      },
      {
        content: '$ sort -u Documents/prenoms.txt\nAdam\nLina\nNora\nVictor',
        contentByEnv: { windows: 'PS> Get-Content Documents/prenoms.txt | Sort-Object -Unique\nAdam\nLina\nNora\nVictor' },
        label: 'Each line only once (-u, unique)',
        labelByEnv: { windows: 'Each line only once (-Unique)' },
      },
      {
        content: '$ sort Documents/scores.txt\n120\n300\n45\n9\n$ sort -n Documents/scores.txt\n9\n45\n120\n300\n$ sort -rn Documents/scores.txt\n300\n120\n45\n9',
        contentByEnv: {
          windows: 'PS> Get-Content Documents/scores.txt | Sort-Object\n120\n300\n45\n9\nPS> Get-Content Documents/scores.txt | Sort-Object { [int]$_ }\n9\n45\n120\n300',
        },
        label: 'The trap of numbers, and the way out (-n, numeric)',
        labelByEnv: { windows: 'The trap of numbers, and the way out ([int])' },
      },
      {
        content:
          'Without `-n`, `sort` compares characters one by one: `120` comes before `9` because `1` comes before `9`. As soon as your lines are numbers, add `-n`. Options combine: `-rn` sorts numbers from largest to smallest.',
        contentByEnv: {
          windows:
            'For PowerShell, a line of a file is text: `120` comes before `9` because `1` comes before `9`. The block `{ [int]$_ }` says "take each line (`$_`) as a whole number (`[int]`)". It combines with the other options, such as `-Descending` to start from the largest.',
        },
      },
    ],
    exercise: {
      instruction: 'Two lists to put in order: `Documents/courses.txt`, then `Documents/depenses.txt`.',
      hint: 'Each step tells you the result to reach. The theory shows the command with another file: adapt it.',
      steps: [
        {
          instruction: 'The shopping list `Documents/courses.txt` has duplicates. Display it in alphabetical order, each item only once.',
          hint: 'A one-letter option removes duplicates while sorting (unique).',
          hintByEnv: { windows: 'Read the file, hand it to the sort, and add the option that removes duplicates.' },
        },
        {
          instruction: 'What is the biggest expense in `Documents/depenses.txt`? Display all the amounts, from largest to smallest.',
          hint: 'Two options to combine: one to compare numbers, one to reverse the order.',
          hintByEnv: { windows: 'The block between curly braces compares numbers, an option puts the largest first.' },
        },
      ],
      successMessage: 'The biggest expense is 230. Sorting numbers as numbers: it is the most common slip, and you avoided it.',
    },
  },
  uniq: {
    description: 'Find what comes up most often in a list',
    blocks: [
      {
        content:
          '`uniq` merges identical lines, but only when they follow each other. So you sort first, then send the result to `uniq` with `|`, the "pipe": what the command on the left displays becomes what the command on the right reads.',
        contentByEnv: {
          windows:
            '`Get-Unique` merges identical lines, but only when they follow each other: so you sort first. And to count repetitions, `Group-Object` gathers identical lines, with no need to sort. On Linux and macOS, the equivalents are `uniq` and `uniq -c`.',
        },
      },
      {
        content: '$ uniq Documents/votes.txt\npizza\nsoupe\npizza\nsalade\nsoupe\npizza\n$ sort Documents/votes.txt | uniq\npizza\nsalade\nsoupe',
        contentByEnv: {
          windows: 'PS> Get-Content Documents/votes.txt | Get-Unique\npizza\nsoupe\npizza\nsalade\nsoupe\npizza\nPS> Get-Content Documents/votes.txt | Sort-Object | Get-Unique\npizza\nsalade\nsoupe',
        },
        label: 'Without sorting, nothing changes. Once sorted, each dish appears once',
      },
      {
        content: '$ sort Documents/votes.txt | uniq -c\n      3 pizza\n      1 salade\n      2 soupe',
        contentByEnv: {
          windows: 'PS> Get-Content Documents/votes.txt | Group-Object -NoElement\n\nCount Name\n----- ----\n    3 pizza\n    1 salade\n    2 soupe',
        },
        label: 'Count each dish (-c, count)',
        labelByEnv: { windows: 'Count each dish (-NoElement: without repeating the details)' },
      },
      {
        content: '$ sort Documents/votes.txt | uniq -c | sort -rn\n      3 pizza\n      2 soupe\n      1 salade',
        contentByEnv: {
          windows: 'PS> Get-Content Documents/votes.txt | Group-Object -NoElement | Sort-Object Count -Descending\n\nCount Name\n----- ----\n    3 pizza\n    2 soupe\n    1 salade',
        },
        label: 'The ranking: the most frequent first',
      },
      {
        content:
          'Remember the chain sort, count, rank: it answers "what comes up the most?". The most visited pages of a site, the most frequent errors in a log, the addresses that keep knocking on a server: it is always the same one.',
        contentByEnv: {
          windows:
            'Remember the chain group, then rank: it answers "what comes up the most?". The most visited pages of a site, the most frequent errors in a log, the addresses that keep knocking on a server: it is always the same one.',
        },
      },
    ],
    exercise: {
      instruction: '`Documents/visites.txt` holds the city of each visitor, one per line. Where do they come from, and where do most of them come from?',
      hint: 'Each step tells you the result to reach. The theory shows the chain with another file.',
      steps: [
        {
          instruction: 'Display the list of cities, each one only once.',
          hint: 'Identical lines must first follow each other. Which command brings them together?',
        },
        {
          instruction: 'Now display the ranking: how many visits per city, the most frequent first.',
          hint: 'Three commands in a chain: bring together, count, then sort the numbers backwards.',
          hintByEnv: { windows: 'One command groups and counts. Another one then sorts on the `Count` column, backwards.' },
        },
      ],
      successMessage: 'Mons comes first with 4 visits. With this same chain, you find the most read page of a site or the most frequent error of a server in ten seconds.',
    },
  },
  cut: {
    description: 'Extract the useful column of a CSV table',
    blocks: [
      {
        content:
          'A CSV file is a table written as text: one line per record, and a separator between the columns, often a comma. `cut` only keeps the columns you want. It needs two things: the separator (`-d`, delimiter) and the number of the column (`-f`, field). The first column is number 1, so `-f3` keeps the third one.',
        contentByEnv: {
          windows:
            'A CSV file is a table written as text: one line per record, and a separator between the columns, often a comma. `ForEach-Object` repeats a small task for each line it receives, and `$_` stands for the current line. `.Split(\',\')` cuts it at every comma, then `[0]` keeps the first piece. Careful: here, counting starts at 0. On Linux and macOS, the tool is called `cut`.',
        },
      },
      {
        content: '$ cat Documents/contacts.csv\nnom,ville,email\nNora,Namur,nora@example.org\nAdam,Mons,adam@example.org\nLina,Bruges,lina@example.org\n$ cut -d\',\' -f1 Documents/contacts.csv\nnom\nNora\nAdam\nLina',
        contentByEnv: {
          windows: 'PS> Get-Content Documents/contacts.csv\nnom,ville,email\nNora,Namur,nora@example.org\nAdam,Mons,adam@example.org\nLina,Bruges,lina@example.org\nPS> Get-Content Documents/contacts.csv | ForEach-Object { $_.Split(\',\')[0] }\nnom\nNora\nAdam\nLina',
        },
        label: 'The first column: the names',
      },
      {
        content: '$ cut -d\',\' -f1,3 Documents/contacts.csv\nnom,email\nNora,nora@example.org\nAdam,adam@example.org\nLina,lina@example.org',
        contentByEnv: {
          windows: 'PS> Get-Content Documents/contacts.csv | ForEach-Object { $_.Split(\',\')[-1] }\nemail\nnora@example.org\nadam@example.org\nlina@example.org',
        },
        label: 'Two columns at once',
        labelByEnv: { windows: 'The last column: [-1] counts from the end' },
      },
      {
        content: '$ tail -n +2 Documents/contacts.csv | cut -d\',\' -f2\nNamur\nMons\nBruges',
        contentByEnv: {
          windows: 'PS> Get-Content Documents/contacts.csv | Select-Object -Skip 1 | ForEach-Object { $_.Split(\',\')[1] }\nNamur\nMons\nBruges',
        },
        label: 'Without the title line: tail -n +2 starts at line 2',
        labelByEnv: { windows: 'Without the title line: -Skip 1 skips the first line' },
      },
      {
        content:
          'In many European countries, spreadsheets export with semicolons. The separator is then written `-d\';\'`, with the quotes: without them, the shell believes the command stops at the `;`. Always look at the first lines of the file before cutting.',
        contentByEnv: {
          windows:
            'In many European countries, spreadsheets export with semicolons: the separator you give to `.Split()` then changes. Always look at the first lines of the file before cutting.',
        },
      },
      {
        content:
          '`cut` cuts at every separator, even inside quotes. A table with a comma inside a cell, such as `"Dupont, Nora"`, calls for a real CSV reader: a spreadsheet or a small Python program.',
        contentByEnv: {
          windows:
            '`.Split()` cuts at every separator, even inside quotes. For a table with a comma inside a cell, such as `"Dupont, Nora"`, PowerShell has a real CSV reader: `Import-Csv`. You will learn it in the Data & calculations module.',
        },
      },
    ],
    exercise: {
      instruction: 'The shop sends you `Documents/stock.csv`. Get the list of items out of it, then the quantities.',
      hint: 'Look at the file first: which sign separates the columns, and in which order are they?',
      steps: [
        {
          instruction: 'Display only the column of items. The title line may stay.',
          hint: 'Same command as for the names of the contacts, but the separator is not the same.',
        },
        {
          instruction: 'Now display the quantities alone, without the title line.',
          hint: 'Start by leaving the first line aside, then cut what is left.',
        },
      ],
      successMessage: 'You can pull a column out of a table without opening a spreadsheet. On a file of 200,000 lines, the command is exactly the same.',
    },
  },
  diff: {
    description: 'Find the line that changed between two versions',
    blocks: [
      {
        content:
          '"It worked yesterday, not today": what changed? `diff` compares two files line by line and only displays the differences. Order matters: the old file first, then the new one.',
        contentByEnv: {
          windows:
            '"It worked yesterday, not today": what changed? `Compare-Object` compares two lists of lines and only displays the differences. Order matters: the old file first, then the new one. On Linux and macOS, the tool is called `diff`.',
        },
      },
      {
        content: '$ diff Documents/lundi.txt Documents/mardi.txt\n2d1\n< Lina\n3a3\n> Victor',
        contentByEnv: {
          windows: 'PS> Compare-Object (Get-Content Documents/lundi.txt) (Get-Content Documents/mardi.txt)\n\nInputObject SideIndicator\n----------- -------------\nVictor      =>\nLina        <=',
        },
        label: 'Who left, who arrived?',
      },
      {
        content:
          'The arrow says where the line comes from: `<` for the first file (Monday: Lina is no longer there the next day), `>` for the second one (Tuesday: Victor is new). The codes give the place and the kind of change: `d` for a deleted line, `a` for an added line, `c` for a changed line. The numbers give the lines: before the letter, in the first file; after it, in the second one. With `c`, a `---` line separates the old version from the new one.',
        contentByEnv: {
          windows:
            'The arrow shows the side where the line is: `<=` for the first file (Monday: Lina is no longer there the next day), `=>` for the second one (Tuesday: Victor is new). So a modified line appears twice: the old version with `<=`, the new one with `=>`.',
        },
      },
      {
        content:
          'If `diff` displays nothing, it is not broken: the two files are identical. In the terminal, silence is often good news.',
        contentByEnv: {
          windows:
            'Two traps. If nothing is displayed, it is not broken: the contents are identical. And without `Get-Content` between parentheses, `Compare-Object` compares the two file names, not what they contain.',
        },
      },
      {
        content:
          'Before touching a settings file, make a copy of it. If something goes wrong, a comparison shows exactly what you changed. Git relies on the same idea: `git diff` displays what moved since the last save.',
      },
    ],
    exercise: {
      instruction: 'The site has not answered since this morning, and someone touched the settings. Investigate in `Documents`.',
      hint: 'Always compare the old file with the new one, in that order.',
      steps: [
        {
          instruction: 'Which setting changed between `config-avant.txt` (before) and `config-apres.txt` (after)? Display only the difference.',
          hint: 'One command, then the old file, then the new one.',
          hintByEnv: { windows: 'Each file is read between parentheses: the old one first, the new one next.' },
        },
        {
          instruction: 'A colleague keeps a backup copy, `config-copie.txt`. Is it really identical to `config-avant.txt`? Check before putting it back.',
          hint: 'Same command, other files. What should the terminal display if nothing changed?',
        },
      ],
      successMessage: 'Case closed: the port went from 8080 to 8008, and the copy is good since nothing is displayed. A typo, found in one command.',
    },
  },
  'mission-lecture': {
    description: 'No command given: sum up a CSV table in four steps',
    blocks: [
      {
        content:
          'Last lesson of the module, and nobody gives you the command. You are handed `Documents/ventes.csv`, the sales of November, with three questions: which cities do we sell in, which one sells most often, and what are the biggest sales? No spreadsheet: a terminal is enough.',
      },
      {
        content:
          'A question breaks down into small moves: leave the title aside, keep one column, bring identical lines together, count, rank, keep the top of the list. You know a command for each of them, and `|` puts them end to end.',
      },
      {
        content:
          'Build the chain piece by piece: run the first command, look, add `|` and the next one, look again. The up arrow brings back the last command so you can complete it.',
      },
    ],
    exercise: {
      instruction: 'Answer the team\'s questions from `Documents/ventes.csv`. No command is given.',
      hint: 'Each step gives a lead, not the command.',
      steps: [
        {
          instruction: 'Before anything else, look at how the file is made: display its first lines.',
          hint: 'The second lesson of the module shows the start of a file.',
        },
        {
          instruction: 'Display the city of each sale, without the title line and without the other columns.',
          hint: 'Two moves: start at the second line, then keep one column.',
          hintByEnv: { windows: 'Two moves: skip the first line, then keep one piece of each line. Counting starts at 0.' },
        },
        {
          instruction: 'Which city sells most often? Display the number of sales per city, the first one on top.',
          hint: 'Take your command again and add the chain from the lesson on repetitions.',
        },
        {
          instruction: 'What are the three largest amounts? Display only these three numbers, the largest first.',
          hint: 'Another column, a sort made for numbers, then only the start of the result.',
        },
      ],
      successMessage: 'Mission accomplished: Mons sells most often, but the biggest sale, 230, comes from Namur. You have just done a small data analysis, without a spreadsheet.',
    },
  },
};
