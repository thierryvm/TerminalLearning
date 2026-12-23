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
    const c = cmd.trim().toLowerCase().replace(/\/+$/, '');
    if (env === 'windows') return ['cd documents', 'set-location documents', 'sl documents'].includes(c);
    return c === 'cd documents';
  };

export const validateMkdir: ValidateFn = (cmd, env) => {
    const c = cmd.trim().toLowerCase();
    if (env === 'windows') return /^(mkdir|md|new-item|ni)\s+.*test/.test(c);
    return /^mkdir\s+(-p\s+)?test$/.test(c);
  };

export const validateTouch: ValidateFn = (cmd, env) => {
    const c = cmd.trim().toLowerCase();
    if (env === 'windows') return /^(new-item|ni)\s+.*memo\.txt/.test(c) || c === 'touch memo.txt';
    return c === 'touch memo.txt';
  };

export const validateCp: ValidateFn = (cmd, env) => {
    const c = cmd.trim().toLowerCase();
    if (env === 'windows') return /^(copy-item|cpi|copy|cp)\s+documents\/notes\.txt\s+documents\/notes-copy\.txt/.test(c);
    return c === 'cp documents/notes.txt documents/notes-copy.txt';
  };

export const validateMv: ValidateFn = (cmd, env) => {
    const c = cmd.trim().toLowerCase();
    if (env === 'windows') return /^(move-item|mi|move|mv)\s+documents\/rapport\.md\s+documents\/rapport-final\.md/.test(c);
    return c === 'mv documents/rapport.md documents/rapport-final.md';
  };

export const validateRm: ValidateFn = (cmd, env) => {
    const c = cmd.trim().toLowerCase();
    if (env === 'windows') return /^(remove-item|ri|del|erase|rm)\s+documents\/notes\.txt/.test(c);
    return c === 'rm documents/notes.txt';
  };

// Phase 5d, lot 1 — wildcards and find (lesson fichiers/jokers-find).
const PS_LIST = '(get-childitem|gci|dir|ls)';

/** `ls documents/*.txt`: what the wildcard selects, before using it with rm. */
export const validateGlobList: ValidateFn = (cmd, env) => {
  const c = cmd.trim().toLowerCase();
  if (env === 'windows') return new RegExp(`^${PS_LIST}(\\s+-\\w+)*\\s+(\\./)?documents/\\*\\.txt(\\s+-\\w+)*$`).test(c);
  return /^ls(\s+-[a-z1]+)*\s+(\.\/)?documents\/\*\.txt$/.test(c);
};

