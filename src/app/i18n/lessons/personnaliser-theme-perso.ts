/**
 * Lesson « theme-perso » of « Personnaliser son terminal » in English
 * (modules/themePerso.ts). The names the learner types (`moi`, `foret`) stay
 * the same in every language.
 */
import type { ModuleBody } from './types';

export const THEME_PERSO_EN: ModuleBody['lessons'] = {
  'theme-perso': {
    description: 'Change a theme, pick your colours and build a prompt that exists nowhere else',
    blocks: [
      {
        content:
          'A ready-made theme is rarely a perfect match: too loud, too long, too pink. Good news: it is only a settings file. In Starship, each piece of the prompt is a “module”: `directory` for the folder, `git_branch` for the branch, `character` for the sign at the end. You choose which ones to keep, and their colours.',
        contentByEnv: {
          macos:
            'A ready-made theme is rarely a perfect match: too loud, too long, too pink. Good news: it is only a small zsh file. In Oh My Zsh, its name ends with `.zsh-theme`, and it mostly fills a variable you know: `PROMPT`. Your own themes go in `~/.oh-my-zsh/custom/themes`, a folder that updates never touch.',
          windows:
            'A ready-made theme is rarely a perfect match: too loud, too long, too pink. Good news: it is only a settings file. In Oh My Posh, its name ends with `.omp.json`. Each piece of the prompt is a “segment” in it, with its background, its text colour and its content. The right method: start from a theme that exists, make a copy of it, and change what bothers you.',
        },
      },
      {
        content:
          'An exact colour is written with a code: `#`, then six characters. The first two set the amount of red, the next two green, the last two blue, from `00` (off) to `ff` (full). Three close amounts make a grey; a little more blue, a bluish grey.\nA few quiet pairs, background then text:\n• slate: `#334155` and `#e2e8f0`\n• midnight blue: `#1e3a5f` and `#dbeafe`\n• grey: `#3f3f46` and `#e4e4e7`\nAnd for a text without background: `#7dd3fc`, light blue, or `#94a3b8`, bluish grey.',
      },
      {
        content: '# The name, the folder and the sign: nothing else\n$ starship config format \'$username$directory$character\'',
        contentByEnv: {
          macos:
            '# A green theme, named "foret": your name on a background, then >\n$ echo "PROMPT=\'%K{#14532d}%F{#dcfce7} %n %f%k > \'" > ~/.oh-my-zsh/custom/themes/foret.zsh-theme\n$ omz theme set foret',
          windows:
            '# Copy a theme to a file of your own, then try it\nPS> oh-my-posh config export --config pure --output ~/foret.omp.json\nPS> oh-my-posh init pwsh --config ~/foret.omp.json | Invoke-Expression',
        },
        label: 'Start from scratch',
        labelByEnv: { windows: 'Start from a theme that exists' },
      },
      {
        content:
          '`starship config` writes a setting in `~/.config/starship.toml`, and the prompt changes at once. The `format` setting says which modules to show, and in which order: each one starts with `$`. Keep the single quotes: without them, bash would replace `$directory` with nothing.',
        contentByEnv: {
          macos:
            'In `PROMPT`, `%K{…}` opens a background and `%k` closes it; `%F{…}` opens a text colour and `%f` closes it. `%n` is your name, `%1~` the folder you are in. The spaces around, inside the background, give some air. `omz theme set foret` writes the choice in `~/.zshrc`, as for a known theme.',
          windows:
            '`--config` takes the name of a theme or the path of a file. To keep yours, its line goes at the end of the profile, inside double quotes:\n`Add-Content $PROFILE "oh-my-posh init pwsh --config ~/foret.omp.json | Invoke-Expression"`\nIf there is already a theme line, the last one wins. Oh My Posh reads your file once, when the terminal opens: after a change, `. $PROFILE` makes it read the file again.',
        },
      },
      {
        content:
          '# The name: a dark green background, a pale green text\n$ starship config username.show_always true\n$ starship config username.style_user \'bg:#14532d fg:#dcfce7\'\n\n# The sign after an error: the text in square brackets, the colour in round ones\n$ starship config character.error_symbol \'[✗](#fca5a5)\'',
        contentByEnv: {
          macos:
            '# Add the Git branch after the rest of the theme\n$ echo "PROMPT+=\'\\$(git_prompt_info)> \'" >> ~/.oh-my-zsh/custom/themes/foret.zsh-theme\n\n# The text before and after the branch: green brackets\n$ echo "ZSH_THEME_GIT_PROMPT_PREFIX=\'%F{#86efac}(\'" >> ~/.oh-my-zsh/custom/themes/foret.zsh-theme\n$ echo "ZSH_THEME_GIT_PROMPT_SUFFIX=\')%f \'" >> ~/.oh-my-zsh/custom/themes/foret.zsh-theme\n$ omz reload',
          windows:
            '# In the whole file, replace a blue with a green\nPS> oh-my-posh config export --config pure --output ~/foret.omp.json\nPS> (Get-Content ~/foret.omp.json) -replace \'#81A1C1\', \'#86efac\' | Set-Content ~/foret.omp.json\n\n# Two replacements in a row\nPS> (Get-Content ~/foret.omp.json) -replace \'#BF616A\', \'#dcfce7\' -replace \'#6C6C6C\', \'#94a3b8\' | Set-Content ~/foret.omp.json',
        },
        label: 'Change the colours',
        labelByEnv: { macos: 'Add the Git branch' },
      },
      {
        content:
          'Almost every module has a `style` setting: `git_branch.style`, `directory.style`. In it, `bg:` gives the background, `fg:` the text, and `bold` makes it bold; a colour on its own is for the text. The sign has two settings: `success_symbol` when the command worked, `error_symbol` when it failed. Careful: a colour written wrong is ignored without a word.',
        contentByEnv: {
          macos:
            '`PROMPT+=` adds to the end instead of replacing. `git_prompt_info` is a function of Oh My Zsh: it gives the branch, or nothing outside a repository. The `\\$` matters: without it, zsh works out the branch right away, and your file keeps the answer instead of the question. `omz reload` starts zsh again: type it after each change.',
          windows:
            'The brackets around `Get-Content` are required: PowerShell first reads the whole file, then writes it again.\nThe codes of `jandedobbeleer`:\n• your name: `#c386f1`, purple\n• the folder: `#ff479c`, pink\n• the branch: `#fffb38`, yellow, and `#FF9248`, orange, as soon as a file has changed\nIn this theme, the name and the folder are written in white: they need a dark background. The branch is written in midnight blue: it needs a light one.',
        },
      },
      {
        content:
          '# Name your colours once, use them everywhere\n$ starship config palettes.foret.fond \'#14532d\'\n$ starship config palettes.foret.texte \'#dcfce7\'\n$ starship config palette foret\n$ starship config username.style_user \'bg:fond fg:texte\'',
        contentByEnv: {
          macos:
            '# The sign added when a file has changed, then when all is clean\n$ echo "ZSH_THEME_GIT_PROMPT_DIRTY=\' ✗\'" >> ~/.oh-my-zsh/custom/themes/foret.zsh-theme\n$ echo "ZSH_THEME_GIT_PROMPT_CLEAN=\' ✓\'" >> ~/.oh-my-zsh/custom/themes/foret.zsh-theme\n\n# Read your theme again\n$ cat ~/.oh-my-zsh/custom/themes/foret.zsh-theme',
          windows:
            '# Where does a colour hide in the file?\nPS> oh-my-posh config export --config robbyrussell --output ~/essai.omp.json\nPS> Select-String \'#56B6C2\' ~/essai.omp.json\n\n# Keep a copy before a big change\nPS> Copy-Item ~/essai.omp.json ~/essai-copie.omp.json',
        },
        label: 'Going further',
      },
      {
        content:
          'This is a palette: the day you change your mind, you change two lines, not twenty. The file is easy to read too: `cat ~/.config/starship.toml`. A name in square brackets, `[directory]`, opens a module; the lines below are its settings. To start over, delete this file: the original colours come back.',
        contentByEnv: {
          macos:
            'On your own Mac, you can also start from a known theme: they are all in `~/.oh-my-zsh/themes`. Copy one into `custom/themes` under another name, then change the copy: the original stays intact. And to go back, simply choose another theme.',
          windows:
            'On your own computer, you can also open the file in an editor: `code ~/moi.omp.json` with VS Code. For each segment, `background` is the background, `foreground` the text, `template` the content. To remove a segment, delete its whole block, from `{` to `}`, and watch the commas: one too many, and Oh My Posh shows “CONFIG PARSE ERROR”.',
        },
      },
      {
        content:
          'Look at your prompt for real before you adopt it: grey on grey is elegant and unreadable. There must be a real gap between the background and the text. And do not rely on colour alone to signal an error: not everyone can tell red from green, a different sign helps.',
      },
      {
        content:
          'Your theme is a simple file: copy it to another machine, and your terminal follows you. Many people keep theirs in a Git repository named “dotfiles”. Before you make it public, check that it holds no password and no key.',
        contentByEnv: {
          macos:
            'Strange colours on your Mac? Apple\'s Terminal only knows six-character codes since macOS 26. Before that, use a number from 0 to 255, such as `%F{110}`, or another terminal, such as iTerm2. And since your theme is a simple file, copy it to another machine: it follows you.',
        },
      },
    ],
    exercise: {
      instruction: 'Build a quiet theme, to your taste: your colours, your Git branch, and nothing too much. Every colour is allowed, as long as the text can be read.',
      hint: 'The theory makes each move with a green theme. Do the same with your colours, on the right piece of the prompt.',
      steps: [
        {
          instruction: 'Your prompt takes two lines. Bring it down to one, with three pieces: the folder, the Git branch, then the sign at the end.',
          instructionByEnv: {
            macos: 'Create your theme, named `moi`: the folder you are in, on a coloured background, with a text that is easy to read.',
            windows: 'Make your own copy of the `jandedobbeleer` theme, in `~/moi.omp.json`.',
          },
          hint: 'One setting says which modules to show, and in which order. The name of each module is at the start of the lesson.',
          hintByEnv: {
            macos: 'The same move as for `foret`, in a file `moi.zsh-theme`. Replace the name with the folder, and the green with your own pair of colours.',
            windows: 'The theory does it with the `pure` theme. Change the name of the theme and the name of the file.',
          },
        },
        {
          instruction: 'Give the folder a quiet background, grey or blue for example, and a text that is easy to read on it.',
          instructionByEnv: {
            macos: 'Put your theme on, and keep it for the next time the terminal opens.',
            windows: 'Make your terminal use this theme, today and the next time it opens.',
          },
          hint: 'The theory does it with the name. The folder is another module, and its setting is simply called `style`.',
          hintByEnv: {
            macos: 'As for any other theme: one word tries, the other keeps.',
            windows: 'The line that turns `foret` on, with your file: at the end of the profile, without losing the others. Then make the terminal read the profile again.',
          },
        },
        {
          instruction: 'The branch is still purple. Give it a colour of your own, light enough for the black background.',
          instructionByEnv: {
            macos: 'Add the Git branch after the rest of your theme. What comes after it, a sign or nothing, is up to you.',
            windows: 'Replace the pink of the folder with a quiet, dark background, and watch the prompt change.',
          },
          hint: 'The same setting as for the folder, on the module of the branch. A colour on its own is enough.',
          hintByEnv: {
            macos: 'The same move as for `foret`: add to the end, with `\\$` before the bracket, then start Oh My Zsh again.',
            windows: 'The theory replaces a blue with a green. The code of the pink is there too. Then make the terminal read your profile again.',
          },
        },
        {
          instruction: 'Last touch: when all is well, the sign at the end is green. Choose your own sign and its colour.',
          instructionByEnv: {
            macos: 'Give the branch a colour.',
            windows: 'Two loud colours are left: the purple of your name and the yellow of the branch. Replace both.',
          },
          hint: 'The theory does it for the sign after an error. There is another one, for success.',
          hintByEnv: {
            macos: 'Two texts surround the branch, one before, one after. The colour opens in the first and closes in the second.',
            windows: 'Two replacements in a row, as in the theory. A dark background for the name, a light one for the branch.',
          },
        },
        {
          instruction: 'Go and admire the result in your `projets` folder, which is a Git repository.',
          hint: 'Changing folder is enough. The prompt does the rest.',
        },
      ],
      successMessage: 'This theme exists nowhere else: you drew it yourself. Keep a copy of its file, and change a colour the day you grow tired of it.',
    },
  },
};
