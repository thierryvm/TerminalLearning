import type { CategoryEn } from './types';

export const navigation: CategoryEn = {
  label: 'Navigation',
  ideas: [
    'Move around a simple directory tree',
    'Go back to the parent folder',
    'List hidden files',
    'Go to the home folder',
  ],
  commands: {
    pwd: {
      summary: 'Show the current folder',
      errors: [],
      examples: [
        'Shows the full path of the folder you are in. In PowerShell, pwd is a shortcut for Get-Location.',
        'The full PowerShell form: same result as pwd.',
      ],
    },
    ls: {
      syntax: 'ls [options] [path]',
      summary: 'List the contents of a folder',
      errors: [
        'Mixing up ls and dir depending on the environment',
        'Typing ls -la in PowerShell: that parameter does not exist, Get-ChildItem -Force shows the hidden items',
      ],
      examples: [
        'Lists the visible files and folders of the current folder.',
        '-l shows the details (permissions, owner, size, date) and -a adds the hidden files, those whose name starts with a dot.',
        'Lists the contents of another folder without moving into it.',
        'The star is a wildcard: before ls even starts, the shell replaces it with the files that match. If nothing matches, the word stays as it is and ls answers that it cannot find "*.md".',
        'Lists the contents of the current folder in a table: type (Mode), modification date, size in bytes and name. ls and dir are shortcuts for this command.',
        'Only the names, one per line, without the table.',
        'Adds the hidden items, such as the .git folder. On Windows, a name that starts with a dot hides nothing: it is an attribute that hides a file. ls -la, however, does not work in PowerShell.',
        'Lists the contents of another folder without moving into it.',
      ],
    },
    cd: {
      syntax: 'cd path',
      summary: 'Change folder',
      errors: ['Wrong relative or absolute path'],
      examples: [
        'Goes into the Documents folder, located in the current folder (relative path).',
        'Goes up one level, to the parent folder.',
        'Goes back to your home folder, wherever you are.',
        'A path that starts with / is absolute: it starts from the root of the system, whatever the current folder.',
        'Goes back to the folder you were in just before.',
        'A path that starts with the drive letter is absolute. PowerShell also accepts / as a separator.',
      ],
    },
    clear_cls: {
      summary: 'Clear the terminal',
      errors: [],
      examples: [
        'Clears the screen. The previous commands can still be reached with the up arrow.',
        'Clears the PowerShell screen (shortcut for Clear-Host; clear works too).',
      ],
    },
    tree: {
      syntax: 'tree [-L level] [-a] [-d] [path]',
      summary: 'Show the directory tree',
      errors: ['tree is not preinstalled on some Linux distributions (apt install tree) nor on macOS (brew install tree)'],
      examples: [
        'Draws the tree of the current folder. It often has to be installed first: sudo apt install tree or brew install tree.',
        'Limits the drawing to two levels of depth, for big folders.',
        '-a also shows the hidden files, the ones whose name starts with a dot.',
        '-d draws the folders only.',
        '-I ignores a folder, here node_modules, which otherwise buries all the rest.',
        'Draws the folder tree only.',
        '/F adds the files to the tree.',
      ],
    },
  },
};

