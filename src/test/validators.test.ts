import { describe, it, expect } from 'vitest';
import {
  validateOrientation,
  validatePwd,
  validateLs,
  validateLsLa,
  validateCommandAnatomy,
  validateCd,
  validateMkdir,
  validateTouch,
  validateCp,
  validateMv,
  validateRm,
  validateCat,
  validateHeadTail,
  validateGrep,
  validateWc,
  validateComprendrePermissions,
  validateChmod,
  validateChown,
  validateSudo,
  validateSecurityPermissions,
  validatePs,
  validateTop,
  validateBackground,
  validateRedirectionSortie,
  validatePipes,
  validateStderr,
  validateTee,
  validateEnvVars,
  validatePathVariable,
  validateShellConfig,
  validateDotenv,
  validateScripts,
  validateOwnScript,
  validateCron,
  validatePing,
  validateCurl,
  validateWget,
  validateDns,
  validateSsh,
  validateScp,
  validateGitConfig,
  validateGitStatusLog,
  validateAiHelp,
  validateAiHelpCapabilities,
  validateAiHelpLimits,
  validateAiHelpPrompts,
  validateAiHelpContext,
  validateAiHelpValidate,
  validateAiHelpDebug,
  validateAiHelpSecurity,
  validateAiHelpClaudeCli,
  validateAiHelpCareers,
  validateAiHelpSenior,
  validateAiHelpWorkflow,
} from '../app/data/validators';

// ── helpers ──────────────────────────────────────────────────────────────────
const linux = 'linux' as const;
const macos = 'macos' as const;
const win   = 'windows' as const;

// ── Navigation ────────────────────────────────────────────────────────────────
describe('validateOrientation', () => {
  it('accepts "help"', () => expect(validateOrientation('help')).toBe(true));
  it('accepts "HELP" (case insensitive)', () => expect(validateOrientation('HELP')).toBe(true));
  // THI-316 — the lesson tip teaches `help <cmd>`; the engine simulates `man`.
  it('accepts "help ls" (lesson teaches it)', () => expect(validateOrientation('help ls')).toBe(true));
  it('accepts "man"', () => expect(validateOrientation('man')).toBe(true));
  it('accepts "man ls"', () => expect(validateOrientation('man ls')).toBe(true));
  // Engine does NOT execute these — must NOT validate on an error output.
  it('rejects "whatis ls" (engine has no whatis)', () => expect(validateOrientation('whatis ls')).toBe(false));
  it('rejects "apropos copy" (engine has no apropos)', () => expect(validateOrientation('apropos copy')).toBe(false));
  it('rejects empty string', () => expect(validateOrientation('')).toBe(false));
  it('rejects "ls"', () => expect(validateOrientation('ls')).toBe(false));
});

describe('validatePwd', () => {
  it('accepts "pwd" on linux', () => expect(validatePwd('pwd', linux)).toBe(true));
  it('accepts "pwd" on macos', () => expect(validatePwd('pwd', macos)).toBe(true));
  it('accepts "Get-Location" on windows', () => expect(validatePwd('Get-Location', win)).toBe(true));
  it('accepts "gl" on windows', () => expect(validatePwd('gl', win)).toBe(true));
  it('accepts "pwd" on windows (alias)', () => expect(validatePwd('pwd', win)).toBe(true));
  it('rejects "ls" on linux', () => expect(validatePwd('ls', linux)).toBe(false));
  it('rejects extra args on linux', () => expect(validatePwd('pwd /home', linux)).toBe(false));
});

describe('validateLs', () => {
  it('accepts "ls"', () => expect(validateLs('ls', linux)).toBe(true));
  it('accepts "ls -l"', () => expect(validateLs('ls -l', linux)).toBe(true));
  it('rejects "ls documents" (another directory)', () => expect(validateLs('ls documents', linux)).toBe(false));
  it('accepts "Get-ChildItem" on windows', () => expect(validateLs('Get-ChildItem', win)).toBe(true));
  it('accepts "dir" on windows', () => expect(validateLs('dir', win)).toBe(true));
  it('accepts "gci" on windows', () => expect(validateLs('gci', win)).toBe(true));
  it('rejects "pwd"', () => expect(validateLs('pwd', linux)).toBe(false));
});

describe('validateLsLa', () => {
  it('accepts "ls -la"', () => expect(validateLsLa('ls -la', linux)).toBe(true));
  it('accepts "ls -al"', () => expect(validateLsLa('ls -al', linux)).toBe(true));
  it('accepts "ls -a -l"', () => expect(validateLsLa('ls -a -l', linux)).toBe(true));
  it('accepts "ls -l -a"', () => expect(validateLsLa('ls -l -a', linux)).toBe(true));
  it('accepts "Get-ChildItem -Force" on windows', () => expect(validateLsLa('Get-ChildItem -Force', win)).toBe(true));
  it('accepts "dir -Force" on windows', () => expect(validateLsLa('dir -Force', win)).toBe(true));
  it('rejects bare "ls"', () => expect(validateLsLa('ls', linux)).toBe(false));
  it('rejects "ls -l" (no -a)', () => expect(validateLsLa('ls -l', linux)).toBe(false));
});