/** `find . -name "*.md"`: the pattern quoted, so the shell leaves it to find. */
export const validateFindName: ValidateFn = (cmd, env) => {
  const c = cmd.trim().toLowerCase();
  if (env === 'windows') {
    return new RegExp(`^${PS_LIST}\\b`).test(c) && /\s-r(ecurse)?\b/.test(c) && /\s-filter\s+["']?\*\.md["']?(\s|$)/.test(c);
  }
  const m = /^find\s+(\.|\.\/|~|\/home\/user)\s+(.+)$/.exec(c);
  if (!m) return false;
  // The name test, pattern quoted, plus the extras the lesson shows (`-type f`, `-print`), in any order.
  const rest = m[2].replace(/(^|\s)-i?name\s+("\*\.md"|'\*\.md'|\\\*\.md)(?=\s|$)/, ' ');
  return rest !== m[2] && /^((-type\s+[fd]|-print)(\s+|$))*$/.test(rest.trim());
};

export const validateCat: ValidateFn = (cmd, env) => {
    const c = cmd.trim().toLowerCase();
    if (env === 'windows') return /^(get-content|gc|cat|type)\s+documents\/notes\.txt/.test(c);
    return c === 'cat documents/notes.txt';
  };

export const validateHeadTail: ValidateFn = (cmd, env) => {
    const c = cmd.trim().toLowerCase();
    if (env === 'windows') return /get-content.+rapport\.md.*select-object.*-first\s+3/.test(c) || c === 'head -n 3 documents/rapport.md';
    return c === 'head -n 3 documents/rapport.md';
  };

export const validateGrep: ValidateFn = (cmd, env) => {
    const c = cmd.trim().toLowerCase();
    if (env === 'windows') return /^(select-string|sls)\s+["']?important["']?\s+documents\/notes\.txt/.test(c) || /^grep\s+["']?important["']?\s+documents\/notes\.txt/.test(c);
    return /^grep\s+(-\w+\s+)*["']?important["']?\s+documents\/notes\.txt$/.test(c);
  };

export const validateWc: ValidateFn = (cmd, env) => {
    const c = cmd.trim().toLowerCase();
    if (env === 'windows') return /\(get-content.+rapport\.md\)\.count/.test(c) || c === 'wc -l documents/rapport.md';
    return c === 'wc -l documents/rapport.md';
  };

export const validateComprendrePermissions: ValidateFn = (cmd, env) => {
    const c = cmd.trim().toLowerCase();
    if (env === 'windows') return /^(get-acl|ls -l|icacls)/.test(c);
    return c === 'ls -l';
  };

export const validateChmod: ValidateFn = (cmd, env) => {
    const c = cmd.trim().toLowerCase();
    if (env === 'windows') return /^set-executionpolicy\s+(remotesigned|unrestricted|bypass)/.test(c) || /^chmod\s+(\+x|755)\s+projets\/script\.sh/.test(c);
    return /^chmod\s+(\+x|755|u\+x)\s+projets\/script\.sh$/.test(c);
  };

export const validateChown: ValidateFn = (cmd, env) => {
    const c = cmd.trim().toLowerCase();
    if (env === 'windows') return /^(get-acl|get-item)\s+/.test(c) || c === 'ls -la';
    return /^ls\s+(-la|-al)$/.test(c) || /^ls\s+-l/.test(c);
  };

export const validateSudo: ValidateFn = (cmd) => {
    const c = cmd.trim().toLowerCase();
    return c === 'whoami' || c === 'sudo whoami';
  };

export const validateSecurityPermissions: ValidateFn = (cmd, env) => {
    const c = cmd.trim().toLowerCase();
    if (env === 'windows') return /^(get-acl|icacls)\s+/.test(c) || c === 'ls -la';
    return /^ls(\s+(-la|-al|-l|-a))?/.test(c);
  };

export const validatePs: ValidateFn = (cmd, env) => {
    const c = cmd.trim().toLowerCase();
    if (env === 'windows') return /^(get-process|gps|tasklist|ps)(\s.*)?$/.test(c);
    return /^ps(\s+.*)?$/.test(c);
  };

export const validateKill: ValidateFn = (cmd, env) => {
    const c = cmd.trim().toLowerCase();
    if (env === 'windows') return /^(stop-process|spps|taskkill|get-process|gps|ps)(\s.*)?$/.test(c);
    return /^ps(\s+.*)?$/.test(c);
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

// Phase 5d, lot 1 — sort, uniq, cut (lesson redirection/sort-uniq-cut).
const FRUITS = '(sort\\s+documents/fruits\\.txt|cat\\s+documents/fruits\\.txt\\s*\\|\\s*sort)';
const PS_FRUITS = '(get-content|gc|cat|type)\\s+documents/fruits\\.txt\\s*\\|\\s*';

/** `sort documents/fruits.txt`: the lines in order. */
export const validateSortFile: ValidateFn = (cmd, env) => {
  const c = cmd.trim().toLowerCase();
  if (env === 'windows') return new RegExp(`^${PS_FRUITS}(sort-object|sort)$`).test(c);
  return new RegExp(`^${FRUITS}$`).test(c);
};

/** `sort documents/fruits.txt | uniq -c`: each fruit with its count (Group-Object under PowerShell). */
export const validateUniqCount: ValidateFn = (cmd, env) => {
  const c = cmd.trim().toLowerCase();
  if (env === 'windows') return new RegExp(`^${PS_FRUITS}(group-object|group)(\\s+-noelement)?$`).test(c);
  // The lesson goes on with `| sort -rn` (most frequent first): further sorting is fine.
  return new RegExp(`^${FRUITS}\\s*\\|\\s*uniq\\s+-c(\\s*\\|\\s*(sort|head|tail)(\\s+-[\\w+-]+)*)*$`).test(c);
};

/**
 * `cut -d, -f2 documents/eleves.csv`: the second column of the CSV. PowerShell
 * has no cut (it reads a CSV with Import-Csv, not simulated): its step keeps
 * each fruit once with `Sort-Object -Unique`.
 */
export const validateCutColumn: ValidateFn = (cmd, env) => {
  const c = cmd.trim().toLowerCase();
  if (env === 'windows') return new RegExp(`^${PS_FRUITS}((sort-object|sort)\\s+-unique|(sort-object|sort)\\s*\\|\\s*(get-unique|gu))$`).test(c);
  // cut reads the CSV itself (`cut … documents/eleves.csv`, `cut … < documents/eleves.csv`) or from the
  // command before it (`tail -n +2 documents/eleves.csv | cut -d, -f2`, as the lesson shows); sorting
  // and counting after it are fine.
  const stages = c.split('|').map((s) => s.trim());
  const at = stages.findIndex((s) => /^cut\s/.test(s));
  if (at < 0 || at > 1) return false;
  const cutStage = stages[at];
  const options = /\s(-d\s*,|-d\s*(["']),\2|--delimiter=,)(\s|$)/.test(cutStage) && /\s(-f\s*2|--fields=2)(\s|$)/.test(cutStage);
  const ownFile = /\s(<\s*)?documents\/eleves\.csv$/.test(cutStage);
  const fed = at === 1 && /^(cat|tail\s+-n\s*\+?\d+|head(\s+-n\s*\d+)?)\s+documents\/eleves\.csv$/.test(stages[0]);
  const after = stages.slice(at + 1).every((s) => /^(sort|uniq|head|tail)(\s+-[\w+-]+)*$/.test(s));
  return options && (at === 0 ? ownFile : fed || ownFile) && after;
};

export const validateStderr: ValidateFn = (cmd, env) => {
    const c = cmd.trim().toLowerCase();
    if (env === 'windows') return /2>\s*(erreurs|errors|err)/.test(c) || /2>\$null/.test(c);
    return /2>/.test(c);
  };

export const validateTee: ValidateFn = (cmd, env) => {
    const c = cmd.trim().toLowerCase();
    if (env === 'windows') return /tee-object/.test(c) || /\|\s*tee/.test(c);
    return /\|\s*tee/.test(c);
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