export const fichiers: CategoryEn = {
  label: 'Files & Folders',
  ideas: [
    'Create a project structure',
    'Move a file into the right folder',
    'Rename several files',
    'Delete a file with confirmation',
  ],
  commands: {
    mkdir: {
      syntax: 'mkdir folder',
      summary: 'Create a folder',
      errors: [],
      examples: [
        'Creates the archives folder in the current folder.',
        '-p also creates the missing intermediate folders (web, then css), with no error if they already exist.',
        'PowerShell creates the missing intermediate folders by itself.',
      ],
    },
    touch: {
      syntax: 'touch file.txt',
      summary: 'Create an empty file',
      errors: [],
      examples: [
        'Creates an empty file. If it already exists, touch only updates its modification date.',
        'Creates an empty file. PowerShell has no touch, and New-Item refuses to overwrite a file that already exists.',
      ],
    },
    cp: {
      summary: 'Copy a file or folder',
      errors: ['Forgetting -r for a folder on Unix'],
      examples: [
        'Copies a file under a new name.',
        'When the destination is an existing folder, the file is copied into it under its original name.',
        '-r (recursive) copies a folder with all its contents. Without -r, cp refuses to copy a folder.',
        'Copies a file under a new name. cp and copy are shortcuts for Copy-Item.',
        '-Recurse copies the folder with its contents. Without it, PowerShell only creates an empty folder.',
      ],
    },
    mv: {
      summary: 'Move or rename',
      errors: [],
      examples: [
        'Renames a file: mv is used both to move and to rename.',
        'Moves the file into the projets folder, keeping its name.',
        'Renames a file. mv and move are shortcuts for Move-Item.',
        'Moves the file into the projets folder, keeping its name.',
      ],
    },
    rm: {
      syntax: 'rm file.txt',
      summary: 'Delete a file',
      errors: [
        'Mixing up deleting a file and deleting a folder',
        'Using rm -rf without understanding it',
        'Typing rm -rf in PowerShell: there, rm is Remove-Item, which does not know -rf. Write Remove-Item folder -Recurse',
      ],
      examples: [
        'Deletes the file for good: the terminal has no rubbish bin.',
        '-r deletes a folder and everything it contains. Read the command again before pressing Enter.',
        'Deletes the file for good, without going through the Recycle Bin.',
        '-Recurse deletes a folder and everything it contains.',
      ],
    },
    rmdir: {
      syntax: 'rmdir folder',
      summary: 'Delete an empty folder',
      errors: [
        'Being surprised by "Directory not empty": rmdir only deletes empty folders. Empty the folder first, or use rm -r after reading the command again.',
      ],
      examples: [
        'Deletes an empty folder. With a folder that contains something, rmdir refuses: it is a safeguard, where rm -r would delete everything.',
        'In PowerShell, rmdir is an alias for Remove-Item: an empty folder is deleted; for a folder with contents, PowerShell asks for confirmation.',
      ],
    },
    nano: {
      syntax: 'nano [+line] file',
      summary: 'Change a file without leaving the terminal',
      errors: [
        'Looking for the ^ key: in the bottom bar, ^X means Ctrl and X.',
        'Forgetting sudo in front of a system file: nano opens it, but refuses to save.',
        'macOS: there, nano starts pico, a very similar editor. brew install nano gives the real one.',
      ],
      examples: [
        'Opens the file, or creates it. Ctrl+O saves, Ctrl+X leaves.',
        'Opens the file at line 12, the one an error message often gives.',
        'The terminal editor of Windows 11. Ctrl+S saves, Ctrl+Q leaves.',
      ],
    },
    vim: {
      syntax: 'vim [+line] file',
      summary: 'The editor found on almost every server',
      errors: [
        'Typing text right after opening: vim waits for commands. Press i first to write.',
        'Not knowing how to leave: Esc, then :wq to save and leave, or :q! to give everything up.',
        'E45 readonly: the file belongs to the system. Leave with :q!, then open it again with sudo.',
      ],
      examples: [
        'Opens the file. i to write, Esc to go back to the commands, :wq to save and leave.',
        'Opens the file at line 12.',
        'Windows has no vim: winget installs it. Git for Windows also brings one, for commit messages.',
      ],
    },
  },
};