describe('validateCommandAnatomy', () => {
  it('accepts "man ls" on linux', () => expect(validateCommandAnatomy('man ls', linux)).toBe(true));
  it('accepts "man ls" on macos', () => expect(validateCommandAnatomy('man ls', macos)).toBe(true));
  it('rejects "man cd" (not the command that lists)', () => expect(validateCommandAnatomy('man cd', linux)).toBe(false));
  it('accepts "ls --help" on linux', () => expect(validateCommandAnatomy('ls --help', linux)).toBe(true));
  it('accepts "man ls" on windows (simulator)', () => expect(validateCommandAnatomy('man ls', win)).toBe(true));
  it('accepts "Get-Help ls" on windows (forward-compat PR #5)', () => expect(validateCommandAnatomy('Get-Help ls', win)).toBe(true));
  it('accepts "ls -?" on windows', () => expect(validateCommandAnatomy('ls -?', win)).toBe(true));
  it('rejects bare "man"', () => expect(validateCommandAnatomy('man', linux)).toBe(false));
  it('rejects "ls -la" (not a help invocation)', () => expect(validateCommandAnatomy('ls -la', linux)).toBe(false));
  it('rejects "Get-Help ls" on linux (no PowerShell there)', () => expect(validateCommandAnatomy('Get-Help ls', linux)).toBe(false));
});

describe('validateCd', () => {
  it('accepts "cd documents"', () => expect(validateCd('cd documents', linux)).toBe(true));
  it('accepts "Set-Location documents" on windows', () => expect(validateCd('Set-Location documents', win)).toBe(true));
  it('accepts "sl documents" on windows', () => expect(validateCd('sl documents', win)).toBe(true));
  it('accepts "cd documents" on windows', () => expect(validateCd('cd documents', win)).toBe(true));
  // THI-316 — Tab-completion appends a trailing slash to a directory.
  it('accepts "cd documents/" (tab-completion slash)', () => expect(validateCd('cd documents/', linux)).toBe(true));
  it('accepts "cd documents/" on windows', () => expect(validateCd('cd documents/', win)).toBe(true));
  it('rejects "cd downloads"', () => expect(validateCd('cd downloads', linux)).toBe(false));
  it('rejects bare "cd"', () => expect(validateCd('cd', linux)).toBe(false));
});

// ── Fichiers ──────────────────────────────────────────────────────────────────
describe('validateMkdir', () => {
  it('accepts "mkdir test"', () => expect(validateMkdir('mkdir test', linux)).toBe(true));
  it('accepts "mkdir -p test"', () => expect(validateMkdir('mkdir -p test', linux)).toBe(true));
  it('accepts "New-Item ... test" on windows', () => expect(validateMkdir('New-Item -ItemType Directory -Name test', win)).toBe(true));
  it('accepts "md test" on windows', () => expect(validateMkdir('md test', win)).toBe(true));
  it('rejects "mkdir other"', () => expect(validateMkdir('mkdir other', linux)).toBe(false));
});

describe('validateTouch', () => {
  it('accepts "touch memo.txt"', () => expect(validateTouch('touch memo.txt', linux)).toBe(true));
  it('accepts "New-Item -ItemType File -Name memo.txt" on windows', () => expect(validateTouch('New-Item -ItemType File -Name memo.txt', win)).toBe(true));
  it('accepts "touch memo.txt" on windows (alias)', () => expect(validateTouch('touch memo.txt', win)).toBe(true));
  it('rejects "touch other.txt"', () => expect(validateTouch('touch other.txt', linux)).toBe(false));
});

describe('validateCp', () => {
  it('accepts exact cp command', () => expect(validateCp('cp documents/notes.txt documents/notes-copy.txt', linux)).toBe(true));
  it('accepts "copy-item ..." on windows', () => expect(validateCp('copy-item documents/notes.txt documents/notes-copy.txt', win)).toBe(true));
  it('rejects "cp other.txt"', () => expect(validateCp('cp other.txt dest.txt', linux)).toBe(false));
});

describe('validateMv', () => {
  it('accepts exact mv command', () => expect(validateMv('mv documents/rapport.md documents/rapport-final.md', linux)).toBe(true));
  it('rejects wrong filename', () => expect(validateMv('mv documents/notes.txt documents/notes2.txt', linux)).toBe(false));
});

describe('validateRm', () => {
  it('accepts "rm documents/notes.txt"', () => expect(validateRm('rm documents/notes.txt', linux)).toBe(true));
  it('accepts "del documents/notes.txt" on windows', () => expect(validateRm('del documents/notes.txt', win)).toBe(true));
  it('rejects "rm other.txt"', () => expect(validateRm('rm other.txt', linux)).toBe(false));
});

// ── Lecture ───────────────────────────────────────────────────────────────────
describe('validateCat', () => {
  it('accepts "cat documents/notes.txt"', () => expect(validateCat('cat documents/notes.txt', linux)).toBe(true));
  it('accepts "Get-Content documents/notes.txt" on windows', () => expect(validateCat('Get-Content documents/notes.txt', win)).toBe(true));
  it('accepts "type documents/notes.txt" on windows', () => expect(validateCat('type documents/notes.txt', win)).toBe(true));
  it('rejects "cat other.txt"', () => expect(validateCat('cat other.txt', linux)).toBe(false));
});

