import type { TerminalState, TerminalEnv, CommandOutput } from './types';

const IPV4 = /^\d{1,3}(?:\.\d{1,3}){3}$/;

/** A stable address per host, so the output reads like the lessons. An address stays itself. */
function fakeIp(host: string): string {
  if (IPV4.test(host)) return host;
  return host === 'google.com' ? '142.250.74.46' : '93.184.216.34';
}

/**
 * Options that take a value, per command: `ssh -p 2222 user@host` connects to
 * user@host, not to « 2222 ». A `--long=value` option carries its own value.
 */
const VALUE_OPTIONS: Record<string, Set<string>> = {
  ssh: new Set(['-p', '-i', '-l', '-o', '-F', '-J', '-L', '-R', '-D', '-b', '-c', '-E', '-e', '-m', '-O', '-Q', '-S', '-W', '-w']),
  scp: new Set(['-P', '-i', '-o', '-F', '-l', '-c', '-J', '-S']),
  curl: new Set(['-w', '--write-out', '-o', '--output', '-u', '--user', '-X', '--request', '-H', '--header', '-d', '--data', '--data-raw', '-F', '--form', '-A', '--user-agent', '-e', '--referer', '-b', '--cookie', '-c', '--cookie-jar', '-m', '--max-time', '-x', '--proxy']),
  wget: new Set(['-O', '--output-document', '-o', '--output-file', '-i', '--input-file', '-P', '--directory-prefix', '-t', '--tries', '-T', '--timeout', '--limit-rate', '-U', '--user-agent']),
};

/** The operands, without the options and their values. */
function operands(cmd: string, args: string[]): string[] {
  const withValue = VALUE_OPTIONS[cmd] ?? new Set<string>();
  const out: string[] = [];
  for (let i = 0; i < args.length; i++) {
    const a = args[i];
    if (a.startsWith('-') && a.length > 1) {
      if (withValue.has(a)) i++;
      continue;
    }
    out.push(a);
  }
  return out;
}

/** The value of an option (`-o fichier.json`, `--output fichier.json`, `--output=fichier.json`). */
function optionValue(args: string[], ...names: string[]): string | undefined {
  for (let i = 0; i < args.length; i++) {
    if (names.includes(args[i])) return args[i + 1];
    const long = names.find((n) => n.startsWith('--') && args[i].startsWith(`${n}=`));
    if (long) return args[i].slice(long.length + 1);
  }
  return undefined;
}

/** Saves a downloaded file in the learner's folder (`wget`, `curl -o`, `Invoke-WebRequest -OutFile`). */
export type SaveDownload = (state: TerminalState, file: string, content: string) => { state: TerminalState } | { error: string };

/** Files the network commands read and write (`wget -i liste.txt` reads its URLs from a file). */
export interface NetworkIO {
  save: SaveDownload;
  /** The text of a file, or null when it cannot be read. */
  read: (state: TerminalState, file: string) => string | null;
}

/** What a downloaded file holds in the simulator: the server answer, readable with cat. */
function downloadedContent(url: string): string {
  return `{"url":"${url}","status":"ok"}`;
}

