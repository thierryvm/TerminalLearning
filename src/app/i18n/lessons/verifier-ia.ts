/** Lessons on AI answers in English (modules/verifierIa.ts). */
import { IA_EXERCISES_EN } from './ia-dev-exercises';
import type { ModuleBody } from './types';

export const VERIFIER_IA_EN: ModuleBody['lessons'] = {
  'ia-dev-capacites': {
    description: 'What an AI does well, and why you still check its figures',
    blocks: [
      {
        content:
          'An AI such as ChatGPT, Claude or Gemini answers a request written in your own words. It can explain a command, suggest one, translate an error message or sum up a text. It answers fast, and almost always with confidence, even when it is wrong.',
      },
      {
        content: '# Requests to write to an AI, not commands to type\n"Explain this line, piece by piece: ls -la Documents"\n"Which command counts the lines of a file?"\n"What does this error message mean?"',
        contentByEnv: {
          windows: '# Requests to write to an AI, not commands to type\n"Explain this line, piece by piece: Get-ChildItem Documents -Name"\n"Which command counts the lines of a file?"\n"What does this error message mean?"',
        },
        label: 'Requests that work well',
      },
      {
        content:
          'Figures are a weak point. An AI that has no tool to calculate writes the most likely number: it does not really count. For a number, a total or a date, ask it instead for **the command that works it out**, and run that command yourself.',
      },
      {
        content:
          'Rule of thumb: the easier an answer is to check, the more you can rely on it. A figure is checked at the source, in the original file. That is what you are about to do.',
      },
      {
        content: '# The folder is written before the name: bureau/equipe.csv\n# Count the lines that contain a word\ngrep -c Lina bureau/equipe.csv\n\n# Write the real result in a file\necho "Lina: 7" > bureau/note.txt',
        contentByEnv: {
          windows: '# The folder is written before the name: bureau\\equipe.csv\n# Count the lines that contain a word\n# (Measure-Object -Line counts the lines found: read the Lines column)\nSelect-String -Path bureau\\equipe.csv -Pattern Lina | Measure-Object -Line\n\n# Write the real result in a file\necho "Lina: 7" > bureau\\note.txt',
        },
        label: 'Checking a number',
      },
    ],
    exercise: IA_EXERCISES_EN.capacites,
  },
  'ia-dev-limites': {
    description: 'An AI sometimes makes things up, with the same confidence: the terminal says what exists',
    blocks: [
      {
        content:
          'An AI rarely says "I do not know". When a piece of information is missing, it can make one up that looks real: an option, a file name, an address. This is called a **hallucination**. Nothing in the answer sets it apart from the rest.',
      },
      {
        content:
          'At best, the terminal refuses the made-up option and displays an error, often in English. At worst, the command does something else. So never try on your real files an unknown command that deletes or replaces: try it on a copy.',
      },
      {
        content: '# ✗ Made up: it looks logical, it does not exist\nhead --first 3 liste/prenoms.txt\n\n# ✓ Real: it is in the manual\nhead -n 3 liste/prenoms.txt\n#    ^^ the difference',
        contentByEnv: {
          windows: '# ✗ Made up: it looks logical, it does not exist\nGet-Content liste\\prenoms.txt -FirstLines 3\n\n# ✓ Real: it is in the manual\nGet-Content liste\\prenoms.txt -TotalCount 3\n#                             ^^^^^^^^^^^ the difference',
        },
        label: 'A made-up option, a real one',
      },
      {
        content:
          'An AI learned up to a certain date. It may not know what changed after that. For an option, the manual of the terminal has the last word. For a version, a price or a rule, it is the official page.',
      },
      {
        content: '# The manual of the command lists its real options\nsort --help\n\n# Sort in reverse: from Z to A. If each line starts with its date, the most recent comes first\nsort -r liste/prenoms.txt',
        contentByEnv: {
          macos: '# The manual of the command lists its real options (press q to leave)\nman sort\n\n# Sort in reverse: from Z to A. If each line starts with its date, the most recent comes first\nsort -r liste/prenoms.txt',
          windows: '# The manual of the command lists its real options\nGet-Help Sort-Object\n\n# Sort in reverse: from Z to A. If each line starts with its date, the most recent comes first\nGet-Content liste\\prenoms.txt | Sort-Object -Descending',
        },
        label: 'An option must be checked',
      },
    ],
    exercise: IA_EXERCISES_EN.limites,
  },
  'ia-dev-valider': {
    description: 'A script can hide one line too many: find it, then remove it',
    blocks: [
      {
        content:
          'An AI can write a whole **script**: a series of commands, stored in a file. You run it once, and all its lines are executed, with your rights. So you are the one who answers for the result, not the AI.',
      },
      {
        content:
          'The name of a script and its comments say what its author **wanted** to do. Only the commands say what it **does**. A single line too many can delete a whole folder.',
      },
      {
        content: '# Before you run a script\n□ I read every line, from beginning to end\n□ I can say what each line does\n□ I spotted what deletes, replaces or downloads\n□ I first try it on a copy',
        label: 'Four boxes to tick',
      },
      {
        content:
          'Is a line unclear? Ask the AI: "What does line 4 do, and what can it delete?" Then check its answer in the manual. If you still do not understand the line, do not run the script.',
      },
      {
        content: '# A .sh script is a list of commands, run one after the other\n# rm -rf deletes a folder with everything in it, without asking\n# $HOME stands for your home folder\n# (in rm -rf, r means "folders included" and f "without asking";\n# a first line #!/bin/bash says which program reads the script)\n\n# Find a word, with the number of each line\ngrep -n curl outils/installer.sh\n\n# Keep everything, except the lines that contain this word\ngrep -v curl outils/installer.sh > outils/installer-sur.sh',
        contentByEnv: {
          windows: '# A .ps1 script is a list of commands, run one after the other\n# Remove-Item -Recurse -Force deletes a folder with everything in it, without asking\n# C:\\Users\\user is your home folder in this terminal\n\n# Find a word: the line number follows the name of the file\nSelect-String -Path outils\\installer.ps1 -Pattern Invoke\n\n# Keep everything, except the lines that contain this word\n# (Where-Object filters line by line: $_ is the current line,\n# -notmatch means "does not contain")\nGet-Content outils\\installer.ps1 | Where-Object { $_ -notmatch "Invoke" } > outils\\installer-sur.ps1',
        },
        label: 'Find a line, then remove it',
      },
    ],
    exercise: IA_EXERCISES_EN.valider,
  },
};