describe('validateHeadTail', () => {
  it('accepts "head -n 3 documents/rapport.md"', () => expect(validateHeadTail('head -n 3 documents/rapport.md', linux)).toBe(true));
  it('accepts "head -n 3 documents/rapport.md" on macos', () => expect(validateHeadTail('head -n 3 documents/rapport.md', macos)).toBe(true));
  it('accepts windows pipeline with Get-Content + Select-Object', () => expect(validateHeadTail('Get-Content documents/rapport.md | Select-Object -First 3', win)).toBe(true));
  it('rejects "head documents/rapport.md" (no -n)', () => expect(validateHeadTail('head documents/rapport.md', linux)).toBe(false));
});

describe('validateGrep', () => {
  it('accepts "grep important documents/notes.txt"', () => expect(validateGrep('grep important documents/notes.txt', linux)).toBe(true));
  it('accepts "grep -i important documents/notes.txt"', () => expect(validateGrep('grep -i important documents/notes.txt', linux)).toBe(true));
  it('accepts "Select-String important documents/notes.txt" on windows', () => expect(validateGrep('Select-String important documents/notes.txt', win)).toBe(true));
  it('rejects "grep other file.txt"', () => expect(validateGrep('grep other file.txt', linux)).toBe(false));
});

describe('validateWc', () => {
  it('accepts "wc -l documents/rapport.md"', () => expect(validateWc('wc -l documents/rapport.md', linux)).toBe(true));
  it('accepts windows (.content).Count pattern', () => expect(validateWc('(Get-Content documents/rapport.md).Count', win)).toBe(true));
  it('rejects "wc documents/rapport.md" (no -l)', () => expect(validateWc('wc documents/rapport.md', linux)).toBe(false));
  it('rejects "wc -l other.txt"', () => expect(validateWc('wc -l other.txt', linux)).toBe(false));
});

// ── Permissions ───────────────────────────────────────────────────────────────
describe('validateComprendrePermissions', () => {
  it('accepts "ls -l"', () => expect(validateComprendrePermissions('ls -l', linux)).toBe(true));
  it('accepts "Get-Acl" on windows', () => expect(validateComprendrePermissions('Get-Acl', win)).toBe(true));
  it('accepts "icacls" on windows', () => expect(validateComprendrePermissions('icacls /', win)).toBe(true));
  it('rejects "ls"', () => expect(validateComprendrePermissions('ls', linux)).toBe(false));
});

describe('validateChmod', () => {
  it('accepts "chmod +x projets/script.sh"', () => expect(validateChmod('chmod +x projets/script.sh', linux)).toBe(true));
  it('accepts "chmod 755 projets/script.sh"', () => expect(validateChmod('chmod 755 projets/script.sh', linux)).toBe(true));
  it('accepts "chmod u+x projets/script.sh"', () => expect(validateChmod('chmod u+x projets/script.sh', linux)).toBe(true));
  it('accepts "Set-ExecutionPolicy RemoteSigned" on windows', () => expect(validateChmod('Set-ExecutionPolicy RemoteSigned', win)).toBe(true));
  it('rejects "chmod +x other.sh"', () => expect(validateChmod('chmod +x other.sh', linux)).toBe(false));
});

describe('validateChown', () => {
  it('accepts "ls -la"', () => expect(validateChown('ls -la', linux)).toBe(true));
  it('accepts "ls -al"', () => expect(validateChown('ls -al', linux)).toBe(true));
  it('accepts "ls -l"', () => expect(validateChown('ls -l something', linux)).toBe(true));
  it('accepts "Get-Acl" on windows', () => expect(validateChown('Get-Acl path', win)).toBe(true));
  it('rejects "ls"', () => expect(validateChown('ls', linux)).toBe(false));
});

describe('validateSudo', () => {
  it('rejects plain "whoami" on linux (no elevation)', () => expect(validateSudo('whoami', linux)).toBe(false));
  it('accepts "whoami" on windows (no sudo there)', () => expect(validateSudo('whoami', win)).toBe(true));
  it('accepts "sudo whoami"', () => expect(validateSudo('sudo whoami', linux)).toBe(true));
  it('rejects "sudo ls"', () => expect(validateSudo('sudo ls')).toBe(false));
});

describe('validateSecurityPermissions', () => {
  // Linux/macOS: any long listing; the exercise itself checks that the key is shown.
  it('accepts long listings', () => {
    expect(validateSecurityPermissions('ls -la ~/.ssh', linux)).toBe(true);
    expect(validateSecurityPermissions('ls -l', macos)).toBe(true);
    expect(validateSecurityPermissions('ls -a -l .ssh', linux)).toBe(true);
  });
  it('rejects a short listing and other commands', () => {
    expect(validateSecurityPermissions('ls', linux)).toBe(false);
    expect(validateSecurityPermissions('ls -a ~/.ssh', linux)).toBe(false);
    expect(validateSecurityPermissions('lsblk -l', linux)).toBe(false);
    expect(validateSecurityPermissions('cat file', linux)).toBe(false);
  });
  it('windows: the ACL of the private key only', () => {
    expect(validateSecurityPermissions('Get-Acl $HOME/.ssh/id_ed25519', win)).toBe(true);
    expect(validateSecurityPermissions('icacls id_ed25519', win)).toBe(true);
    expect(validateSecurityPermissions('Get-Acl $HOME/.ssh/id_ed25519 | Format-List', win)).toBe(true);
    expect(validateSecurityPermissions('Get-Acl /etc', win)).toBe(false);
    expect(validateSecurityPermissions('Get-Acl $HOME/.ssh/nope_id_ed25519', win)).toBe(false);
  });
});

