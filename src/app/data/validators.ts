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
 * `./documents/notes.txt` and `~/documents/notes.txt` name the same file as
 * `documents/notes.txt` from the home directory, where every exercise starts.
 * A learner who types the longer form is right, so the path validators read
 * the command without that prefix. (The exercise still fails if the command
 * prints an error, e.g. a relative path typed from another directory.)
 */
const plainPaths = (c: string): string => c.replace(/(\s)(?:\.\/|~\/)(?=[\w.])/g, '$1');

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
    if (env === 'windows') return /^(get-childitem|gci|dir|ls)(\s.*)?$/.test(c);
    return /^ls(\s.*)?$/.test(c);
  };

export const validateLsLa: ValidateFn = (cmd, env) => {
    const c = cmd.trim().toLowerCase();
    if (env === 'windows') return /^(get-childitem|gci|dir)\s+(-force|-hidden)/.test(c) || /^ls\s+(-la|-al)$/.test(c);
    return /^ls\s+(-la|-al|-a -l|-l -a)$/.test(c);
  };

export const validateCommandAnatomy: ValidateFn = (cmd, env) => {
    const c = cmd.trim().toLowerCase();
    // The "Anatomie d'une commande" lesson asks the learner to open a command's
    // manual to discover its options. Accept `man <cmd>` (engine-supported on
    // every env today) plus forward-compatible forms for PR #5 (help/man
    // OS-specific): `get-help <cmd>` on Windows, and `<cmd> --help` / `-?` / `/?`.
    if (env === 'windows') {
      return /^(get-help|man)\s+[\w.-]+$/.test(c) || /^[\w.-]+\s+(--help|-\?|\/\?)$/.test(c);
    }
    return /^man\s+[\w.-]+$/.test(c) || /^[\w.-]+\s+--help$/.test(c);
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
    if (env === 'windows') return /^(new-item|ni)\s+.*memo\.txt/.test(c) || c === 'touch memo.txt';
    return c === 'touch memo.txt';
  };

export const validateCp: ValidateFn = (cmd, env) => {
    const c = plainPaths(cmd.trim().toLowerCase());
    if (env === 'windows') return /^(copy-item|cpi|copy|cp)\s+documents\/notes\.txt\s+documents\/notes-copy\.txt/.test(c);
    return c === 'cp documents/notes.txt documents/notes-copy.txt';
  };

export const validateMv: ValidateFn = (cmd, env) => {
    const c = plainPaths(cmd.trim().toLowerCase());
    if (env === 'windows') return /^(move-item|mi|move|mv)\s+documents\/rapport\.md\s+documents\/rapport-final\.md/.test(c);
    return c === 'mv documents/rapport.md documents/rapport-final.md';
  };

export const validateRm: ValidateFn = (cmd, env) => {
    const c = plainPaths(cmd.trim().toLowerCase());
    if (env === 'windows') return /^(remove-item|ri|del|erase|rm)\s+documents\/notes\.txt/.test(c);
    return c === 'rm documents/notes.txt';
  };

export const validateCat: ValidateFn = (cmd, env) => {
    const c = plainPaths(cmd.trim().toLowerCase());
    if (env === 'windows') return /^(get-content|gc|cat|type)\s+documents\/notes\.txt/.test(c);
    return c === 'cat documents/notes.txt';
  };

export const validateHeadTail: ValidateFn = (cmd, env) => {
    const c = plainPaths(cmd.trim().toLowerCase());
    if (env === 'windows') return /get-content.+rapport\.md.*select-object.*-first\s+3/.test(c) || c === 'head -n 3 documents/rapport.md';
    return c === 'head -n 3 documents/rapport.md';
  };

