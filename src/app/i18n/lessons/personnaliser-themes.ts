/**
 * Lesson « themes » of « Personnaliser son terminal » in English (modules/themes.ts).
 * The names the learner types (`menu`, `notes`, `memo.txt`) stay the same in
 * every language.
 */
import type { ModuleBody } from './types';

export const PERSONNALISER_THEMES_EN: ModuleBody['lessons'] = {
  themes: {
    description: 'Dress your terminal with a theme, and see your Git branch at every command',
    blocks: [
      {
        content:
          'You can write your prompt by hand. Others did it before you, and better: Starship is a free program that draws it for you, with colours, icons and the Git branch. It works in every shell. It has two famous cousins: Oh My Zsh, for zsh, and Oh My Posh, born for PowerShell.',
        contentByEnv: {
          macos:
            'You can write your prompt by hand. Others did it before you, and better: Oh My Zsh is a free project that brings more than 140 themes and more than 300 plugins to zsh. A theme draws the prompt, a plugin adds shortcuts. It has two famous cousins: Starship, for every shell, and Oh My Posh, born for PowerShell.',
          windows:
            'You can write your prompt by hand. Others did it before you, and better: Oh My Posh is a free program that draws it for you, with coloured segments, icons and the Git branch. It offers more than 100 themes. It has two famous cousins: Starship, for every shell, and Oh My Zsh, for zsh.',
        },
      },
      {
        content:
          'On your own computer, you need two things first:\n• Starship: `sudo apt install starship` from Ubuntu 25.04, or the script from the official site\n• a “Nerd Font”, chosen in the settings of the terminal: it holds the icons. Without it, you will see empty squares.\nHere, Starship is already installed and the icons are ready.',
        contentByEnv: {
          macos:
            'On your own computer, you need two things first:\n• Oh My Zsh: one line to copy from the official site. It creates a new `~/.zshrc` and puts the old one away in `~/.zshrc.pre-oh-my-zsh`\n• a “Nerd Font”, chosen in the settings of Terminal: it holds the icons. Without it, you will see empty squares.\nHere, Oh My Zsh is already installed and the icons are ready.',
          windows:
            'On your own computer, you need two things first:\n• Oh My Posh: `winget install JanDeDobbeleer.OhMyPosh --source winget`\n• a “Nerd Font”: `oh-my-posh font install meslo`, then choose it in the settings of Terminal. It holds the icons: without it, you will see empty squares.\nHere, Oh My Posh is already installed and the icons are ready.',
        },
      },
      {
        content: '# Turn Starship on, for this session only\n$ eval "$(starship init bash)"',
        contentByEnv: {
          macos: '# The themes, then pick one: omz writes it in ~/.zshrc and starts zsh again\n$ omz theme list\n$ omz theme set bira',
          windows: '# Try a theme, for this session only\nPS> oh-my-posh init pwsh --config \'robbyrussell\' | Invoke-Expression',
        },
        label: 'See the result right away',
      },
      {
        content:
          '`starship init bash` writes a few lines of bash, and `eval` runs them. To keep Starship, this same line goes at the end of `~/.bashrc`. It already holds double quotes and a `$`: to add it with `echo`, put single quotes around it, which leave everything intact.',
        contentByEnv: {
          macos:
            'In your `~/.zshrc`, four lines do it all: `ZSH` says where Oh My Zsh is stored, `ZSH_THEME` the name of the theme, `plugins=(git)` the list of plugins, and `source $ZSH/oh-my-zsh.sh` starts everything. `omz theme use bira` tries a theme without writing anything; `omz theme set bira` keeps it.',
          windows:
            '`oh-my-posh init pwsh` writes a small program, and `Invoke-Expression` runs it. To keep a theme, this same line goes at the end of your `$PROFILE`. It already holds single quotes: to add it with `Add-Content`, put double quotes around the whole line.',
        },
      },
      {
        content: '# The presets, then keep one\n$ starship preset -l\n$ starship preset pastel-powerline -o ~/.config/starship.toml',
        contentByEnv: {
          macos: '# The shortcuts of the npm plugin: npmst runs "npm start"\n$ omz plugin enable npm\n$ alias npmst\nnpmst=\'npm start\'',
          windows: 'PS> Add-Content $PROFILE "oh-my-posh init pwsh --config \'robbyrussell\' | Invoke-Expression"\nPS> . $PROFILE',
        },
        label: 'Going further',
      },
      {
        content:
          'Starship reads `~/.config/starship.toml` again before each prompt: a new preset shows at once. This terminal draws three of them: `pure-preset`, plain, `pastel-powerline` and `gruvbox-rainbow`, with coloured segments.',
        contentByEnv: {
          macos:
            'A few useful plugins:\n• `git`, already on: `gst` for `git status`, `gco` for `git checkout`\n• `history`: `h` shows the history, `hs cd` looks for `cd` in it\nThis terminal knows three themes: `robbyrussell`, the starting one, `agnoster`, with coloured segments, and `bira`, on two lines.',
          windows:
            'This terminal draws three themes: `robbyrussell`, plain, `pure`, on two lines, and `jandedobbeleer`, with rounded segments. All the others are pictured on the Oh My Posh site. If the profile holds two theme lines, the last one wins.',
        },
      },
      {
        content:
          'The most useful part comes in a Git repository, a folder whose history Git keeps: the prompt shows the branch, the line of work you are on. Starship adds signs: `!` a changed file, `?` a new file, `+` a file ready for the next commit. No more saved versions (commits) on the wrong branch: it is right in front of you. The Git module explains all this.',
        contentByEnv: {
          macos:
            'The most useful part comes in a Git repository, a folder whose history Git keeps: the prompt shows the branch, the line of work you are on. With `robbyrussell`, a yellow `✗` says that a file has changed; with `agnoster`, the segment goes from green to yellow. No more saved versions (commits) on the wrong branch: it is right in front of you. The Git module explains all this.',
          windows:
            'The most useful part comes in a Git repository, a folder whose history Git keeps: the prompt shows the branch, the line of work you are on. Signs come with it: `~1` a changed file, `?1` a new file and, depending on the theme, `≢` a branch that does not exist online yet. No more saved versions (commits) on the wrong branch: it is right in front of you. The Git module explains all this.',
        },
      },
      {
        content:
          'A last touch from regular users: a menu of your own. You write your favourite commands in a file, and an alias shows it. It is the same move as for your other shortcuts.',
        contentByEnv: {
          windows:
            'A last touch from regular users: a menu of your own. You write your favourite commands in a file, and a function shows it. It is the same move as for your other shortcuts.',
        },
      },
      {
        content: '$ echo "alias notes=\'cat ~/Documents/notes.txt\'" >> ~/.bashrc\n$ source ~/.bashrc\n$ notes',
        contentByEnv: {
          macos: '$ echo "alias notes=\'cat ~/Documents/notes.txt\'" >> ~/.zshrc\n$ source ~/.zshrc\n$ notes',
          windows: 'PS> Add-Content $PROFILE \'function notes { Get-Content ~\\Documents\\notes.txt }\'\nPS> . $PROFILE\nPS> notes',
        },
        label: 'One word that shows a file, from anywhere',
      },
      {
        content:
          'A theme or a plugin is a program: it runs every time the terminal opens, with all your rights. Install them from the official site or your package manager, never from a line found at random. And read a script before you run it.',
      },
      {
        content:
          'Stay light: each tool adds a little waiting when the terminal opens. Want to go back? Remove the line from your configuration file and open a new window: the original prompt is back.',
        contentByEnv: {
          macos:
            'Stay light: each plugin adds a little waiting when the terminal opens. Want to go back? `omz plugin disable npm` turns a plugin off, and the `uninstall_oh_my_zsh` command removes everything, then offers to put your old `~/.zshrc` back.',
        },
      },
    ],
    exercise: {
      instruction: 'Give your terminal a theme, watch the Git branch appear, then build your secret menu.',
      hint: 'The theory shows each move with another theme or another file. Change only what has to change.',
      steps: [
        {
          instruction: 'Starship is installed, but asleep. Add the line that turns it on at the end of your `~/.bashrc`, then make the terminal read the file again.',
          instructionByEnv: {
            macos: 'Change the theme and keep it: move to `agnoster`, with its coloured segments.',
            windows: 'Pick an Oh My Posh theme and try it, for this session only.',
          },
          hint: 'The theory shows the line that turns it on. Single quotes around it, and what adds without erasing.',
          hintByEnv: {
            macos: 'The theory does it with `bira`. Careful: one of the two words only tries, the other keeps.',
            windows: 'The theory does it with `robbyrussell`. Take the same one, or another name from the list.',
          },
        },
        {
          instruction: 'Now dress it with the `gruvbox-rainbow` preset.',
          instructionByEnv: {
            macos: 'Turn the `history` plugin on, without turning `git` off.',
            windows: 'Do you like it? Keep it: add its line at the end of your profile, without losing the ones already there.',
          },
          hint: 'The same move as for `pastel-powerline`, to the file that Starship reads.',
          hintByEnv: {
            macos: 'The same move as for the `npm` plugin. Oh My Zsh keeps the ones that are already on.',
            windows: 'The ↑ arrow brings your line back. Put double quotes around it, with the command that adds without erasing.',
          },
        },
        {
          instruction: 'Go to your `projets` folder, which is a Git repository, and look at your prompt: the branch appears.',
          hint: 'Changing folder is enough. The prompt does the rest.',
        },
        {
          instruction: 'Build your secret menu: one word, `menu`, that shows `~/memo.txt` wherever you are, today and tomorrow.',
          instructionByEnv: {
            windows: 'Build your secret menu: one word, `menu`, that shows `~\\memo.txt` wherever you are, today and tomorrow.',
          },
          hint: 'Two moves, as for `notes` in the theory: add the line to the file, then make the terminal read it again.',
        },
        {
          instruction: 'All that is left is to open your menu.',
          hint: 'It is the word you have just created.',
        },
      ],
      successMessage: 'A theme, your branch in front of you and a menu all your own: this terminal looks like no other. When you like a command, add it to your memo.',
    },
  },
};