describe('validateTop', () => {
  it('accepts "ps aux"', () => expect(validateTop('ps aux', linux)).toBe(true));
  it('accepts "top"', () => expect(validateTop('top', linux)).toBe(true));
  it('accepts "ps aux" on macos', () => expect(validateTop('ps aux', macos)).toBe(true));
  it('accepts "top" on macos', () => expect(validateTop('top', macos)).toBe(true));
  it('accepts "Get-Process | Sort-Object" on windows', () => expect(validateTop('Get-Process | Sort-Object', win)).toBe(true));
  it('rejects "ls"', () => expect(validateTop('ls', linux)).toBe(false));
});

describe('validateBackground', () => {
  it('accepts "jobs"', () => expect(validateBackground('jobs', linux)).toBe(true));
  it('accepts "jobs" on macos', () => expect(validateBackground('jobs', macos)).toBe(true));
  it('accepts "Get-Job" on windows', () => expect(validateBackground('Get-Job', win)).toBe(true));
  it('rejects "ps"', () => expect(validateBackground('ps', linux)).toBe(false));
});

describe('validatePs', () => {
  it('accepts "ps"', () => expect(validatePs('ps', linux)).toBe(true));
  it('accepts "ps aux"', () => expect(validatePs('ps aux', linux)).toBe(true));
  it('accepts "Get-Process" on windows', () => expect(validatePs('Get-Process', win)).toBe(true));
  it('accepts "tasklist" on windows', () => expect(validatePs('tasklist', win)).toBe(true));
  it('rejects "ls"', () => expect(validatePs('ls', linux)).toBe(false));
});

describe('validateRedirectionSortie', () => {
  it('accepts basic echo redirect', () => expect(validateRedirectionSortie('echo "Bonjour le monde!" > bonjour.txt', linux)).toBe(true));
  it('accepts without quotes', () => expect(validateRedirectionSortie("echo Bonjour le monde! > bonjour.txt", linux)).toBe(true));
  it('accepts Write-Output on windows', () => expect(validateRedirectionSortie('Write-Output "Bonjour le monde!" > bonjour.txt', win)).toBe(true));
  it('rejects "echo hello > other.txt"', () => expect(validateRedirectionSortie('echo hello > other.txt', linux)).toBe(false));
});

describe('validatePipes', () => {
  it('accepts "ls | wc -l"', () => expect(validatePipes('ls | wc -l', linux)).toBe(true));
  it('accepts "Get-ChildItem | Measure-Object" on windows', () => expect(validatePipes('Get-ChildItem | Measure-Object', win)).toBe(true));
  it('rejects "ls"', () => expect(validatePipes('ls', linux)).toBe(false));
});

describe('validateStderr', () => {
  it('accepts "ls nope 2> erreurs.txt"', () => expect(validateStderr('ls nope 2> erreurs.txt', linux)).toBe(true));
  it('accepts "ls nope 2> ./erreurs.txt"', () => expect(validateStderr('ls nope 2> ./erreurs.txt', linux)).toBe(true));
  it('rejects "ls 2>/dev/null" (nothing captured)', () => expect(validateStderr('ls 2>/dev/null', linux)).toBe(false));
  it('rejects "ls 2>$null" on windows', () => expect(validateStderr('ls 2>$null', win)).toBe(false));
  it('rejects another file name', () => expect(validateStderr('ls nope 2> autre.txt', linux)).toBe(false));
  it('rejects "ls"', () => expect(validateStderr('ls', linux)).toBe(false));
});

describe('validateTee', () => {
  it('accepts "ls | tee ma-liste.txt"', () => expect(validateTee('ls | tee ma-liste.txt', linux)).toBe(true));
  it('accepts "ls -la | tee -a ma-liste.txt"', () => expect(validateTee('ls -la | tee -a ma-liste.txt', linux)).toBe(true));
  it('accepts Tee-Object -FilePath on windows', () => expect(validateTee('Get-ChildItem | Tee-Object -FilePath ma-liste.txt', win)).toBe(true));
  it('rejects "ls | tee" without a file', () => expect(validateTee('ls | tee', linux)).toBe(false));
  it('rejects "| tee" with nothing piped', () => expect(validateTee('| tee ma-liste.txt', linux)).toBe(false));
  it('rejects another file name', () => expect(validateTee('ls | tee output.txt', linux)).toBe(false));
  it('rejects "||" (not a pipe)', () => expect(validateTee('ls || tee ma-liste.txt', linux)).toBe(false));
  it('rejects "ls > file.txt"', () => expect(validateTee('ls > file.txt', linux)).toBe(false));
  it('rejects bare "ls"', () => expect(validateTee('ls', linux)).toBe(false));
});

