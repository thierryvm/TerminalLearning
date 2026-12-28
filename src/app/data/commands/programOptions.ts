/**
 * The options that the real curl, tar, ssh and scp have. Those this terminal
 * does not play stop the line and say so; the others are wrong, and the program
 * says it in its own words. manualOptions.test.ts holds these lists to those of
 * the manuals.
 */
import { longName, parseOptionList } from './gitOptions';
import type { OutputLine } from './types';

const LISTS = {
  /** Played by curl, or without effect on the answer of a site that is simulated: headers, certificates, proxies. */
  curl: 'o= output= O remote-name L location I head s silent S show-error f fail d= data= X= request= H= header= json= F= form= u= user= w= write-out= i ' +
    'include show-headers k insecure A= user-agent= e= referer= b= cookie= j junk-session-cookies h= help= M manual no-progress-meter N no-buffer data-' +
    'urlencode= data-raw= data-binary= data-ascii= form-string= form-escape q disable g globoff m= max-time= connect-timeout= retry= retry-delay= retry-' +
    'max-time= retry-connrefused retry-all-errors limit-rate= rate= Y= speed-limit= y= speed-time= max-filesize= follow location-trusted max-redirs= ' +
    'post301 post302 post303 compressed tr-encoding ignore-content-length path-as-is request-target= expect100-timeout= 0 http1.0 http1.1 http2 http3 ' +
    'http2-prior-knowledge http3-only http0.9 alt-svc= hsts= anyauth basic digest ntlm negotiate ntlm-wb oauth2-bearer= aws-sigv4= httpsig-key= httpsig-' +
    'keyid= httpsig-algo= httpsig-headers= n netrc netrc-file= netrc-optional disallow-username-in-url delegation= krb= service-name= cacert= capath= ca-' +
    'native dump-ca-embed crlfile= E= cert= cert-type= key= key-type= pass= pubkey= pinnedpubkey= cert-status 1 tlsv1 tlsv1.0 tlsv1.1 tlsv1.2 tlsv1.3 tls-' +
    'max= 2 sslv2 3 sslv3 ciphers= tls13-ciphers= curves= sigalgs= ech= tls-earlydata ssl-sessions= ssl ssl-reqd ssl-allow-beast ssl-auto-client-cert ssl-' +
    'no-revoke ssl-revoke-best-effort no-sessionid no-alpn no-npn false-start egd-file= random-file= metalink engine= tlsuser= tlspassword= tlsauthtype= ' +
    'resolve= connect-to= 4 ipv4 6 ipv6 happy-eyeballs-timeout-ms= interface= local-port= dns-servers= dns-interface= dns-ipv4-addr= dns-ipv6-addr= doh-' +
    'url= doh-insecure doh-cert-status unix-socket= abstract-unix-socket= keepalive-time= keepalive-cnt= no-keepalive tcp-nodelay tcp-fastopen mptcp ip-' +
    'tos= vlan-priority= haproxy-protocol haproxy-clientip= proto= proto-redir= proto-default= x= proxy= noproxy= U= proxy-user= p proxytunnel preproxy= ' +
    'proxy1.0= proxy-http2 proxy-http3 proxy-header= proxy-anyauth proxy-basic proxy-digest proxy-negotiate proxy-ntlm proxy-service-name= proxy-insecure ' +
    'proxy-ca-native proxy-cacert= proxy-capath= proxy-crlfile= proxy-cert= proxy-cert-type= proxy-key= proxy-key-type= proxy-pass= proxy-pinnedpubkey= ' +
    'proxy-ciphers= proxy-tls13-ciphers= proxy-tlsv1 proxy-tlsuser= proxy-tlspassword= proxy-tlsauthtype= proxy-ssl-allow-beast proxy-ssl-auto-client-cert ' +
    'suppress-connect-headers socks4= socks4a= socks5= socks5-hostname= socks5-basic socks5-gssapi socks5-gssapi-nec socks5-gssapi-service= P= ftp-port= ' +
    'ftp-pasv ftp-pret ftp-skip-pasv-ip disable-epsv disable-eprt ftp-create-dirs ftp-method= ftp-account= ftp-alternative-to-user= ftp-ssl-control ftp-' +
    'ssl-ccc ftp-ssl-ccc-mode= hostpubmd5= hostpubsha256= knownhosts= compressed-ssh mail-from= mail-rcpt= mail-auth= mail-rcpt-allowfails login-options= ' +
    'sasl-authzid= sasl-ir tftp-blksize= tftp-no-options',
  curlUnplayed: 'v verbose c= cookie-jar= V version C= continue-at= J remote-header-name remote-name-all output-dir= create-dirs create-file-mode= no-clobber skip-' +
    'existing out-null remove-on-error R remote-time xattr D= dump-header= stderr= # progress-bar styled-output G get url-query= T= upload-file= upload-' +
    'flags= a append crlf url= K= config= variable= : next Z parallel parallel-max= parallel-max-host= parallel-immediate fail-early fail-with-body ' +
    'libcurl= r= range= z= time-cond= etag-save= etag-compare= raw ipfs-gateway= l list-only Q= quote= B use-ascii t= telnet-option= trace= trace-ascii= ' +
    'trace-time trace-ids trace-config=',
  gnuTar: 'r append u update A catenate concatenate d diff compare delete test-label ? usage version show-defaults a auto-compress no-auto-compress j bzip2 J xz ' +
    'zstd Z compress uncompress lzma lzop lzip I use-compress-program T files-from null no-null verbatim-files-from no-verbatim-files-from unquote no-' +
    'unquote add-file X exclude-from exclude-vcs exclude-vcs-ignores exclude-ignore exclude-ignore-recursive exclude-backups exclude-caches exclude-caches-' +
    'under exclude-caches-all exclude-tag exclude-tag-under exclude-tag-all recursion no-recursion one-file-system h dereference hard-dereference N newer ' +
    'after-date newer-mtime P absolute-names sort ignore-failed-read remove-files l check-links w interactive confirmation strip-components O to-stdout to-' +
    'command one-top-level transform xform m touch overwrite overwrite-dir no-overwrite-dir U unlink-first recursive-unlink skip-old-files keep-newer-files ' +
    'keep-directory-symlink delay-directory-restore no-delay-directory-restore K starting-file occurrence wildcards no-wildcards wildcards-match-slash no-' +
    'wildcards-match-slash anchored no-anchored ignore-case no-ignore-case same-owner no-same-owner no-same-permissions numeric-owner owner group owner-map ' +
    'group-map mode mtime clamp-mtime atime-preserve acls no-acls xattrs no-xattrs xattrs-include xattrs-exclude selinux no-selinux H format posix old-' +
    'archive portability o pax-option V label S sparse sparse-version hole-detection g listed-incremental level G incremental check-device no-check-device ' +
    'W verify backup suffix i ignore-zeros b blocking-factor B read-full-records record-size M multi-volume L tape-length F info-script new-volume-script ' +
    'volno-file n seek no-seek force-local rsh-command rmt-command restrict s preserve-order same-order totals checkpoint checkpoint-action full-time utc ' +
    'index-file R block-number show-omitted-dirs show-transformed-names show-stored-names show-snapshot-field-ranges quoting-style quote-chars no-quote-chars warning ignore-command-' +
    'error no-ignore-command-error',
  bsdTar: 'insecure r append u update version a auto-compress j bzip bzip2 bunzip2 y J xz zstd Z compress uncompress lzma lzop lzip lz4 lrzip grzip uuencode ' +
    'b64encode use-compress-program options passphrase T files-from I null X exclude-from exclude-vcs include n norecurse no-recursion one-file-system h L ' +
    'dereference H newer newer-mtime older older-mtime newer-than newer-mtime-than older-than older-mtime-than nodump P absolute-paths l check-links w ' +
    'interactive confirmation strip-components O to-stdout s m modification-time U unlink unlink-first keep-newer-files safe-writes no-safe-writes chroot q ' +
    'fast-read same-owner no-same-owner no-same-permissions numeric-owner owner group uid uname gid gname mode mtime clamp-mtime acls no-acls xattrs no-' +
    'xattrs fflags no-fflags clear-nochange-fflags mac-metadata no-mac-metadata hfsCompression nopreserveHFSCompression format posix o S read-sparse no-' +
    'read-sparse ignore-zeros b block-size B read-full-blocks totals',
};