export const lecture: CategoryEn = {
  label: 'Reading files',
  ideas: [
    'Read a long file without printing it all',
    'Show the beginning of a log',
    'Follow a log live',
  ],
  commands: {
    cat: {
      syntax: 'cat file.txt',
      summary: 'Show the contents of a file',
      errors: [],
      examples: [
        'Shows the whole contents of the file at once. Ideal for short files.',
        '-n numbers the lines.',
        'Shows the contents of the file. cat and type are shortcuts for Get-Content.',
      ],
    },
    less_more: {
      syntax: 'less file.txt',
      summary: 'Read a file page by page',
      errors: [
        'Thinking the terminal is stuck when the screen ends with (END) or a colon: less is waiting for a key. q to quit.',
        'Opening a file that is not text (a photo, a program): less asks whether to go on (may be a binary file). n to refuse, then open the file with the right program.',
      ],
      examples: [
        'Shows the file page by page: arrows or Space to move forward, / to search for a word, q to quit.',
        'Shows the file page by page: Space to move forward, q to quit.',
      ],
    },
    head_tail: {
      syntax: 'head -n 10 file.txt | tail -n 10 file.txt',
      summary: 'See the beginning or the end of a file',
      errors: [],
      examples: [
        'Shows the first 3 lines. Without -n, head shows 10.',
        'Shows the last 2 lines. With -f, tail keeps showing the lines added to the file, handy for following a log (Ctrl+C to stop).',
        'Shows the first 3 lines.',
        'Shows the last 2 lines. Add -Wait to follow the file live.',
      ],
    },
    base64: {
      syntax: 'base64 [-d] [file]',
      summary: 'Encode or decode text in base64',
      errors: [
        'Believing base64 hides a secret: it is an encoding, not encryption. Anyone decodes it with -d.',
        'macOS: Apple’s version reads a file with -i (base64 -d -i file.txt). This terminal shows the GNU version from Linux, where -i means something else.',
        'Windows: PowerShell has no base64, you go through [Convert]::FromBase64String.',
      ],
      examples: [
        'Encodes the text received through the pipe. The result is just as easy to decode: it is not a protection.',
        '-d decodes: you get the original text back. A password "hidden" in base64 can be read in one command.',
      ],
    },
    sha256sum: {
      syntax: 'sha256sum [-c] file...',
      summary: 'Compute the SHA-256 fingerprint of a file',
      errors: [
        'Mixing up fingerprint and encryption: a fingerprint cannot be "decrypted", it checks that a file has not changed.',
        'macOS: shasum -a 256 file.txt; Windows: Get-FileHash file.txt. All three forms are simulated here.',
      ],
      examples: [
        'Shows the fingerprint of the file, then its name. Changing a single character gives a completely different fingerprint.',
        'Computes the fingerprint of what the pipe receives; the dash at the end stands for standard input.',
      ],
    },
    strings: {
      syntax: 'strings [-n length] file',
      summary: 'Show the readable text hidden in a binary file',
      errors: [
        'Running cat on a program: the screen fills with unreadable signs. strings shows only the runs of at least 4 readable characters.',
        'Forgetting accents: strings cuts the text at every accented letter.',
      ],
      examples: [
        'Shows the runs of at least 4 readable characters. In a program, you find addresses, messages, sometimes a forgotten password.',
        '-n 12 keeps only the runs of at least 12 characters: less noise.',
      ],
    },
    xxd: {
      syntax: 'xxd [-l bytes] [-p] [-r] file',
      summary: 'Show the bytes of a file in hexadecimal',
      errors: [
        'Trusting the extension: the first bytes tell the real type of a file (89 50 4E 47 for a PNG image, 4D 5A for a Windows program).',
      ],
      examples: [
        'The first 32 bytes: their position, their value in hexadecimal, then the text. A dot replaces what cannot be shown.',
        '-r -p goes the other way: from hexadecimal digits to text.',
        'The PowerShell equivalent: the position, the bytes, then the text.',
      ],
    },
  },
};

