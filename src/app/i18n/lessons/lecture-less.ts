/** Lesson less in English (modules/lireLong.ts). The practice files stay in French, as everywhere in this module. */
import type { ModuleBody } from './types';

export const LECTURE_LESS_EN: ModuleBody['lessons'] = {
  less: {
    description: 'Move page by page, look for a word, then leave',
    blocks: [
      {
        content:
          '`cat` displays everything at once. With a file of a hundred lines, the beginning is already gone when the text stops. `less` opens the file and stops at each screen: you move at your own pace. It only reads, so your file cannot change.',
        contentByEnv: {
          windows: '`Get-Content` displays everything at once. With a file of a hundred lines, the beginning is already gone when the text stops. `more` shows one screen, then waits: you move at your own pace. It only reads, so your file cannot change.',
        },
      },
      {
        content: '$ less Documents/guide-gite.txt\n# The guide fills the terminal\n# To get out: the q key',
        contentByEnv: { windows: 'PS> more Documents\\guide-gite.txt\n# The guide fills the terminal\n# To get out: the q key' },
        label: 'Open a long file',
      },
      {
        content:
          'Once the file is open, one key is enough, without pressing Enter:\n• **Space**: the next screen.\n• `b`: the screen before (back).\n• `G`: the end of the file. `g`: the beginning.\n• `q`: quit.\nThe arrow keys work too. Here, buttons below the text stand for the most useful keys.',
        contentByEnv: {
          windows: 'Once the file is open, one key is enough:\n• **Space**: the next screen.\n• **Enter**: one more line.\n• `q`: quit.\n`more` only goes down: to read the beginning again, quit and open the file once more. After the last line, it closes. Here, it waits for one more key, and buttons below the text stand for the most useful keys.',
        },
      },
      {
        content:
          'To look for a word without reading everything:\n• `/piscine` then Enter: go to the first place where the word is written (piscine is a swimming pool).\n• `n`: the next place.\n• `N`: the place before.\nCapital letters count: `/piscine` does not find `PISCINE`.',
        contentByEnv: {
          windows: '`more` cannot look for a word. For a text of a few screens, your eyes are enough. For a huge file, a command finds the line for you: you will see it two lessons from now.',
        },
      },
      {
        content:
          'You will meet these keys elsewhere: `man` opens its pages in `less`, and so do other commands. A screen that seems stuck, with `:` or `(END)` at the bottom? You are probably in `less`. Type `q` and your terminal is back.',
        contentByEnv: {
          windows: 'You will meet these keys elsewhere: `help Get-ChildItem` stops at each screen in the same way. A terminal that seems stuck with `-- More --` at the bottom? Type `q`. On some PCs, `more` displays accented letters badly: the file itself is not damaged.',
        },
      },
    ],
    exercise: {
      instruction: 'A travel diary of almost a hundred lines, in French, and a single piece of information to find in it.',
      hint: 'The theory opens another long file: do the same with the diary, then use the keys.',
      steps: [
        {
          instruction: 'Read the diary `Documents/carnet-velo.txt` page by page. Go through a few screens, then leave it.',
          hint: 'The command of the lesson, a space, then the path of the diary. A single key is enough to get out.',
        },
        {
          instruction: 'On a single day, the diary tells of a breakdown of the bicycle (`panne`). In which town? Create a folder named after that town.',
          hint: 'Open the diary again and look for the word `panne` with the key made for that: the line it finds gives the town. You learned to create a folder in the previous module.',
          hintByEnv: { windows: 'Open the diary again and move screen by screen until the word `panne`: the line gives the town. You learned to create a folder in the previous module.' },
        },
      ],
      successMessage: 'It was in Spa, on day 14. One line found among almost a hundred, without reading them all: that is what `less` is for.',
      successMessageByEnv: { windows: 'It was in Spa, on day 14. You can now read a text too long for the screen without losing its beginning.' },
    },
  },
};