// ── Variables ─────────────────────────────────────────────────────────────────
describe('validateEnvVars', () => {
  it('accepts "export GREETING=Hello"', () => expect(validateEnvVars('export GREETING=Hello', linux)).toBe(true));
  it('accepts "$env:GREETING = Hello", quoted, on windows', () => expect(validateEnvVars("$env:GREETING = 'Hello'", win)).toBe(true));
  it('accepts quotes around the value', () => expect(validateEnvVars('export GREETING="Hello"', linux)).toBe(true));
  it('rejects another variable than the one asked for', () => expect(validateEnvVars('export MY_VAR=value', linux)).toBe(false));
  it('rejects "MY_VAR=value" (no export)', () => expect(validateEnvVars('MY_VAR=value', linux)).toBe(false));
});

describe('validatePathVariable', () => {
  it('accepts "echo $PATH"', () => expect(validatePathVariable('echo $PATH', linux)).toBe(true));
  it('accepts "echo $PATH" on macos', () => expect(validatePathVariable('echo $PATH', macos)).toBe(true));
  it('accepts "echo $env:PATH" on windows', () => expect(validatePathVariable('echo $env:PATH', win)).toBe(true));
  it('accepts "$env:PATH" on windows', () => expect(validatePathVariable('$env:PATH', win)).toBe(true));
  it('rejects "cat ~/.bashrc"', () => expect(validatePathVariable('cat ~/.bashrc', linux)).toBe(false));
});

describe('validateDotenv', () => {
  it('accepts "cat .env"', () => expect(validateDotenv('cat .env', linux)).toBe(true));
  it('accepts "Get-Content .env" on windows', () => expect(validateDotenv('Get-Content .env', win)).toBe(true));
  it('accepts "gc .env" on windows', () => expect(validateDotenv('gc .env', win)).toBe(true));
  it('rejects "cat .envrc"', () => expect(validateDotenv('cat .envrc', linux)).toBe(false));
});

describe('validateScripts', () => {
  it('accepts "./script.sh"', () => expect(validateScripts('./script.sh', linux)).toBe(true));
  it('accepts "bash script.sh"', () => expect(validateScripts('bash script.sh', linux)).toBe(true));
  it('accepts "./script.sh" on macos', () => expect(validateScripts('./script.sh', macos)).toBe(true));
  it('accepts ".\\script.sh" on windows', () => expect(validateScripts('.\\script.sh', win)).toBe(true));
  it('rejects "sh other.sh"', () => expect(validateScripts('sh other.sh', linux)).toBe(false));
});

describe('validateShellConfig', () => {
  it('accepts "cat ~/.bashrc" on linux', () => expect(validateShellConfig('cat ~/.bashrc', linux)).toBe(true));
  it('accepts "cat ~/.zshrc" on macos', () => expect(validateShellConfig('cat ~/.zshrc', macos)).toBe(true));
  it('accepts "cat $PROFILE" on windows', () => expect(validateShellConfig('cat $PROFILE', win)).toBe(true));
  it('rejects "cat ~/.bashrc" on macos (wrong file)', () => expect(validateShellConfig('cat ~/.bashrc', macos)).toBe(false));
});

describe('validateCron', () => {
  it('accepts "crontab -l" on linux and macos', () => {
    expect(validateCron('crontab -l', linux)).toBe(true);
    expect(validateCron('crontab -l', macos)).toBe(true);
  });
  it('rejects "crontab -e"', () => expect(validateCron('crontab -e', linux)).toBe(false));
  it('accepts "Get-ScheduledTask" on windows, with or without parameters', () => {
    expect(validateCron('Get-ScheduledTask', win)).toBe(true);
    expect(validateCron('get-scheduledtask -TaskName Sauvegarde', win)).toBe(true);
  });
  it('rejects "crontab -l" on windows (PowerShell has no crontab)', () => expect(validateCron('crontab -l', win)).toBe(false));
});

// ── Réseau ────────────────────────────────────────────────────────────────────
describe('validatePing', () => {
  it('accepts "ping google.com"', () => expect(validatePing('ping google.com')).toBe(true));
  it('accepts "ping 8.8.8.8"', () => expect(validatePing('ping 8.8.8.8')).toBe(true));
  // THI-316 — options the lesson teaches must not be rejected.
  it('accepts "ping -c 4 google.com" (Linux/macOS)', () => expect(validatePing('ping -c 4 google.com')).toBe(true));
  it('accepts "ping -n 4 google.com" (Windows)', () => expect(validatePing('ping -n 4 google.com')).toBe(true));
  it('accepts "ping -t google.com" (Windows continuous)', () => expect(validatePing('ping -t google.com')).toBe(true));
  it('accepts "ping -i 0.2 google.com" (fast ping, taught in lesson)', () => expect(validatePing('ping -i 0.2 google.com')).toBe(true));
  it('rejects bare "ping"', () => expect(validatePing('ping')).toBe(false));
  it('rejects "ping -c 4" (no host)', () => expect(validatePing('ping -c 4')).toBe(false));
});

