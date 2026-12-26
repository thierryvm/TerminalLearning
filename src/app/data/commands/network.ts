import type { TerminalState, TerminalEnv, CommandOutput, OutputLine } from './types';
import { homeOf } from './macHome';
import { addressOf, namesAreCut, runDig, runNslookup, runResolveDnsName } from './dns';
import { hostOfUrl, isIPv4, publicAddress, schemeOfUrl } from './publicNames';
import { firstContact, runSshKeyscan } from './remoteHosts';
import { answers, silentPing } from './reach';
import { isOffline } from './activity';
import { askSite, ownServer, refusesHttps, SITE_HOST, type SiteAnswer } from './localSite';


/**
 * Options that take a value, per command: `ssh -p 2222 user@host` connects to
 * user@host, not to « 2222 ». A `--long=value` option carries its own value.
 */
const words = (list: string): Set<string> => new Set(list.split(' '));
const VALUE_OPTIONS: Record<string, Set<string>> = {
  ssh: words('-p -i -l -o -F -J -L -R -D -b -c -E -e -m -O -Q -S -W -w'),
  scp: words('-P -i -o -F -l -c -J -S'),
  curl: words(
    '-w --write-out -o --output -u --user -X --request -H --header -d --data --data-raw --data-binary --data-urlencode --data-ascii --json ' +
    '-F --form -A --user-agent -e --referer -b --cookie -c --cookie-jar -m --max-time --connect-timeout --retry --retry-delay --retry-max-time ' +
    '-x --proxy -U --proxy-user -D --dump-header -T --upload-file -K --config -r --range -C --continue-at -E --cert --cacert --key ' +
    '-z --time-cond -y --speed-time -Y --speed-limit --limit-rate --max-redirs --resolve --connect-to --oauth2-bearer',
  ),
  wget: words(
    '-O --output-document -o --output-file -a --append-output -i --input-file -P --directory-prefix -t --tries -T --timeout --limit-rate ' +
    '-U --user-agent -l --level -w --wait --header -A --accept -R --reject -D --domains -Q --quota -e --execute -B --base ' +
    '--user --password --post-data --post-file --method --body-data --referer',
  ),
};

/** The schemes this `curl` speaks, among those a learner may type. */
const CURL_SCHEMES = new Set(['http', 'https', 'ftp', 'ftps', 'file', 'sftp', 'scp', 'ws', 'wss']);

/** A lesson's own DNS does not cut the learner off: only a name that can never exist fails to connect. */
const noSuchHost = (state: TerminalState, host: string): boolean =>
  host !== '' && addressOf(state, host) === undefined && (namesAreCut(state) || publicAddress(host, state.hostname) === undefined);

