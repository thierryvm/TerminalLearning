/**
 * The value Oh My Zsh gives `PROMPT` for the themes this terminal can draw, as
 * `print -r -- "$PROMPT"` shows it (master, 22 December 2026). Apart from
 * promptThemes.ts: the lessons need it, not the drawings.
 */
const E = '\x1b';

export const OMZ_PROMPTS: Record<string, string> = {
  robbyrussell: `%(?:%{${E}[01;32m%}%1{➜%} :%{${E}[01;31m%}%1{➜%} ) %{${E}[36m%}%c%{${E}[00m%} $(git_prompt_info)`,
  agnoster: '%{%f%b%k%}$(build_prompt) ',
  bira: `╭─$(conda_prompt_info)%B%(!.%{${E}[31m%}.%{${E}[32m%})%n@%m%{${E}[00m%} %B%{${E}[34m%}%~ %{${E}[00m%}$(ruby_prompt_info)$(git_prompt_info)$(hg_prompt_info)$(virtualenv_prompt_info)\n╰─%B%(!.#.$)%b `,
};