const CURL = parseOptionList(LISTS.curl);
const CURL_ALL = parseOptionList(`${LISTS.curl} ${LISTS.curlUnplayed}`);
const dashed = (name: string) => `${name.length > 1 ? '--' : '-'}${name}`;
/** The options of curl whose value is the next word, as they are typed. */
export const CURL_VALUED: ReadonlySet<string> = new Set([...CURL_ALL].filter(([, value]) => value).map(([name]) => dashed(name)));

const note = (option: string, cmd: string): OutputLine[] => [{ text: `L'option ${option} de ${cmd} n'est pas simulée dans ce terminal d'entraînement.`, type: 'info' }];

/** The words of curl, letters apart and short names in full (`--loc`), or what stops the line. */
export function readCurlOptions(typedArgs: readonly string[]): { args: string[] } | { lines: OutputLine[]; status: number } {
  const args = [...typedArgs];
  const out: string[] = [];
  for (let i = 0; i < args.length; i++) {
    if (args[i] === '--') return { args: [...out, ...args.slice(i + 1)] };
    // `-m5`, `-o/dev/null`, `-4s`: a letter, then its value or the next letter.
    if (/^-[^-]./.test(args[i])) {
      const [, letter, rest] = /^-(.)(.*)$/s.exec(args[i])!;
      args.splice(i, 1, `-${letter}`, CURL_ALL.get(letter) ? rest : `-${rest}`);
    }
    const arg = args[i];
    if (!/^-./.test(arg)) { out.push(arg); continue; }
    const typed = arg.replace(/^--?/, '');
    // `--no-location` cancels `--location`: nothing to do, as long as curl has it.
    const cancelled = !CURL_ALL.has(typed) && CURL_ALL.get(typed.replace(/^no-/, '')) === '';
    const name = arg.startsWith('--') && !cancelled ? longName(typed, CURL_ALL, true) : CURL_ALL.has(typed) || cancelled ? typed : undefined;
    if (typeof name !== 'string') return {
      lines: [`curl: option ${arg}: is ${name ? 'ambiguous' : 'unknown'}`, "curl: try 'curl --help' or 'curl --manual' for more information"].map((text) => ({ text, type: 'error' })), status: 2,
    };
    if (cancelled) continue;
    if (!CURL.has(name)) return { lines: note(dashed(name), 'curl'), status: 1 };
    out.push(dashed(name));
    if (CURL.get(name) && i + 1 < args.length) out.push(args[++i]);
  }
  return { args: out };
}