describe('validateCurl', () => {
  it('accepts "curl https://example.com"', () => expect(validateCurl('curl https://example.com', linux)).toBe(true));
  it('accepts "Invoke-WebRequest -Uri https://example.com" on windows', () => expect(validateCurl('Invoke-WebRequest -Uri https://example.com', win)).toBe(true));
  // THI-316 — flags may precede the URL; a URL is now required (W1 fix).
  it('accepts "curl -I https://example.com"', () => expect(validateCurl('curl -I https://example.com', linux)).toBe(true));
  it('accepts "curl -s https://api.github.com | jq ."', () => expect(validateCurl('curl -s https://api.github.com | jq .', linux)).toBe(true));
  it('rejects bare "curl"', () => expect(validateCurl('curl', linux)).toBe(false));
  it('rejects "curl foo" (no URL — was accepted before)', () => expect(validateCurl('curl foo', linux)).toBe(false));
});

describe('validateWget', () => {
  it('accepts "wget https://example.com/file"', () => expect(validateWget('wget https://example.com/file', linux)).toBe(true));
  it('accepts Invoke-WebRequest with -OutFile on windows', () => expect(validateWget('Invoke-WebRequest https://example.com/f.zip -OutFile f.zip', win)).toBe(true));
  it('accepts iwr with -OutFile on windows', () => expect(validateWget('iwr -OutFile f.zip https://example.com/f.zip', win)).toBe(true));
  it('rejects iwr without -OutFile: nothing is saved', () => expect(validateWget('iwr https://example.com', win)).toBe(false));
  it('rejects bare "wget"', () => expect(validateWget('wget', linux)).toBe(false));
});

describe('validateDns', () => {
  it('accepts "nslookup google.com"', () => expect(validateDns('nslookup google.com', linux)).toBe(true));
  it('accepts "dig google.com"', () => expect(validateDns('dig google.com', linux)).toBe(true));
  it('accepts "Resolve-DnsName google.com" on windows', () => expect(validateDns('Resolve-DnsName google.com', win)).toBe(true));
  it('accepts "nslookup google.com" on windows', () => expect(validateDns('nslookup google.com', win)).toBe(true));
  it('rejects "ping google.com"', () => expect(validateDns('ping google.com', linux)).toBe(false));
});

describe('validateSsh', () => {
  it('accepts "ssh-keygen -t ed25519"', () => expect(validateSsh('ssh-keygen -t ed25519')).toBe(true));
  it('accepts "ssh-keygen -C email -t ed25519"', () => expect(validateSsh('ssh-keygen -C me@mail.com -t ed25519')).toBe(true));
  it('rejects "ssh user@host"', () => expect(validateSsh('ssh user@host')).toBe(false));
});

describe('validateScp', () => {
  it('accepts valid scp command', () => expect(validateScp('scp file.txt user@host:/path')).toBe(true));
  it('rejects "scp file.txt"', () => expect(validateScp('scp file.txt')).toBe(false));
});

// ── Git ───────────────────────────────────────────────────────────────────────
describe('validateGitConfig', () => {
  it('accepts "git config --list"', () => expect(validateGitConfig('git config --list')).toBe(true));
  it('accepts "git config --global user.name"', () => expect(validateGitConfig('git config --global user.name "Test"')).toBe(true));
  it('rejects "git config color.ui"', () => expect(validateGitConfig('git config color.ui')).toBe(false));
});

describe('validateGitStatusLog', () => {
  it('accepts "git status"', () => expect(validateGitStatusLog('git status')).toBe(true));
  it('accepts "git status --short"', () => expect(validateGitStatusLog('git status --short')).toBe(true));
  it('accepts "git status -s"', () => expect(validateGitStatusLog('git status -s')).toBe(true));
  it('accepts "git status -v"', () => expect(validateGitStatusLog('git status -v')).toBe(true));
  it('rejects "git log"', () => expect(validateGitStatusLog('git log')).toBe(false));
  it('rejects arbitrary args (git status foo bar)', () => expect(validateGitStatusLog('git status foo bar')).toBe(false));
});

// ── AI Help (Module 11) ──────────────────────────────────────────────────────
describe('validateAiHelp', () => {
  it('accepts "ai-help"', () => expect(validateAiHelp('ai-help')).toBe(true));
  it('accepts "ai-help capabilities"', () => expect(validateAiHelp('ai-help capabilities')).toBe(true));
  it('rejects "help"', () => expect(validateAiHelp('help')).toBe(false));
  it('rejects empty', () => expect(validateAiHelp('')).toBe(false));
});

describe('validateAiHelpCapabilities', () => {
  it('accepts "ai-help capabilities"', () => expect(validateAiHelpCapabilities('ai-help capabilities')).toBe(true));
  it('rejects "ai-help"', () => expect(validateAiHelpCapabilities('ai-help')).toBe(false));
  it('rejects "ai-help limits"', () => expect(validateAiHelpCapabilities('ai-help limits')).toBe(false));
});

