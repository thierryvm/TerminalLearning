/** Module « Permissions » in English. Guarded by src/test/i18n/lessons.test.ts. */
import type { ModuleBody } from './types';
import { FOLDER_PERMISSIONS_EN } from './permissions-dossiers';
import { MISSION_PERMISSIONS_EN } from './missions-1';

const CHOWN_AFTER_SUDO =
  "# Without sudo, you cannot give a file to someone else\n\n$ sudo chown alice Documents/notes.txt\n$ sudo chown alice:devs Documents/notes.txt\n$ sudo chown :devs Documents/notes.txt   # change the group only\n\n$ ls -l Documents/notes.txt\n-rw-r--r-- 1 alice devs    143 Mar 30 10:00 Documents/notes.txt";

const CHOWN_BEFORE =
  '$ ls -l Documents/notes.txt\n-rw-r--r-- 1 user user    143 Mar 30 10:00 Documents/notes.txt\n#             ↑    ↑\n#          owner    group\n\n$ chown alice Documents/notes.txt\n';

export const PERMISSIONS_EN: ModuleBody = {
  description: 'Control access to files and directories',
  lessons: {
    'comprendre-permissions': {
      description: 'Decode the Unix permission system',
      blocks: [
        {
          content:
            'One machine serves several accounts: you, a colleague, a web server… **Permissions** say, for each file, who can read it, change it or run it. You can see them with `ls -l`.',
          contentByEnv: {
            windows: 'One PC serves several accounts. On Windows, each file carries an access control list (ACL): it says who can read it, change it or run it. You read it with `icacls`.',
          },
        },
        {
          content:
            '$ ls -l\ntotal 12\ndrwxr-xr-x 2 user user   4096 Mar 30 10:00 Documents\ndrwxr-xr-x 2 user user   4096 Mar 30 10:00 Downloads\ndrwxr-xr-x 2 user user   4096 Mar 30 10:00 projets\n\n$ ls -l Documents/notes.txt\n-rw-r--r-- 1 user user    143 Mar 30 10:00 Documents/notes.txt',
          contentByEnv: {
            macos: '$ ls -l\ntotal 0\ndrwx------ 2 user staff     64 Mar 30 10:00 Desktop\ndrwx------ 4 user staff    128 Mar 30 10:00 Documents\ndrwx------ 2 user staff     64 Mar 30 10:00 Downloads\ndrwx------ 2 user staff     64 Mar 30 10:00 Library\ndrwx------ 2 user staff     64 Mar 30 10:00 Movies\ndrwx------ 2 user staff     64 Mar 30 10:00 Music\ndrwx------ 2 user staff     64 Mar 30 10:00 Pictures\ndrwxr-xr-x 2 user staff     64 Mar 30 10:00 Public\ndrwxr-xr-x 5 user staff    160 Mar 30 10:00 projets\n\n$ ls -l Documents/notes.txt\n-rw-r--r-- 1 user staff    143 Mar 30 10:00 Documents/notes.txt',
            windows: 'PS> icacls projets/script.sh\nprojets/script.sh NT AUTHORITY\\SYSTEM:(I)(F)\n                  BUILTIN\\Administrators:(I)(F)\n                  TERMINAL-LAB\\user:(I)(F)\n\nSuccessfully processed 1 files; Failed processing 0 files',
          },
          label: 'Displaying permissions',
        },
        {
          content:
            'The first character says what it is: `-` a file, `d` a folder. Then come three groups of three letters: the owner, the group, the others. On a file:\n• `r` (read): read it.\n• `w` (write): change its content.\n• `x` (execute): run it, if it is a program or a script.\n• `-`: this right is refused.\nOn a folder, these letters have another meaning: `x`, for example, lets you enter it. That is the subject of the lesson “Permissions on a folder”.',
          contentByEnv: {
            windows: 'Each line gives an account or a group, then its rights:\n• `(R)`: read. `(RX)`: read and run.\n• `(M)`: also change and delete.\n• `(F)`: full control, including changing the rights.\n• `(I)`: a right received from the parent folder.\nWho are these accounts? `SYSTEM` is Windows itself, `Administrators` the administrators, `Users` all the accounts of the PC.',
          },
        },
        {
          content:
            '-  rw-  r--  r--\n│   │    │    └── Others: read only\n│   │    └─────── Group: read only  \n│   └──────────── Owner: read + write\n└──────────────── Type: file',
          contentByEnv: {
            windows: 'TERMINAL-LAB\\user:(I)(F)\n│            │     │  └── Right: full control (F)\n│            │     └───── Inherited (I) from the parent folder\n│            └─────────── Account: user\n└──────────────────────── Name of the PC: TERMINAL-LAB',
          },
          label: 'Breakdown',
        },
        {
          content:
            '**Which letters concern you?** The system asks these questions in order, and stops at the first yes:\n1. Are you the owner of the file? Then the first three letters.\n2. If not, are you a member of its group? Then the three in the middle.\n3. If not, you are “the others”: the last three.\nOnly one group of letters counts, never two at once. The `root` account, the administrator, can read and change everything.',
          contentByEnv: {
            windows: '**Which lines concern you?** Your account has its own rights, plus those of every group it belongs to. They add up: with `(R)` in your name and `(M)` for your group, you can modify. No line concerns you? You have no right at all. One exception: a refusal set on the file (`DENY`) comes before the permissions.',
          },
        },
        {
          content:
            '$ ls -l /etc/shadow\n-rw-r----- 1 root shadow    164 Mar 30 10:00 /etc/shadow\n\n$ groups\nuser sudo\n\n$ cat /etc/shadow\ncat: /etc/shadow: Permission denied\n# You are neither root nor a member of the shadow group: for you, it is ---',
          contentByEnv: {
            macos: '$ ls -l Documents/notes.txt\n-rw-r--r-- 1 user staff    143 Mar 30 10:00 Documents/notes.txt\n\n$ whoami\nuser\n# The owner is user, and that is you: for you, it is rw-\n\n$ groups\nstaff admin\n# r-- applies to the other accounts of the staff group, if they can enter Documents',
            windows: 'PS> whoami\nterminal-lab\\user\n\nPS> icacls Documents/notes.txt\nDocuments/notes.txt NT AUTHORITY\\SYSTEM:(I)(F)\n                    BUILTIN\\Administrators:(I)(F)\n                    TERMINAL-LAB\\user:(I)(F)\n\nSuccessfully processed 1 files; Failed processing 0 files\n# One line in your name, with (F): you can do everything\n# No line for another account of the PC: it cannot open this file',
          },
          label: 'Example: who am I for this file?',
        },
        {
          content:
            'You will also see these rights written with three digits, like `644` or `755`: one digit per group of letters. The next lesson shows the calculation.',
          contentByEnv: {
            windows: 'Linux and macOS write rights differently, with three groups of letters: `rwxr-xr-x`. You will meet this notation on servers.',
          },
        },
      ],
      exercise: {
        instruction: 'Who may read and change what is here? Display the permissions of everything in the current directory.',
        instructionByEnv: { windows: 'Who has access to the file `Documents/notes.txt`? Display the list of its rights.' },
        hint: 'The command that lists a directory, with the option for the long format.',
        hintByEnv: { windows: 'The command of the theory, followed by the path of another file.' },
        successMessage: 'You can now see the permissions of each file!',
      },
    },
    chmod: {
      description: 'Change the access rights on your files',
      blocks: [
        {
          content:
            '`chmod` (change mode) changes the rights of a file that belongs to you. There are two ways to write them: with **letters**, to change a single right, or with **digits**, to set them all at once.',
          contentByEnv: {
            windows: 'Two Windows settings are often confused:\n• The **rights of a file**, with `icacls`: who can read it, change it, delete it.\n• The **execution policy**, with `Set-ExecutionPolicy`: does PowerShell agree to run scripts? It is not a right on a file. It is a guard rail against a script run by mistake.',
          },
        },
        {
          content:
            '$ chmod +x outil.sh    # add execute for everyone\n$ chmod u+x outil.sh   # add execute for the owner\n$ chmod o-r Documents/notes.txt # remove read from the others',
          contentByEnv: {
            windows: 'PS> icacls Documents\\notes.txt /grant "user:(R)"\n# Grant read to an account\nPS> icacls Documents\\notes.txt /deny "Guests:(W)"\n# Deny write to the group of guests\nPS> icacls Documents\\notes.txt /reset\n# Go back to the rights received from the parent folder',
          },
          label: 'With letters (Linux/macOS)',
          labelByEnv: {
            windows: 'icacls — change the access rights',
          },
        },
        {
          content:
            'Letters are read from left to right, “who, what to do, which right”:\n• Who: `u` the owner (user), `g` the group, `o` the others, `a` everyone (all).\n• What to do: `+` add, `-` remove, `=` set exactly.\n• Which right: `r`, `w` or `x`.\nWithout the first letter, `+x` usually applies to everyone; `a+x` guarantees it.',
          contentByEnv: {
            windows: 'An `icacls` command is read from left to right: the file, the action, then the account and its right, in quotes.\n• `/grant` grants. The right is **added** to those the account already has: to give less, remove the account first.\n• `/remove` takes the account off the list. A line marked `(I)` does not go away like this: it comes from the parent folder, and that is where you remove it.\n• `/deny` refuses.\n• `/reset` erases your settings and goes back to the rights of the parent folder.\nA refusal comes before a permission: prefer removing a right to refusing it.',
          },
        },
        {
          content:
            '**With digits**, each right has a value: `r` is worth **4**, `w` is worth **2**, `x` is worth **1**, and a missing right is worth **0**. You add them up for each group of letters. Three groups give three digits, always in the same order: you, the group, the others.',
          contentByEnv: {
            windows: 'The execution policy has several values:\n• `Restricted`: no script at all. It is the setting of a new Windows.\n• `RemoteSigned`: your scripts run. A downloaded script must carry the signature of a publisher you trust. It is the right choice for most people.\n• `Bypass`: everything runs, with no question. To be avoided.',
          },
        },
        {
          content:
            'rw-          r--          ---\n4+2+0 = 6    4+0+0 = 4    0+0+0 = 0\n\nrw-r-----  =  640\n\n# The other way round:\n# 5 is 4+1, so r-x\n# There is only one way to get there',
          contentByEnv: {
            windows: 'PS> Get-ExecutionPolicy\nRestricted\n\nPS> Set-ExecutionPolicy -Scope Process RemoteSigned\n# -Scope: for whom?\n# Process: this window, until it is closed\n# CurrentUser: your account, even after a restart\n# LocalMachine: the whole PC, for the administrator only',
          },
          label: 'The calculation, step by step',
          labelByEnv: {
            windows: 'Allow scripts, and for whom',
          },
        },
        {
          content:
            '# 644  rw-r--r--  ordinary file\n# 600  rw-------  secret, for you alone\n# 755  rwxr-xr-x  script for everyone\n# 700  rwx------  script for you alone\n\n$ chmod 600 Documents/notes.txt\n$ ls -l Documents/notes.txt\n-rw------- 1 user user    143 Mar 30 10:00 Documents/notes.txt',
          contentByEnv: {
            macos: '# 644  rw-r--r--  ordinary file\n# 600  rw-------  secret, for you alone\n# 755  rwxr-xr-x  script for everyone\n# 700  rwx------  script for you alone\n\n$ chmod 600 Documents/notes.txt\n$ ls -l Documents/notes.txt\n-rw------- 1 user staff    143 Mar 30 10:00 Documents/notes.txt',
            windows: 'PS> icacls Documents\\notes.txt /grant "Guests:(R)"\nprocessed file: Documents\\notes.txt\nSuccessfully processed 1 files; Failed processing 0 files\n\nPS> icacls Documents\\notes.txt\nDocuments\\notes.txt BUILTIN\\Guests:(R)\n                    NT AUTHORITY\\SYSTEM:(I)(F)\n                    BUILTIN\\Administrators:(I)(F)\n                    TERMINAL-LAB\\user:(I)(F)\n\nSuccessfully processed 1 files; Failed processing 0 files\n# The new line has no (I): this right is set here, it is not inherited',
          },
          label: 'The four modes to know, and a try',
          labelByEnv: {
            windows: 'Grant a right, then check',
          },
        },
        {
          content:
            'Give the right that is missing, to the one who misses it, and nothing more. A file that contains a password is set to `600`: you alone can read it.',
          contentByEnv: {
            windows: 'Give the right that is missing, to the one who misses it, and nothing more. Never give full control `(F)` to `Everyone`. A `.env` file, which contains passwords, must be readable by your account only.',
          },
        },
      ],
      exercise: {
        instruction: 'The script `projets/script.sh` refuses to start: it lacks the right to execute. Give it that right.',
        instructionByEnv: { windows: 'A new PC refuses every PowerShell script. Allow your own, for your account only, without opening the door to downloaded scripts that are not signed.' },
        hint: 'The command of the lesson, a plus sign followed by the letter of the right to execute, then the path of the script.',
        hintByEnv: { windows: 'The theory does it for a single window. Keep the same policy, and change the scope.' },
        successMessage: 'Great! You have mastered execute permissions.',
      },
    },
    chown: {
      description: 'Change the owner and the group of a file',
      blocks: [
        {
          content:
            'Every Unix file belongs to a user and a group. `chown` (Change Owner) lets you change this ownership. Only root (or `sudo`) can change the owner of a file.',
          contentByEnv: {
            windows:
              'On Windows, the ownership of a file is managed by the NTFS file system. `icacls` manages permissions, but `takeown` lets you take ownership of a file.',
          },
        },
        {
          content: `${CHOWN_BEFORE}chown: changing ownership of 'Documents/notes.txt': Operation not permitted\n${CHOWN_AFTER_SUDO}`,
          label: 'chown — change the owner (Linux/macOS)',
          contentByEnv: {
            macos: `${CHOWN_BEFORE.replace('user user', 'user staff')}chown: Documents/notes.txt: Operation not permitted\n${CHOWN_AFTER_SUDO}`,
            windows:
              'PS> Get-Acl Documents\\notes.txt | Select-Object Owner\nOwner\n-----\nDESKTOP-ABC\\user\n\nPS> takeown /f Documents\\notes.txt\n# Take ownership of the file\n\nPS> icacls Documents\\notes.txt /setowner "BUILTIN\\Administrators"',
          },
          labelByEnv: {
            windows: 'Ownership on Windows (takeown / icacls)',
          },
        },
        {
          content: '$ sudo chown -R user:user /home/user/projets\n# -R: recursive, on a whole folder',
          label: 'Recursive chown',
          contentByEnv: {
            macos: '$ sudo chown -R user:staff /Users/user/projets\n# -R: recursive, on a whole folder',
            windows:
              'PS> takeown /f projets /r /d y\n# /r: recursive, /d y: answer yes\nPS> icacls projets /grant "user:(OI)(CI)F" /t\n# (OI)(CI): inherit, F: Full Control, /t: recursive\n# The quotes are required: without them, PowerShell runs what is between the parentheses',
          },
          labelByEnv: {
            windows: 'Taking ownership recursively',
          },
        },
        {
          content:
            '`chgrp` is the equivalent of `chown :group` — it only changes the group. In practice, `chown user:group` is handier because it does both in one command.',
          contentByEnv: {
            windows:
              'A file has a single owner, but several accounts can have rights on it. Changing the owner does not change those rights: `icacls` shows them, one account per line.',
          },
        },
        {
          content:
            'Changing the owner of a system file can break your installation. Use `sudo chown` with care and always check before applying it recursively.',
          contentByEnv: {
            windows:
              'Changing the permissions of Windows system files (System32, etc.) can make the system unstable. Only use `takeown` or `icacls` on your own files.',
          },
        },
      ],
      exercise: {
        instruction: 'The file `Documents/rapport.txt` was created with `sudo`: it belongs to root and you can no longer change it. Find its owner, then take it back.',
        instructionByEnv: { windows: 'List the `Documents` folder, then display the rights and the accounts of the file `Documents/rapport.md`.' },
        hint: 'Each step says the result to reach. The theory shows the command with another example: adapt it.',
        steps: [
          {
            instruction: 'Who owns each file of the `Documents` folder? Display it.',
            instructionByEnv: { windows: 'List the contents of the `Documents` folder.' },
            hint: 'The long format of the command that lists: the owner is in the third column.',
            hintByEnv: { windows: 'The verb Get, a hyphen, ChildItem, then the name of the folder.' },
          },
          {
            instruction: '`rapport.txt` belongs to `root`. Give it back to your account, `user`.',
            instructionByEnv: { windows: 'Now display the list of the rights of the file `Documents/rapport.md`.' },
            hint: 'Only the administrator can do it: put `sudo` in front. Then the command of the lesson, the new owner, and the path of the file.',
            hintByEnv: { windows: 'The command of the theory that reads an ACL, without the part after the pipe.' },
          },
        ],
        successMessage:
          'Perfect! You now know how to read the owner of a file, and you know that changing it is reserved for the administrator.',
        successMessageByEnv: { windows: 'Perfect! You know how to see who has rights on a file. Its owner, a single account, is read with `Get-Acl`.' },
      },
    },
    sudo: {
      description: 'Run commands with administrator rights',
      blocks: [
        {
          content:
            '`sudo` (Super User Do) lets you run a command with root rights (the system administrator). It is how the principle of least privilege works in practice: you normally work as an ordinary user, and only raise your rights when it is necessary. To know which account runs your commands, ask `whoami` (“who am I?”).',
          contentByEnv: {
            windows:
              'On Windows, the equivalent is "Run as administrator". In PowerShell, you use `Start-Process` with `-Verb RunAs`, or you open an administrator terminal directly. To know which account runs your commands, ask `whoami` (“who am I?”).',
          },
        },
        {
          content:
            '$ sudo apt update\n[sudo] password for user: ****\nHit:1 http://archive.ubuntu.com/ubuntu noble InRelease\n...\n\n$ sudo -i          # open a root shell\n$ sudo -l          # list the commands you may run\n$ sudo !!          # run the last command again with sudo',
          label: 'sudo — common examples (Linux)',
          labelByEnv: { macos: 'sudo — common examples', windows: 'Open a program as administrator' },
          contentByEnv: {
            macos:
              '$ sudo launchctl kickstart -k system/com.openssh.sshd\n[sudo] password for user: ****\n\n$ sudo -i          # open a root shell\n$ sudo dscacheutil -flushcache  # flush the DNS cache\n$ sudo -l          # list the commands you may run',
            windows:
              'PS> Start-Process powershell -Verb RunAs\n# Opens a new administrator PowerShell window\n\nPS> Start-Process notepad -ArgumentList "C:\\Windows\\System32\\drivers\\etc\\hosts" -Verb RunAs\n# Open a system file with admin rights',
          },
        },
        {
          content:
            '`sudo` first asks for your password: type it, then press Enter. While you type, the screen stays silent, or shows only stars on the most recent Ubuntu. It is not frozen.',
          contentByEnv: {
            macos:
              '`sudo` first asks for your password: type it, then press Enter. While you type, the screen stays silent. It is not frozen.',
            windows:
              'Windows asks nothing in the terminal: it opens a separate window. From an account without administrator rights, you must type the password of an administrator there.',
          },
        },
        {
          content:
            'Never run `sudo rm -rf /` or any `sudo` command found on the internet without understanding exactly what it does. With root rights, one mistake can destroy your system.',
          contentByEnv: {
            windows:
              'In Windows administrator mode, be careful with commands that modify the registry or system files. Create a restore point before any risky operation.',
          },
        },
        {
          content:
            'The configuration of sudo is in `/etc/sudoers` (edited with `visudo`). It defines who can run what with sudo. On Ubuntu, the members of the `sudo` group have full access.',
          contentByEnv: {
            macos:
              'The configuration of sudo is in `/etc/sudoers` (edited with `visudo`). It defines who can run what with sudo. On a Mac, the administrator accounts have full access: they are the members of the `admin` group.',
            windows:
              'An **administrator** account does not work with all its rights: Windows asks for a confirmation before each sensitive action. This is **User Account Control** (UAC). Always read the name of the program before answering "Yes".',
          },
        },
        {
          content:
            '$ sudo -l\n[sudo] password for user: ****\nMatching Defaults entries for user on terminal-lab:\n    env_reset, mail_badpass,\n    secure_path=/usr/local/sbin\\:/usr/local/bin\\:/usr/sbin\\:/usr/bin\\:/sbin\\:/bin\\:/snap/bin,\n    use_pty\n\nUser user may run the following commands on terminal-lab:\n    (ALL : ALL) ALL',
          label: 'sudo -l — what your account is allowed to do',
          contentByEnv: {
            macos:
              '$ sudo -l\n[sudo] password for user: ****\n# A Mac shows other "Defaults"; the end reads the same way:\nUser user may run the following commands on terminal-lab:\n    (ALL : ALL) ALL',
            windows:
              '# Windows has no sudo -l. To see what your account can do:\n#   whoami /groups   shows whether you are a member of Administrators\n#   whoami /priv     lists the privileges of your session',
          },
          labelByEnv: {
            windows: 'The rights of your account (Windows)',
          },
        },
        {
          content:
            'Read the last line of `sudo -l` from left to right: `(ALL : ALL)` means "as any user and any group", and the final `ALL` means "any command". Your account is therefore a full administrator. On a well-configured server, a service account has only one or two precise commands, for example `(root) /usr/bin/systemctl restart nginx`.',
          contentByEnv: {
            windows:
              'On Windows, an account that belongs to the `Administrators` group can do everything once UAC confirms it. A well-configured service account has only the privileges it needs.',
          },
        },
        {
          content:
            '**The attacker\'s view.** `sudo -l` is one of the first commands a penetration tester runs on an account they have just obtained. A line such as `(root) NOPASSWD: /usr/bin/find` is a vulnerability: `find` can start other commands, so this account can run anything as root, without a password. On the defence side, only allow in `sudo` commands that can neither open a shell, nor start another program, nor write a file the user chooses.',
          contentByEnv: {
            windows:
              '**The attacker\'s view.** On an account they have just obtained, a penetration tester first looks at `whoami /priv`: some privileges, such as `SeImpersonatePrivilege`, are often enough to become `SYSTEM`. On the defence side, a service account gets only the privileges it needs.',
          },
        },
        {
          content:
            'A fundamental security principle: **Least privilege**. Grant only the rights that are strictly necessary. A compromised process with administrator rights can destroy everything, whereas a user process is limited to your files.',
        },
      ],
      exercise: {
        instruction: 'Which account runs your commands? Display it, then do it again with administrator rights. The answer changes: it is the second command that completes the exercise.',
        instructionByEnv: { windows: 'Which account runs your commands in this window? Display its name.' },
        hint: 'The command that answers “who am I?”. The second time, put the one of the lesson in front of it.',
        hintByEnv: { windows: 'Three English words stuck together, without a space: “who am I?”.' },
        successMessage: 'Good! You now understand the principle of privilege elevation.',
      },
    },
    'suid-sgid-sticky': {
      description: 'Spot the programs that run with root rights',
      blocks: [
        {
          content:
            'Besides `rwx`, Unix has three **special bits**. The most important one for security is **SUID** (set user ID): a SUID program runs with the rights of its **owner**, not with those of the person who starts it. That is how `passwd`, which belongs to root, can modify the password file when you change yours.',
          contentByEnv: {
            windows:
              'Windows has no special bits: a program always runs with the account that starts it, or with the account of a service. The equivalent risk exists all the same: a **service** started by `SYSTEM` whose `.exe` file can be modified by users. Whoever replaces that file gets `SYSTEM` to run their own program. You spot it by reading the rights of the file with `icacls`.',
          },
        },
        {
          content:
            '$ ls -l /usr/bin/passwd\n-rwsr-xr-x 1 root root     11 Mar 30 10:00 /usr/bin/passwd\n#  ↑ s instead of x: passwd runs with root rights',
          label: 'A SUID program: an s instead of the x',
          contentByEnv: {
            macos:
              '$ ls -l /usr/bin/passwd\n-rwsr-xr-x 1 root wheel     11 Mar 30 10:00 /usr/bin/passwd\n#  ↑ s instead of x: passwd runs with root rights',
            windows:
              'PS> icacls projets/script.sh\nprojets/script.sh NT AUTHORITY\\SYSTEM:(I)(F)\n                  BUILTIN\\Administrators:(I)(F)\n                  TERMINAL-LAB\\user:(I)(F)\n\nSuccessfully processed 1 files; Failed processing 0 files\n# (F) full control · (M) modify · (RX) read and execute · (I) inherited',
          },
          labelByEnv: {
            windows: 'Reading the rights of a file with icacls',
          },
        },
        {
          content:
            'The three special bits are written with a letter, or with a digit placed **in front of** the other three: `4755` is `755` plus the SUID.\n• **SUID** (`4000`, `u+s`): an `s` instead of the owner\'s `x`. The program runs with the owner\'s rights.\n• **SGID** (`2000`, `g+s`): an `s` instead of the group\'s `x`. A program runs with the group\'s rights (`chage`, group `shadow`); in a folder, new files take the folder\'s group.\n• **Sticky bit** (`1000`, `+t`): a `t` instead of the last `x`. In a shared folder such as `/tmp`, everyone can delete only their own files.\nAn upper case letter (`S`, `T`) marks the special bit without the execute right: it is almost always a mistake.',
          contentByEnv: {
            windows:
              'Reading an `icacls` list:\n• `(F)` full control, `(M)` modify, `(RX)` read and execute, `(R)` read only.\n• `(I)`: a right inherited from the parent folder.\n• A program run by `SYSTEM` must give only `(RX)` to `BUILTIN\\Users`. An `(F)` or an `(M)` for `Users` or `Everyone` lets anyone replace it.',
          },
        },
        {
          content:
            '$ ls -ld /tmp\ndrwxrwxrwt 2 root root   4096 Mar 30 10:00 /tmp\n$ touch outil\n$ chmod 4755 outil\n$ ls -l outil\n-rwsr-xr-x 1 user user      0 Mar 30 10:00 outil\n$ chmod u-s outil\n$ ls -l outil\n-rwxr-xr-x 1 user user      0 Mar 30 10:00 outil',
          label: 'Setting and removing a special bit',
          contentByEnv: {
            macos: '$ ls -ld /tmp\ndrwxrwxrwt 2 root wheel     64 Mar 30 10:00 /tmp\n$ touch outil\n$ chmod 4755 outil\n$ ls -l outil\n-rwsr-xr-x 1 user staff      0 Mar 30 10:00 outil\n$ chmod u-s outil\n$ ls -l outil\n-rwxr-xr-x 1 user staff      0 Mar 30 10:00 outil',
            windows:
              '# Windows has no special bits: nothing to set or remove.\n# To fix a vulnerable service, an administrator removes the extra right,\n# then gives users back read and execute only:\n#   icacls outil.exe /remove:g Users       (removes the granted right)\n#   icacls outil.exe /grant "Users:(RX)"   (read and execute)',
          },
          labelByEnv: {
            windows: 'Fixing the rights of a program (Windows)',
          },
        },
        {
          content:
            '`find` searches by rights with `-perm`: `-perm -4000` keeps the files that have **all** the requested bits (here SUID), `-perm /6000` those that have **at least one** (SUID or SGID), and `-perm 4755` those that have **exactly** this mode. `-user root` keeps only the files owned by root.',
          contentByEnv: {
            windows:
              'PowerShell reads the same rights with `Get-Acl projets/script.sh`. A Windows audit goes through the services (`Get-Service`) and the rights of their files; the rights of those service files are not simulated in this training terminal.',
          },
        },
        {
          content:
            '**The attacker\'s view.** On a server, an unusual SUID root program is a classic way in: if that program can start a command, read or write a file, it does so with root rights. The GTFOBins site lists the programs that can be misused this way. That is why an audit starts with `find / -perm -4000 2>/dev/null`: the list must contain the system programs only (`passwd`, `su`, `sudo`, `mount`…).',
          contentByEnv: {
            windows:
              '**The attacker\'s view.** On Windows, you look for services whose file an ordinary account can modify. Replacing that file means getting `SYSTEM` to run your code the next time the service starts.',
          },
        },
        {
          content:
            '**Fixing it.** Removing the bit (`sudo chmod u-s /opt/mon-outil`) is enough when the program does not need it. Do not touch the one on `passwd` or `sudo`: without it, nobody could change their password or raise their rights any more. And never add `+s` to a script: Linux ignores the SUID bit of scripts.',
          contentByEnv: {
            windows:
              '**Fixing it.** Only an administrator account changes the rights of a system file. The rule: ordinary accounts read and execute `(RX)`, never more.',
          },
        },
      ],
      exercise: {
        instruction: 'Audit this server like a penetration tester: look at a SUID program, list them all, find the one that has no business there, remove that bit from it, then check.',
        instructionByEnv: { windows: 'Show the services of this PC, read the rights of `Documents/notes.txt` with the two Windows tools, find what the `BUILTIN\\Users` group may do, then display your account.' },
        hint: 'Each step says the result to reach. The theory shows the command with another example: adapt it.',
        steps: [
          {
            instruction: 'Start by seeing what one looks like: show the detailed rights of `/usr/bin/sudo`.',
            instructionByEnv: { windows: 'On Windows, the risk comes from services, the programs started on their own. Show the list of services of this PC.' },
            hint: 'The long listing, on this file alone. Look for the `s` in the owner\'s rights.',
            hintByEnv: { windows: 'A verb (Get), a hyphen, then the English word for a service.' },
          },
          {
            instruction: 'List all the SUID programs stored under `/usr`.',
            instructionByEnv: { windows: 'Read the rights of the file `Documents/notes.txt` with the classic Windows tool, the one that also works outside PowerShell.' },
            hint: 'The command that searches for files, the place to search, then the criterion on rights. SUID is worth `4000`, and a hyphen in front of that number means “all these bits”.',
            hintByEnv: { windows: 'Its name ends in “acls”. Just give it the path of the file.' },
          },
          {
            instruction: '`passwd`, `su`, `sudo`, `mount` and `umount` are system programs. `/usr/local/bin/sauvegarde`, a home-made tool, has no reason to run as root: remove its SUID bit.',
            instructionByEnv: { windows: 'Read the rights of the same file again, this time with the PowerShell command.' },
            hint: 'The command that changes rights, run as administrator. The mode is written: u for the owner, a minus sign to remove, s for the bit.',
            hintByEnv: { windows: 'A verb (Get) and the three initials of Access Control List, then the path of the file.' },
          },
          {
            instruction: 'Check your fix: `sauvegarde` must no longer appear in the list of SUID programs.',
            instructionByEnv: { windows: 'The rights of `BUILTIN\\Users` also apply to your account: display its name.' },
            hint: 'The same search as the one that found the intruder.',
            hintByEnv: { windows: 'The command from the lesson on raising privileges, the one that answers “who am I?”.' },
          },
        ],
        successMessage: 'Well done! You found the hole like an attacker, then closed it like an administrator.',
        successMessageByEnv: { windows: 'Well done! You read who has rights on the file, then which account you are acting as: the first two questions of a rights audit.' },
      },
    },
    'security-permissions': {
      description: 'Apply the principle of least privilege to your files',
      blocks: [
        {
          content:
            'Permissions are the first line of defence of your system. A bad configuration can expose sensitive data or allow malicious code to run.',
        },
        {
          content:
            '# Recommended permissions:\n# 600 (rw-------)  Private files (.ssh/id_ed25519, .env, configs)\n# 644 (rw-r--r--)  Files that others read (web pages)\n# 700 (rwx------)  Private directories (.ssh/)\n# 755 (rwxr-xr-x)  Public executable scripts, ordinary directories\n# 777 (rwxrwxrwx)  DANGER — everyone can do everything',
          label: 'Permissions reference',
          contentByEnv: {
            windows:
              '# Recommended Windows rights:\n# FullControl (F)  — Administrator only, for system files\n# Modify (M)       — Your account, for your working files\n# ReadAndExecute   — Ordinary users, on scripts/executables\n# Read (R)         — Read only, on shared configs\n# Avoid "Everyone: Full Control" on any sensitive file',
          },
          labelByEnv: {
            windows: 'Windows rights reference',
          },
        },
        {
          content:
            '**Why never `777`?** The last 7 gives everything to “the others”: every account of the machine, including the one of the web server. If an attacker takes over this server through a flaw of the site, they can rewrite your files. And if one of them is a script that you run, their code then runs with **your** rights. `777` makes the error disappear, and the protection with it. Look for who is missing which right instead.',
          contentByEnv: {
            windows:
              '**Why never `(F)` for `Everyone`?** This group holds every account: each of them could read, change or delete your files, and even take away your own access. So could a malicious program started by another account. The error goes away, and the protection with it. Look instead for who misses which right.',
          },
        },
        {
          content:
            '**Where do the rights of a new file come from?** The system starts from `666` for a file and `777` for a folder, then removes what the mask, `umask`, says. With the mask `022`, writing (2) is removed from the group and from the others: `644` and `755` remain. Some systems choose `002`, which leaves writing to the group.',
          contentByEnv: {
            windows: '**Where do the rights of a new file come from?** From its folder, by inheritance. So keep a private file in a private folder: it will be private from its creation.',
          },
        },
        {
          content:
            '$ umask\n0022\n$ touch public.txt\n$ umask 077     # until the terminal is closed\n$ touch prive.txt\n$ ls -l public.txt prive.txt\n-rw------- 1 user user      0 Mar 30 10:00 prive.txt\n-rw-r--r-- 1 user user      0 Mar 30 10:00 public.txt',
          contentByEnv: {
            macos: '$ umask\n022\n$ touch public.txt\n$ umask 077     # until the terminal is closed\n$ touch prive.txt\n$ ls -l public.txt prive.txt\n-rw------- 1 user staff      0 Mar 30 10:00 prive.txt\n-rw-r--r-- 1 user staff      0 Mar 30 10:00 public.txt',
            windows: 'PS> icacls Documents /grant "Guests:(OI)(CI)(R)"\nprocessed file: Documents\nSuccessfully processed 1 files; Failed processing 0 files\n\nPS> Set-Content Documents\\essai.txt "bonjour"\nPS> icacls Documents\\essai.txt\nDocuments\\essai.txt BUILTIN\\Guests:(I)(R)\n                    NT AUTHORITY\\SYSTEM:(I)(F)\n                    BUILTIN\\Administrators:(I)(F)\n                    TERMINAL-LAB\\user:(I)(F)\n\nSuccessfully processed 1 files; Failed processing 0 files\n# Just created, it already received the right given to its folder',
          },
          label: 'umask: the starting rights',
          labelByEnv: {
            windows: 'A new file receives the rights of its folder',
          },
        },
        {
          content:
            'Useful commands for an audit:\n• `find / -perm -4000 2>/dev/null` — find the SUID files seen in the previous lesson (`2>/dev/null` hides the refusal messages)\n• `ls -la /etc` — check a whole folder, hidden files included\n• `umask` — check the starting rights of new files',
          contentByEnv: {
            windows:
              'Windows security audit:\n• `icacls C:\\Users\\user\\.ssh` — check the SSH rights\n• `Get-Acl C:\\path | Format-List` — detailed audit of the permissions\n• `auditpol /get /category:*` — see the active audit policy',
          },
        },
        {
          content:
            'The `.ssh` folder keeps the keys that open a remote server to you. The **private key**, here `id_ed25519`, replaces a password: whoever reads it can sign in as you. It must be set to `600`, the `.ssh` directory to `700`. If other accounts can read the key, it is your own `ssh` client that refuses to use it (`UNPROTECTED PRIVATE KEY FILE`).',
          contentByEnv: {
            windows:
              'The `.ssh` folder keeps the keys that open a remote server to you. The **private key**, here `id_ed25519`, replaces a password: whoever reads it can sign in as you. Only your account, `SYSTEM` and `Administrators` must be listed. Otherwise your own `ssh` client refuses to use it (`UNPROTECTED PRIVATE KEY FILE`).',
          },
        },
      ],
      exercise: {
        instruction: 'Your `~/.ssh` folder (simulated) contains a badly protected private key. Inspect it, find the file that is too open, then keep it for yourself alone.',
        instructionByEnv: { windows: 'Your `$HOME/.ssh` folder (simulated) contains a badly protected private key. Find who can read it, then shut the door on them.' },
        hint: 'Each step says the result to reach. The theory shows the command with another example: adapt it.',
        steps: [
          {
            instruction: 'Display the contents of your `~/.ssh` folder, with the rights of each file.',
            instructionByEnv: { windows: 'Who can access the private key `$HOME/.ssh/id_ed25519`? Display the list of its rights.' },
            hint: 'The command that lists, the option for the long format, then the path of the folder.',
            hintByEnv: { windows: 'The Windows tool that reads and changes rights, then the full path of the key.' },
          },
          {
            instruction: 'The private key `id_ed25519` can be read by everyone (`-rw-r--r--`). Keep it for yourself alone: the group and the others must have no right left.',
            instructionByEnv: { windows: 'One group is too many: `Users`, that is every account on the PC. Take it off the list of the key.' },
            hint: 'The command that changes rights, a number of three digits (read 4 + write 2 for you, 0 for the group, 0 for the others), then the path of the key.',
            hintByEnv: { windows: 'The same tool: the path of the key, the action that removes an account, then the name of the group in quotes.' },
          },
        ],
        successMessage:
          'Excellent! A private key must be accessible to you alone: you now know how to check it.',
        successMessageByEnv: {
          windows:
            'Excellent! Every account on this PC could read your private key. Only Windows, the administrators and you are left: `ssh` will accept it.',
        },
      },
    },
    ...FOLDER_PERMISSIONS_EN,
    ...MISSION_PERMISSIONS_EN,
  },
};
