/** « Administrer un système » in English, end: the two editors and the mission. */
import type { ModuleBody } from './types';

export const SYSTEME_2_EN: ModuleBody['lessons'] = {
  'editeur-nano': {
    description: 'Open a settings file, change a line, save, leave: the editor everyone understands at the first try',
    blocks: [
      {
        content:
          'A server has neither a mouse nor windows. To change a setting, you open an **editor** in the terminal itself. The simplest one is called `nano`: you write, you save, you leave. It comes with Ubuntu.',
        contentByEnv: {
          macos:
            'A server has neither a mouse nor windows. To change a setting, you open an **editor** in the terminal itself. The simplest one is called `nano`: you write, you save, you leave. On a recent Mac, this name actually opens `pico`, its big brother: same gestures, same keys, apart from one detail. `brew install nano` gives the real one.',
          windows:
            'A server does not always have windows, and an SSH connection never does. To change a setting, you open an **editor** in the terminal itself. On Windows 11, it is called `edit`: you write, you save, you leave. On Linux, the simplest editor is called `nano`: same idea, but other keys.',
        },
      },
      {
        content:
          '**Open.** `nano notes.txt` opens the file, or creates it if it does not exist.\n\n**Move.** With the arrows. The mouse is of no use here.\n\n**Write.** Type: the text goes where the cursor is, and the backspace key erases the character before it. `Ctrl+K` cuts the whole line, `Ctrl+U` pastes it back.\n\n**Save.** `Ctrl+O`, then `Enter` to keep the same name. At the bottom, nano answers `Wrote 5 lines`.\n\n**Leave.** `Ctrl+X`. If some changes remain, nano asks `Save modified buffer?`: `Y` to keep them, `N` to throw them away.',
        contentByEnv: {
          windows:
            '**Open.** `edit notes.txt` opens the file, or creates it if it does not exist.\n\n**Move.** With the arrows.\n\n**Write.** Type: the text goes where the cursor is. `Ctrl+X` cuts the whole line, `Ctrl+V` pastes it back, `Ctrl+Z` undoes.\n\n**Save.** `Ctrl+S`. The star next to the name disappears: everything is written.\n\n**Leave.** `Ctrl+Q`. If some changes remain, `edit` asks what to do with them: `Save` to keep them, `Don\'t Save` to throw them away.',
        },
      },
      {
        content: '^G Help      ^O Write Out   ^W Where Is    ^K Cut\n^X Exit      ^R Read File   ^\\ Replace     ^U Paste',
        contentByEnv: {
          macos: '^G Get Help  ^O WriteOut    ^R Read File   ^K Cut Text\n^X Exit      ^J Justify     ^W Where is    ^U UnCut Text',
          windows: 'Ctrl+S   save               Ctrl+Z   undo\nCtrl+Q   leave              Ctrl+F   search for a word\nCtrl+X   cut the line       Ctrl+V   paste',
        },
        label: 'The bottom bar: ^X reads "Ctrl and X"',
        labelByEnv: { windows: 'The keys to know, the same as everywhere on Windows' },
      },
      {
        content:
          '**With the keyboard, on this site.** One click in the terminal, and the editor receives your keys. Your browser keeps some combinations for itself, such as `Ctrl+W`: then click on the name of the key in the bottom bar. On a phone, these buttons replace the keyboard.',
      },
      {
        content:
          'A system file opens with `sudo`: `sudo nano /etc/hosts`. Without it, nano still shows it, lets you change everything, then refuses to save. And before touching an important setting, make a copy: `cp notes.txt notes.txt.bak`.',
        contentByEnv: {
          windows: 'A system file requires a PowerShell opened **as administrator**. Otherwise, `edit` shows it, lets you change everything, then refuses to save. And before touching an important setting, make a copy: `Copy-Item notes.txt notes.txt.bak`.',
        },
      },
      {
        content:
          '**Test before restarting.** One mistake in a setting, and the service refuses to start again. So many programs can read their settings over without touching anything. The web server `nginx`, for example: `sudo nginx -t`. It answers `test is successful`, or it gives the mistake, the file and, after the colon, the line number: `nginx.conf:12`. Look at the line above too: in these files, a setting ends with a semicolon, and a missing one only shows on the next line. Once the test is good, and only then: `sudo systemctl restart nginx`.',
        contentByEnv: {
          macos:
            '**Test before restarting.** One mistake in a setting, and the service refuses to start again. So many programs can read their settings over without touching anything. The web server `nginx`, for example: `nginx -t`. It answers `test is successful`, or it gives the mistake, the file and, after the colon, the line number: `nginx.conf:12`. Look at the line above too: in these files, a setting ends with a semicolon, and a missing one only shows on the next line. Once the test is good, and only then: `brew services restart nginx`.',
          windows:
            '**Test before restarting.** One mistake in a setting, and the service refuses to start again. So many programs can read their settings over without touching anything, and give the file and the line of the mistake. Look for that option in their help before you restart a service: it is the habit that prevents the most outages.',
        },
      },
      {
        content:
          'An error message talks about line 47? `nano +47 file` opens straight at the right line. And `Ctrl+W` searches for a word: faster than forty-seven arrow presses.',
        contentByEnv: {
          macos: 'A long file? `Ctrl+W` searches for a word, and takes you there: faster than forty-seven arrow presses.',
          windows: 'An error message talks about line 47? `Ctrl+G` takes you there. And `Ctrl+F` searches for a word: faster than forty-seven arrow presses.',
        },
      },
    ],
    exercise: {
      instruction: 'The information kiosk of the town hall reads its settings from `borne.conf`. Three things to change in it, in the editor.',
      hint: 'Open, move with the arrows, change, save, leave. The exercise is checked when you leave the editor.',
      steps: [
        {
          instruction: 'The town hall opens earlier: set `ouverture` to `08:30`. Save, then leave.',
          hint: 'Go down to the line, go to its end, erase the old time, type the new one.',
        },
        {
          instruction: 'The kiosk is no longer on trial: remove the whole line `mode = essai`.',
          hint: 'One key cuts the whole line, wherever the cursor is.',
        },
        {
          instruction: 'Add a line at the end: `affichage = grand`.',
          hint: 'Go all the way down. If the last line is not empty, `Enter` at its end opens a new one.',
        },
      ],
      successMessage: 'The kiosk opens at 08:30, in large print, and for real. You can change a file on any server: the rest is only a question of which file.',
    },
  },
  'editeur-vim': {
    description: 'Understand its modes, change a file, and above all know how to leave it: the most asked question of the job',
    blocks: [
      {
        content:
          '"How do I quit vim?": millions of people have asked the question. `vim` is installed on almost every server, and `git` sometimes opens it without warning. You do not have to like it. You have to know how to change a line in it, and how to leave.',
        contentByEnv: {
          windows:
            '"How do I quit vim?": millions of people have asked the question. `vim` is installed on almost every Linux server. And on a Windows computer, `git` brings one along and sometimes opens it without warning. To have it in PowerShell: `winget install vim.vim`. You do not have to like it. You have to know how to change a line in it, and how to leave.',
        },
      },
      {
        content:
          '**It all comes down to one idea: vim has two modes.**\n• **Normal** mode, when it opens. The letters are **commands**: they write nothing.\n• **Insert** mode, where you write. `-- INSERT --` appears at the bottom.\n\n`i` switches to insert mode where the cursor is, `o` opens an empty line below. **`Esc`** always goes back to normal mode. Lost? Press `Esc`: you know where you are again. In both modes, the arrow keys move the cursor.',
      },
      {
        content:
          '**The useful commands, in normal mode.**\n• `dd` deletes the line, `x` one character.\n• `u` undoes. As many times as needed.\n• `gg` goes to the first line, `G` to the last one.\n\n**The commands that start with `:`** are written at the bottom, then `Enter`.\n• `:w` saves, `:q` leaves, `:wq` does both.\n• `:q!` leaves and **throws away** all the changes. It is the emergency exit.\n• `:%s/cat/dog/g` replaces each `cat` with `dog`, in the whole file.',
      },
      {
        content: 'vim notes.txt     open\n  i               write\n  Esc             stop writing\n  :wq  Enter      save and leave\n  :q!  Enter      leave without keeping anything',
        label: 'To copy onto a piece of paper, next to the screen',
      },
      {
        content:
          '`E37: No write since last change`: vim refuses to leave, because your changes would be lost. It is waiting for a choice. `:wq` to keep them, `:q!` to throw them away. And if your letters do strange things, you are in normal mode: `Esc`, then `u` until you find your text again.',
      },
      {
        content:
          'You prefer nano? Tell git, once and for all: `git config --global core.editor nano`. But keep vim in mind: the day a server only has that, you will be the only calm person in the room.',
        contentByEnv: {
          windows: 'You prefer another editor? Tell git, once and for all: `git config --global core.editor notepad`. But keep vim in mind: the day a server only has that, you will be the only calm person in the room.',
        },
      },
    ],
    exercise: {
      instruction: 'The notice `annonce.txt` goes to print in ten minutes. Three corrections, in vim.',
      hint: '`Esc` first, always. The exercise is checked when you leave vim.',
      steps: [
        {
          instruction: 'Delete the first line, `BROUILLON` (draft). Save, then leave.',
          hint: 'When it opens, the cursor is already on the right line. A command of two letters is enough, then all that is left is to leave.',
        },
        {
          instruction: 'The year is wrong, in two places. Replace each `2025` with `2026`.',
          hint: 'A single command, which starts with `:%s`, replaces a word in the whole file.',
        },
        {
          instruction: 'Add a last line: `Café offert` (free coffee).',
          hint: 'Go to the last line, then open an empty one below. `Esc` before leaving.',
        },
      ],
      successMessage: 'Three corrections, and three times out of vim. You are now one of the people who know how to leave it.',
    },
  },
  'mission-systeme': {
    description: 'No command given: an arrival, a change of department, a tool to install and a setting to correct',
    blocks: [
      {
        content:
          'Nine o\'clock. A message from the head of accounting: Inès Bernard starts today, she replaces Marc Dupont, who moves to urban planning. She needs access to the team folder, and the usual tool. Thanks! Four lines, five things to do. This time, nobody tells you what to type: everything is in the lessons of this module.',
      },
      {
        content:
          '**The method, in order.**\n• **The software**: the list first, the installation next.\n• **The person who arrives**: an account in her name, in the right group, and nothing more.\n• **The person who leaves**: what must he lose, and what must he keep?\n• **The settings**: is his name still lying around somewhere?',
      },
      {
        content:
          '**Changing departments is not leaving.** Marc still works at the town hall: he keeps his account, his folder and his files. He only loses access to accounting. An account deleted too fast is a morning of work to get it back.',
      },
      {
        content:
          '**Least privilege.** Everyone receives what they need to work, and nothing else. It is not mistrust: the day someone clicks on a bad link, the attacker will only have those rights.',
      },
      {
        content:
          'After each gesture, a command that **reads**: the account, the group, the file. Ten seconds of checking are better than a call at noon.',
      },
    ],
    exercise: {
      instruction: 'Prepare the computer for the arrival of Inès, without breaking anything for Marc or for Claire.',
      hint: 'One thing at a time: read, act, check.',
      steps: [
        {
          instruction: 'The usual tool is called `tree`. Install it.',
          instructionByEnv: { windows: 'The usual tool is called 7-Zip. Install it.' },
          hint: 'The package manager of your system takes care of it.',
        },
        {
          instruction: 'Inès Bernard arrives: create her account, with a name built like those of her colleagues.',
          hint: 'Marc Dupont is called `mdupont`, Claire Lefebvre `clefebvre`. It is up to you to guess the rest.',
        },
        {
          instruction: 'Give her access to the team folder: the whole `compta` group is entitled to it.',
          hint: 'The folder is already set. Only one person is missing from the group.',
        },
        {
          instruction: 'Marc moves to urban planning. Take away his access to accounting, but keep his account.',
          hint: 'The opposite of the previous step, for another person.',
        },
        {
          instruction: 'The file `partage.conf` still names Marc as the person in charge. Put the name of the account of Inès there, without touching the rest.',
          hint: 'An editor, one line to change, and do not forget to save.',
        },
      ],
      successMessage: 'A quarter to ten. Inès is working, Marc kept his files, Claire noticed nothing. It is the best compliment one can pay an administrator: nobody notices anything.',
    },
  },
};
