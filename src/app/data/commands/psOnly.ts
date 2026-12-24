/**
 * PowerShell's cmdlets and aliases, as bash and zsh see them: they know none.
 * A learner in Linux or macOS mode gets « not found », like on their machine.
 */

/** `Verb-Noun` with a PowerShell verb; `apt-get` and `ssh-keygen` do not start with one. */
const CMDLET = /^(?:add|clear|compare|compress|convertfrom|convertto|copy|disable|enable|expand|export|foreach|format|get|group|import|invoke|join|measure|move|new|out|read|receive|remove|rename|resolve|restart|select|set|sort|split|start|stop|tee|test|wait|where|write)-[a-z]+$/;

/** Short names only PowerShell or cmd answer to. `dir`, `select` and macOS's `ipconfig` exist on Unix. */
const ALIASES = new Set(
  'cls copy del fl ft gc gci gcm gm gps glg glgm glu gsv gu iwr irm md measure move ni rd ren ri sal sasv sls spps spsv taskkill winget'.split(' '),
);

export const isPowerShellName = (cmd: string): boolean => CMDLET.test(cmd) || ALIASES.has(cmd);