/** Every card is off and the learner asks for an address outside: the request cannot leave the machine. */
const cannotLeave = (state: TerminalState, host: string): boolean => {
  const address = isOffline(state) ? addressOf(state, host) : undefined;
  return address !== undefined && !answers(state, address);
};
const portOf = (url: string): string => /^[^/]*:(\d+)/.exec(url.replace(/^[a-z]+:\/\//i, ''))?.[1] ?? (schemeOfUrl(url) === 'https' ? '443' : '80');

/** What `ssh` says of a name that does not exist, as each system words it. */
function unresolved(host: string, env: TerminalEnv): string {
  const why = env === 'windows' ? 'No such host is known. ' : env === 'macos' ? 'nodename nor servname provided, or not known' : 'Name or service not known';
  return `ssh: Could not resolve hostname ${host}: ${why}`;
}

/** The server an `scp` operand names (`bob@serveur:/tmp`); a Windows drive (`C:\`) is not one. */
const scpHost = (operand: string): string | undefined => /^(?:[^/\\:@]+@)?([^/\\:@]{2,}):/.exec(operand)?.[1];

/** The operands, without the options and their values. */
function operands(cmd: string, args: string[]): string[] {
  const withValue = VALUE_OPTIONS[cmd] ?? new Set<string>();
  const list = splitShortOptions(cmd, args);
  const out: string[] = [];
  for (let i = 0; i < list.length; i++) {
    const a = list[i];
    if (a.startsWith('-') && a.length > 1) {
      if (withValue.has(a)) i++;
      continue;
    }
    out.push(a);
  }
  return out;
}

/** `-sSLo fichier` is `-s -S -L -o fichier`, `-XPOST` is `-X POST`. */
function splitShortOptions(cmd: string, args: string[]): string[] {
  const withValue = VALUE_OPTIONS[cmd] ?? new Set<string>();
  return args.flatMap((a, at) => {
    if (!/^-[a-zA-Z]{2,}/.test(a) || withValue.has(args[at - 1])) return [a];
    const out: string[] = [];
    for (let i = 1; i < a.length; i++) {
      out.push(`-${a[i]}`);
      if (withValue.has(`-${a[i]}`)) {
        if (i + 1 < a.length) out.push(a.slice(i + 1));
        break;
      }
    }
    return out;
  });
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
  /** A file or a folder is there. */
  exists: (state: TerminalState, path: string) => boolean;
  isFolder: (state: TerminalState, path: string) => boolean;
  /** Counts text read by the line, and stops the line past the engine's limit. */
  charge: (text: string) => string;
}

/** What a downloaded file holds in the simulator: the server answer, readable with cat. */
function downloadedContent(url: string): string {
  return `{"url":"${url}","status":"ok"}`;
}

const textLines = (text: string): OutputLine[] => (text ? text.split('\n').map((t) => ({ text: t, type: 'output' as const })) : []);

/** curl's progress meter, shown when the body goes to a file. */
function progressMeter(length: number): OutputLine[] {
  const size = String(length).padStart(5);
  return textLines([
    '  % Total    % Received % Xferd  Average Speed   Time    Time     Time  Current',
    '                                 Dload  Upload   Total   Spent    Left  Speed',
    `100 ${size}  100 ${size}    0     0    450      0 --:--:-- --:--:-- --:--:--   450`,
  ].join('\n'));
}

/** curl on the client's site (`-I`, `-i`, `-s`, `-f`, `-o`, `-w "%{http_code}"`), as curl 8.5 prints it. */
function curlSite(args: string[], answer: SiteAnswer, state: TerminalState, save?: SaveDownload, before: string[] = []): CommandOutput {
  const has = (letter: string, long: string) => args.includes(`-${letter}`) || args.includes(long);
  const silent = has('s', '--silent');
  const format = optionValue(args, '-w', '--write-out');
  const written = format ? textLines(format.replace(/%\{http_code\}/g, String(answer.status)).replace(/(\\n)+$/, '')) : [];
  const head = has('I', '--head');
  if (has('f', '--fail') && answer.status >= 400) {
    return {
      lines: [...(head ? textLines([...answer.headers, ''].join('\n')) : []), ...(silent ? [] : [{ text: `curl: (22) The requested URL returned error: ${answer.status}`, type: 'error' as const }]), ...written],
      newState: state, status: 22,
    };
  }
  const text = [...before, ...(head || has('i', '--include') ? [...answer.headers, ''] : []), ...(head || !answer.body ? [] : [answer.body])].join('\n');
  const outFile = optionValue(args, '-o', '--output') ?? (has('O', '--remote-name') ? args.find((a) => a.includes('/'))?.split('/').pop() : undefined);
  if (outFile === undefined) return { lines: [...textLines(text), ...written], newState: state, status: 0 };
  if (outFile === '/dev/null' || /^(\$null|nul)$/i.test(outFile)) return { lines: written, newState: state, status: 0 };
  const saved = outFile && save ? save(state, outFile, text) : { error: 'no name' };
  if ('error' in saved) return { lines: [{ text: 'curl: (23) Failure writing output to destination', type: 'error' }], newState: state, status: 23 };
  return { lines: [...(silent ? [] : progressMeter(text.length + 1)), ...written], newState: saved.state, status: 0 };
}

/** Replies a `ping` shows at most. */
const PING_SHOWN = 10;
const UNIX_TIMES = ['12.3', '11.8', '12.1', '12.6', '11.9'];

/** The last line of an iputils ping: smallest, mean, largest and mean deviation, in milliseconds. */
function roundTrip(times: number[]): string {
  const mean = times.reduce((sum, t) => sum + t, 0) / times.length;
  const deviation = Math.sqrt(times.reduce((sum, t) => sum + (t - mean) ** 2, 0) / times.length);
  return `rtt min/avg/max/mdev = ${[Math.min(...times), mean, Math.max(...times), deviation].map((t) => t.toFixed(3)).join('/')} ms`;
}

export function handleNetwork(cmd: string, args: string[], newState: TerminalState, env: TerminalEnv = 'linux', io?: NetworkIO): CommandOutput {
  const save = io?.save;
  switch (cmd) {
    case 'ping': {
      // The count option takes a number: `ping -c example.com` must not swallow the host.
      const countFlag = env === 'windows' ? '-n' : '-c';
      const at = args.indexOf(countFlag);
      if (at >= 0 && !/^[1-9]\d*$/.test(args[at + 1] ?? '')) {
        const given = args[at + 1];
        const text = env === 'windows' ? `Bad value for option ${countFlag}, valid range is from 1 to 4294967295.`
          : given === undefined ? `ping: option requires an argument -- 'c'`
            : env === 'macos' ? `ping: invalid count of packets to transmit: \`${given}'` : `ping: invalid argument: '${given}'`;
        return { lines: [{ text, type: 'error' }], newState, status: env === 'windows' ? 1 : env === 'macos' ? 64 : given === undefined ? 2 : 1 };
      }
      const host = args.find((a) => !a.startsWith('-') && isNaN(Number(a))) ?? '';
      if (!host) return { lines: [{ text: 'Usage: ping <hostname>', type: 'error' }], newState };
      const ip = addressOf(newState, host);
      if (!ip) {
        const text = env === 'windows' ? `Ping request could not find host ${host}. Please check the name and try again.` : env === 'macos' ? `ping: cannot resolve ${host}: Unknown host` : `ping: ${host}: ${namesAreCut(newState) ? 'Temporary failure in name resolution' : 'Name or service not known'}`;
        return { lines: [{ text, type: 'error' }], newState, status: 2 };
      }
      // `-c 4` (`-n 4` on Windows) sends that many; without it, a few replies stand for the real run.
      const asked = at >= 0 ? Number(args[at + 1]) : undefined;
      const count = Math.min(asked ?? (env === 'windows' ? 4 : 3), PING_SHOWN);
      if (!answers(newState, ip)) return { ...silentPing(host, ip, count, env, isOffline(newState)), newState };
      const note = (text: string) => ({ text, type: 'info' as const });
      const notes = asked !== undefined && asked > PING_SHOWN ? [note(`(simulation : l'affichage s'arrête après ${PING_SHOWN} réponses)`)]
        : env === 'windows' && args.includes('-t') ? [note('(simulation : sur un vrai PC, ping -t continue jusqu\'à Ctrl+C)')] : [];
      const times = [12, 11, 12, 13];
      if (env === 'windows') {
        // Windows ping: its own wording.
        return {
          lines: [
            { text: isIPv4(host) ? `Pinging ${host} with 32 bytes of data:` : `Pinging ${host} [${ip}] with 32 bytes of data:`, type: 'output' },
            ...Array.from({ length: count }, (_, i) => ({ text: `Reply from ${ip}: bytes=32 time=${times[i % times.length]}ms TTL=117`, type: 'output' as const })),
            { text: '', type: 'output' },
            { text: `Ping statistics for ${ip}:`, type: 'output' },
            { text: `    Packets: Sent = ${count}, Received = ${count}, Lost = 0 (0% loss),`, type: 'success' },
            ...notes,
          ],
          newState,
        };
      }
      // Linux (iputils) numbers from 1 and ends with the round-trip times; macOS (BSD) numbers from 0.
      const mac = env === 'macos';
      const replies = Array.from({ length: count }, (_, i) => Number(UNIX_TIMES[i % UNIX_TIMES.length]));
      const source = mac ? host : host === ip ? ip : `${host} (${ip})`;
      return {
        lines: [
          { text: mac ? `PING ${host} (${ip}): 56 data bytes` : `PING ${host} (${ip}) 56(84) bytes of data.`, type: 'output' },
          ...replies.map((time, i) => ({ text: `64 bytes from ${source}: icmp_seq=${mac ? i : i + 1} ttl=54 time=${time} ms`, type: 'output' as const })),
          ...(mac ? [] : [{ text: '', type: 'output' as const }]),
          { text: `--- ${host} ping statistics ---`, type: 'output' },
          { text: `${count} packets transmitted, ${count} received, 0% packet loss${mac ? '' : `, time ${(count - 1) * 1001}ms`}`, type: 'success' },
          ...(mac ? [] : [{ text: roundTrip(replies), type: 'success' as const }]),
          ...notes,
        ],
        newState,
      };
    }

    case 'curl': {
      args = splitShortOptions('curl', args);
      const last = args[args.length - 1] ?? '';
      if (VALUE_OPTIONS.curl.has(last)) {
        return { lines: textLines(`curl: option ${last}: requires parameter\ncurl: try 'curl --help' or 'curl --manual' for more information`).map((l) => ({ ...l, type: 'error' as const })), newState, status: 2 };
      }
      const url = operands('curl', args)[0] ?? '';
      if (!url) return { lines: [{ text: 'Usage: curl [options] <url>', type: 'error' }], newState };
      // `-s` keeps quiet about errors, unless `-S` asks for them back.
      const failed = (status: number, text: string): CommandOutput => ({
        lines: (args.includes('-s') || args.includes('--silent')) && !args.includes('-S') && !args.includes('--show-error')
          ? [] : [{ text: `curl: (${status}) ${text}`, type: 'error' }],
        newState, status,
      });
      const scheme = schemeOfUrl(url);
      if (scheme && !CURL_SCHEMES.has(scheme)) return failed(1, `Protocol "${scheme}" not supported`);
      if (refusesHttps(newState, env, url)) {
        return { lines: [{ text: `curl: (7) Failed to connect to ${SITE_HOST} port 443 after 1 ms: Couldn't connect to server`, type: 'error' }], newState, status: 7 };
      }
      const method = optionValue(args, '-X', '--request')?.toUpperCase() ?? (optionValue(args, '-d', '--data', '--data-raw', '-F', '--form') !== undefined ? 'POST' : 'GET');
      if (ownServer(newState, env, url)?.up === false) return failed(7, `Failed to connect to ${hostOfUrl(url)} port 80 after 0 ms: Couldn't connect to server`);
      const first = askSite(newState, env, url, method);
      if (first) {
        // -L goes where a 301 points; the only one here adds the final `/` of a folder.
        const next = first.status === 301 && (args.includes('-L') || args.includes('--location')) ? askSite(newState, env, `${url}/`) : undefined;
        const site = next ?? first;
        const before = next && args.some((a) => ['-I', '--head', '-i', '--include'].includes(a)) ? [...first.headers, ''] : [];
        return curlSite(args, { ...site, body: io ? io.charge(site.body) : site.body }, newState, save, before);
      }
      if (scheme !== 'file' && noSuchHost(newState, hostOfUrl(url))) return failed(6, `Could not resolve host: ${hostOfUrl(url)}`);
      if (cannotLeave(newState, hostOfUrl(url))) return failed(7, `Failed to connect to ${hostOfUrl(url)} port ${portOf(url)} after 0 ms: Couldn't connect to server`);
      const urlHost = url.replace(/^https?:\/\//, '').split('/')[0] ?? 'server';
      const headers = [
        { text: 'HTTP/2 200', type: 'success' as const },
        ...textLines(`content-type: application/json; charset=utf-8\nserver: ${urlHost}\nx-content-type-options: nosniff`),
      ];
      if (args.includes('-I') || args.includes('--head')) return { lines: headers, newState };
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
        return { lines: progressMeter(body.length), newState: saved.state };
      }
      const withHeaders = args.includes('-i') || args.includes('--include');
      return { lines: [...(withHeaders ? [...headers, { text: '', type: 'output' as const }] : []), { text: body, type: 'output' }], newState };
    }

    case 'wget': {
      // In Windows PowerShell, `wget` is Invoke-WebRequest: it takes the same parameters.
      if (env === 'windows' && args.some((a) => /^-(outfile|uri)$/i.test(a))) return handleNetwork('iwr', args, newState, env, io);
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
      if (refusesHttps(newState, env, url)) {
        return { lines: [{ text: `Connecting to ${SITE_HOST}:443... failed: Connection refused.`, type: 'error' }], newState, status: 4 };
      }
      const site = askSite(newState, env, url);
      if (site && site.status >= 400) {
        const quiet = args.includes('-q') || args.includes('--quiet');
        const stamp = new Date().toISOString().slice(0, 19).replace('T', ' ');
        return {
          lines: quiet ? [] : [
            { text: `HTTP request sent, awaiting response... ${site.status} ${site.reason}`, type: 'output' },
            { text: `${stamp} ERROR ${site.status}: ${site.reason}.`, type: 'error' },
          ],
          newState, status: 8,
        };
      }
      const scheme = schemeOfUrl(url);
      if (scheme && !['http', 'https', 'ftp', 'ftps'].includes(scheme)) {
        return { lines: [{ text: `${url}: Unsupported scheme.`, type: 'error' }], newState, status: 1 };
      }
      const host = hostOfUrl(url);
      if (!site && noSuchHost(newState, host)) {
        const quiet = args.includes('-q') || args.includes('--quiet');
        const stamp = new Date().toISOString().slice(0, 19).replace('T', ' ');
        return {
          lines: quiet ? [] : [
            { text: `--${stamp}--  ${scheme ? url : `http://${url}`}`, type: 'output' },
            { text: `Resolving ${host} (${host})... failed: Name or service not known.`, type: 'output' },
            { text: `wget: unable to resolve host address ‘${host}’`, type: 'error' },
          ],
          newState, status: 4,
        };
      }
      if (cannotLeave(newState, host)) return { lines: [{ text: `Connecting to ${host}:${portOf(url)}... failed: Network is unreachable.`, type: 'error' }], newState, status: 4 };
      const content = site ? (io ? io.charge(site.body) : site.body) : downloadedContent(url);
      // `--spider` only asks whether the page is there: nothing is saved.
      if (args.includes('--spider')) {
        return { lines: args.some((a) => a === '-q' || a === '--quiet') ? [] : textLines('HTTP request sent, awaiting response... 200 OK\nRemote file exists.'), newState, status: 0 };
      }
      const named = optionValue(args, '-O', '--output-document');
      if (named === '-') {
        // `wget -qO- url`: the page goes to the screen (or the pipe), no file.
        return { lines: textLines(content), newState };
      }
      const folder = optionValue(args, '-P', '--directory-prefix');
      const base = named ?? (url.split('?')[0].split('/').pop() || 'index.html');
      const filename = folder && !named ? `${folder.replace(/\/+$/, '')}/${base}` : base;
      let state = newState;
      if (save) {
        const saved = save(newState, filename, content);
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

    // The same request, but the answer alone comes out.
    case 'invoke-restmethod':
    case 'irm': {
      const answer = handleNetwork('iwr', args, newState, env, io);
      const text = (l: string) => l.replace(/^(?:Usage: )?Invoke-WebRequest\b/, (m) => m.replace('Invoke-WebRequest', 'Invoke-RestMethod')).replace(/^Content {11}: /, '');
      return { ...answer, lines: answer.lines.map((l) => ({ ...l, text: text(l.text) })).filter((l) => !/^Status(?:Code {8}|Description ): /.test(l.text)) };
    }

    case 'invoke-webrequest':
    case 'iwr': {
      const lower = args.map((a) => a.toLowerCase());
      const at = (name: string) => { const i = lower.indexOf(name); return i >= 0 ? args[i + 1] : undefined; };
      const outFile = at('-outfile');
      const url = at('-uri') ?? args.find((a, i) => !a.startsWith('-') && !lower[i - 1]?.startsWith('-')) ?? '';
      if (!url) return { lines: [{ text: 'Usage: Invoke-WebRequest -Uri <url>', type: 'error' }], newState };
      if (refusesHttps(newState, env, url)) {
        return { lines: [{ text: `Invoke-WebRequest: Connection refused (${SITE_HOST}:443)`, type: 'error' }], newState, status: 1 };
      }
      const site = askSite(newState, env, url);
      if (site && site.status >= 400) {
        // PowerShell 7.6 shows the text of the error page, without its tags.
        const page = `${site.status} ${site.reason}`;
        return { lines: ['Invoke-WebRequest: ', page, '', page, site.headers[1].replace('Server: ', '')].map((text) => ({ text, type: 'error' as const })), newState, status: 1 };
      }
      const scheme = schemeOfUrl(url);
      if (scheme && !['http', 'https', 'file', 'ftp'].includes(scheme)) {
        return { lines: [{ text: `Invoke-WebRequest: The '${scheme}' scheme is not supported.`, type: 'error' }], newState, status: 1 };
      }
      if (!site && noSuchHost(newState, hostOfUrl(url))) {
        const port = /:(\d+)(?:[/?#]|$)/.exec(url.replace(/^[a-z]+:\/\//i, ''))?.[1] ?? (scheme === 'https' ? '443' : '80');
        return { lines: [{ text: `Invoke-WebRequest: No such host is known. (${hostOfUrl(url)}:${port})`, type: 'error' }], newState, status: 1 };
      }
      if (cannotLeave(newState, hostOfUrl(url))) return { lines: [{ text: `Invoke-WebRequest: A socket operation was attempted to an unreachable network. (${hostOfUrl(url)}:${portOf(url)})`, type: 'error' }], newState, status: 1 };
      const content = site ? (io ? io.charge(site.body) : site.body) : downloadedContent(url);
      if (outFile) {
        let state = newState;
        if (save) {
          const saved = save(newState, outFile, content);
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
          ...textLines(`Content           : ${content}`),
        ],
        newState,
      };
    }

    case 'nslookup':
      return { ...runNslookup(newState, args, env), newState };
    case 'dig':
      return { ...runDig(newState, args), newState };
    case 'resolve-dnsname':
      return { ...runResolveDnsName(newState, args), newState };

    case 'ssh-keyscan':
      return { ...runSshKeyscan(newState, args), newState };

    case 'ssh': {
      const target = operands('ssh', args)[0] ?? '';
      if (!target) return { lines: [{ text: 'Usage: ssh user@hostname', type: 'error' }], newState };
      const asked = firstContact(newState, target);
      if (asked) return { ...asked, newState };
      const host = target.slice(target.indexOf('@') + 1);
      if (noSuchHost(newState, host)) return { lines: [{ text: unresolved(host, env), type: 'error' }], newState, status: 255 };
      if (cannotLeave(newState, host)) return { lines: [{ text: `ssh: connect to host ${host} port 22: Network is unreachable`, type: 'error' }], newState, status: 255 };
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
      const server = target.slice(target.indexOf('@') + 1);
      if (noSuchHost(newState, server)) {
        return { lines: [{ text: `/usr/bin/ssh-copy-id: ERROR: ${unresolved(server, env)}`, type: 'error' }], newState, status: 1 };
      }
      return {
        lines: [
          { text: `/usr/bin/ssh-copy-id: INFO: Source of key(s) to be installed: "${homeOf(env)}/.ssh/id_ed25519.pub"`, type: 'output' },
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
      const missing = files.slice(0, -1).filter((f) => !f.includes(':') && io && !io.exists(newState, f));
      if (missing.length) {
        return { lines: missing.map((f) => ({ text: `scp: stat local "${f}": No such file or directory`, type: 'error' as const })), newState, status: 255 };
      }
      const gone = files.map(scpHost).find((h) => h !== undefined && noSuchHost(newState, h));
      if (gone !== undefined) {
        return { lines: [{ text: unresolved(gone, env), type: 'error' }, { text: 'scp: Connection closed', type: 'error' }], newState, status: 255 };
      }
      const recursive = args.some((a) => /^-[a-zA-Z0-9]*r/.test(a));
      const folder = recursive ? undefined : files.slice(0, -1).find((f) => !f.includes(':') && io?.isFolder(newState, f));
      if (folder !== undefined) {
        const target = files[files.length - 1].replace(/^[^:]*:/, '');
        return { lines: [`scp: local "${folder}" is not a regular file`, `scp: failed to upload file ${folder} to ${target || '.'}`].map((text) => ({ text, type: 'error' as const })), newState, status: 1 };
      }
      // The progress line shows the file name, without its folder.
      const src = (files[0].split(':').pop() ?? files[0]).replace(/\/+$/, '').split('/').pop() || files[0];
      return { lines: [{ text: `${src}      100%  1024   512.0KB/s   00:00`, type: 'success' }], newState };
    }

    default:
      return { lines: [{ text: `${cmd}: commande introuvable.`, type: 'error' }], newState };
  }
}

export const NETWORK_COMMANDS = new Set([
  'ping', 'curl', 'wget', 'invoke-webrequest', 'iwr', 'invoke-restmethod', 'irm',
  'nslookup', 'dig', 'resolve-dnsname', 'ssh', 'ssh-keygen', 'ssh-copy-id', 'ssh-keyscan', 'scp',
]);
