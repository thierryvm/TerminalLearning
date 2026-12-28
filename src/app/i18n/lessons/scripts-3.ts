/** Last two lessons of « Scripts & automatisation » in English. Guarded by src/test/i18n/lessons.test.ts. */
import type { ModuleBody } from './types';

export const SCRIPTS_3_EN: ModuleBody['lessons'] = {
  'lire-une-liste': {
    description: 'Names, servers, addresses in a file: do the same thing for each line',
    blocks: [
      {
        content:
          'In real life, the list does not come out of a folder: someone sends it to you. Twenty-five pupils, forty servers, one line each. You need to create a folder, an account, a check for each of them. The script reads the file, **line by line**.',
      },
      {
        content: '$ cat courses.txt\npain\nhuile de noix\n$ while read -r article; do echo "To buy: $article"; done < courses.txt\nTo buy: pain\nTo buy: huile de noix',
        contentByEnv: {
          windows: 'PS> Get-Content courses.txt\npain\nhuile de noix\nPS> foreach ($article in Get-Content courses.txt) { "To buy: $article" }\nTo buy: pain\nTo buy: huile de noix',
        },
        label: 'One turn per line',
      },
      {
        content:
          '**Read it aloud.** “While (`while`) I can read (`read`) a line into `article`, do this. The lines come (`<`) from `courses.txt`.”\n• `read` takes one line and puts it in the variable. When there are none left, it fails, and the loop stops.\n• `-r` keeps backslashes as they are. Always write it.\n• `<` is the mirror of `>`: the file goes into the loop instead of coming out of it.',
        contentByEnv: {
          windows:
            '`Get-Content` returns the lines of the file, one by one, and `foreach` makes one turn for each. A line stays whole, spaces included: “huile de noix” (walnut oil) is a single item. Here, `$article` is already a text: no need for `.Name`, which was for files.',
        },
      },
      {
        content:
          '**The trap: `for article in $(cat courses.txt)`.** This loop cuts at each space. “huile de noix” (walnut oil) becomes three items: `huile`, `de`, `noix`. To read lines, use `while read`.\n\nAnd if the last line of the file does not end with a line break, `read` skips it. A list sent from another program sometimes has this flaw: compare the number of results with the number of lines.',
        contentByEnv: {
          windows:
            '**Watch out for empty lines.** An empty line at the end of the list makes one more turn, with an empty name. And a list saved by an old program can show `�` instead of `é`: read it with `Get-Content` before running anything.',
        },
      },
      {
        content: '$ n=0; while read -r article; do n=$((n+1)); echo "$n. $article"; done < courses.txt\n1. pain\n2. huile de noix\n$ while read -r article; do mkdir -p "rayons/$article"; done < courses.txt\n$ ls rayons\nhuile de noix  pain',
        contentByEnv: {
          windows: 'PS> $n = 0; foreach ($article in Get-Content courses.txt) { $n++; "$n. $article" }\n1. pain\n2. huile de noix\nPS> foreach ($article in Get-Content courses.txt) { mkdir "rayons/$article" }\nPS> (Get-ChildItem rayons).Name\nhuile de noix\npain',
        },
        label: 'Counting the lines, then acting for each one',
      },
      {
        content:
          '`$((n+1))` does the sum. `mkdir -p` also creates the parent folder if it is missing, and does not complain if the folder already exists: you can run the script again without fear. In a script, replace the name of the file with `"$1"`: `done < "$1"`. It will read the list it is given.',
        contentByEnv: {
          windows:
            '`$n++` adds one. `mkdir` also creates the parent folder if it is missing. In a script, replace the name of the file with `$args[0]`: `Get-Content $args[0]`. It will read the list it is given.',
        },
      },
      {
        content: 'A list you receive is never clean. Before acting, show it: how many lines, any empty lines, any duplicates? The display loop from the start is made for exactly that.',
      },
    ],
    exercise: {
      instruction: 'The school year begins. A teacher sends you her list, `eleves.txt`: it takes one folder per pupil. Tomorrow, there will be another list: plan a script.',
      hint: 'The theory does all this with a shopping list.',
      steps: [
        {
          instruction: 'Check the reading first: show the word `Badge` followed by the name, one line per pupil of `eleves.txt`.',
          hint: 'The first loop of the theory, with another file and another text.',
        },
        {
          instruction: 'The list reads well. Create one folder per pupil, in a folder `classe`.',
          hint: 'Same loop. The theory creates folders in `rayons`: look at how it avoids having to create that folder before.',
          hintByEnv: { windows: 'Same loop. The theory creates folders in `rayons`, which did not exist yet.' },
        },
        {
          instruction: 'Write `rentree.sh`: it does the same thing, but with the list it is given as an argument.',
          instructionByEnv: { windows: 'Write `rentree.ps1`: it does the same thing, but with the list it is given as an argument.' },
          hint: 'Your loop, between single quotes, sent to a file. The name of the list becomes the first argument there.',
        },
        {
          instruction: 'Two pupils arrive during the year: `nouveaux.txt`. Give this list to your script.',
          hint: 'Run the script, with the name of the list right after it.',
        },
      ],
      successMessage: 'The class is ready, and so is the script. Next year, the teacher will only have to give it her new list. Replace the folders with accounts or servers: it is the daily life of an administrator.',
    },
  },
  'mission-scripts': {
    description: 'With no command given: find what is not backed up, back it up, and write the check that will stay',
    blocks: [
      {
        content:
          'The accountant of a small shop keeps her spreadsheets in a folder. Next to some of them, a copy that ends in `.bak`. Next to others, nothing. “I think I forgot some.” Nobody will tell you what to type: the five previous lessons are enough.',
      },
      {
        content:
          '**The method, in order.**\n• **Observe**: which spreadsheets have no copy? You show, you touch nothing.\n• **Repair**: create what is missing, and only what is missing.\n• **Prevent**: leave a small script that answers the question for her, tomorrow and next year.\n• **Prove**: test it with a right case and a wrong case.',
      },
      {
        content:
          'An existing copy has value, above all if it is **older** than the original: it keeps the state from before a mistake. A backup script that overwrites everything each evening also replaces the good files with the bad ones. Here, do not replace any `.bak`.',
      },
      {
        content:
          'A loop can hold a condition: one inside the other, each with its own end. Write the loop alone first, check it, then slip the question inside. Professionals build their scripts this way, one layer at a time.',
      },
      {
        content:
          'A copy in the same folder protects from a wrong move, not from a broken disk or a theft. The rule to remember for real files is called 3-2-1: three copies, on two different media, one of them elsewhere.',
      },
    ],
    exercise: {
      instruction: 'Find the `.csv` spreadsheets without a copy, back them up without touching the rest, then write a script that checks one file.',
      hint: 'A loop with a condition inside, then a script that receives an argument and returns a code.',
      steps: [
        {
          instruction: 'Show the names of the `.csv` spreadsheets that have no copy. Only those, one per line.',
          hint: 'For each spreadsheet: if the same name followed by `.bak` does not exist, show it. One of the names holds a space.',
        },
        {
          instruction: 'Create the missing copies, on the same model, without replacing the existing ones.',
          hint: 'Same loop, same question. Only the action changes.',
        },
        {
          instruction: 'Write `controle.sh`. It receives the name of a spreadsheet: if its copy exists, it ends with code 0, otherwise with code 1.',
          instructionByEnv: { windows: 'Write `controle.ps1`. It receives the name of a spreadsheet: if its copy exists, it ends with code 0, otherwise with code 1.' },
          hint: 'One question and two exits. The name of the copy is the argument followed by `.bak`. The whole script between single quotes.',
        },
        {
          instruction: 'Test the right case: run it on `stock.csv`, then show its exit code. It must be 0.',
          hint: 'Two commands in a row, or a single line with a semicolon.',
        },
        {
          instruction: 'Test the wrong case: `paie.csv`, a name that is not in the folder, so it has no copy. The code must no longer be 0.',
          hint: 'The same thing, with the other name. A check that always says yes checks nothing.',
        },
      ],
      successMessage: 'Mission accomplished! Two oversights repaired, a precious old copy left in peace, and a check that speaks to other programs. A check like yours, run every evening on each table, saves you from discovering the oversight on the day a file is deleted or damaged.',
    },
  },
};
