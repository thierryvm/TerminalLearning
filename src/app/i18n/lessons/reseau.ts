/** Module « Réseau & SSH » in English. Guarded by src/test/i18n/lessons.test.ts. */
import type { ModuleBody } from './types';
import { MISSION_RESEAU_EN } from './missions-2';

export const RESEAU_EN: ModuleBody = {
  description: 'Test connectivity, make HTTP requests and connect to remote servers',
  lessons: {
    ping: {
      description: 'Check whether a host can be reached on the network',
      blocks: [
        {
          content:
            '`ping` sends small messages to a machine on the network (a “host”) and waits for its answer. It tells you whether it answers, and how fast (the “latency”, in milliseconds). It is the first thing to try when diagnosing a network problem.',
        },
        {
          content:
            '$ ping -c 2 google.com\nPING google.com (142.250.74.46) 56(84) bytes of data.\n64 bytes from google.com (142.250.74.46): icmp_seq=1 ttl=54 time=12.3 ms\n64 bytes from google.com (142.250.74.46): icmp_seq=2 ttl=54 time=11.8 ms\n\n--- google.com ping statistics ---\n2 packets transmitted, 2 received, 0% packet loss, time 1001ms\nrtt min/avg/max/mdev = 11.800/12.050/12.300/0.250 ms',
          label: 'Example (Linux)',
          labelByEnv: {
            macos: 'Example (macOS)',
            windows: 'Example (Windows)',
          },
          contentByEnv: {
            macos: '$ ping google.com\nPING google.com (142.250.74.46): 56 data bytes\n64 bytes from google.com: icmp_seq=0 ttl=54 time=12.3 ms\n64 bytes from google.com: icmp_seq=1 ttl=54 time=11.8 ms\n64 bytes from google.com: icmp_seq=2 ttl=54 time=12.1 ms\n\n--- google.com ping statistics ---\n3 packets transmitted, 3 packets received, 0.0% packet loss\nround-trip min/avg/max/stddev = 11.800/12.067/12.300/0.205 ms',
            windows:
              'PS> ping google.com\nPinging google.com [142.250.74.46] with 32 bytes of data:\nReply from 142.250.74.46: bytes=32 time=12ms TTL=117\nReply from 142.250.74.46: bytes=32 time=11ms TTL=117\n\nPing statistics for 142.250.74.46:\n    Packets: Sent = 4, Received = 4, Lost = 0 (0% loss)',
          },
        },
        {
          content:
            '`ping` sends packets continuously: Ctrl+C stops it. With `-c 4`, it stops by itself after 4 packets.',
          contentByEnv: {
            windows:
              '`ping` sends 4 packets, then stops by itself. With `-t`, it goes on until Ctrl+C: handy to wait for a machine to come back.',
          },
        },
        {
          content:
            '# Limit the number of packets\n$ ping -c 4 google.com\n\n# Test an IP address directly\n$ ping 8.8.8.8\n\n# Fast ping (0.2s interval)\n$ ping -i 0.2 google.com',
          label: 'Useful options (Linux/macOS)',
          labelByEnv: {
            windows: 'Useful options (Windows)',
          },
          contentByEnv: {
            windows:
              '# Limit the number of packets\nPS> ping -n 4 google.com\n\n# Test an IP address directly\nPS> ping 8.8.8.8\n\n# Continuous ping (as on Unix)\nPS> ping -t google.com',
          },
        },
        {
          content:
            'If `ping` fails, test `ping 8.8.8.8` (Google DNS). If that works but `ping google.com` fails, the service that turns names into addresses (DNS) is not answering, not the network.',
        },
      ],
      exercise: {
        instruction: 'Does the server `example.com` answer? Check it.',
        hint: 'The command of the lesson, then the name of the server to test.',
        successMessage: 'Excellent! You can now test network connectivity.',
      },
    },
    curl: {
      description: 'Make HTTP/HTTPS requests straight from the terminal',
      blocks: [
        {
          content:
            '`curl` (Client URL) sends a request to a web address and shows the answer, without a browser. HTTP is the language browsers and servers speak. It is used to download a file, or to question an API: an address made for programs, which answers with data, often in JSON (text arranged in name and value pairs, like `{"status": "ok"}`). `GET` asks for something, `POST` sends something.',
        },
        {
          content:
            '# Simple GET request\n$ curl https://example.com\n\n# Display the HTTP headers\n$ curl -I https://example.com\n\n# Send JSON (POST); a \\ at the end of a line: the command goes on below\n$ curl -X POST https://api.example.com/data \\\n  -H "Content-Type: application/json" \\\n  -d \'{"key": "value"}\'',
          label: 'Common uses (Linux/macOS)',
          labelByEnv: {
            windows: 'Common uses (Windows)',
          },
          contentByEnv: {
            windows:
              '# curl.exe ships with Windows 10+ (curl.exe works in both PowerShells)\nPS> curl.exe https://example.com\n\n# Display the HTTP headers\nPS> curl.exe -I https://example.com\n\n# Native PowerShell alternative\nPS> Invoke-WebRequest -Uri https://example.com',
          },
        },
        {
          content:
            '`curl` is already installed on most systems, and is written the same way everywhere. Without an option, it shows the page itself, tags included: it is normal for it to be unreadable.',
          contentByEnv: {
            windows:
              'In Windows PowerShell 5.1 (the one shipped with Windows), `curl` is an alias for `Invoke-WebRequest`, which does not know curl’s options: `curl -I` fails there. PowerShell 7 removed that alias. Type `curl.exe`: it is the real curl in both.',
          },
        },
        {
          content:
            '# Save the response to a file\n$ curl -o fichier.json https://api.example.com\n\n# Follow redirects\n$ curl -L https://example.com\n\n# Authentication\n$ curl -u user:password https://api.example.com',
          label: 'Advanced options',
        },
        {
          content:
            'Add `-s` (silent) to hide the progress bar, and `| jq .` to lay out the JSON line by line: `curl -s https://api.example.com/data | jq .` You need to install `jq` first: `sudo apt install jq`.',
          contentByEnv: {
            macos: 'Add `-s` (silent) to hide the progress bar, and `| jq .` to lay out the JSON line by line: `curl -s https://api.example.com/data | jq .` If `jq` is missing on your Mac: `brew install jq`.',
            windows: 'Add `-s` (silent) to hide the progress bar: `curl.exe -s https://api.example.com/data`',
          },
        },
      ],
      exercise: {
        instruction: 'Query the public GitHub API, at the address `https://api.github.com`, and display its answer.',
        hint: 'A simple GET request: the command of the lesson, then the address. No option is needed.',
        successMessage: 'Perfect! You can now query APIs from the terminal.',
      },
    },
    wget: {
      description: 'Download files from the web on the command line',
      blocks: [
        {
          content:
            '`wget` (Web Get) is a non-interactive download utility. Unlike `curl`, it is optimised for downloading files and can resume interrupted downloads.',
        },
        {
          content:
            '# Download a file\n$ wget https://example.com/archive.zip\n\n# Name the output file (a path works too: folder/name)\n$ wget -O mon-archive.zip https://example.com/archive.zip\n\n# Resume an interrupted download\n$ wget -c https://example.com/gros-fichier.iso',
          label: 'Common uses (Linux/macOS)',
          labelByEnv: {
            windows: 'Common uses (Windows)',
          },
          contentByEnv: {
            windows:
              '# The native PowerShell command\n# When all goes well, nothing is shown: check with ls\nPS> Invoke-WebRequest -Uri https://example.com/archive.zip -OutFile archive.zip\n\n# Short alias\nPS> iwr https://example.com/archive.zip -OutFile archive.zip',
          },
        },
        {
          content:
            '`wget` is preinstalled on most Linux distributions. On macOS, install it with Homebrew: `brew install wget`.',
          contentByEnv: {
            macos: '`wget` does not come with macOS: on a real Mac, you add it with Homebrew, a program installer (`brew install wget`). Here, it is already there. Without it, `curl -O` followed by the address does the same job.',
            windows:
              'On Windows, the native equivalent of `wget` is `Invoke-WebRequest` (alias `iwr`). Always give `-OutFile`: without it, the page is displayed and nothing is saved. Careful, in Windows PowerShell 5.1, `wget` is only an alias of `Invoke-WebRequest`.',
          },
        },
        {
          content:
            '# Download in the background\n$ wget -b https://example.com/gros-fichier.iso\n\n# Download several files from a list (one URL per line)\n$ echo "https://example.com/a.zip" > liste-urls.txt\n$ wget -i liste-urls.txt\n\n# Limit the speed (useful to avoid saturating the connection)\n$ wget --limit-rate=1m https://example.com/fichier.iso',
          label: 'Advanced options (Linux/macOS)',
          contentByEnv: {
            windows: '# Choose the destination folder\nPS> Invoke-WebRequest https://example.com/archive.zip -OutFile Downloads/archive.zip',
          },
          labelByEnv: { windows: 'Save somewhere else' },
        },
        {
          content:
            'To download a whole site locally (mirror): `wget --mirror --convert-links https://example.com`. Useful for archiving or reading offline.',
          contentByEnv: {
            windows:
              'A large file never ends in Windows PowerShell 5.1? The progress bar slows everything down. Switch it off for this window: `$ProgressPreference = \'SilentlyContinue\'`.',
          },
        },
      ],
      exercise: {
        instruction: 'Download into the current directory the file found at the address `https://example.com/fichier.zip`.',
        instructionByEnv: { windows: 'Download the file found at the address `https://example.com/fichier.zip`, and save it under the name `fichier.zip`.' },
        hint: 'The command of the lesson, then the address of the file.',
        hintByEnv: { windows: 'The native PowerShell command, the address, then the `-OutFile` parameter and the name of the file to create.' },
        successMessage: 'Well done! You can now download files from the terminal.',
      },
    },
    dns: {
      description: 'Understand DNS and diagnose name resolution problems',
      blocks: [
        {
          content:
            'DNS (Domain Name System) translates domain names (`google.com`) into IP addresses (`142.250.74.46`). When a web page does not load, the problem often comes from DNS.',
        },
        {
          content:
            '# Simple resolution\n$ nslookup google.com\nServer:  8.8.8.8\nAddress: 8.8.8.8#53\n\nNon-authoritative answer:\nName: google.com\nAddress: 142.250.74.46\n\n# Query a specific DNS server\n$ nslookup google.com 1.1.1.1',
          label: 'nslookup (available everywhere)',
        },
        {
          content:
            '# dig — more verbose, ideal for diagnosis\n$ dig google.com\n\n; <<>> DiG 9.18.1 <<>> google.com\n;; ANSWER SECTION:\ngoogle.com. 299 IN A 142.250.74.46\n\n;; Query time: 12 msec\n;; SERVER: 8.8.8.8#53\n\n# Short answer\n$ dig +short google.com\n142.250.74.46',
          label: 'dig (Linux/macOS)',
          labelByEnv: {
            windows: 'Windows alternatives',
          },
          contentByEnv: {
            windows:
              '# nslookup works on every OS\nPS> nslookup google.com\n\n# Resolution via PowerShell\nPS> Resolve-DnsName google.com\n\nName                           Type TTL  Section IPAddress\n----                           ---- ---  ------- ---------\ngoogle.com                     A    299  Answer  142.250.74.46',
          },
        },
        {
          content:
            '`nslookup` answers the same on every system. `dig` gives more details; with `+short`, it only keeps the address.',
          contentByEnv: {
            windows:
              '`nslookup` is available natively on Windows. `Resolve-DnsName` is the more modern native PowerShell tool. `dig` is not included by default but can be installed via Chocolatey.',
          },
        },
        {
          content:
            'The fastest public DNS servers: `8.8.8.8` (Google), `1.1.1.1` (Cloudflare), `9.9.9.9` (Quad9 — privacy-focused). Use `dig @1.1.1.1 google.com` to test a specific DNS server.',
        },
      ],
      exercise: {
        instruction: 'Which IP address hides behind the name `example.com`? Ask the DNS.',
        hint: 'A command that works on every system: ns (name server), followed by lookup, in a single word. Then the domain name.',
        successMessage: 'Perfect! You can now query DNS from the terminal.',
      },
    },
    ssh: {
      description: 'Connect to remote servers and manage your SSH keys',
      blocks: [
        {
          content:
            'SSH (Secure Shell) is the standard protocol for connecting to remote servers over an encrypted link. It is a fundamental skill for any developer who deploys applications.',
        },
        {
          content:
            '# Basic connection\n$ ssh user@serveur.example.com\n\n# Connection on a non-standard port\n$ ssh -p 2222 user@serveur.example.com\n\n# Connection with a specific key\n$ ssh -i ~/.ssh/ma-cle user@serveur.example.com',
          contentByEnv: {
            windows:
              '# Basic connection\nPS> ssh user@serveur.example.com\n\n# Connection on a non-standard port\nPS> ssh -p 2222 user@serveur.example.com\n\n# Connection with a specific key\nPS> ssh -i $env:USERPROFILE\\.ssh\\ma-cle user@serveur.example.com',
          },
          label: 'SSH connection',
        },
        {
          content:
            '# Generate an ED25519 key pair (recommended)\n# -C adds a label to recognise the key, often your e-mail\n# At each prompt, pressing Enter accepts the suggested value\n# The passphrase is a password that protects the key: nothing shows while you type it\n$ ssh-keygen -t ed25519 -C "mon@email.com"\nGenerating public/private ed25519 key pair.\nEnter file in which to save the key (/home/user/.ssh/id_ed25519):\nEnter passphrase for "/home/user/.ssh/id_ed25519" (empty for no passphrase):\nEnter same passphrase again:\nYour identification has been saved in /home/user/.ssh/id_ed25519\nYour public key has been saved in /home/user/.ssh/id_ed25519.pub\n…\n\n# Copy the public key to a server\n$ ssh-copy-id user@serveur.example.com',
          contentByEnv: {
            macos: '# Generate an ED25519 key pair (recommended)\n# -C adds a label to recognise the key, often your e-mail\n# At each prompt, pressing Enter accepts the suggested value\n# The passphrase is a password that protects the key: nothing shows while you type it\n$ ssh-keygen -t ed25519 -C "mon@email.com"\nGenerating public/private ed25519 key pair.\nEnter file in which to save the key (/Users/user/.ssh/id_ed25519):\nEnter passphrase for "/Users/user/.ssh/id_ed25519" (empty for no passphrase):\nEnter same passphrase again:\nYour identification has been saved in /Users/user/.ssh/id_ed25519\nYour public key has been saved in /Users/user/.ssh/id_ed25519.pub\n…\n\n# Copy the public key to a server\n$ ssh-copy-id user@serveur.example.com',
            windows:
              '# Generate an ED25519 key pair (recommended)\n# -C adds a label to recognise the key, often your e-mail\n# At each prompt, pressing Enter accepts the suggested value\n# The passphrase is a password that protects the key: nothing shows while you type it\nPS> ssh-keygen -t ed25519 -C "mon@email.com"\nGenerating public/private ed25519 key pair.\n…\n\n# ssh-copy-id does not exist on Windows: send the public key with ssh\nPS> Get-Content $env:USERPROFILE\\.ssh\\id_ed25519.pub | ssh user@serveur.example.com "cat >> ~/.ssh/authorized_keys"',
          },
          label: 'Generate SSH keys',
        },
        {
          content:
            'SSH uses a key pair: a **private key** (never to be shared) and a **public key** (to be placed on the servers). Authentication happens without a password — far more secure.',
          contentByEnv: {
            windows:
              'OpenSSH is built into Windows 10+ (version 1803): `ssh` and `ssh-keygen` work in PowerShell and CMD, and the keys are stored in `%USERPROFILE%\\.ssh\\`. However, `ssh-copy-id` is not provided on Windows. To place your public key on a server: `Get-Content $env:USERPROFILE\\.ssh\\id_ed25519.pub | ssh user@serveur "cat >> ~/.ssh/authorized_keys"`.',
          },
        },
        {
          content:
            'Prefer `ed25519` to `rsa` for new keys: shorter, faster, more secure. Always add a passphrase to your private key — it is your last line of defence if the key is stolen.',
        },
      ],
      exercise: {
        instruction: 'Create your SSH key pair, of the type recommended today.',
        hint: 'The key generator (keygen) of SSH, then the `-t` option followed by the type of key the theory advises.',
        successMessage: 'Well done! You have just generated your first SSH key pair.',
      },
    },
    scp: {
      description: 'Transfer files between machines securely',
      blocks: [
        {
          content:
            '`scp` (Secure Copy Protocol) copies files between machines using the SSH protocol. It is the simplest way to transfer files to a remote server without a graphical interface. The first time, it asks you to confirm the server (`yes`), then for your password, unless an SSH key replaces it. And it only writes where your account has the right to. Here the server is simulated: the copy goes without asking anything.',
        },
        {
          content:
            '# Copy a local file to a server\n$ scp Documents/rapport.md user@serveur:/home/user/\n\n# Copy from a server to the local machine\n$ scp user@serveur:/home/user/rapport.md ./\n\n# Copy a whole directory (-r)\n$ scp -r projets/ user@serveur:/var/www/',
          label: 'scp syntax (Linux/macOS/Windows)',
        },
        {
          content:
            '# Copy over a non-standard port\n$ scp -P 2222 Documents/rapport.md user@serveur:/home/user/\n\n# Copy with compression (-C)\n$ scp -C Documents/rapport.md user@serveur:/backup/\n\n# Display the progress (-v verbose)\n$ scp -v Documents/rapport.md user@serveur:/home/user/',
          label: 'Useful options',
        },
        {
          content:
            'Note: lowercase `-p` for `ssh` (port), uppercase `-P` for `scp` (port). This asymmetry is historical.',
          contentByEnv: {
            windows:
              'On Windows 10+, `scp` is available natively. For recurring or complex transfers, `rsync` (via WSL or Git Bash) offers more options: resuming after an interruption, differential synchronisation.',
          },
        },
        {
          content:
            'For recurring transfers or large volumes, prefer `rsync`: `rsync -avz mon-projet/ user@serveur:/var/www/`. It transfers only the modified files and supports resuming.',
        },
      ],
      exercise: {
        instruction: 'Send your file `Documents/notes.txt` to the server `serveur.example.com`, into the `/home/user/` folder. Your account there is called `user`.',
        hint: 'First the file to send, then the destination: the account, an at sign, the server, a colon, then the folder.',
        successMessage: 'Excellent! You can now transfer files securely.',
      },
    },
    ...MISSION_RESEAU_EN,
  },
};