export const search: CategoryEn = {
  label: 'Search & Inspection',
  ideas: [
    'Find a .txt file',
    'Search for a word in several files',
    'Count the lines of a file',
  ],
  commands: {
    grep: {
      syntax: 'grep pattern file.txt',
      summary: 'Search for a pattern in a file',
      errors: ['Pattern not quoted', 'Wrong path'],
      examples: [
        'Shows the lines that contain the word. grep is case-sensitive: apprendre would find nothing.',
        '-i ignores case: the line "Fin du fichier" is found.',
        '-r searches in all the files of the folder and -n adds the number of each line found.',
        'The PowerShell equivalent of grep. Careful: Select-String ignores case by default (-CaseSensitive to respect it).',
      ],
    },
    find: {
      syntax: 'find [folder...] [tests] [actions]',
      summary: 'Find files or commands',
      errors: [
        'Forgetting the quotes around the pattern: without them, the shell replaces *.txt with the files of the current folder before find sees it. Write find . -name "*.txt".',
        'On macOS, find requires a starting folder: find . -name "*.txt", and not find -name "*.txt".',
        'Typing find in PowerShell: it is find.exe, the text search tool of Windows. To search for files: Get-ChildItem -Recurse -Filter *.txt.',
        'Relying on the order of the results: find gives them in the order they are stored on disk, which changes from one machine to another. Add | sort for a stable order.',
      ],
      examples: [
        'Searches, from the current folder (.) and in all its subfolders, for the files whose name ends with .txt. The quotes stop the shell from replacing * too early.',
        'Lists the folders only.',
        '-maxdepth 1 stays in the current folder, without going down into the subfolders: here, the files (hidden ones included) of the home folder.',
        'The empty files and folders: here, the Downloads folder.',
        '-exec runs a command on what find finds: {} is replaced by the paths, and + gives them all at once. With \\; instead of +, the command runs once per file.',
        'The PowerShell equivalent: searches for the .txt files in the current folder and all its subfolders.',
      ],
    },
    xargs: {
      syntax: 'command | xargs [options] command [arguments]',
      summary: 'Run a command with the lines received from a pipe',
      errors: [
        'Passing file names that contain spaces: xargs splits on spaces. Use find … -exec command {} + instead.',
      ],
      examples: [
        'xargs turns the lines received through the pipe into arguments: wc -l receives the two paths, as if they had been typed.',
        'The files found by find that contain the word: grep -l only shows their name.',
        '-n 1 runs the command once per argument: three echo calls, three lines.',
        'PowerShell does not need xargs: the pipe passes objects on, and ForEach-Object runs a command for each one ($_).',
      ],
    },
    diff: {
      syntax: 'diff [options] file1 file2',
      summary: 'Compare two files line by line',
      errors: [
        'Reading 2d1 as an error: it is an instruction. 2d1 means "delete line 2 of the first file to obtain the second"; < shows a line of the first file, > a line of the second.',
        'Believing that diff failed because the exit code is 1: 0 = identical, 1 = different, 2 = real problem (file not found, unknown option).',
        'Writing Compare-Object a.txt b.txt in PowerShell: it then compares the two names, not the contents. Write Compare-Object (Get-Content a.txt) (Get-Content b.txt).',
      ],
      examples: [
        'We copy the file, add a line to the copy, then compare. 6a7 reads "after line 6 of the first, add line 7 of the second"; > shows the extra line.',
        '-q only says whether the files differ, without the details. Handy in a script, with the exit code: 0 identical, 1 different.',
        'PowerShell compares two lists of lines: => marks a line present only in the second (DifferenceObject), <= a line only in the first. Without Get-Content, Compare-Object would compare the names of the files.',
        'Where-Object keeps the lines that meet the condition: $_ is the current line, -match tests a regular expression (like grep).',
      ],
    },
    wc: {
      syntax: 'wc file.txt',
      summary: 'Count lines, words and characters',
      errors: [],
      examples: [
        'Counts the lines, the words and the bytes of the file, in that order.',
        '-l only counts the lines.',
        'With a pipe, wc counts what another command produces: here, the number of items in the folder.',
        'Number of lines of the file: Get-Content returns a list of lines, .Count counts them.',
      ],
    },
    sort: {
      syntax: 'sort [options] [file...]',
      summary: 'Sort lines',
      errors: [
        'Sorting numbers without -n: sort compares the characters one by one, so 10 comes before 9.',
        'Writing sort file.txt in PowerShell: there, sort is Sort-Object, which expects lines through a pipe. Write Get-Content file.txt | Sort-Object.',
      ],
      examples: [
        'Shows the lines in alphabetical order, without changing the file. On a system in French or in English, upper and lower case are sorted together, and punctuation only counts to break a tie.',
        '-r reverses the order: from Z to A.',
        '-t= splits each line on the = sign, -k2 sorts on the second piece: here, the values of the variables. The comments, with no =, have an empty key and come first.',
        'The processes that use the most CPU: -k3 sorts on the 3rd column (%CPU), -n compares numbers, -r puts the biggest at the top. The header line is not a number: it counts as 0 and slips in among the processes.',
        'The PowerShell equivalent: Get-Content reads the lines, Sort-Object sorts them. It ignores case: two lines that differ only by a capital stay in their original order.',
        '-Descending reverses the order, like sort -r.',
        'On a table, Sort-Object sorts by a column: here, the three processes that have used the most processor time.',
      ],
    },
    uniq: {
      syntax: 'uniq [options] [file]',
      summary: 'Merge or count repeated lines',
      errors: [
        'Using uniq on an unsorted file: uniq only merges neighbouring lines. Sort first: sort file.txt | uniq.',
      ],
      examples: [
        'The lines present in both files: sort makes them neighbours, uniq -d only keeps those that are repeated.',
        '-c writes in front of each line how many times it appears.',
        'The classic way to find what comes up most often: count with uniq -c, then sort these numbers from the biggest to the smallest.',
        'The PowerShell equivalent of sort | uniq. Get-Unique, like uniq, only removes neighbouring duplicates.',
        'The equivalent of uniq -c: a table with the number of times each line appears. Without -NoElement, a Group column lists the lines of each group.',
      ],
    },
    cut: {
      syntax: 'cut -d separator -f fields [file...]',
      summary: 'Keep certain columns of each line',
      errors: [
        'Forgetting -d: without it, cut splits on the tab, not on spaces or commas.',
        'Counting letters with -c: GNU cut counts bytes, and an accented letter takes two.',
      ],
      examples: [
        '-d= splits each line on the = sign, -f1 keeps the first piece: the names of the variables. A line with no = (a comment) is shown as it is.',
        'The names of the variables, sorted.',
        'The first three bytes of each line. An accented letter takes two: "Tâches" gives "Tâ".',
        'The PowerShell equivalent: for each line ($_), Split splits on the = and [0] keeps the first piece.',
      ],
    },
    tr: {
      syntax: 'command | tr \'old\' \'new\'',
      summary: 'Replace or delete characters',
      errors: [
        'Giving tr a file (tr \';\' \',\' notes.txt): it only reads what you hand it. Write cat notes.txt | tr \';\' \',\'.',
        'Trying to change a word: tr \'oui\' \'non\' changes every o, every u and every i, wherever they are. For a word, take sed.',
      ],
      examples: [
        'Turns each letter into a capital. Accented letters do not change.',
        'Replaces each space with an underscore.',
        '-d deletes the characters given, here the double quotes.',
        'The PowerShell equivalent: -replace replaces everywhere.',
        'Everything in capitals, accented letters included. .ToLower() does the opposite.',
      ],
    },
    sed: {
      syntax: 'sed \'s/old/new/g\' file',
      summary: 'Replace or delete text in each line',
      errors: [
        'Forgetting the final g: only the first one of each line is replaced.',
        'Writing the result to the file being read (sed … f > f): the shell empties it before it is read. Use -i.bak.',
        'Typing sed -i without a suffix on macOS: it expects an ending for the copy\'s name, even an empty one (-i \'\').',
      ],
      examples: [
        'Shows the file with one word replaced. The file does not change.',
        'Lines 2 and 3 only: -n turns off the normal output, p prints the lines asked for.',
        'Leaves out of the display the lines that start with #: the comments.',
        'Changes the file and keeps the old one as notes.txt.bak. Written the same way on Linux and macOS.',
        'The PowerShell equivalent: -replace replaces everywhere, ignoring capital letters.',
      ],
    },
    awk: {
      syntax: 'awk -F separator \'condition { action }\' file',
      summary: 'Choose columns, filter lines and calculate',
      errors: [
        'Forgetting the heading line: NR > 1 skips it, otherwise it counts as a line of data.',
        'Putting the program between double quotes: the shell replaces $1 before awk reads it.',
        'Reading a CSV whose values are in quotes: awk cuts inside them too.',
      ],
      examples: [
        'The first word of each line: without -F, awk cuts at the spaces.',
        'Everything but the first line: NR is the number of the line.',
        'The names of the settings that start with DB: -F= cuts at the = sign.',
        'Adds up the fifth column of ls -l: the size, in bytes.',
        'The PowerShell equivalent: read the table, then add up a column by its name.',
      ],
    },
    import_csv: {
      syntax: 'Import-Csv file.csv [-Delimiter separator]',
      summary: 'Read a CSV file as a table, then write one',
      errors: [
        'Forgetting -Delimiter for a file with semicolons: everything ends up in one column.',
        'Comparing an amount without [int] or [double]: in a CSV, everything is text.',
        'Saving with >: the file holds the drawing on the screen, not a CSV.',
      ],
      examples: [
        'Creates a small file, then reads it: the first line names the columns.',
        'Keeps the lines whose price is above 1. [int] turns the text into a number.',
        'Keeps one column and saves it in a new CSV. The quotes are normal.',
        'The equivalent on Linux and macOS: awk chooses a column by its number.',
      ],
    },
    python: {
      syntax: 'python3 file.py [arguments]',
      summary: 'Run a Python program',
      errors: [
        'Reading the error message from the start: the last line says what is wrong.',
        'Adding up a cell of a CSV without int(): in a CSV, everything is text.',
        'Moving a line without meaning to: the spaces at the start say what is inside the loop.',
      ],
      examples: [
        'Runs the small program written between the quotes, without creating a file.',
        'Creates a one-line program, then runs it.',
        'Tells whether Python is installed, and which version.',
        'On Windows, the command is called python, without the 3.',
        'Creates a one-line program, then runs it.',
      ],
    },
  },
};
