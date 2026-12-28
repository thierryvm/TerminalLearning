/** Module « Processus » in English. Guarded by src/test/i18n/lessons.test.ts. */
import type { ModuleBody } from './types';
import { MISSION_PROCESSUS_EN } from './missions-1';

export const PROCESSUS_EN: ModuleBody = {
  description: 'Manage the programs that are running',
  lessons: {
    ps: {
      description: 'Display the processes that are running',
      blocks: [
        {
          content:
            'A process is a program that is running. The `ps` command displays the list of active processes with their identifier (PID).',
          contentByEnv: {
            windows: 'A process is a program that is running. The `Get-Process` command (shortcuts: `ps`, `gps`) displays the list of active processes with their identifier (Id).',
          },
        },
        {
          content: '$ ps\n  PID TTY          TIME CMD\n 1234 pts/0    00:00:00 bash\n 5678 pts/0    00:00:00 ps',
          contentByEnv: {
            windows: 'PS> Get-Process node\n\n NPM(K)    PM(M)      WS(M)     CPU(s)      Id  SI ProcessName\n ------    -----      -----     ------      --  -- -----------\n      8     2.00       4.00       0.02    2048   1 node',
          },
          label: 'Plain ps',
          labelByEnv: {
            windows: 'Get-Process with a name (a single program)',
          },
        },
        {
          content:
            '$ ps aux\nUSER       PID %CPU %MEM    VSZ   RSS TTY      STAT START   TIME COMMAND\nroot         1  0.0  0.1  22544  1024 ?        Ss   10:00   0:01 /sbin/init\nuser      1234  0.0  0.2  15000  2048 pts/0    Ss   10:01   0:00 bash\nuser      5678  0.0  0.1   8000  1024 pts/0    R+   10:05   0:00 ps aux',
          contentByEnv: {
            windows: 'PS> Get-Process | Sort-Object CPU -Descending\n# Without a name: all the processes, here sorted by processor time\n\nPS> tasklist\n# The old CMD command gives a similar list',
          },
          label: 'ps aux (all the processes)',
          labelByEnv: {
            windows: 'All the processes, sorted',
          },
        },
        {
          content:
            'PID = Process ID (unique identifier). TTY = associated terminal. %CPU and %MEM = resource usage. STAT = state of the process (S=sleeping, R=running).',
          contentByEnv: {
            windows: 'Id = unique identifier of the process. CPU(s) = processor time used. WS(M) = memory in use, in megabytes. ProcessName = name of the program, without `.exe`.',
          },
        },
      ],
      exercise: {
        instruction: 'Which programs are running in your terminal right now? Display their list.',
        instructionByEnv: { windows: 'Which programs are running on this PC right now? Display the complete list of processes.' },
        hint: 'Two letters only: the initials of “process status”.',
        hintByEnv: { windows: 'A verb (Get) and a noun (Process), joined by a hyphen. Without a program name, the list is complete.' },
        successMessage: 'Perfect! You can now see the running processes.',
      },
    },
    kill: {
      description: 'End processes by their identifier',
      blocks: [
        {
          content:
            '`kill` sends a signal to a process. By default, it sends SIGTERM (signal 15) to ask the process to stop cleanly.',
          contentByEnv: {
            windows:
              '`Stop-Process` (aliases `spps` and `kill`) stops a process by its number (Id) or by its name. `taskkill` is the old CMD command, a separate program that also works in PowerShell.',
          },
        },
        {
          content:
            '$ ps\n  PID TTY          TIME CMD\n 1234 pts/0    00:00:00 bash\n 2048 pts/0    00:00:02 node\n 3107 pts/0    00:00:00 python3\n 5678 pts/0    00:00:00 ps\n\n$ kill 2048\n# No message: the signal is sent\n\n$ ps\n  PID TTY          TIME CMD\n 1234 pts/0    00:00:00 bash\n 3107 pts/0    00:00:00 python3\n 5678 pts/0    00:00:00 ps',
          label: 'Stop a process (Linux/macOS)',
          contentByEnv: {
            windows:
              'PS> Get-Process node\n\n NPM(K)    PM(M)      WS(M)     CPU(s)      Id  SI ProcessName\n ------    -----      -----     ------      --  -- -----------\n      8     2.00       4.00       0.02    2048   1 node\n\nPS> Stop-Process -Id 2048\n# No message: the process is stopped\n\n# By name:         Stop-Process -Name node\n# Forced stop:     Stop-Process -Name node -Force',
          },
          labelByEnv: {
            windows: 'Stop-Process — stop a process (PowerShell)',
          },
        },
        {
          content:
            '$ kill -l          # list the signals\n$ kill -15 2048    # SIGTERM: clean stop (this is the default)\n\n# If the process does not respond:\n#   kill -9 2048   SIGKILL, immediate forced stop\n# By name rather than by PID:\n#   killall node   every "node" process\n\n$ kill 2048\nbash: kill: (2048) - No such process\n# The process is already stopped: its PID no longer exists',
          label: 'Available signals (Linux/macOS)',
          contentByEnv: {
            macos:
              '$ kill -l          # list the signals\n$ kill -15 2048    # SIGTERM: clean stop (this is the default)\n\n# If the process does not respond:\n#   kill -9 2048   SIGKILL, immediate forced stop\n# By name rather than by PID:\n#   killall node   every "node" process\n\n$ kill 2048\nkill: kill 2048 failed: no such process\n# The process is already stopped: its PID no longer exists',
            windows:
              'PS> Get-Process node | Stop-Process  # PowerShell pipeline\n\n# With the old CMD command:\n#   taskkill /PID 2048 /F       by number, forced\n#   taskkill /IM node.exe /F    by name, forced\n\nPS> Stop-Process -Id 2048\nStop-Process: Cannot find a process with the process identifier 2048.\n# The process is already stopped: its number no longer exists',
          },
          labelByEnv: {
            windows: 'taskkill and the PowerShell pipeline',
          },
        },
        {
          content:
            '`kill -9` (SIGKILL) forces an immediate stop without letting the process clean up. Use it only if the process no longer responds to SIGTERM.',
          contentByEnv: {
            windows:
              '`Stop-Process` stops the process straight away, without giving it time to save: it is already the equivalent of `kill -9`. `-Force` only serves to skip the confirmation for a process that is not yours. A process stopped abruptly can leave temporary files or open connections behind.',
          },
        },
        {
          content:
            '`killall process-name` stops all the processes with that name. `pkill` offers even more selection options. Useful for restarting a development server that is stuck.',
          contentByEnv: {
            windows:
              'In development, `taskkill /IM node.exe /F` is useful for freeing a port blocked by a zombie Node.js process. `netstat -ano | findstr :3000` finds the PID that is using a port.',
          },
        },
      ],
      exercise: {
        instruction: 'An old `python3` server was left open and blocks your port. Find its process number, then stop it.',
        hint: 'Each step says the result to reach. The theory shows the command with another example: adapt it.',
        steps: [
          {
            instruction: 'List the processes and find the `python3` line.',
            hint: 'The command of the previous lesson.',
          },
          {
            instruction: 'Stop the `python3` process.',
            hint: 'The command of the lesson, a space, then the PID read in the first column.',
            hintByEnv: { windows: 'A verb (Stop) and a noun (Process), joined by a hyphen, then the `-Id` parameter and the number read in the Id column.' },
          },
        ],
        successMessage: 'Good! You know how to find a process and stop it. Always check its number first: the other programs must keep running.',
      },
    },
    top: {
      description: 'Watch CPU and memory consumption live',
      blocks: [
        {
          content:
            '`top` displays a dynamic view of the processes, refreshed in real time. Unlike `ps`, it updates automatically and lets you see who is consuming your resources. For a snapshot, `ps` can sort too: `ps aux --sort=-%cpu | head -3` keeps the line of titles and the two processes that use the processor most. The minus sign in front of `%cpu` puts the biggest first; `%mem` sorts by memory.',
          contentByEnv: {
            macos: '`top` displays a dynamic view of the processes, refreshed in real time. Unlike `ps`, it updates automatically and lets you see who is consuming your resources. For a snapshot, sort the output of `ps`: `ps aux | sort -k4rn | head -3` keeps the three processes that use the most memory. `-k4` means column 4 (memory; column 3 is the processor), `r` puts the biggest first and `n` compares numbers. The title line is sorted with the others: it ends up near the bottom, with the processes at 0.0.',
            windows:
              '`Get-Process | Sort-Object CPU -Descending` takes a photo of the programs: the processes that took the most processor time since they started come first. The `WorkingSet` property gives the memory in use. For a dynamic view, use Task Manager (`taskmgr`).',
          },
        },
        {
          content:
            '$ top\ntop - 17:00:00 up 2 days,  4:00,  1 user,  load average: 0.15, 0.10, 0.08\nTasks:  95 total,   1 running,  94 sleeping\n%Cpu(s):  2.3 us,  0.7 sy,  0.0 ni, 96.8 id\nMiB Mem :   7900.0 total,   3200.0 free,   2400.0 used\n\n  PID USER      PR  NI    VIRT    RES    SHR S  %CPU  %MEM     TIME+ COMMAND\n 2048 user      20   0  450000  25000  10000 S   2.3   0.3   0:05.23 node\n    1 root      20   0   22000   1500   1000 S   0.0   0.0   0:01.00 systemd',
          label: 'Output of top (Linux)',
          labelByEnv: { macos: 'Output of top', windows: 'The ten that took the most processor time' },
          contentByEnv: {
            macos:
              '$ top\nProcesses: 250 total, 2 running\nLoad Avg: 1.45, 1.30, 1.20\nCPU usage: 8.33% user, 4.16% sys, 87.50% idle\nPhysMem: 7300M used (1500M wired), 892M unused.\n\n  PID COMMAND      %CPU TIME     #TH   #WQ  #POR MEM   PURG CMPR\n 2048 node         2.5  00:05.23 10    2    50   25M   0    0',
            windows:
              'PS> Get-Process | Sort-Object CPU -Descending | Select-Object -First 10 Name,CPU,WorkingSet\nName          CPU WorkingSet\n----          --- ----------\nChrome     124.5  350000000\nVSCode      45.2   80000000\nnode        12.3   45000000\n...\n# For a dynamic view: open Task Manager\n# or type "taskmgr" in the search bar',
          },
        },
        {
          content: '$ ps aux --sort=-%cpu | head -3\nUSER       PID %CPU %MEM    VSZ   RSS TTY      STAT START   TIME COMMAND\nuser      2048  0.1  1.2 450000 12288 pts/0    Sl   10:02   0:02 node\nroot         1  0.0  0.1  22544  1024 ?        Ss   10:00   0:01 /sbin/init\n\n# --sort=-%cpu: by processor, the greediest first\n# --sort=-%mem: by memory',
          label: 'A sorted snapshot of the processes',
          contentByEnv: {
            macos: '$ ps aux | sort -k4rn | head -3\nuser      2048  0.1  1.2 450000 12288 pts/0    Sl   10:02   0:02 node\nuser      1234  0.0  0.2  15000  2048 pts/0    Ss   10:01   0:00 bash\nroot         1  0.0  0.1  22544  1024 ?        Ss   10:00   0:01 /sbin/init\n\n# sort -k4rn: by memory (column 4), the biggest first\n# sort -k3rn: by processor (column 3)',
            windows: 'PS> Get-Process | Sort-Object CPU -Descending | Select-Object -First 3\n\n# Sort-Object CPU: by processor time\n# Sort-Object WorkingSet: by memory in use',
          },
        },
        {
          content:
            'Shortcuts in `top`: `q` to quit, `k` to kill a process (enter the PID), `M` to sort by memory, `P` to sort by CPU, `h` for help. Here, the simulated terminal only shows a still picture: try these keys on a real machine.',
          contentByEnv: {
            windows:
              'To watch the list move live, open the Task Manager (`taskmgr`), "Processes" tab. A click on "CPU" or "Memory" sorts the column.',
          },
        },
        {
          content:
            '`htop` is an improved version of `top` with a colourful interface, keyboard navigation, and the ability to kill processes visually. Install it with `sudo apt install htop` (Ubuntu/Debian).',
          contentByEnv: {
            windows:
              'A program at the top of the list is not necessarily at fault: a browser open since this morning has had time to pile up. See whether it **keeps** rising before you stop it.',
            macos:
              '`htop` is available through Homebrew: `brew install htop`. It greatly improves the experience compared with the native macOS `top`. Activity Monitor offers an equivalent graphical interface.',
          },
        },
      ],
      exercise: {
        instruction: 'Which processes use the most memory? Display them from the biggest to the smallest, and keep only the first 5 lines.',
        instructionByEnv: {
          macos: 'Which processes use the processor most? Display them from the biggest to the smallest, and keep only the first 5 lines.',
          windows: 'Which processes use the most memory? Display the first 5, from the biggest to the smallest.',
        },
        hint: 'The theory sorts by processor and keeps 3 lines: change the sort column and the number of lines.',
        hintByEnv: {
          macos: 'The theory sorts by memory and keeps 3 lines: change the number of the column and the number of lines.',
          windows: 'The theory sorts by processor and keeps the first 3: change the sort property and the number.',
        },
        successMessage: 'Excellent! You now know how to identify the hungriest processes.',
      },
    },
    background: {
      description: 'Manage several tasks at once with bg, fg and &',
      blocks: [
        {
          content:
            'Unix lets you launch processes in the background so that you can keep using the terminal while they run. It is essential for long tasks (compiling, downloads, dev servers).',
          contentByEnv: {
            windows:
              'PowerShell offers **jobs** for running in the background: `Start-Job`, `Get-Job`, `Receive-Job`. It is more powerful than the Unix `&`, but the syntax is different.',
          },
        },
        {
          content:
            '$ long-task &            # launch in the background\n[1] 1234               # [number] PID\n\n$ jobs                  # list the jobs\n[1]+  Running    long-task &\n\n$ fg %1                 # bring back to the foreground\n$ bg %1                 # resume in the background\n\n# Ctrl+Z: suspend the current process\n# Ctrl+C: stop the current process',
          label: 'Managing processes (Linux/macOS)',
          contentByEnv: {
            windows:
              'PS> $job = Start-Job -ScriptBlock { Start-Sleep 30; "Done!" }\nPS> Get-Job\nId Name    State\n-- ----    -----\n 1 Job1    Running\n\nPS> Receive-Job -Id 1    # read the output\nPS> Stop-Job -Id 1       # stop the job\nPS> Remove-Job -Id 1     # clean up',
          },
          labelByEnv: {
            windows: 'PowerShell jobs (Start-Job / Get-Job)',
          },
        },
        {
          content:
            '# Practical example: a dev server in the background\n$ npm run dev &\n[1] 5678\n$ # You can keep working here\n$ echo "Server started!"\nServer started!\n$ jobs\n[1]+  Running    npm run dev &\n# To stop it: kill %1   (or kill $(lsof -t -i:3000))',
          label: 'Development server in the background',
          contentByEnv: {
            windows:
              'PS> $devServer = Start-Job -ScriptBlock { npm run dev }\nPS> # Keep working in this terminal\nPS> Get-Job\nPS> Stop-Job $devServer\n\n# Alternative: open a second PowerShell terminal\n# (Windows Terminal with tabs is ideal for that)',
          },
          labelByEnv: {
            windows: 'Dev server in the background (PowerShell)',
          },
        },
        {
          content:
            'In day-to-day development, it is clearer to use several terminal tabs (Windows Terminal, iTerm2, tmux) rather than `&`. Background jobs can be forgotten and consume resources.',
        },
      ],
      exercise: {
        instruction: 'Did you leave a task running in the background? Display the list. It will probably be empty here, and that is normal.',
        instructionByEnv: { windows: 'Did you leave a PowerShell task running in the background? Display the list. It will probably be empty here, and that is normal.' },
        hint: 'Four letters, no option: an English word in the plural, which the theory uses after starting a task with `&`.',
        hintByEnv: { windows: 'The verb Get and the name of the PowerShell tasks, in the singular, joined by a hyphen.' },
        successMessage: 'Good! You now know the mechanisms for managing background processes.',
      },
    },
    ...MISSION_PROCESSUS_EN,
  },
};