const TAR = { gnu: new Set(LISTS.gnuTar.split(' ')), bsd: new Set(LISTS.bsdTar.split(' ')) };
/** What only one of the two tars has, among the names this terminal plays. */
const GNU_ONLY = new Set(['get', 'ungzip']);
/** Every long name of this tar: `played`, then the others. */
export const tarNames = (gnu: boolean, played: string[]): ReadonlySet<string> =>
  new Set([...played.filter((n) => (gnu ? n !== 'cd' : !GNU_ONLY.has(n))), ...[...TAR[gnu ? 'gnu' : 'bsd']].filter((n) => n.length > 1)]);
/** An option of the real tar that is not played here. */
export const tarHas = (name: string, gnu: boolean): boolean => TAR[gnu ? 'gnu' : 'bsd'].has(name);

/** What ssh and scp read, as in their source: a letter, then `:` when a value follows. */
const LETTERS = { ssh: '1246ab:c:e:fgi:kl:m:no:p:qstvxyAB:CD:E:F:GI:J:KL:MNO:P:Q:R:S:TVw:W:XY', scp: '12346ABCTdfOpqRrstvD:F:J:M:P:S:c:i:l:o:X:' };
/** Those that would show something else than the connection: a version, details, a list. */
const SHOWN = { ssh: 'vVGQ', scp: 'v' };
export const valuedLetters = (cmd: 'ssh' | 'scp'): ReadonlySet<string> => new Set([...LETTERS[cmd].matchAll(/([A-Za-z0-9]):/g)].map((m) => `-${m[1]}`));

/** What stops a line of ssh or scp before the machine is looked for. The words after the first name are a command for the other machine. */
export function readSshOptions(cmd: 'ssh' | 'scp', args: readonly string[]): { lines: OutputLine[]; status: number } | null {
  const known = LETTERS[cmd];
  for (let i = 0; i < args.length && args[i] !== '--'; i++) {
    if (!/^-./.test(args[i])) { if (cmd === 'ssh' && i > 0) break; continue; }
    for (let at = 1; at < args[i].length; at++) {
      const letter = args[i][at];
      const place = letter === ':' ? -1 : known.indexOf(letter);
      if (place < 0) return { lines: [{ text: `unknown option -- ${letter}`, type: 'error' }, { text: `Toutes les options de ${cmd} : ${cmd} sans rien derrière en rappelle la liste.`, type: 'info' }], status: cmd === 'ssh' ? 255 : 1 };
      if (SHOWN[cmd].includes(letter)) return { lines: note(`-${letter}`, cmd), status: 1 };
      if (known[place + 1] === ':') { if (at === args[i].length - 1) i++; break; }
    }
  }
  return null;
}
