/**
 * Lessons on shortcuts and on the prompt of « Variables & Scripts » in English
 * (modules/personnaliser.ts). The names the learner types (`pro`, `haut`,
 * `projets`) stay the same in every language.
 */
import type { ModuleBody } from './types';

export const VARIABLES_PERSO_EN: ModuleBody['lessons'] = {
  raccourcis: {
    description: 'Give your commands a short name, and keep it for good',
    blocks: [
      {
        content:
          'An alias is a shortcut: a short name that replaces a long command. Your `~/.bashrc` file already holds some: `ll` replaces `ls -la` there. Now create your own, for the commands you type ten times a day.',
        contentByEnv: {
          macos:
            'An alias is a shortcut: a short name that replaces a long command. Your `~/.zshrc` file already holds some: `ll` replaces `ls -la` there. Now create your own, for the commands you type ten times a day.',
          windows:
            'PowerShell knows two kinds of shortcuts. An alias gives a command a second name, nothing more: `ls` is an alias of `Get-ChildItem`. A function keeps a whole command, with its folder and its options. Now create your own, for what you type ten times a day.',
        },
      },
      {
        content: '$ alias haut=\'cd ..\'\n$ cd projets\n$ haut\n$ pwd\n/home/user',
        contentByEnv: {
          macos: '$ alias haut=\'cd ..\'\n$ cd projets\n$ haut\n$ pwd\n/Users/user',
          windows: '# An alias: another name for a single command\nPS> Set-Alias liste Get-ChildItem\n\n# A function: a whole command, between braces\nPS> function haut { Set-Location .. }\nPS> cd projets\nPS> haut',
        },
        label: 'Create a shortcut for the current session',
      },
      {
        content:
          'No space around the equals sign, and single quotes around the command. `alias` on its own shows all your shortcuts, `alias ll` shows one, and `unalias haut` removes one.',
        contentByEnv: {
          windows:
            '`Get-Alias ls` shows what an alias hides. Some names are already taken: `gc` (`Get-Content`) or `gl` (`Get-Location`) cannot be changed. And a function that has the name of an existing alias will never run: choose a free name.',
        },
      },
      {
        content:
          'Typed in the terminal, a shortcut disappears when you close it. To keep it, you add it at the end of the configuration file, then you read that file again. Before you touch a configuration file, make a copy of it: every administrator has this habit.',
      },
      {
        content: '$ cp ~/.bashrc ~/copie-bashrc\n$ echo "alias gs=\'git status\'" >> ~/.bashrc\n$ tail -n 1 ~/.bashrc\nalias gs=\'git status\'\n$ source ~/.bashrc',
        contentByEnv: {
          macos: '$ cp ~/.zshrc ~/copie-zshrc\n$ echo "alias gs=\'git status\'" >> ~/.zshrc\n$ tail -n 1 ~/.zshrc\nalias gs=\'git status\'\n$ source ~/.zshrc',
          windows: 'PS> Copy-Item $PROFILE copie-profil.ps1\nPS> Add-Content $PROFILE \'function gs { git status }\'\nPS> . $PROFILE',
        },
        label: 'Copy, add, read again: the shortcut is here for good',
      },
      {
        content:
          'Two chevrons `>>` add at the end. A single `>` empties the whole file before writing: your entire configuration would be lost. And look at the quotes: double around the whole line, single around the command. That way, the single quotes reach the file intact.',
        contentByEnv: {
          windows:
            '`Add-Content` adds at the end. `Set-Content` empties the whole file before writing: your entire profile would be lost. If `. $PROFILE` answers "running scripts is disabled on this system", allow your own scripts with `Set-ExecutionPolicy -Scope CurrentUser RemoteSigned`.',
        },
      },
      {
        content:
          'A shortcut can also hide a trap: malware that writes to your configuration can replace `sudo` with a fake one and steal your password. Is a command behaving strangely? `alias` shows what is hiding behind it.',
        contentByEnv: {
          windows:
            'A shortcut can also hide a trap: malware that writes to your profile starts again each time you open PowerShell. Read it through from time to time with `Get-Content $PROFILE`: you should recognise every line.',
        },
      },
    ],
    exercise: {
      instruction: 'You keep going back to your `projets` folder. Create the shortcut `pro`, which takes you there from anywhere, and keep it forever.',
      hint: 'Copy, add at the end, read again: the theory shows each move with the shortcut `gs`.',
      steps: [
        {
          instruction: 'Safety first: keep a copy of your `~/.bashrc`. Call it `.bashrc.bak`, in your home folder.',
          instructionByEnv: {
            macos: 'Safety first: keep a copy of your `~/.zshrc`. Call it `.zshrc.bak`, in your home folder.',
            windows: 'Safety first: keep a copy of your profile. Call it `profil.bak`, in your home folder.',
          },
          hint: 'The command that copies: the original first, the name of the copy next.',
        },
        {
          instruction: 'Add the line of the shortcut `pro` at the end of your configuration file, without losing the ones already there.',
          instructionByEnv: { windows: 'Add the line of the shortcut `pro` at the end of your profile, without losing the ones already there.' },
          hint: 'The command hidden behind `pro` changes folder. Give it a path that starts from `~`: it will be right wherever you are.',
          hintByEnv: { windows: 'A command and its folder: so you need a function. Give it a path that starts from `~`: it will be right wherever you are.' },
        },
        {
          instruction: 'The terminal has not read your new line yet. Make it read the file again, without closing the window.',
          hint: 'The theory shows this move, right after adding the `gs` shortcut.',
        },
        {
          instruction: 'Try your shortcut.',
          hint: 'A shortcut runs like any other command: by its name.',
        },
      ],
      successMessage: 'Three letters, and you are there. This shortcut will still be here tomorrow. Watch your commands for a week: the ones that keep coming back deserve their own.',
    },
  },
  invite: {
    description: 'Choose what your terminal shows before each command, and its colours',
    blocks: [
      {
        content:
          'The text shown before each command is called the prompt. Yours shows your name, the machine and the folder: `user@terminal-lab:~$`. Nothing about it is fixed: bash draws it from a variable, `PS1`. Change the variable, and the prompt changes at once.',
        contentByEnv: {
          macos:
            'The text shown before each command is called the prompt. Yours shows your name, the machine and the folder: `user@terminal-lab ~ %`. Nothing about it is fixed: zsh draws it from a variable, `PROMPT`. Change the variable, and the prompt changes at once.',
          windows:
            'The text shown before each command is called the prompt. Yours shows the folder: `PS C:\\Users\\user>`. Nothing about it is fixed: PowerShell draws it by running a function called `prompt`. Write your own, and the prompt changes at once.',
        },
      },
      {
        content: '# Your name, then the time and a symbol\n$ PS1=\'\\u > \'\n$ PS1=\'\\A \\$ \'',
        contentByEnv: {
          macos: '# Your name, then the time and a symbol\n$ PROMPT=\'%n > \'\n$ PROMPT=\'%T %# \'',
          windows: '# Your name, then the time\nPS> function prompt { "$env:USERNAME > " }\nPS> function prompt { "$(Get-Date -Format HH:mm) > " }',
        },
        label: 'Try a prompt, for this session only',
      },
      {
        content:
          'Each code is replaced by its value:\n• `\\u`: your name · `\\h`: the machine\n• `\\w`: the whole path · `\\W`: the last folder only\n• `\\A`: the time · `\\$`: the symbol `$`, or `#` for root\nEverything else is shown as is. Keep a space at the end: it separates the prompt from your command.',
        contentByEnv: {
          macos:
            'Each code is replaced by its value:\n• `%n`: your name · `%m`: the machine\n• `%~`: the whole path · `%1~`: the last folder only\n• `%T`: the time · `%#`: the symbol `%`, or `#` for root\nEverything else is shown as is. Keep a space at the end: it separates the prompt from your command.',
          windows:
            'Between double quotes, PowerShell replaces:\n• `$env:USERNAME`: your name\n• `$PWD`: the whole path of the folder\n• `$(Split-Path -Leaf $PWD)`: the last folder only\n• `$(…)`: the answer of any command\nEverything else is shown as is. Keep a space at the end: it separates the prompt from your command.',
        },
      },
      {
        content: '# \\e[36m turns cyan on, \\e[0m goes back to normal\n$ PS1=\'\\[\\e[36m\\]\\u\\[\\e[0m\\] > \'',
        contentByEnv: {
          macos: '# %F{cyan} turns cyan on, %f goes back to normal\n$ PROMPT=\'%F{cyan}%n%f > \'',
          windows: '# Turn cyan on, then go back to normal\nPS> function prompt { "$($PSStyle.Foreground.Cyan)$env:USERNAME$($PSStyle.Reset) > " }',
        },
        label: 'Colour one part of the prompt',
      },
      {
        content:
          'A colour is a number: 31 red, 32 green, 33 yellow, 34 blue, 35 magenta, 36 cyan. A colour that is on stays on until the code `\\e[0m`. And `\\[` … `\\]` tell bash that these codes take no room on the screen: without them, a long command writes over itself.',
        contentByEnv: {
          macos:
            'Colours have an English name: `red`, `green`, `yellow`, `blue`, `magenta`, `cyan`. A colour that is on stays on until the code `%f`. `%B` and `%b` do the same for bold.',
          windows:
            'Colours have an English name: `Red`, `Green`, `Yellow`, `Blue`, `Magenta`, `Cyan`. A colour that is on stays on until `$($PSStyle.Reset)`. `$PSStyle` exists since PowerShell 7.2: the old Windows PowerShell 5.1 does not know it.',
        },
      },
      {
        content: '$ echo "PS1=\'\\u > \'" >> ~/.bashrc\n$ source ~/.bashrc',
        contentByEnv: {
          macos: '$ echo "PROMPT=\'%n > \'" >> ~/.zshrc\n$ source ~/.zshrc',
          windows: 'PS> Add-Content $PROFILE \'function prompt { "$env:USERNAME > " }\'\nPS> . $PROFILE',
        },
        label: 'Keep it: the same line, in the configuration file',
      },
      {
        content:
          'Always try a prompt in the terminal before you write it to the file. Did it go wrong? Close the window: the next one starts from your configuration, intact.',
      },
      {
        content:
          'The font, the size of the text and the colour of the background do not depend on bash, but on the application that shows the terminal. You set them with the mouse, in the preferences of that application. Choose a background and a text with a strong contrast: your eyes will thank you.',
        contentByEnv: {
          macos:
            'The font, the size of the text and the colour of the background do not depend on zsh, but on the Terminal application. You set them with the mouse: Terminal menu, Settings, then Profiles. Choose a background and a text with a strong contrast: your eyes will thank you.',
          windows:
            'The font, the size of the text and the colour of the background do not depend on PowerShell, but on the Windows Terminal application. You set them with the mouse: Settings (Ctrl + comma), your profile, then Appearance. Choose a background and a text with a strong contrast: your eyes will thank you.',
        },
      },
      {
        content:
          'Want to go further? Starship is a free program that draws a ready-made prompt, with the Git branch and much more. Now you know how it works: it starts from a line of your `~/.bashrc`. Install this kind of tool from its official site or your package manager, and read a script before you run it.',
        contentByEnv: {
          macos:
            'Want to go further? Starship draws a ready-made prompt, with the Git branch and much more; Oh My Zsh brings themes and shortcuts for zsh. Both are free. Now you know how they work: they start from your `~/.zshrc`. Install this kind of tool from its official site or your package manager, and read a script before you run it.',
          windows:
            'Want to go further? Starship and Oh My Posh are two free programs that draw a ready-made prompt, with the Git branch and much more. Now you know how they work: they start from a line of your profile. Install this kind of tool from its official site or with `winget`, and read a script before you run it.',
        },
      },
    ],
    exercise: {
      instruction: 'Build your own prompt: the name of the folder you are in, in colour, followed by ` > `. Nothing else. Then keep it forever.',
      hint: 'Take small steps: the shape first, the colour next, the file at the end.',
      steps: [
        {
          instruction: 'Change the prompt of this session: only the name of the last folder, then a space, the `>` sign and a space.',
          hint: 'The list of codes offers two for the folder: only one leaves out the rest of the path.',
        },
        {
          instruction: 'Put the name of the folder in green, or in the colour you prefer. The ` > ` and what you type keep the normal colour.',
          hint: 'The ↑ arrow brings your line back. One code turns the colour on just before the folder, another turns it off just after.',
        },
        {
          instruction: 'Do you like it? Add that same line at the end of your configuration file, without losing the ones already there.',
          instructionByEnv: { windows: 'Do you like it? Add that same line at the end of your profile, without losing the ones already there.' },
          hint: 'The same move as for a shortcut: double quotes around the whole line, and what adds without erasing.',
          hintByEnv: { windows: 'The same move as for a shortcut: single quotes around the whole line, and the command that adds without erasing.' },
        },
        {
          instruction: 'One last proof: make the terminal read the file again. Your prompt must stay the same.',
          hint: 'The theory shows this move, right after writing the prompt in the file.',
        },
      ],
      successMessage: 'This terminal is yours, and you know exactly how it is made. On your own computer, it is the same lines, in the same file.',
    },
  },
};
