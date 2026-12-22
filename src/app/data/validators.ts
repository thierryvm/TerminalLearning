import type { EnvId } from './curriculum';

export type ValidateFn = (command: string, env?: EnvId) => boolean;

/**
 * Runs an exercise validator on what the learner typed. PowerShell accepts `\`
 * and `/` as path separators, so on Windows `documents\notes.txt` counts the
 * same as the `documents/notes.txt` the validators are written with.
 */
export function exerciseAccepts(validate: ValidateFn, command: string, env: EnvId): boolean {
  return validate(env === 'windows' ? command.replace(/\\/g, '/') : command, env);
}

/**
 * `./documents/notes.txt`, `~/documents/notes.txt`, the absolute path and the
 * quoted path name the same file as `documents/notes.txt` from the home
 * directory, where every exercise starts. A learner who types the longer form
 * is right, so the path validators read the command without them. (The exercise still fails if the command
 * prints an error, e.g. a relative path typed from another directory.)
 */
const plainPaths = (c: string): string =>
  c.replace(/([\s(])(["']?)(?:\.\/|~\/|\$home\/|\/home\/user\/|c:\/users\/user\/)(?=[\w.])/g, '$1$2').replace(/(["'])([\w./-]+)\1/g, '$2');

export const validateOrientation: ValidateFn = (cmd) => {
  const c = cmd.trim().toLowerCase();
  // The lesson teaches "how to find help", not one exact command. Accept the
  // help-seeking commands the SIMULATOR actually runs: `help` / `help <cmd>`
  // (in-sim command list) and `man` / `man <cmd>` (simulated manual). A learner
  // typing `help ls` (shown in the lesson tip) or `man ls` is doing exactly what
  // the lesson asks — the previous `=== 'help'` rejected them.
  // `whatis` / `apropos` / `<cmd> --help` are described as real-terminal tools
  // but terminalEngine does NOT execute them (they hit "commande introuvable"),
  // so they are intentionally NOT accepted — validating on an error output would
  // be incoherent. Engine support verified: terminalEngine.ts `case 'help'` +
  // `case 'man'` (env-agnostic in the sim).
  return c === 'help' || /^help\s+\S/.test(c) || c === 'man' || /^man\s+\S/.test(c);
};

export const validatePwd: ValidateFn = (cmd, env) => {
    const c = cmd.trim().toLowerCase();
    if (env === 'windows') return ['get-location', 'gl', 'pwd'].includes(c);
    return c === 'pwd';
  };

export const validateLs: ValidateFn = (cmd, env) => {
    const c = cmd.trim().toLowerCase();
    if (env === 'windows') return /^(get-childitem|gci|dir|ls)(\s+-[a-z]+)*(\s+[.~]\/?)?$/.test(c);
    // The current directory: `ls projets` lists another one.
    return /^ls(\s+-[\w-]+)*(\s+[.~]\/?)?$/.test(c);
  };

export const validateLsLa: ValidateFn = (cmd, env) => {
    const c = cmd.trim().toLowerCase();
    if (env === 'windows') return /^(get-childitem|gci|dir|ls)\s(.*\s)?-force(\s|$)/.test(c);
    // `-l` and `-a` in any order, together or apart, with other display options (`-lha`).
    const options = /^ls((?:\s+-[a-z]+)+)(\s+[.~]\/?)?$/.exec(c)?.[1] ?? '';
    return options.includes('l') && options.includes('a');
  };

export const validateCommandAnatomy: ValidateFn = (cmd, env) => {
    const c = cmd.trim().toLowerCase();
    // The "Anatomie d'une commande" lesson asks the learner to open the manual of
    // the command that lists a directory, to discover its options. Accept `man <cmd>` (engine-supported on
    // every env today) plus forward-compatible forms for PR #5 (help/man
    // OS-specific): `get-help <cmd>` on Windows, and `<cmd> --help` / `-?` / `/?`.
    if (env === 'windows') {
      return /^(get-help|man|help)\s+(get-childitem|gci|dir|ls)(\s+-(full|detailed|examples))?$/.test(c) || /^(get-childitem|gci|dir|ls)\s+(--help|-\?|\/\?)$/.test(c);
    }
    return c === 'man ls' || c === 'ls --help';
  };

export const validateCd: ValidateFn = (cmd, env) => {
    // Tolerate a trailing slash — the terminal's Tab-completion appends `/` to a
    // directory, so a learner who tab-completes types `cd documents/` (3 OS).
    const c = plainPaths(cmd.trim().toLowerCase()).replace(/\/+$/, '');
    if (env === 'windows') return ['cd documents', 'set-location documents', 'sl documents'].includes(c);
    return c === 'cd documents';
  };

export const validateMkdir: ValidateFn = (cmd, env) => {
    const c = plainPaths(cmd.trim().toLowerCase()).replace(/\/+$/, '');
    if (env === 'windows') {
      // `mkdir test`, or New-Item with the directory type and the name `test`
      // (parameters in any order). The former `.*test` accepted `mkdir contest`.
      return /^(mkdir|md)\s+test$/.test(c) ||
        (/^(new-item|ni)\s/.test(c) && /\s-itemtype\s+directory(\s|$)/.test(c) && /\s(-name\s+|-path\s+)?["']?test["']?(\s|$)/.test(c));
    }
    return /^mkdir\s+(-p\s+)?test$/.test(c);
  };

export const validateTouch: ValidateFn = (cmd, env) => {
    const c = plainPaths(cmd.trim().toLowerCase());
    if (env === 'windows') return (/^(new-item|ni)\s(.*\s)?memo\.txt(\s|$)/.test(c) && !/\s-itemtype\s+d/.test(c)) || c === 'touch memo.txt';
    return c === 'touch memo.txt';
  };

export const validateCp: ValidateFn = (cmd, env) => {
    const c = plainPaths(cmd.trim().toLowerCase());
    // Anchored at the end: `notes-copy.txtx` is another file.
    if (env === 'windows') return /^(copy-item|cpi|copy|cp)\s+(-path\s+)?documents\/notes\.txt\s+(-destination\s+)?documents\/notes-copy\.txt(\s+-force)?$/.test(c);
    return /^cp\s+(-[vin]\s+)?documents\/notes\.txt\s+documents\/notes-copy\.txt$/.test(c);
  };

export const validateMv: ValidateFn = (cmd, env) => {
    const c = plainPaths(cmd.trim().toLowerCase());
    // Anchored at the end: `rapport-final.mdx` is another file.
    if (env === 'windows') return /^(move-item|mi|move|mv)\s+(-path\s+)?documents\/rapport\.md\s+(-destination\s+)?documents\/rapport-final\.md(\s+-force)?$/.test(c);
    return /^mv\s+(-[vin]\s+)?documents\/rapport\.md\s+documents\/rapport-final\.md$/.test(c);
  };

export const validateRm: ValidateFn = (cmd, env) => {
    const c = plainPaths(cmd.trim().toLowerCase());
    // `-WhatIf` only says what would happen: the file is still there.
    if (env === 'windows') return /^(remove-item|ri|del|erase|rm)\s+(-path\s+)?documents\/notes\.txt(\s+-force)?$/.test(c);
    return /^rm\s+(-[fv]+\s+)?documents\/notes\.txt$/.test(c);
  };

export const validateCat: ValidateFn = (cmd, env) => {
    const c = plainPaths(cmd.trim().toLowerCase());
    if (env === 'windows') return /^(get-content|gc|cat|type)\s+(-path\s+)?documents\/notes\.txt(\s+-raw)?$/.test(c);
    return /^cat\s+(-n\s+)?documents\/notes\.txt$/.test(c);
  };

export const validateHeadTail: ValidateFn = (cmd, env) => {
    const c = plainPaths(cmd.trim().toLowerCase());
    if (env === 'windows') {
      return /^(get-content|gc|cat|type)\s+(-path\s+)?documents\/rapport\.md\s*\|\s*(select-object|select)\s+-first\s+3$/.test(c) ||
        /^(get-content|gc|cat|type)\s+(-path\s+)?documents\/rapport\.md\s+-(totalcount|head|first)\s+3$/.test(c) ||
        /^(get-content|gc|cat|type)\s+-(totalcount|head|first)\s+3\s+(-path\s+)?documents\/rapport\.md$/.test(c) || c === 'head -n 3 documents/rapport.md';
    }
    return /^head\s+(-n\s*3|-3)\s+documents\/rapport\.md$/.test(c);
  };

export const validateGrep: ValidateFn = (cmd, env) => {
    // The pattern keeps its own `./`: only the file is read by `plainPaths`'s rules.
    const c = cmd.trim().toLowerCase();
    if (env === 'windows') {
      const pattern = String.raw`["']?important["']?`;
      const file = String.raw`["']?(\.\/|~\/)?documents\/notes\.txt["']?`;
      return new RegExp(`^(select-string|sls)\\s+((-pattern\\s+)?${pattern}\\s+(-path\\s+)?${file}|-path\\s+${file}\\s+(-pattern\\s+)?${pattern})$`).test(c);
    }
    // Options that keep the matching lines whole: -v, -c, -l, -o or -w answer another question.
    return /^grep\s+(-[inefh]+\s+)*["']?important["']?\s+(\.\/|~\/)?documents\/notes\.txt$/.test(c);
  };

export const validateWc: ValidateFn = (cmd, env) => {
    const c = plainPaths(cmd.trim().toLowerCase());
    if (env === 'windows') return /^\((get-content|gc|cat|type)\s+(-path\s+)?documents\/rapport\.md\)\.(count|length)$/.test(c) || c === 'wc -l documents/rapport.md';
    return c === 'wc -l documents/rapport.md';
  };

export const validateComprendrePermissions: ValidateFn = (cmd, env) => {
    const c = plainPaths(cmd.trim().toLowerCase());
    // Reading an ACL, not changing it: `icacls notes.txt /grant Everyone:F` must not earn a "bravo".
    if (env === 'windows') return /^(get-acl|icacls)\s+(-path\s+)?documents\/notes\.txt(\s*\|.*)?$/.test(c);
    // Everything in the current directory: `ls -l documents` lists another one.
    return /^ls(\s+-[a-ce-z]+)*\s+-[a-ce-z]*l[a-ce-z]*(\s+-[a-ce-z]+)*(\s+\.\/?)?$/.test(c);
  };

export const validateChmod: ValidateFn = (cmd, env) => {
    const c = plainPaths(cmd.trim().toLowerCase());
    // Windows: only RemoteSigned, the policy the lesson teaches. `Unrestricted`
    // and `Bypass` switch the protection off and must not earn a "bravo".
    if (env === 'windows') {
      const words = c.split(/\s+/);
      const scope = words.indexOf('-scope');
      // Without -Scope the policy applies to the whole PC; the exercise asks for this account only.
      return words[0] === 'set-executionpolicy' && scope > 0 && words[scope + 1] === 'currentuser' &&
        words.filter((w, i) => i > 0 && i !== scope && i !== scope + 1 && w !== '-force' && w !== '-executionpolicy').join(' ') === 'remotesigned';
    }
    return /^chmod\s+(\+x|a\+x|ugo\+x|0?755|u\+x)\s+projets\/script\.sh$/.test(c);
  };

export const validateSudo: ValidateFn = (cmd, env) => {
    const c = cmd.trim().toLowerCase().replace(/\s+/g, ' ');
    // The lesson is about elevation: on Linux and macOS only the elevated
    // command counts (plain `whoami` used to pass without any sudo). PowerShell
    // has no sudo, the Windows exercise stays on `whoami`.
    if (env === 'windows') return c === 'whoami';
    return c === 'sudo whoami' || c === 'sudo id -un';
  };

/**
 * suid-sgid-sticky: the setuid audit, `find <dir> -perm -4000` and its
 * equivalents (`/4000`, `-u=s`, `/u=s`), on / or /usr. The Windows steps read an ACL (`readsRights`).
 */
export const validateSuidAudit: ValidateFn = (cmd, env) => {
    const c = cmd.trim().replace(/\s+/g, ' ');
    if (env === 'windows') return false;
    return /^(sudo )?find (\/|\/usr\/?)( .*)? -perm (-4000|\/4000|-u=s|\/u=s|-u\+s|\/u\+s)( .*)?$/.test(c);
  };

export const validateSecurityPermissions: ValidateFn = (cmd, env) => {
    const c = cmd.trim().toLowerCase();
    // Reading the access rights of the private key. Windows: its ACL. Linux and
    // macOS: any long listing (`ls -l…`); the exercise then checks that the
    // listing really shows the key (see curriculum.ts).
    if (env === 'windows') return /^(get-acl|icacls)\s+(\S*\/)?id_ed25519(\s*\|.*)?$/.test(c);
    return /^ls\s+(-\w+\s+)*-\w*l\w*(\s|$)/.test(c);
  };

export const validatePs: ValidateFn = (cmd, env) => {
    const c = cmd.trim().toLowerCase();
    if (env === 'windows') return /^(get-process|gps|tasklist|ps)(\s*\|.*|\s+\*|\s+\/.*)?$/.test(c);
    // The whole list: `-p 1` shows a single process.
    return /^ps(\s+(?!-p|--pid).*)?$/.test(c);
  };

/** The parameters of each cmdlet come in any order: `Sort-Object -Descending WS`, `Select-Object Name -First 5`. */
function topFiveOnWindows(c: string): boolean {
  const [list, sort = '', select = '', ...rest] = c.split(' | ').map((part) => part.trim());
  if (rest.length || !/^(get-process|gps|ps)$/.test(list) || !/^(sort-object|sort) /.test(sort)) return false;
  const words = sort.split(' ').slice(1);
  const property = words.filter((w, i) => !w.startsWith('-') && words[i - 1] !== '-top');
  if (property.length !== 1 || !/^(workingset(64)?|ws|pm|pagedmemorysize(64)?)$/.test(property[0]) || !words.some((w) => /^-desc/.test(w))) return false;
  if (!select) return /(^| )-top 5( |$)/.test(sort);
  return /^(select-object|select) /.test(select) && /(^| )-first 5( |$)/.test(select);
}

export const validateTop: ValidateFn = (cmd, env) => {
    const c = cmd.trim().toLowerCase().replace(/\s*\|\s*/g, ' | ').replace(/\s+/g, ' ');
    const five = String.raw`\| head (-n ?)?-?5`;
    if (env === 'windows') return topFiveOnWindows(c);
    // Any spelling of sort's key: `-k3rn`, `-k3 -rn`, `-rnk3`, `-nr -k 3,3`.
    const sorted = (column: number) => new RegExp(`^ps -?aux \\| sort (?!.*-\\w*k.*-\\w*k)(?=.*-\\w*k ?${column}\\b|.*-\\w*k ?${column}[rn,])(?=.*r)(?=.*n)[-\\w, ]+ ${five}$`).test(c);
    if (env === 'macos') return sorted(3) || new RegExp(`^ps -?aux -r ${five}$`).test(c);
    return new RegExp(`^ps -?aux --sort[= ]-(%mem|pmem|rss) ${five}$`).test(c) || sorted(4);
  };

export const validateBackground: ValidateFn = (cmd, env) => {
    const c = cmd.trim().toLowerCase();
    if (env === 'windows') return c === 'get-job' || c === 'jobs';
    return c === 'jobs';
  };

export const validateRedirectionSortie: ValidateFn = (cmd, env) => {
    const c = cmd.trim();
    // Not Write-Host: it writes to the host, so `>` leaves bonjour.txt empty.
    if (env === 'windows') return /^(write-output|echo)\s+["']?Bonjour le monde!?["']?\s*>\s*bonjour\.txt$/i.test(c);
    return /^echo\s+["']?Bonjour le monde!?["']?\s+>\s+bonjour\.txt$/.test(c);
  };

export const validatePipes: ValidateFn = (cmd, env) => {
    const c = cmd.trim().toLowerCase();
    if (env === 'windows') return /^(get-childitem|gci|dir|ls)\s*\|\s*(measure-object|measure)$/.test(c) || /^ls\s*\|\s*wc\s+-l$/.test(c);
    return /^ls(\s+-1)?\s*\|\s*wc\s+-l$/.test(c);
  };

export const validateStderr: ValidateFn = (cmd) => {
    const c = cmd.trim().toLowerCase();
    // A command whose error stream goes to the file the exercise names. The
    // former `/2>/` accepted `2>/dev/null`, `2>&1` or a bare `2>`. The exercise
    // also checks that the file really received an error (see curriculum.ts).
    return /^\S+(\s+\S+)*\s+2>>?\s*(\.\/)?["']?erreurs\.txt["']?$/.test(c);
  };

export const validateTee: ValidateFn = (cmd, env) => {
    const c = cmd.trim().toLowerCase();
    // The list piped into tee, which writes the file the exercise names.
    if (env === 'windows') return /^\S[^|]*\|\s*(tee-object|tee)\s+(-filepath\s+|-a\s+)?(\.\/)?["']?ma-liste\.txt["']?(\s+-append)?$/.test(c) && /^(get-childitem|gci|dir|ls)\b/.test(c);
    return /^ls\b[^|]*\|\s*tee\s+((-a|--append)\s+)?(\.\/)?["']?ma-liste\.txt["']?$/.test(c);
  };

export const validateEnvVars: ValidateFn = (cmd, env) => {
    const c = cmd.trim();
    if (env === 'windows') return /^\$env:greeting\s*=/i.test(c) && /=\s*(["'])Hello\1$/.test(c);
    return /^export\s+GREETING=(["']?)Hello\1$/.test(c);
  };

export const validatePathVariable: ValidateFn = (cmd, env) => {
    const c = cmd.trim();
    if (env === 'windows') return /^(echo\s+)?\$env:path$/i.test(c);
    // Case matters: `$path` is another variable, empty.
    return c === 'echo $PATH';
  };

export const validateShellConfig: ValidateFn = (cmd, env) => {
    const c = cmd.trim().toLowerCase();
    if (env === 'macos') return c === 'cat ~/.zshrc';
    if (env === 'windows') return /^(cat|get-content|gc)\s+\$profile$/i.test(c);
    return c === 'cat ~/.bashrc';
  };

export const validateDotenv: ValidateFn = (cmd, env) => {
    const c = cmd.trim().toLowerCase();
    if (env === 'windows') return /^(get-content|gc|cat)\s+\.env$/.test(c);
    return c === 'cat .env';
  };

export const validateScripts: ValidateFn = (cmd, env) => {
    const c = cmd.trim().toLowerCase();
    if (env === 'windows') return /^\.(\\|\/)script\.sh$/.test(c) || /^bash\s+(\.\/)?script\.sh$/.test(c);
    return /^(\.\/|(bash|sh|zsh)\s+(\.\/)?)script\.sh$/.test(c);
  };

/** scripts: the learner runs the script they wrote themselves (`mon-script.sh`, `.ps1` on Windows). */
export const validateOwnScript: ValidateFn = (cmd, env) => {
    const c = cmd.trim().toLowerCase();
    if (env === 'windows') return /^(&\s*)?\.\/mon-script\.ps1$/.test(c);
    return /^(\.\/|(bash|sh|zsh)\s+(\.\/)?)mon-script\.sh$/.test(c);
  };

// PowerShell has no crontab: Windows lists its scheduled tasks with Get-ScheduledTask.
export const validateCron: ValidateFn = (cmd, env) => {
  const c = cmd.trim().toLowerCase();
  return env === 'windows' ? /^get-scheduledtask(\s.*)?$/.test(c) : c === 'crontab -l';
};

const unquoted = (cmd: string): string => cmd.trim().toLowerCase().replace(/["']/g, '');

/** The host each network exercise asks for. The theory shows the command with another one. */
export const validatePing: ValidateFn = (cmd) =>
    // Options of every OS, before or after the host: `-c 4` (Linux/macOS), `-n 4` / `-t` (Windows), `-i 0.2`…
    /^ping(\s+-[a-z]\w*(\s+\d+(\.\d+)?)?)*\s+(www\.)?example\.com(\s+-[a-z]\w*(\s+\d+(\.\d+)?)?)*$/.test(unquoted(cmd));

export const validateCurl: ValidateFn = (cmd, env) => {
    const c = unquoted(cmd);
    const api = String.raw`(https?:\/\/)?api\.github\.com\/?`;
    const options = String.raw`(\s+-x\s+get|\s+-[\w-]+)*`;
    // -I shows the headers alone, -o and -O write to a file: the answer is not displayed.
    if (/\s(-[a-zA-Z]*[IoO][a-zA-Z]*|--head|--output|--remote-name)(\s|$)/.test(cmd)) return false;
    if (new RegExp(`^curl${env === 'windows' ? '(\\.exe)?' : ''}${options}\\s+${api}${options}(\\s*\\|\\s*jq.*)?$`).test(c)) return true;
    return env === 'windows' && new RegExp(`^(invoke-webrequest|iwr|invoke-restmethod|irm)\\s+(-uri\\s+)?${api}$`).test(c);
  };

/** The plain forms; the exercise also accepts any download that leaves `fichier.zip` in the current directory. */
export const validateWget: ValidateFn = (cmd, env) => {
    const c = unquoted(cmd);
    const url = String.raw`https?:\/\/example\.com\/fichier\.zip`;
    if (new RegExp(`^wget(\\s+-(c|q|nv))*\\s+${url}$`).test(c)) return true;
    if (env === 'windows') return new RegExp(`^(invoke-webrequest|iwr)\\s+((-uri\\s+)?${url}\\s+-outfile\\s+fichier\\.zip|-outfile\\s+fichier\\.zip\\s+(-uri\\s+)?${url})$`).test(c);
    return new RegExp(`^curl\\s+-[sfl]*o\\s+${url}$`).test(c) && /\s-[sfL]*O\s/.test(cmd);
  };

export const validateDns: ValidateFn = (cmd, env) => {
    const c = unquoted(cmd);
    if (env === 'windows' && /^resolve-dnsname\s+(-name\s+)?example\.com(\s+-type\s+a)?$/.test(c)) return true;
    return /^nslookup\s+example\.com(\s+[\w.]+)?$/.test(c) || /^dig\s+((@\S+|\+short)\s+)*example\.com(\s+(a|\+short))*$/.test(c);
  };

export const validateSsh: ValidateFn = (cmd) => /^ssh-keygen\s+(.*\s)?-t\s+ed25519(\s|$)/.test(unquoted(cmd));

/** `documents/notes.txt` sent to the home folder of `user` on the server (its default destination). */
export const validateScp: ValidateFn = (cmd) =>
    /^scp\s+(-[a-z]+\s+)*documents\/notes\.txt\s+user@serveur\.example\.com:(~\/?|\/home\/user\/?)?(notes\.txt)?$/.test(plainPaths(cmd.trim().toLowerCase()));

export const validateGitConfig: ValidateFn = (cmd) => /^git\s+config\s+(--list|-l$|--global\s+user\.)/.test(cmd.trim().toLowerCase());

export const validateGitStatusLog: ValidateFn = (cmd) => /^git\s+status(\s+(-\w+|--\w[\w-]*))*$/.test(cmd.trim().toLowerCase());

// ── Module 11 — L'IA comme outil dev ─────────────────────────────────────────
export const validateAiHelp: ValidateFn = (cmd) => /^ai-help(\s.*)?$/.test(cmd.trim().toLowerCase());
export const validateAiHelpCapabilities: ValidateFn = (cmd) => /^ai-help\s+capabilities$/.test(cmd.trim().toLowerCase());
export const validateAiHelpLimits: ValidateFn = (cmd) => /^ai-help\s+limits$/.test(cmd.trim().toLowerCase());
export const validateAiHelpPrompts: ValidateFn = (cmd) => /^ai-help\s+prompts$/.test(cmd.trim().toLowerCase());
export const validateAiHelpContext: ValidateFn = (cmd) => /^ai-help\s+context$/.test(cmd.trim().toLowerCase());
export const validateAiHelpValidate: ValidateFn = (cmd) => /^ai-help\s+validate$/.test(cmd.trim().toLowerCase());
export const validateAiHelpDebug: ValidateFn = (cmd) => /^ai-help\s+debug$/.test(cmd.trim().toLowerCase());
export const validateAiHelpSecurity: ValidateFn = (cmd) => /^ai-help\s+security$/.test(cmd.trim().toLowerCase());
export const validateAiHelpClaudeCli: ValidateFn = (cmd) => /^ai-help\s+claude-cli$/.test(cmd.trim().toLowerCase());
export const validateAiHelpCareers: ValidateFn = (cmd) => /^ai-help\s+careers$/.test(cmd.trim().toLowerCase());
export const validateAiHelpSenior: ValidateFn = (cmd) => /^ai-help\s+senior$/.test(cmd.trim().toLowerCase());
export const validateAiHelpWorkflow: ValidateFn = (cmd) => /^ai-help\s+workflow$/.test(cmd.trim().toLowerCase());