export const validateGrep: ValidateFn = (cmd, env) => {
    // No `plainPaths` here: it would also rewrite the searched pattern
    // (`grep ./important …`). The optional prefix is on the file only.
    const c = cmd.trim().toLowerCase();
    if (env === 'windows') return /^(select-string|sls)\s+["']?important["']?\s+(\.\/|~\/)?documents\/notes\.txt/.test(c) || /^grep\s+["']?important["']?\s+(\.\/|~\/)?documents\/notes\.txt/.test(c);
    return /^grep\s+(-\w+\s+)*["']?important["']?\s+(\.\/|~\/)?documents\/notes\.txt$/.test(c);
  };

export const validateWc: ValidateFn = (cmd, env) => {
    const c = plainPaths(cmd.trim().toLowerCase());
    if (env === 'windows') return /\(get-content.+rapport\.md\)\.count/.test(c) || c === 'wc -l documents/rapport.md';
    return c === 'wc -l documents/rapport.md';
  };

export const validateComprendrePermissions: ValidateFn = (cmd, env) => {
    const c = cmd.trim().toLowerCase();
    if (env === 'windows') return /^(get-acl|ls -l|icacls)/.test(c);
    return c === 'ls -l';
  };

export const validateChmod: ValidateFn = (cmd, env) => {
    const c = plainPaths(cmd.trim().toLowerCase());
    // Windows: only RemoteSigned, the policy the lesson teaches. `Unrestricted`
    // and `Bypass` switch the protection off and must not earn a "bravo".
    if (env === 'windows') return /^set-executionpolicy(\s+-scope\s+\w+)?\s+(-executionpolicy\s+)?remotesigned(\s+-scope\s+\w+)?(\s+-force)?$/.test(c) || /^chmod\s+(\+x|755|u\+x)\s+projets\/script\.sh$/.test(c);
    return /^chmod\s+(\+x|755|u\+x)\s+projets\/script\.sh$/.test(c);
  };

export const validateChown: ValidateFn = (cmd, env) => {
    const c = cmd.trim().toLowerCase();
    if (env === 'windows') return /^(get-acl|get-item)\s+/.test(c) || c === 'ls -la';
    return /^ls\s+(-la|-al)$/.test(c) || /^ls\s+-l/.test(c);
  };

export const validateSudo: ValidateFn = (cmd, env) => {
    const c = cmd.trim().toLowerCase().replace(/\s+/g, ' ');
    // The lesson is about elevation: on Linux and macOS only the elevated
    // command counts (plain `whoami` used to pass without any sudo). PowerShell
    // has no sudo, the Windows exercise stays on `whoami`.
    if (env === 'windows') return c === 'whoami';
    return c === 'sudo whoami';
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
    if (env === 'windows') return /^(get-process|gps|tasklist|ps)(\s.*)?$/.test(c);
    return /^ps(\s+.*)?$/.test(c);
  };

/** Signals that really stop a process (`-0` only tests it, `-STOP` suspends it, `-l` lists the signals). */
const STOP_SIGNAL = '(?:sig)?(?:term|kill|int|hup|quit)|15|9|2|1|3';

export const validateKill: ValidateFn = (cmd, env) => {
    const c = cmd.trim().toLowerCase().replace(/\s+/g, ' ');
    // Stopping the `node` process, PID 2048 in the simulator's process list.
    const unixKill = new RegExp(`^(sudo )?kill( -(${STOP_SIGNAL})| -s (${STOP_SIGNAL})| -n (15|9|2|1|3))? 2048$`);
    const unixKillall = new RegExp(`^(sudo )?killall( -(${STOP_SIGNAL}))? node$`);
    if (env !== 'windows') return unixKill.test(c) || unixKillall.test(c);

    // PowerShell: the pipeline taught in the lesson…
    if (/^(get-process|gps|ps) (-name )?["']?node["']? ?\| ?(stop-process|spps|kill)( -force)?$/.test(c)) return true;
    // …or Stop-Process / taskkill, switches in any order.
    if (/^(stop-process|spps|kill) /.test(c)) {
      const rest = c.replace(/^\S+ /, '').replace(/(^| )(-force|-confirm:\$false|-passthru)(?= |$)/g, '').trim();
      return /^(-id )?2048$/.test(rest) || /^-(name|processname) ["']?node["']?$/.test(rest) || unixKill.test(c);
    }
    if (/^taskkill /.test(c)) {
      const rest = c.replace(/^taskkill /, '').replace(/(^| )\/[ft](?= |$)/g, '').trim();
      return /^\/pid 2048$/.test(rest) || /^\/im node\.exe$/.test(rest);
    }
    return false;
  };

export const validateTop: ValidateFn = (cmd, env) => {
    const c = cmd.trim().toLowerCase();
    if (env === 'windows') return /^get-process\s*\|/.test(c) || /^(get-process|gps|ps)\s/.test(c);
    if (env === 'macos') return /^ps\s+aux/.test(c) || /^top/.test(c);
    return /^ps\s+aux/.test(c) || /^top/.test(c);
  };

export const validateBackground: ValidateFn = (cmd, env) => {
    const c = cmd.trim().toLowerCase();
    if (env === 'windows') return c === 'get-job' || c === 'jobs';
    return c === 'jobs';
  };

export const validateRedirectionSortie: ValidateFn = (cmd, env) => {
    const c = cmd.trim();
    if (env === 'windows') return /^(write-output|write-host|echo)\s+["']?Bonjour le monde!?["']?\s*>\s*bonjour\.txt$/i.test(c);
    return /^echo\s+["']?Bonjour le monde!?["']?\s+>\s+bonjour\.txt$/.test(c);
  };

export const validatePipes: ValidateFn = (cmd, env) => {
    const c = cmd.trim().toLowerCase();
    if (env === 'windows') return /^(get-childitem|dir|ls)\s*\|\s*(measure-object|measure)/.test(c) || c === 'ls | wc -l';
    return c === 'ls | wc -l';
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
    // Something piped into tee, which writes the file the exercise names.
    if (env === 'windows') return /^\S.*[^|]\|\s*(tee-object|tee)\s+(-filepath\s+|-a\s+)?(\.\/)?["']?ma-liste\.txt["']?(\s+-append)?$/.test(c);
    return /^\S.*[^|]\|\s*tee\s+(-a\s+)?(\.\/)?["']?ma-liste\.txt["']?$/.test(c);
  };

export const validateEnvVars: ValidateFn = (cmd, env) => {
    const c = cmd.trim();
    if (env === 'windows') return /^\$env:[A-Za-z_]\w*\s*=\s*.+/.test(c);
    return /^export\s+[A-Za-z_]\w*=.+/.test(c);
  };

export const validatePathVariable: ValidateFn = (cmd, env) => {
    const c = cmd.trim().toLowerCase();
    if (env === 'windows') return c === 'echo $env:path' || c === '$env:path';
    return c === 'echo $path';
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
    if (env === 'windows') return /^\.(\\|\/)script\.sh$/.test(c) || /^bash\s+script\.sh$/.test(c);
    return c === './script.sh' || c === 'bash script.sh';
  };

// PowerShell has no crontab: Windows lists its scheduled tasks with Get-ScheduledTask.
export const validateCron: ValidateFn = (cmd, env) => {
  const c = cmd.trim().toLowerCase();
  return env === 'windows' ? /^get-scheduledtask(\s.*)?$/.test(c) : c === 'crontab -l';
};

export const validatePing: ValidateFn = (cmd) => {
    // Accept `ping <host>` plus the options the lesson teaches across OSes:
    // `-c N` (Linux/macOS), `-n N` / `-t` (Windows), `-i 0.2`, … The host is the
    // last token. The previous single-token regex rejected `ping -c 4 google.com`.
    const c = cmd.trim().toLowerCase();
    // Host must contain a letter or a dot (lookahead) so a bare count like the
    // `4` in `ping -c 4` is not mistaken for the host — `google.com`, `8.8.8.8`,
    // `localhost` all qualify; `4` alone does not.
    return /^ping(\s+-\S+(\s+\d+(\.\d+)?)?)*\s+(?=[a-z0-9._-]*[a-z.])[a-z0-9._-]+$/.test(c);
  };

export const validateCurl: ValidateFn = (cmd, env) => {
    const c = cmd.trim().toLowerCase();
    if (env === 'windows') {
      return /^curl(\.exe)?\s+https?:\/\/.+/.test(c) || /^invoke-webrequest\s+-uri\s+https?:\/\/.+/.test(c);
    }
    // Require an http(s) URL (flags may precede it) — the instruction asks for
    // `curl https://api.github.com`. The previous `/^curl\s+.+/` accepted any
    // garbage like `curl foo` (content-auditor W1); now aligned with Windows.
    return /^curl\s+.*https?:\/\/\S+/.test(c);
  };

export const validateWget: ValidateFn = (cmd, env) => {
    const c = cmd.trim().toLowerCase();
    if (env === 'windows') {
      return /^wget\s+https?:\/\/.+/.test(c) ||
        /^invoke-webrequest\s+(-uri\s+)?https?:\/\/.+/.test(c) ||
        /^iwr\s+https?:\/\/.+/.test(c);
    }
    return /^wget\s+https?:\/\/.+/.test(c);
  };

export const validateDns: ValidateFn = (cmd, env) => {
    const c = cmd.trim().toLowerCase();
    if (env === 'windows') {
      return /^nslookup\s+.+/.test(c) || /^resolve-dnsname\s+.+/.test(c) || /^dig\s+.+/.test(c);
    }
    return /^nslookup\s+.+/.test(c) || /^dig\s+.+/.test(c);
  };

export const validateSsh: ValidateFn = (cmd) => {
    const c = cmd.trim().toLowerCase();
    return /^ssh-keygen\s+.*-t\s+ed25519/.test(c) || /^ssh-keygen\s+-t\s+ed25519/.test(c);
  };

export const validateScp: ValidateFn = (cmd) => /^scp\s+.+\s+.+@.+:.+/.test(cmd.trim().toLowerCase());

export const validateGitConfig: ValidateFn = (cmd) => /^git\s+config\s+(--list|--global\s+user\.)/.test(cmd.trim().toLowerCase());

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
