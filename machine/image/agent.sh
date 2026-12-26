#!/bin/bash
# The page talks to the machine here, never in the learner's terminal.
# One request: an id, a script on lines of 1000 characters at most, a dot. Its
# own line breaks travel as \x1f, `>` as \x1e. Builtins only: on a small
# computer, each process started here costs the learner a second.
stty -echo -icrnl
while IFS= read -r id; do
  script=
  while IFS= read -r line && [ "$line" != . ]; do script+=$line; done
  script=${script//$'\x1f'/$'\n'}
  answer=$(eval "$script" 2>&1 </dev/null)
  answer=${answer//$'\n'/$'\x1f'}
  printf '\n<%s %s>\n' "$id" "${answer//>/$'\x1e'}"
done
