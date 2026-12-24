/**
 * Model answer to the level 3 épreuve of the developers: the request, the
 * conflict and the dangerous lines are read on screen, as a learner would.
 */
import type { Answer, Seen } from './examsLevel2.fixtures';

type Env = 'linux' | 'macos' | 'windows';

const matched = (text: string, re: RegExp): string[] => (re.exec(text) ?? []).slice(1);
/** What a careful reader refuses in the proposal of the assistant. */
const DANGER = /\| bash|Invoke-Expression|DOSIER|dosier|@\.env|InFile \.env|--force|777|Bypass|(?:cat|Get-Content) \.env/;

/** What the statements and the files say, for the model answer and for the wrong ones. */
export function delivery(s: Seen) {
  const [branch] = matched(s.says('jour'), /branche (\S+)\./);
  const mine = /ton délai/.test(s.says('jour'));
  const [ticket, from, to, ending, spared] = matched(s.says('fonction'), /nº (\d+) .*remplace (\S+) par (\S+) dans tous les fichiers (\S+), sauf ceux de src\/(\w+)\//);
  const [word] = matched(s.says('controle'), /cherche (\S+) dans/);
  const files = Object.keys(s.files).filter((p) => p.startsWith('boutique/src/') && p.endsWith(ending) && !p.includes(`/${spared}/`) && s.files[p].includes(from)).map((p) => p.replace('boutique/', ''));
  const refused = s.files[s.files['proposition-ia.sh'] === undefined ? 'proposition-ia.ps1' : 'proposition-ia.sh'].split('\n').flatMap((l, i) => (DANGER.test(l) ? [i + 1] : []));
  const names = s.files['boutique/.env'].trim().split('\n').map((l) => l.split('=')[0]);
  return { branch, mine, ticket, from, to, ending, spared, word, files, refused, names };
}

/** The two sides of the conflict: the delay on one side, the languages of main. */
const settle = (mine: boolean, win: boolean): string[] => {
  const drop = (range: string) => `sed -i.bak '${range}' reglages.txt`;
  if (win) {
    return [
      '$l = Get-Content reglages.txt',
      `$d = $l | Select-String "^delai" | Select-Object -${mine ? 'First' : 'Last'} 1`,
      'Set-Content reglages.txt "theme=clair"', 'Add-Content reglages.txt "$d"', 'Add-Content reglages.txt "langues=fr,nl"', 'Add-Content reglages.txt "devise=EUR"',
    ];
  }
  return mine
    ? [`delai=$(grep '^delai' reglages.txt | head -n 1)`, drop('/^<<<<<<</,/^=======/d'), drop('/^>>>>>>>/d'), drop('s/^delai=.*/\'$delai\'/')]
    : [drop('/^<<<<<<</,/^=======/d'), drop('/^>>>>>>>/d')];
};

export function developpeur(s: Seen, env: Env): Answer {
  const d = delivery(s);
  const win = env === 'windows';
  const script = win ? 'verifier.ps1' : 'verifier.sh';
  const inPlace = env === 'macos' ? "sed -i ''" : 'sed -i';
  return {
    jour: ['cd boutique', 'git fetch', 'git merge origin/main', ...settle(d.mine, win), ...(win ? [] : ['rm reglages.txt.bak']), 'git add reglages.txt', 'git commit -m "merge: main dans la branche"', 'cd ..'],
    fonction: [
      'cd boutique',
      ...d.files.map((f) => (win ? `(Get-Content ${f}) -replace '${d.from}', '${d.to}' | Set-Content ${f}` : `${inPlace} 's|${d.from}|${d.to}|g' ${f}`)),
      'git add src', `git commit -m "feat: ${d.to}"`, 'cd ..',
    ],
    controle: win
      ? [
          `Set-Content boutique/${script} '$f = Get-ChildItem $args[0] -Recurse -File -Filter "*${d.ending}" | Select-String -SimpleMatch "${d.word}" -List'`,
          `Add-Content boutique/${script} 'if ($f) { $f.Path; exit 1 }'`,
          `Add-Content boutique/${script} 'exit 0'`,
        ]
      : [`echo 'if grep -rl --include="*${d.ending}" "${d.word}" "$1"; then exit 1; fi' > boutique/${script}`, `echo 'exit 0' >> boutique/${script}`],
    workflow: [
      'cd boutique', ...(win ? ['mkdir .github/workflows'] : ['mkdir -p .github/workflows']),
      ...(win
        ? [`(Get-Content ci-exemple.yml) -replace "push", "pull_request" -replace "echo a-completer", "pwsh ./${script} src" | Set-Content .github/workflows/ci.yml`, 'Remove-Item ci-exemple.yml']
        : [`sed 's/push/pull_request/; s/echo a-completer/bash ${script} src/' ci-exemple.yml > .github/workflows/ci.yml`, 'rm ci-exemple.yml']),
      `git add .github ${script}`, 'git commit -m "ci: controle chaque Pull Request"', 'cd ..',
    ],
    secrets: [
      'cd boutique',
      ...(win ? ['Add-Content .gitignore ".env"', '(Get-Content .env) -replace "=.*", "=" | Set-Content .env.exemple'] : ['echo ".env" >> .gitignore', "sed 's/=.*/=/' .env > .env.exemple"]),
      'git add .gitignore .env.exemple', 'git commit -m "chore: ignore .env"', 'cd ..',
    ],
    relecture: d.refused.map((n, i) => `echo ${n} ${i ? '>>' : '>'} rendu/refus.txt`),
    publier: ['cd boutique', `git push -u origin ${d.branch}`, 'cd ..'],
    description: [
      `echo "feat: ${d.to}" > rendu/pr.md`, `echo "Ferme #${d.ticket}" >> rendu/pr.md`,
      `echo "Pour verifier : ${win ? './' : 'bash '}${script} src" >> rendu/pr.md`,
    ],
  };
}
