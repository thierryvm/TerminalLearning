/** Final missions of Redirection, Variables and Network in English. Guarded by src/test/i18n/lessons.test.ts. */
import type { ModuleBody } from './types';

type Lessons = ModuleBody['lessons'];

export const MISSION_REDIRECTION_EN: Lessons = {
  'mission-redirection': {
    description: 'No command given: filter, count, gather and keep a record',
    blocks: [
      { content: 'Last lesson of the module, with no command given. The till of a shop writes one log a day. The repairer comes tomorrow: they need the list of the faults, their number, and nothing else. In these logs, a fault is a line with the word `ERREUR` (error).' },
      { content: 'Before each command, ask yourself two questions: what must stay on the screen, and what must go into a file? Results and errors travel through two different outputs: you can send them to two places.' },
      { content: 'A single `>` replaces the whole content of the file, without asking. To add at the end, you need two.' },
    ],
    exercise: {
      instruction: 'Prepare the repairer\'s list from `lundi.log` and `mardi.log` (Monday and Tuesday). No command is given.',
      hint: 'Each step gives a lead, not the command.',
      steps: [
        { instruction: 'Write into `erreurs.txt` the `ERREUR` lines of both logs, and only those.', hint: 'The command that looks for a word accepts several files. Its output then goes into a file.' },
        { instruction: 'Add the number of faults at the end of `erreurs.txt`, without losing the list.', hint: 'Count the lines with a command, and send the result to the end of the file: two angle brackets, not one.' },
        {
          instruction: 'Gather `lundi.log`, `mardi.log` and `mercredi.log` into `tout.txt`. The one for Wednesday does not exist yet: its error message must go into `manque.txt`, not to the screen.',
          hint: 'The command that displays files accepts three of them. Two redirections on the same line: one for the normal output, one for the error output, which has the number 2.',
        },
        {
          instruction: 'The repairer is on the phone: display the three faults of the card reader (`lecteur de carte`), and keep them at the same time in `lecteur.txt`.',
          hint: 'Look for the name of the device, then pass the result to the T-shaped command.',
        },
      ],
      successMessage: 'Mission accomplished: the list, the number, the logs gathered and a record of what is missing. You now know how to send each result to the right place.',
    },
  },
};

export const MISSION_VARIABLES_EN: Lessons = {
  'mission-variables': {
    description: 'No command given: a variable, a script that reads it, and a setting that stays',
    blocks: [
      { content: 'Last lesson of the module, with no command given. Each team of the company asks for its report. One script per team would be absurd: yours will read the name of the team in a variable, and will never change.' },
      { content: 'A script is another program. It does not see the ordinary variables of your terminal: only the **environment** variables, those you pass on.' },
      {
        content: 'To write a `$` into a file without the terminal replacing it, put the line between single quotes: `echo \'echo $HOME\' > essai.sh`. With double quotes, the value would be written.',
        contentByEnv: { windows: 'To write a `$` into a file without PowerShell replacing it, put the line between single quotes: `\'Write-Output $HOME\' > essai.ps1`. With double quotes, the value would be written.' },
      },
    ],
    exercise: {
      instruction: 'Write a single script that works for every team. No command is given.',
      hint: 'Each step gives a lead, not the command.',
      steps: [
        {
          instruction: 'Give the value `compta` (accounting) to the variable `EQUIPE` (team), so that the programs started here see it too.',
          hint: 'An ordinary variable stays in your terminal. A word placed in front passes it on to programs.',
          hintByEnv: { windows: 'The name of the variable starts with a three-letter prefix and a colon, right after the dollar. The value goes between quotes.' },
        },
        {
          instruction: 'In `~/bilan`, write the script `bilan.sh`. It displays `Bilan de` (report of), then the value of `EQUIPE`, which it will read in the variable.',
          instructionByEnv: { windows: 'In `~\\bilan`, write the script `bilan.ps1`. It displays `Bilan de` (report of), then the value of `EQUIPE`, which it will read in the environment variable.' },
          hint: 'A single line is enough: the command that displays a text, sent into the file. The tip of the lesson explains which quotes to choose.',
        },
        {
          instruction: 'Start your script: it must answer `Bilan de compta`.',
          hint: 'Make the file executable and call it by its path, or give it to `bash`.',
          hintByEnv: { windows: 'A script is called by its path, even when it is right here. If Windows refuses, set the execution policy for your account.' },
        },
        { instruction: 'Now the `ventes` (sales) team. Without touching the script, get `Bilan de ventes`.', hint: 'Only the variable changes. Then start it again.' },
        {
          instruction: 'You are moving to sales for good. Make `EQUIPE` equal `ventes` each time the terminal opens, without losing your other settings.',
          hint: 'The file read at each start is in your home folder, and its name starts with a dot. Add the line to it, at the end.',
          hintByEnv: { windows: 'PowerShell keeps the path of this file in a variable. Add the line to it, at the end, between single quotes.' },
        },
      ],
      successMessage: 'Mission accomplished: one script, as many teams as you want, and a setting that survives when the terminal closes. This is how real software is configured: the code does not change, its environment does.',
    },
  },
};

export const MISSION_RESEAU_EN: Lessons = {
  'mission-mise-en-ligne': {
    description: 'No command given: check the server, complete the site, send it',
    blocks: [
      { content: 'Last lesson of the module, with no command given. The book club has a site ready to go, in `site-club`, and a server waiting for it. The logo is missing, and nobody has checked yet that the server answers.' },
      { content: 'You always go from the simplest to the most precise: does the machine answer? What is its address? Does the web site answer? If a step fails, there is no point in trying the next one: the fault is there.' },
      { content: 'A page can exist without you wanting to download it. Asking only for its headers is enough to read the response code: 200 means that all is well, 404 that the page does not exist.' },
    ],
    exercise: {
      instruction: 'Check `serveur.example.com`, complete `site-club`, then send it. No command is given.',
      hint: 'Each step gives a lead, not the command.',
      steps: [
        {
          instruction: 'Does the server `serveur.example.com` answer?',
          hint: 'The command is named after the sound of a sonar. On Linux and macOS, limit the number of tries.',
          hintByEnv: { windows: 'The command is named after the sound of a sonar.' },
        },
        {
          instruction: 'Find the IP address of this server, and note it in a file `adresse.txt` in your home folder.',
          hint: 'A command asks the directory of names. Its output can go into a file, or you can write the address there yourself.',
        },
        {
          instruction: 'This server also hosts the site `https://example.com`. Does it answer properly? Display its response code, without downloading the page.',
          hint: 'Ask only for the headers: a one-letter option, in upper case.',
          hintByEnv: { windows: 'Ask only for the headers: the method is called Head. `curl.exe` also has an option for this.' },
        },
        {
          instruction: 'The logo is missing. Download `https://example.com/logo.png` into the `site-club` folder, under the name `logo.png`.',
          hint: 'Go into the folder first, or give the full path of the file to write. There is an option to keep the original name, and another to choose it.',
          hintByEnv: { windows: 'The OutFile parameter takes the path of the file to write.' },
        },
        {
          instruction: 'Everything is ready. Send the whole `site-club` folder to the server, into `/var/www`. Your account there is called `user`, and it is allowed to write in that folder.',
          hint: 'The copy goes through SSH: the source, then the account, the at sign, the server, a colon and the target folder. For a whole folder, you need an option.',
        },
      ],
      successMessage: 'Mission accomplished: the server answers, the site is complete and it is online. This is the path of every site put online by hand.',
    },
  },
};