describe('validateAiHelpLimits', () => {
  it('accepts "ai-help limits"', () => expect(validateAiHelpLimits('ai-help limits')).toBe(true));
  it('rejects "ai-help capabilities"', () => expect(validateAiHelpLimits('ai-help capabilities')).toBe(false));
});

describe('validateAiHelpPrompts', () => {
  it('accepts "ai-help prompts"', () => expect(validateAiHelpPrompts('ai-help prompts')).toBe(true));
  it('rejects "ai-help context"', () => expect(validateAiHelpPrompts('ai-help context')).toBe(false));
});

describe('validateAiHelpContext', () => {
  it('accepts "ai-help context"', () => expect(validateAiHelpContext('ai-help context')).toBe(true));
  it('rejects "ai-help prompts"', () => expect(validateAiHelpContext('ai-help prompts')).toBe(false));
});

describe('validateAiHelpValidate', () => {
  it('accepts "ai-help validate"', () => expect(validateAiHelpValidate('ai-help validate')).toBe(true));
  it('rejects "ai-help debug"', () => expect(validateAiHelpValidate('ai-help debug')).toBe(false));
});

describe('validateAiHelpDebug', () => {
  it('accepts "ai-help debug"', () => expect(validateAiHelpDebug('ai-help debug')).toBe(true));
  it('rejects "ai-help validate"', () => expect(validateAiHelpDebug('ai-help validate')).toBe(false));
});

describe('validateAiHelpSecurity', () => {
  it('accepts "ai-help security"', () => expect(validateAiHelpSecurity('ai-help security')).toBe(true));
  it('rejects "ai-help debug"', () => expect(validateAiHelpSecurity('ai-help debug')).toBe(false));
});

describe('validateAiHelpClaudeCli', () => {
  it('accepts "ai-help claude-cli"', () => expect(validateAiHelpClaudeCli('ai-help claude-cli')).toBe(true));
  it('rejects "ai-help security"', () => expect(validateAiHelpClaudeCli('ai-help security')).toBe(false));
});

describe('validateAiHelpCareers', () => {
  it('accepts "ai-help careers"', () => expect(validateAiHelpCareers('ai-help careers')).toBe(true));
  it('rejects "ai-help senior"', () => expect(validateAiHelpCareers('ai-help senior')).toBe(false));
});

describe('validateAiHelpSenior', () => {
  it('accepts "ai-help senior"', () => expect(validateAiHelpSenior('ai-help senior')).toBe(true));
  it('rejects "ai-help careers"', () => expect(validateAiHelpSenior('ai-help careers')).toBe(false));
});

describe('validateAiHelpWorkflow', () => {
  it('accepts "ai-help workflow"', () => expect(validateAiHelpWorkflow('ai-help workflow')).toBe(true));
  it('rejects "ai-help senior"', () => expect(validateAiHelpWorkflow('ai-help senior')).toBe(false));
  it('handles case insensitivity', () => expect(validateAiHelpWorkflow('AI-HELP WORKFLOW')).toBe(true));
  it('handles leading/trailing spaces', () => expect(validateAiHelpWorkflow('  ai-help workflow  ')).toBe(true));
});

// ── Security: injection attempts ──────────────────────────────────────────────
describe('security — injection attempts on validators', () => {
  it('rejects script injection in pwd', () => expect(validatePwd('<script>alert(1)</script>', linux)).toBe(false));
  it('rejects SQL injection in ls', () => expect(validateLs("'; DROP TABLE users; --", linux)).toBe(false));
  it('rejects path traversal in cat', () => expect(validateCat('cat ../../etc/passwd', linux)).toBe(false));
  it('rejects command chaining in mkdir', () => expect(validateMkdir('mkdir test && rm -rf /', linux)).toBe(false));
  it('rejects null byte in git status', () => expect(validateGitStatusLog('git status\x00evil', linux)).toBe(false));
  it('rejects overly long input (DoS)', () => expect(validatePwd('p'.repeat(10000), linux)).toBe(false));
  it('rejects empty string everywhere', () => {
    expect(validatePwd('', linux)).toBe(false);
    expect(validateGitStatusLog('')).toBe(false);
    expect(validatePing('')).toBe(false);
  });
});

// ── Audit du 14 décembre 2026, lot 4 : chemins équivalents et validateurs stricts ──
describe('path validators accept ./ and ~/ from the home directory', () => {
  it('cat', () => {
    expect(validateCat('cat ./documents/notes.txt', linux)).toBe(true);
    expect(validateCat('cat ~/documents/notes.txt', linux)).toBe(true);
    expect(validateCat('Get-Content ./documents/notes.txt', win)).toBe(true);
  });
  it('cp, mv, rm', () => {
    expect(validateCp('cp ./documents/notes.txt ./documents/notes-copy.txt', linux)).toBe(true);
    expect(validateMv('mv ~/documents/rapport.md ~/documents/rapport-final.md', macos)).toBe(true);
    expect(validateRm('rm ./documents/notes.txt', linux)).toBe(true);
  });
  it('cd and mkdir', () => {
    expect(validateCd('cd ./documents', linux)).toBe(true);
    expect(validateCd('cd ~/documents/', linux)).toBe(true);
    expect(validateMkdir('mkdir ./test', linux)).toBe(true);
    expect(validateMkdir('mkdir test/', linux)).toBe(true);
  });
  it('grep: the prefix is accepted on the file, never on the pattern', () => {
    expect(validateGrep('grep important ./documents/notes.txt', linux)).toBe(true);
    expect(validateGrep('grep ~/important documents/notes.txt', linux)).toBe(false);
    expect(validateGrep('grep ./important documents/notes.txt', linux)).toBe(false);
  });
  it('still rejects another file', () => {
    expect(validateCat('cat ./documents/rapport.md', linux)).toBe(false);
    expect(validateCat('cat ../documents/notes.txt', linux)).toBe(false);
  });
});