export function handleNetwork(cmd: string, args: string[], newState: TerminalState, env: TerminalEnv = 'linux', io?: NetworkIO): CommandOutput {
  const save = io?.save;
  switch (cmd) {
    case 'ping': {
      const host = args.find((a) => !a.startsWith('-') && isNaN(Number(a))) ?? '';
      if (!host) return { lines: [{ text: 'Usage: ping <hostname>', type: 'error' }], newState };
      if (env === 'windows') {
        // Windows ping: 4 echo requests, its own wording.
        const ip = fakeIp(host);
        return {
          lines: [
            { text: IPV4.test(host) ? `Pinging ${host} with 32 bytes of data:` : `Pinging ${host} [${ip}] with 32 bytes of data:`, type: 'output' },
            ...[12, 11, 12, 13].map((ms) => ({ text: `Reply from ${ip}: bytes=32 time=${ms}ms TTL=117`, type: 'output' as const })),
            { text: '', type: 'output' },
            { text: `Ping statistics for ${ip}:`, type: 'output' },
            { text: '    Packets: Sent = 4, Received = 4, Lost = 0 (0% loss),', type: 'success' },
          ],
          newState,
        };
      }
      return {
        lines: [
          { text: `PING ${host}: 56 data bytes`, type: 'output' },
          { text: `64 bytes from ${host}: icmp_seq=0 ttl=54 time=12.3 ms`, type: 'output' },
          { text: `64 bytes from ${host}: icmp_seq=1 ttl=54 time=11.8 ms`, type: 'output' },
          { text: `64 bytes from ${host}: icmp_seq=2 ttl=54 time=12.1 ms`, type: 'output' },
          { text: `--- ${host} ping statistics ---`, type: 'output' },
          { text: '3 packets transmitted, 3 received, 0% packet loss', type: 'success' },
        ],
        newState,
      };
    }

    case 'curl': {
      const url = operands('curl', args)[0] ?? '';
      if (!url) return { lines: [{ text: 'Usage: curl [options] <url>', type: 'error' }], newState };
      const urlHost = url.replace(/^https?:\/\//, '').split('/')[0] ?? 'server';
      if (args.includes('-I') || args.includes('--head')) {
        return {
          lines: [
            { text: 'HTTP/2 200', type: 'success' },
            { text: 'content-type: application/json; charset=utf-8', type: 'output' },
            { text: `server: ${urlHost}`, type: 'output' },
            { text: 'x-content-type-options: nosniff', type: 'output' },
          ],
          newState,
        };
      }
      const body = downloadedContent(url);
      // -o file / -O (the name at the end of the URL): the body goes to a file, curl shows its progress meter.
      const outFile = optionValue(args, '-o', '--output')
        ?? (args.includes('-O') || args.includes('--remote-name') ? url.split('?')[0].split('/').pop() || '' : undefined);
      if (outFile !== undefined && (outFile === '/dev/null' || /^(\$null|nul)$/i.test(outFile))) {
        // Thrown away: only what -w asks for is printed (`-w "%{http_code}"`).
        const format = optionValue(args, '-w', '--write-out');
        return { lines: format ? [{ text: format.replace(/%\{http_code\}/g, '200').replace(/\\n/g, ''), type: 'output' }] : [], newState };
      }
      if (outFile !== undefined && save) {
        if (!outFile) return { lines: [{ text: 'curl: (23) Remote file name has no length', type: 'error' }], newState, status: 23 };
        const saved = save(newState, outFile, body);
        if ('error' in saved) return { lines: [{ text: `curl: (23) Failure writing output to destination, passed ${body.length} returned 0`, type: 'error' }], newState, status: 23 };
        const size = String(body.length).padStart(5);
        return {
          lines: [
            { text: '  % Total    % Received % Xferd  Average Speed   Time    Time     Time  Current', type: 'output' },
            { text: '                                 Dload  Upload   Total   Spent    Left  Speed', type: 'output' },
            { text: `100 ${size}  100 ${size}    0     0    450      0 --:--:-- --:--:-- --:--:--   450`, type: 'output' },
          ],
          newState: saved.state,
        };
      }
      return { lines: [{ text: body, type: 'output' }], newState };
    }

    case 'wget': {
      // `-qO-` is `-q -O -`: split clustered short options, the value of -O may be glued on.
      args = args.flatMap((a) => {
        const m = /^-([a-zA-Z]*)O(.*)$/.exec(a);
        if (!m || a.startsWith('--')) return [a];
        return [...m[1].split('').map((f) => `-${f}`), '-O', ...(m[2] ? [m[2]] : [])];
      });
      const inputFile = optionValue(args, '-i', '--input-file');
      if (inputFile !== undefined) {
        // One URL per line; each one is downloaded like `wget <url>`.
        const listed = io?.read(newState, inputFile);
        if (listed == null) {
          return {
            lines: [
              { text: `${inputFile}: No such file or directory`, type: 'error' },
              { text: `No URLs found in ${inputFile}.`, type: 'error' },
            ],
            newState,
          };
        }
        const urls = listed.split('\n').map((l) => l.trim()).filter((l) => /^https?:\/\//.test(l));
        if (!urls.length) return { lines: [{ text: `No URLs found in ${inputFile}.`, type: 'error' }], newState };
        let state = newState;
        const lines: CommandOutput['lines'] = [];
        for (const u of urls) {
          const r = handleNetwork('wget', [u], state, env, io);
          state = r.newState;
          lines.push(...r.lines);
        }
        lines.push({ text: `Downloaded: ${urls.length} files`, type: 'success' });
        return { lines, newState: state };
      }
      const url = operands('wget', args)[0] ?? '';
      if (!url) return { lines: [{ text: 'Usage: wget <url>', type: 'error' }], newState };
      const named = optionValue(args, '-O', '--output-document');
      if (named === '-') {
        // `wget -qO- url`: the page goes to the screen (or the pipe), no file.
        return { lines: [{ text: downloadedContent(url), type: 'output' }], newState };
      }
      const folder = optionValue(args, '-P', '--directory-prefix');
      const base = named ?? (url.split('?')[0].split('/').pop() || 'index.html');
      const filename = folder && !named ? `${folder.replace(/\/+$/, '')}/${base}` : base;
      let state = newState;
      if (save) {
        const saved = save(newState, filename, downloadedContent(url));
        if ('error' in saved) return { lines: [{ text: `${filename}: ${saved.error}`, type: 'error' }], newState, status: 1 };
        state = saved.state;
      }
      if (args.includes('-b') || args.includes('--background')) {
        return {
          lines: [
            { text: 'Continuing in background, pid 4321.', type: 'output' },
            { text: "Output will be written to 'wget-log'.", type: 'output' },
          ],
          newState: state,
        };
      }
      return {
        lines: [
          { text: `Connecting to ${url.split('/')[2] ?? 'host'}... connected.`, type: 'output' },
          { text: 'HTTP request sent, awaiting response... 200 OK', type: 'success' },
          { text: `Saving to: '${filename}'`, type: 'output' },
          { text: `'${filename}' saved [1024]`, type: 'success' },
        ],
        newState: state,
      };
    }

    case 'invoke-webrequest':
    case 'iwr': {
      const lower = args.map((a) => a.toLowerCase());
      const at = (name: string) => { const i = lower.indexOf(name); return i >= 0 ? args[i + 1] : undefined; };
      const outFile = at('-outfile');
      const url = at('-uri') ?? args.find((a, i) => !a.startsWith('-') && !lower[i - 1]?.startsWith('-')) ?? '';
      if (!url) return { lines: [{ text: 'Usage: Invoke-WebRequest -Uri <url>', type: 'error' }], newState };
      if (outFile) {
        let state = newState;
        if (save) {
          const saved = save(newState, outFile, downloadedContent(url));
          if ('error' in saved) return { lines: [{ text: `Invoke-WebRequest: ${saved.error}`, type: 'error' }], newState, status: 1 };
          state = saved.state;
        }
        return {
          lines: [
            { text: `Downloading ${url}...`, type: 'output' },
            { text: `Content saved to '${outFile}'`, type: 'success' },
          ],
          newState: state,
        };
      }
      return {
        lines: [
          { text: 'StatusCode        : 200', type: 'output' },
          { text: 'StatusDescription : OK', type: 'output' },
          { text: `Content           : {"url":"${url}","status":"ok"}`, type: 'output' },
        ],
        newState,
      };
    }

    case 'nslookup': {
      const host = args[0] ?? '';
      if (!host) return { lines: [{ text: 'Usage: nslookup <hostname>', type: 'error' }], newState };
      return {
        lines: [
          { text: 'Server:  8.8.8.8', type: 'output' },
          { text: 'Address: 8.8.8.8#53', type: 'output' },
          { text: 'Non-authoritative answer:', type: 'output' },
          { text: `Name: ${host}`, type: 'output' },
          { text: 'Address: 142.250.74.46', type: 'output' },
        ],
        newState,
      };
    }

    case 'dig': {
      const host = args.find((a) => !a.startsWith('+') && !a.startsWith('@')) ?? '';
      if (!host) return { lines: [{ text: 'Usage: dig <hostname>', type: 'error' }], newState };
      if (args.includes('+short')) return { lines: [{ text: fakeIp(host), type: 'output' }], newState };
      return {
        lines: [
          { text: `; <<>> DiG 9.18.1 <<>> ${host}`, type: 'output' },
          { text: ';; ANSWER SECTION:', type: 'output' },
          { text: `${host}. 299 IN A ${fakeIp(host)}`, type: 'output' },
          { text: ';; Query time: 12 msec', type: 'output' },
          { text: ';; SERVER: 8.8.8.8#53', type: 'output' },
        ],
        newState,
      };
    }

    case 'resolve-dnsname': {
      const host = args.find((a) => !a.startsWith('-')) ?? '';
      if (!host) return { lines: [{ text: 'Usage: Resolve-DnsName <hostname>', type: 'error' }], newState };
      return {
        lines: [
          { text: 'Name                           Type TTL  Section IPAddress', type: 'output' },
          { text: '----                           ---- ---  ------- ---------', type: 'output' },
          { text: `${host.padEnd(31)}A    299  Answer  142.250.74.46`, type: 'output' },
        ],
        newState,
      };
    }

    case 'ssh': {
      const target = operands('ssh', args)[0] ?? '';
      if (!target) return { lines: [{ text: 'Usage: ssh user@hostname', type: 'error' }], newState };
      return {
        lines: [
          { text: `ssh: connexion simulée vers ${target}`, type: 'info' },
          { text: '(Dans un vrai terminal, vous seriez connecté à l\'hôte distant)', type: 'info' },
        ],
        newState,
      };
    }

    case 'ssh-copy-id': {
      // A shell script shipped with OpenSSH on Linux and macOS, not with Windows' OpenSSH.
      if (env === 'windows') {
        return { lines: [{ text: "ssh-copy-id: The term 'ssh-copy-id' is not recognized as a name of a cmdlet, function, script file, or executable program.", type: 'error' }], newState };
      }
      const target = args.find((a) => !a.startsWith('-') && a.includes('@')) ?? args.find((a) => !a.startsWith('-'));
      if (!target) return { lines: [{ text: 'Usage: /usr/bin/ssh-copy-id [-i [identity_file]] [-p port] [user@]hostname', type: 'error' }], newState };
      return {
        lines: [
          { text: '/usr/bin/ssh-copy-id: INFO: Source of key(s) to be installed: "/home/user/.ssh/id_ed25519.pub"', type: 'output' },
          { text: '/usr/bin/ssh-copy-id: INFO: attempting to log in with the new key(s), to filter out any that are already installed', type: 'output' },
          { text: '/usr/bin/ssh-copy-id: INFO: 1 key(s) remain to be installed -- if you are prompted now it is to install the new keys', type: 'output' },
          { text: `${target}'s password: (simulé)`, type: 'output' },
          { text: '', type: 'output' },
          { text: 'Number of key(s) added: 1', type: 'success' },
          { text: '', type: 'output' },
          { text: `Now try logging into the machine, with: "ssh '${target}'"`, type: 'output' },
          { text: 'and check to make sure that only the key(s) you wanted were added.', type: 'output' },
        ],
        newState,
      };
    }

    case 'scp': {
      if (args.length < 2) return { lines: [{ text: 'Usage: scp <source> user@host:<dest>', type: 'error' }], newState };
      const files = operands('scp', args);
      if (files.length < 2) return { lines: [{ text: 'usage: scp [-346ABCOpqRrsTv] [-c cipher] [-D sftp_server_path] [-F ssh_config] [-i identity_file] [-J destination] [-l limit] [-o ssh_option] [-P port] [-S program] [-X sftp_option] source ... target', type: 'error' }], newState, status: 1 };
      // The progress line shows the file name, without its folder.
      const src = (files[0].split(':').pop() ?? files[0]).replace(/\/+$/, '').split('/').pop() || files[0];
      return { lines: [{ text: `${src}      100%  1024   512.0KB/s   00:00`, type: 'success' }], newState };
    }

    default:
      return { lines: [{ text: `${cmd}: commande introuvable.`, type: 'error' }], newState };
  }
}

export const NETWORK_COMMANDS = new Set([
  'ping', 'curl', 'wget', 'invoke-webrequest', 'iwr',
  'nslookup', 'dig', 'resolve-dnsname', 'ssh', 'ssh-keygen', 'ssh-copy-id', 'scp',
]);
