/** Module « Dépanner un poste » in English. Guarded by src/test/i18n/lessons.test.ts. */
import { DEPANNAGE_2_EN } from './depannage-2';
import type { ModuleBody } from './types';

export const DEPANNAGE_EN: ModuleBody = {
  description: 'The support job: write the sheet of a computer, follow a network failure, start a service again, then repair a slow machine on your own',
  lessons: {
    'fiche-du-poste': {
      description: 'Which system, which version, on since when, with how much memory: four answers before touching anything',
      blocks: [
        {
          content:
            '"My computer is slow." Before searching, a technician writes the **sheet of the computer**: which system, which version, how long it has been running, how much memory it has. Two minutes of reading save an hour of random attempts, and the person who takes over the request will thank you.',
        },
        {
          content:
            '**The system and its version.** `hostnamectl` shows the name of the machine, the version of the system and that of the kernel.\n\n**Since when it has been running.** `uptime` says it after the word `up`. `up 12 days, 3:05` reads: 12 days, 3 hours and 5 minutes. The three numbers at the end (`load`) say how busy the processor is. This is not the memory.\n\n**The memory.** `free -h` shows it in readable units. Two columns matter.\n• `total`: what the machine has. The system keeps a small part for itself, so round up: `15Gi` means 16 GB.\n• `available`: what a program can still ask for.\nDo not worry if `free` is almost empty: Linux fills the free memory with copies of files, and gives it back as soon as it is needed.',
          contentByEnv: {
            macos:
              '**The system and its version.** `sw_vers` shows the name and the version of macOS.\n\n**Since when it has been running.** `uptime` says it after the word `up`. `up 12 days, 3:05` reads: 12 days, 3 hours and 5 minutes. The three numbers at the end (`load`) say how busy the processor is. This is not the memory.\n\n**The memory.** `sysctl -n` reads a setting of the system, and the one of the memory is called `hw.memsize`. The answer is a very long number, because it is in **bytes**. A gigabyte (GB) is a little more than a billion bytes: `1073741824`, exactly. No need to work it out in your head, the terminal divides for you: `echo $((17179869184 / 1073741824))` answers 16. So this Mac has 16 GB.\n\n To know what is left, open Activity Monitor.',
            windows:
              '**The system and its version.** `Get-ComputerInfo` knows everything, even too much: more than 150 lines. Give it the names of the lines you want, with commas: `Get-ComputerInfo OsVersion, OsArchitecture`. The name of the system is in `OsName`.\n\n**Since when it has been running.** `Get-Uptime` details it in days, hours and minutes. This command requires PowerShell 7. Otherwise, the `OsUptime` line of `Get-ComputerInfo` says the same thing: `12.03:05:00` reads 12 days, 3 hours and 5 minutes.\n\n**The memory.** The `CsTotalPhysicalMemory` line gives it in **bytes**, hence this very long number. A gigabyte (GB) is a little more than a billion bytes. Let PowerShell do the maths: `17179869184 / 1GB` answers 16, so 16 GB. On a real computer, the result is often a little below, such as 15.8: round it.',
          },
        },
        {
          content: '$ hostname\naccueil-02\n\n# The name of the kernel and its version, on one line\n$ uname -sr\nLinux 6.8.0-49-generic',
          contentByEnv: {
            macos: '$ hostname\naccueil-02\n\n# The number of processor cores\n$ sysctl -n hw.ncpu\n8',
            windows: 'PS> hostname\naccueil-02\n\nPS> Get-ComputerInfo OsVersion, OsArchitecture\n\nOsVersion  OsArchitecture\n---------  --------------\n10.0.26100 64-bit',
          },
          label: 'Recognise the machine',
        },
        {
          content:
            '**The version matters.** A system that its publisher no longer fixes is a danger, even if it works very well. An LTS version of Ubuntu ("Long Term Support") receives fixes for five years: 24.04, until 2029. After that, the right advice is no longer "let\'s repair", but "let\'s update".',
          contentByEnv: {
            macos:
              '**The version matters.** A system that its publisher no longer fixes is a danger, even if it works very well. Apple does not publish an end date, but its fixes mostly go to the three latest versions of macOS. After that, the right advice is no longer "let\'s repair", but "let\'s update".',
            windows:
              '**The version matters.** A system that its publisher no longer fixes is a danger, even if it works very well. Microsoft stopped the free updates of Windows 10 on 14 October 2025. A known trap: on Windows 11, the `WindowsProductName` line may still say "Windows 10". Trust `OsName`.',
          },
        },
        {
          content:
            'A computer that has not restarted for weeks piles up forgotten programs and pending updates. "Have you restarted it?" is not a technician\'s joke: it is often the repair. First ask the person to save their work.',
          contentByEnv: {
            windows:
              '"But I turn it off every evening!" True, and the counter still says 12 days. With **fast startup**, "Shut down" puts part of Windows to sleep on the disk. Only **"Restart"** starts from scratch. First ask the person to save their work.',
          },
        },
      ],
      exercise: {
        instruction: 'The reception desk of the town hall complains: "my computer is slow". Write its sheet before touching anything.',
        hint: 'Read first, then write with `echo` and a redirection.',
        steps: [
          {
            instruction: 'Which system runs here, and in which version? Show it.',
            hint: 'The theory gives a command that shows the sheet of the system.',
            hintByEnv: { windows: 'One line of the big sheet of Windows is enough: the one with the name of the system. Ask `Get-ComputerInfo` for it.' },
          },
          {
            instruction: 'For how many **days** has the computer been running without a restart? Write this number into `fiche.txt`, in your home folder.',
            hint: 'The number follows the word `up`. Then write it into the file with `echo` and `>`.',
            hintByEnv: { windows: 'One command details the duration in days, hours and minutes. Then write the number of days with `echo` and `>`.' },
          },
          {
            instruction: 'How much memory does it have in total? Add it to `fiche.txt`, in gigabytes, without erasing the first line.',
            hint: 'The memory is not in the answer of `uptime`: the theory gives another command. Read its `total` column, round it, then add the number with `echo` and `>>`.',
            hintByEnv: {
              macos: 'The memory is not in the answer of `uptime`: ask for the `hw.memsize` setting. The number shown is half of the example in the theory. Then add the gigabytes with `echo` and `>>`.',
              windows: 'The line of `Get-ComputerInfo` is in bytes: divide by `1GB`. To add a line: `>>`.',
            },
          },
        ],
        successMessage: 'Sheet ready: the system and its version, 8 GB of memory, and 34 days without a restart. The first thing to suggest is easy to find: save the work, then restart.',
      },
    },
    'panne-reseau': {
      description: 'Four questions, always in the same order, to know where the connection is cut',
      blocks: [
        {
          content:
            '"The Internet is down" can mean ten things. To open a page, your computer needs four links: its own address, the **gateway** (the box or the router of the office), the Internet behind it, and the **DNS** that translates names into addresses. Test them **from the nearest to the farthest**: the first one that does not answer is the culprit.',
        },
        {
          content:
            '**1. Do I have an address, and who is my gateway?** `ip a` shows the address of the computer, `ip route` that of the gateway, after `default via`.\n\n**2. Does the gateway answer?** A `ping` to its address: `ping -c 4` then the address makes four tries and stops. `0% packet loss`: nothing is lost, it answers. `100% packet loss`: nobody answered. No: the problem is here, cable, Wi-Fi or box.\n\n**3. Does the Internet answer?** A `ping` to a known public address, such as `9.9.9.9`. No: the box is cut off from the world, it is up to the provider.\n\n**4. Are names translated?** A `ping` or an `nslookup` to a name. No, while step 3 works: the connection is good, only the DNS is down.',
          contentByEnv: {
            macos:
              '**1. Do I have an address, and who is my gateway?** `ifconfig` shows the address of the computer, `route -n get default` that of the gateway, on the `gateway` line.\n\n**2. Does the gateway answer?** A `ping` to its address: `ping -c 4` then the address makes four tries and stops. `0.0% packet loss`: nothing is lost, it answers. `100.0% packet loss`: nobody answered. No: the problem is here, cable, Wi-Fi or box.\n\n**3. Does the Internet answer?** A `ping` to a known public address, such as `9.9.9.9`. No: the box is cut off from the world, it is up to the provider.\n\n**4. Are names translated?** A `ping` or an `nslookup` to a name. No, while step 3 works: the connection is good, only the DNS is down.',
            windows:
              '**1. Do I have an address, and who is my gateway?** `ipconfig` shows both: `IPv4 Address` and `Default Gateway`. An address starting with `169.254.` means that nobody gave one to the computer.\n\n**2. Does the gateway answer?** A `ping` to its address. No: the problem is here, cable, Wi-Fi or box.\n\n**3. Does the Internet answer?** A `ping` to a known public address, such as `9.9.9.9`. No: the box is cut off from the world, it is up to the provider.\n\n**4. Are names translated?** A `ping` or an `nslookup` to a name. No, while step 3 works: the connection is good, only the DNS is down.',
          },
        },
        {
          content: '# Ask a given server a question, instead of the one of the computer\n$ nslookup wikipedia.org 9.9.9.9',
          contentByEnv: {
            windows: '# Ask a given server a question, instead of the one of the computer\nPS> nslookup wikipedia.org 9.9.9.9\n\n# The DNS server set on this computer: the "DNS Servers" line\nPS> ipconfig /all',
          },
          label: 'The cross-check: asking somebody else',
        },
        {
          content:
            '**The cross-check is the proof.** The usual server stays silent, another one answers: it is neither the site nor the connection, it is that server. The error message of `nslookup` gives the address of the server that did not answer, before `#53`, the port number of the DNS. If it says `127.0.0.53`, that is a relay installed in your own computer: `resolvectl status` then gives the real server, on the `DNS Servers` line.',
          contentByEnv: {
            macos:
              '**The cross-check is the proof.** The usual server stays silent, another one answers: it is neither the site nor the connection, it is that server. The error message does not say who stayed silent. `scutil --dns` does: read the first `nameserver` line.',
            windows:
              '**The cross-check is the proof.** The usual server stays silent, another one answers: it is neither the site nor the connection, it is that server. When `nslookup` fails, its `Address` line gives the address of the server that did not answer.',
          },
        },
        {
          content:
            'A `ping` with no answer is not always a failure: some servers ignore it on purpose. That is why you test an address known to answer. And do not replace the DNS of a company computer with that of a public service: the internal names (printers, servers) would disappear. Report the server that is down instead.',
        },
        {
          content:
            'Always ask: "what about your neighbour?". If the whole office is cut off, do not waste time on this computer. If it is the only one, the failure is on its side.',
        },
      ],
      exercise: {
        instruction: 'At the planning department, "the Internet is down": no site opens. Find which link is broken, from the nearest to the farthest.',
        hint: 'One question at a time, in the order of the theory.',
        steps: [
          {
            instruction: 'Does the gateway of the computer answer? Find its address, then test it.',
            hint: 'The theory says where to read the address of the gateway. The test is that of the lesson on ping.',
          },
          {
            instruction: 'It answers. What about the Internet, behind it? Test a public **address**, not a name.',
            hint: 'The theory names an address known to answer.',
          },
          {
            instruction: 'The connection works! Now test a **name**, for example `example.com`.',
            hint: 'The same test as before, or the command that asks the DNS.',
          },
          {
            instruction: 'The name is not translated. Do the cross-check: ask **another** DNS server the same question.',
            hint: 'The command that asks the DNS accepts the address of a server after the name.',
          },
          {
            instruction: 'Another server answers: the culprit is the one of the computer. Write its address into `panne.txt`, in your home folder, for the network team.',
            hint: 'Ask the failing question again, and read the address in the error message.',
            hintByEnv: { macos: 'The theory gives the command that shows the DNS servers of the computer. The address follows the word `nameserver`.', windows: 'Ask the failing question again, or show all the network settings: one line names the DNS servers.' },
          },
        ],
        successMessage: 'Full diagnosis: the gateway answers, the Internet too, only the DNS server 192.168.1.99 stays silent. The network team knows what to repair, and you did not unplug anything for nothing.',
      },
    },
    ...DEPANNAGE_2_EN,
  },
};