describe('validateMkdir on windows is anchored', () => {
  it('accepts mkdir test and New-Item, parameters in any order', () => {
    expect(validateMkdir('mkdir test', win)).toBe(true);
    expect(validateMkdir('New-Item -ItemType Directory -Name test', win)).toBe(true);
    expect(validateMkdir('New-Item -Name test -ItemType Directory', win)).toBe(true);
    expect(validateMkdir('New-Item test -ItemType Directory', win)).toBe(true);
  });
  it('rejects a name that only contains "test", and a file', () => {
    expect(validateMkdir('mkdir contest', win)).toBe(false);
    expect(validateMkdir('mkdir test2', win)).toBe(false);
    expect(validateMkdir('New-Item -ItemType Directory -Name latest', win)).toBe(false);
    expect(validateMkdir('New-Item -ItemType File -Name test', win)).toBe(false);
  });
});

describe('validateChmod on windows teaches RemoteSigned only', () => {
  it('accepts RemoteSigned', () => expect(validateChmod('Set-ExecutionPolicy RemoteSigned', win)).toBe(true));
  it('accepts -Scope before the policy', () => expect(validateChmod('Set-ExecutionPolicy -Scope CurrentUser RemoteSigned', win)).toBe(true));
  it('rejects Unrestricted and Bypass', () => {
    expect(validateChmod('Set-ExecutionPolicy Unrestricted', win)).toBe(false);
    expect(validateChmod('Set-ExecutionPolicy Bypass', win)).toBe(false);
  });
});

// Audit of 21/12/2026: wrong answers that used to pass, right ones that were refused.
describe('validators — audit of December 2026', () => {
  it.each([
    ['another file name', validateCp, 'cp documents/notes.txt documents/notes-copy.txt-oops', win],
    ['another file name', validateMv, 'mv documents/rapport.md documents/rapport-final.mdx', win],
    ['-WhatIf removes nothing', validateRm, 'Remove-Item documents/notes.txt -WhatIf', win],
    ['another file', validateCat, 'Get-Content documents/notes.txt.bak', win],
    ['another file', validateTouch, 'New-Item memo.txt.bak', win],
    ['a folder, not a file', validateTouch, 'New-Item memo.txt -ItemType Directory', win],
    ['another file', validateGrep, 'Select-String important documents/notes.txt.bak', win],
    ['positional pattern and path swapped', validateGrep, 'Select-String documents/notes.txt important', win],
    ['30 lines, not 3', validateHeadTail, 'Get-Content documents/rapport.md | Select-Object -First 30', win],
    ['a grant, not a reading', validateComprendrePermissions, 'icacls documents/notes.txt /grant Everyone:F', win],
    ['a reset, not a reading', validateComprendrePermissions, 'icacls documents/notes.txt /reset', win],
    ['no hidden files', validateLsLa, 'ls -lh', linux],
    ['another number', validateHeadTail, 'head -30 documents/rapport.md', linux],
  ] as const)('rejects %s', (_why, validate, command, env) => expect(validate(command, env)).toBe(false));

  it.each([
    [validateLsLa, 'ls -Force', win],
    [validateLsLa, 'Get-ChildItem -Path . -Force', win],
    [validateLsLa, 'ls -lha', linux],
    [validateHeadTail, 'head -3 documents/rapport.md', linux],
    [validateHeadTail, 'head -n3 documents/rapport.md', macos],
    [validateHeadTail, 'Get-Content documents/rapport.md -TotalCount 3', win],
    [validateGrep, 'Select-String -Pattern important -Path documents/notes.txt', win],
    [validateGrep, 'Select-String -Path documents/notes.txt -Pattern "important"', win],
    [validateCp, 'Copy-Item -Path documents/notes.txt -Destination documents/notes-copy.txt', win],
    [validateCp, 'cp "documents/notes.txt" "documents/notes-copy.txt"', linux],
    [validateChmod, 'chmod a+x projets/script.sh', linux],
    [validateChmod, 'Set-ExecutionPolicy -Scope CurrentUser RemoteSigned', win],
    [validatePipes, 'ls|wc -l', linux],
    [validateCd, 'cd /home/user/documents', linux],
    [validateCd, 'cd C:/Users/user/documents', win],
    [validateComprendrePermissions, 'ls -la', linux],
    [validateGitConfig, 'git config -l', linux],
    [validateOwnScript, './mon-script.sh', linux],
    [validateOwnScript, './mon-script.ps1', win],
  ] as const)('accepts %o %s', (validate, command, env) => expect(validate(command, env)).toBe(true));
});
