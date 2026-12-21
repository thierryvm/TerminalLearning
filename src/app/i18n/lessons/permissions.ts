/** Module « Permissions » in English. Guarded by src/test/i18n/lessons.test.ts. */
import type { ModuleBody } from './types';

const CHOWN_AFTER_SUDO =
  "# Without sudo, you cannot give a file to someone else\n\n$ sudo chown alice documents/notes.txt\n$ sudo chown alice:devs documents/notes.txt\n$ sudo chown :devs documents/notes.txt   # change the group only\n\n$ ls -l documents/notes.txt\n-rw-r--r-- 1 alice devs    143 Mar 30 10:00 documents/notes.txt";

const CHOWN_BEFORE =
  '$ ls -l documents/notes.txt\n-rw-r--r-- 1 user user    143 Mar 30 10:00 documents/notes.txt\n#             ↑    ↑\n#          owner    group\n\n$ chown alice documents/notes.txt\n';

export const PERMISSIONS_EN: ModuleBody = {
  description: 'Control access to files and directories',
  lessons: {
    'comprendre-permissions': {
      description: 'Decode the Unix permission system',
      blocks: [
        {
          content:
            'Every Unix file and directory has permissions that define who can read it, write to it or execute it. You can see them with `ls -l`.',
        },
        {
          content:
            '$ ls -l\ntotal 3\ndrwxr-xr-x 2 user user   4096 Mar 30 10:00 documents\ndrwxr-xr-x 2 user user   4096 Mar 30 10:00 downloads\ndrwxr-xr-x 2 user user   4096 Mar 30 10:00 projets\n\n$ ls -l documents/notes.txt\n-rw-r--r-- 1 user user    143 Mar 30 10:00 documents/notes.txt',
          label: 'Displaying permissions',
        },
        {
          content:
            'The first character: `-` = file, `d` = directory. Then: 3 groups of 3 characters for the owner, the group, and the others. r=read, w=write, x=execute.',
        },
        {
          content:
            '-  rw-  r--  r--\n│   │    │    └── Others: read only\n│   │    └─────── Group: read only  \n│   └──────────── Owner: read + write\n└──────────────── Type: file',
          label: 'Breakdown',
        },
        {
          content:
            'Permissions are also written in octal: r=4, w=2, x=1. So `rwxr-xr-x` = 755 and `rw-r--r--` = 644.',
        },
      ],
      exercise: {
        instruction: 'Use `ls -l` to see the permissions of all the files.',
        instructionByEnv: {
          windows: 'Use `Get-Acl documents/notes.txt` to see the permissions of the file.',
        },
        hint: 'Type "ls -l" to see the permissions',
        hintByEnv: {
          windows: 'Type "Get-Acl documents/notes.txt" to display the access rights',
        },
        successMessage: 'You can now see the permissions of each file!',
      },
    },
    chmod: {
      description: 'Change the access rights on your files',
      blocks: [
        {
          content:
            '`chmod` (Change Mode) changes the permissions of a file. You can use octal or symbolic notation.',
          contentByEnv: {
            windows:
              'On Windows, permissions are managed with `icacls` (a command line interface) or `Set-ExecutionPolicy` for PowerShell scripts. The concept of rwx bits does not exist, but access control (ACL) is similar.',
          },
        },
        {
          content: '$ chmod 755 projets/script.sh\n$ ls -l projets/script.sh\n-rwxr-xr-x 1 user user     68 Mar 30 10:00 projets/script.sh',
          label: 'Octal notation (Linux/macOS)',
          contentByEnv: {
            windows:
              'PS> icacls documents\\notes.txt\nnotes.txt BUILTIN\\Administrators:(I)(F)\n          NT AUTHORITY\\SYSTEM:(I)(F)\n          user:(I)(M)\n\nPS> Set-ExecutionPolicy -Scope CurrentUser RemoteSigned\n# Allows local scripts that are not signed',
          },
          labelByEnv: {
            windows: 'Display and change permissions (Windows)',
          },
        },
        {
          content:
            '$ chmod +x script.sh   # add execute for everyone\n$ chmod u+x script.sh  # add execute for the owner\n$ chmod o-r fichier.txt # remove read from the others\n$ chmod 644 fichier.txt # rw-r--r--',
          label: 'Symbolic notation (Linux/macOS)',
          contentByEnv: {
            windows:
              'PS> icacls documents\\notes.txt /grant "user:(R)"\n# Grant read to a user\nPS> icacls documents\\notes.txt /deny "bob:(W)"\n# Deny write to the account bob\nPS> icacls documents\\notes.txt /reset\n# Reset to the inherited permissions',
          },
          labelByEnv: {
            windows: 'icacls — change the access rights',
          },
        },
        {
          content:
            'Symbolic notation: u=owner, g=group, o=others, a=all. Operators: +=add, -=remove, ==set exactly.',
          contentByEnv: {
            windows:
              'Windows permissions rely on ACLs (Access Control Lists). Each entry (ACE) defines a user/group and its rights: F=Full, M=Modify, R=Read, W=Write, X=Execute.',
          },
        },
        {
          content:
            'Never make a sensitive file executable or readable by everyone. Configuration files that contain passwords must have the permissions 600 (rw-------).',
          contentByEnv: {
            windows:
              'Never give "Full Control" to "Everyone" on a sensitive file. `.env` files must be accessible to your user account only.',
          },
        },
      ],
      exercise: {
        instruction: 'Make the script `projets/script.sh` executable with `chmod +x`.',
        instructionByEnv: {
          windows: 'On Windows, set the execution policy with `Set-ExecutionPolicy -Scope CurrentUser RemoteSigned`.',
        },
        hint: 'Type "chmod +x projets/script.sh"',
        hintByEnv: {
          windows: 'Type "Set-ExecutionPolicy -Scope CurrentUser RemoteSigned" (required to run PS1 scripts)',
        },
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
          content: `${CHOWN_BEFORE}chown: changing ownership of 'documents/notes.txt': Operation not permitted\n${CHOWN_AFTER_SUDO}`,
          label: 'chown — change the owner (Linux/macOS)',
          contentByEnv: {
            macos: `${CHOWN_BEFORE}chown: documents/notes.txt: Operation not permitted\n${CHOWN_AFTER_SUDO}`,
            windows:
              'PS> Get-Acl documents\\notes.txt | Select-Object Owner\nOwner\n-----\nDESKTOP-ABC\\user\n\nPS> takeown /f documents\\notes.txt\n# Take ownership of the file\n\nPS> icacls documents\\notes.txt /setowner "BUILTIN\\Administrators"',
          },
          labelByEnv: {
            windows: 'Ownership on Windows (takeown / icacls)',
          },
        },
        {
          content: '$ sudo chown -R user:user /home/user/projets\n# -R: recursive, on a whole folder',
          label: 'Recursive chown',
          contentByEnv: {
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
        instruction:
          'The file `documents/rapport.txt` was created with `sudo`: it belongs to root and you can no longer modify it (try: `echo test >> documents/rapport.txt`). Find its owner with `ls -l documents`, then take it back with `sudo chown`.',
        instructionByEnv: {
          windows:
            'List the folder with `Get-ChildItem documents`, then display the owner of a file with `Get-Acl documents/notes.txt`.',
        },
        hint: 'Type "ls -l documents", then "sudo chown user documents/rapport.txt"',
        hintByEnv: {
          windows: 'Type "Get-ChildItem documents", then "Get-Acl documents/notes.txt"',
        },
        steps: [
          {
            instruction: 'Display the owner of each file with `ls -l documents`.',
            instructionByEnv: { windows: 'List the folder with `Get-ChildItem documents`.' },
            hint: 'Type: ls -l documents',
            hintByEnv: { windows: 'Type: Get-ChildItem documents' },
          },
          {
            instruction:
              '`rapport.txt` belongs to `root`. Give it back to your account with `sudo chown user documents/rapport.txt`.',
            instructionByEnv: { windows: 'Display the owner of a file with `Get-Acl documents/notes.txt`.' },
            hint: 'Type: sudo chown user documents/rapport.txt',
            hintByEnv: { windows: 'Type: Get-Acl documents/notes.txt' },
          },
        ],
        successMessage:
          'Perfect! You now know how to read the owner of a file, and you know that changing it is reserved for the administrator.',
      },
    },
    sudo: {
      description: 'Run commands with administrator rights',
      blocks: [
        {
          content:
            '`sudo` (Super User Do) lets you run a command with root rights (the system administrator). It is how the principle of least privilege works in practice: you normally work as an ordinary user, and only raise your rights when it is necessary.',
          contentByEnv: {
            windows:
              'On Windows, the equivalent is "Run as administrator". In PowerShell, you use `Start-Process` with `-Verb RunAs`, or you open an administrator terminal directly.',
          },
        },
        {
          content:
            '$ sudo apt update\n[sudo] password for user: ****\nHit:1 http://archive.ubuntu.com/ubuntu noble InRelease\n...\n\n$ sudo -i          # open a root shell\n$ sudo -l          # list the commands you may run\n$ sudo !!          # run the last command again with sudo',
          label: 'sudo — common examples (Linux)',
          contentByEnv: {
            macos:
              '$ sudo brew services restart nginx\n[sudo] password for user: ****\n...\n\n$ sudo -i          # open a root shell\n$ sudo dscacheutil -flushcache  # flush the DNS cache\n$ sudo -l          # list the commands you may run',
            windows:
              'PS> Start-Process powershell -Verb RunAs\n# Opens a new administrator PowerShell window\n\nPS> Start-Process notepad -ArgumentList "C:\\Windows\\System32\\hosts" -Verb RunAs\n# Open a system file with admin rights',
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
            'A fundamental security principle: **Least privilege**. Grant only the rights that are strictly necessary. A compromised process with root rights can destroy everything, whereas a user process is limited to your files.',
        },
      ],
      exercise: {
        instruction:
          'Display your current user with `whoami`, then run the same command again with `sudo` in front: `sudo whoami`. The answer changes: it is the command with `sudo` that completes the exercise.',
        instructionByEnv: {
          windows: 'Display your identity with `whoami` in a normal PowerShell window.',
        },
        hint: 'Type "whoami" first, then "sudo whoami" and compare the two answers',
        hintByEnv: {
          windows: 'Just type "whoami"',
        },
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
              'PS> icacls documents/notes.txt\ndocuments/notes.txt  NT AUTHORITY\\SYSTEM:(I)(F)\n      BUILTIN\\Administrators:(I)(F)\n      user:(I)(M)\n      BUILTIN\\Users:(I)(RX)\n# (F) full control · (M) modify · (RX) read and execute · (I) inherited',
          },
          labelByEnv: {
            windows: 'Reading the rights of a file with icacls',
          },
        },
        {
          content:
            'The three special bits:\n• **SUID** (`4000`, `u+s`): an `s` instead of the owner\'s `x`. The program runs with the owner\'s rights.\n• **SGID** (`2000`, `g+s`): an `s` instead of the group\'s `x`. A program runs with the group\'s rights (`chage`, group `shadow`); in a folder, new files take the folder\'s group.\n• **Sticky bit** (`1000`, `+t`): a `t` instead of the last `x`. In a shared folder such as `/tmp`, everyone can delete only their own files.\nAn upper case letter (`S`, `T`) marks the special bit without the execute right: it is almost always a mistake.',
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
              'PowerShell reads the same rights with `Get-Acl documents/notes.txt`. A Windows audit goes through the services (`Get-Service`) and the rights of their files; that part is not simulated in this training terminal.',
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
            '**Fixing it.** Removing the bit (`sudo chmod u-s /usr/local/bin/sauvegarde`) is enough when the program does not need it. Do not touch the one on `passwd` or `sudo`: without it, nobody could change their password or raise their rights any more. And never add `+s` to a script: Linux ignores the SUID bit of scripts.',
          contentByEnv: {
            windows:
              '**Fixing it.** Only an administrator account changes the rights of a system file. The rule: ordinary accounts read and execute `(RX)`, never more.',
          },
        },
      ],
      exercise: {
        instruction:
          'Audit this server like a penetration tester: list the SUID programs with `find /usr -perm -4000`, spot the one that has no business there, remove its SUID bit with `sudo chmod u-s`, then check.',
        instructionByEnv: {
          windows:
            'Read the rights of a file with `icacls documents/notes.txt`, then with `Get-Acl documents/notes.txt`, and spot what the `BUILTIN\\Users` group is allowed to do. Finish with `whoami`.',
        },
        hint: 'Type "find /usr -perm -4000", then "sudo chmod u-s /usr/local/bin/sauvegarde", then run "find /usr -perm -4000" again',
        hintByEnv: {
          windows: 'Type "icacls documents/notes.txt", then "Get-Acl documents/notes.txt", then "whoami"',
        },
        steps: [
          {
            instruction: 'List the SUID programs of the system with `find /usr -perm -4000`.',
            instructionByEnv: { windows: 'Read the rights of the file with `icacls documents/notes.txt`.' },
            hint: 'Type: find /usr -perm -4000',
            hintByEnv: { windows: 'Type: icacls documents/notes.txt' },
          },
          {
            instruction:
              '`passwd`, `su`, `sudo`, `mount` and `umount` are system programs. `/usr/local/bin/sauvegarde`, a home-made tool, has no reason to run as root: remove its SUID bit with `sudo chmod u-s /usr/local/bin/sauvegarde`.',
            instructionByEnv: { windows: 'Read the same rights as PowerShell sees them with `Get-Acl documents/notes.txt`.' },
            hint: 'Type: sudo chmod u-s /usr/local/bin/sauvegarde',
            hintByEnv: { windows: 'Type: Get-Acl documents/notes.txt' },
          },
          {
            instruction: 'Check your fix: run `find /usr -perm -4000` again. `sauvegarde` must no longer appear.',
            instructionByEnv: { windows: 'The rights of `BUILTIN\\Users` apply to your account: display it with `whoami`.' },
            hint: 'Type: find /usr -perm -4000',
            hintByEnv: { windows: 'Type: whoami' },
          },
        ],
        successMessage: 'Well done! You found the hole like an attacker, then closed it like an administrator.',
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
            '# Recommended permissions:\n# 600 (rw-------)  Private files (.ssh/id_rsa, .env, configs)\n# 644 (rw-r--r--)  Public files (web pages, readable scripts)\n# 700 (rwx------)  Private directories (.ssh/)\n# 755 (rwxr-xr-x)  Public executable scripts, ordinary directories\n# 777 (rwxrwxrwx)  DANGER — everyone can do everything',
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
            '`chmod 777` on a file that can be reached from the web can let anyone modify this file — attackers included. Never use it in production.',
          contentByEnv: {
            windows:
              'Giving "Everyone: Full Control" on a network share or a web file is the equivalent of `chmod 777`. It is a major security hole.',
          },
        },
        {
          content:
            'Useful commands for an audit:\n• `find / -perm -4000 2>/dev/null` — find SUID files (run as root)\n• `ls -la ~/.ssh/` — check the SSH permissions (they must be 600/700)\n• `umask` — display the default mask for new files',
          contentByEnv: {
            windows:
              'Windows security audit:\n• `icacls C:\\Users\\user\\.ssh` — check the SSH rights\n• `Get-Acl C:\\path | Format-List` — detailed audit of the permissions\n• `auditpol /get /category:*` — see the active audit policy',
          },
        },
        {
          content:
            'Check your `.ssh/` files regularly: `ls -la ~/.ssh/` — the private key `id_rsa` must be set to `600`, the `.ssh` directory to `700`. If other accounts can read the key, it is your own `ssh` client that refuses to use it (`UNPROTECTED PRIVATE KEY FILE`).',
          contentByEnv: {
            windows:
              'On Windows, check that your private SSH key is accessible to your account only: right-click → Properties → Security → Advanced. Remove every access except your own.',
          },
        },
      ],
      exercise: {
        instruction:
          'Your `~/.ssh` folder (simulated) contains a badly protected private key. Inspect it with `ls -la ~/.ssh`, find the file that is too open, then restrict it to yourself alone with `chmod 600`.',
        instructionByEnv: {
          windows:
            'Your `.ssh` folder (simulated) contains a private key. List it with `Get-ChildItem $HOME/.ssh`, then read who can access the key with `Get-Acl $HOME/.ssh/id_ed25519`.',
        },
        hint: 'Type "ls -la ~/.ssh", then "chmod 600 ~/.ssh/id_ed25519"',
        hintByEnv: {
          windows: 'Type "Get-ChildItem $HOME/.ssh", then "Get-Acl $HOME/.ssh/id_ed25519"',
        },
        steps: [
          {
            instruction: 'Display the detailed contents of the folder with `ls -la ~/.ssh`.',
            instructionByEnv: { windows: 'List the folder with `Get-ChildItem $HOME/.ssh`.' },
            hint: 'Type: ls -la ~/.ssh',
            hintByEnv: { windows: 'Type: Get-ChildItem $HOME/.ssh' },
          },
          {
            instruction:
              'The private key `id_ed25519` can be read by everyone (`-rw-r--r--`). Lock it down with `chmod 600 ~/.ssh/id_ed25519`.',
            instructionByEnv: {
              windows: 'Read who can access the private key with `Get-Acl $HOME/.ssh/id_ed25519`.',
            },
            hint: 'Type: chmod 600 ~/.ssh/id_ed25519',
            hintByEnv: { windows: 'Type: Get-Acl $HOME/.ssh/id_ed25519' },
          },
        ],
        successMessage:
          'Excellent! A private key must be accessible to you alone: you now know how to check it.',
      },
    },
  },
};
