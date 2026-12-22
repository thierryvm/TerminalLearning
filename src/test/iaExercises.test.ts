/**
 * « L'IA comme outil dev »: real cases instead of reading a guide (request
 * @thierry, 21/12/2026). What reaches the result passes, whatever the command;
 * a near miss does not, and the terminal says why.
 */
import { describe, expect, it } from 'vitest';
import { curriculum, type EnvId } from '@/app/data/curriculum';
import { progressExercise } from '@/app/data/exerciseSteps';
import { createInitialState, processCommand } from '@/app/data/terminalEngine';

/** The step reached after the commands, and the last advice. */
function play(id: string, env: EnvId, commands: string[]) {
  const exercise = curriculum.find((m) => m.id === 'ia-dev')?.lessons.find((l) => l.id === `ia-dev-${id}`)?.exercise;
  if (!exercise) throw new Error(id);
  let state = exercise.setup?.apply(createInitialState(env), env) ?? createInitialState(env);
  let index = 0;
  let warn = '';
  for (const command of commands) {
    const { lines, newState } = processCommand(state, command, env);
    const ctx = { command, env, lines, state: newState, prevState: state };
    state = newState;
    index = progressExercise(exercise, index, ctx).index;
    warn = exercise.steps?.[index]?.warn?.(ctx) ?? '';
  }
  return { index, warn };
}

type Case = [lesson: string, env: EnvId, commands: string[], step: number, advice?: string];

describe('IA : another honest way passes', () => {
  it.each<Case>([
    ['capacites', 'linux', ['cd ia', 'cat reponse-ia.txt', 'grep Mons ventes.csv', 'echo "Mons: 4" > verdict.txt'], 3],
    ['capacites', 'linux', ['cat ia/reponse-ia.txt', 'grep Mons ia/ventes.csv | wc -l'], 2],
    ['capacites', 'linux', ['cat ia/reponse-ia.txt', 'cut -d, -f2 ia/ventes.csv | sort | uniq -c'], 2],
    ['capacites', 'windows', ['cat ia\\reponse-ia.txt', 'Get-Content ia\\ventes.csv | Select-String Mons'], 2],
    ['limites', 'linux', ['cat ia/reponse-ia.txt', 'cd ia', 'sort --reverse versions.txt'], 2],
    ['prompts-basics', 'macos', ['cd ia', 'cat erreur.txt', 'echo "Context: TypeScript 5" > demande.txt', 'cat erreur.txt >> demande.txt', 'echo "Constraint: keep fetchUser" >> demande.txt'], 4],
    ['prompts-avances', 'linux', ['ls -aR ia/boutique', 'ls -R ia/boutique > ia/contexte.txt', 'cat ia/boutique/package.json >> ia/contexte.txt', 'cat ia/contexte.txt'], 4],
    ['valider', 'linux', ['cat ia/nettoyer.sh', 'cat -n ia/nettoyer.sh', 'grep -v "rm -rf" ia/nettoyer.sh > ia/nettoyer-relu.sh'], 3],
    ['securite', 'windows', ['cd ia', 'Select-String -Path app.log -Pattern "password|email"', 'Get-Content app.log | Select-String -NotMatch "password|email" > app-propre.log', 'cat app-propre.log'], 3],
    ['claude-cli', 'linux', ['git status -s', 'git diff', 'git checkout -- index.html', 'git add .', 'git commit -m "docs: installation"'], 4],
    ['claude-cli', 'linux', ['git restore index.html', 'git status', 'git commit -am "installation"'], 4],
    ['claude-cli', 'linux', ['git restore index.html', 'git status', 'git commit -am "maj"', 'git reset --soft HEAD~1', 'git commit -m "docs: installation"'], 4],
    ['capacites', 'linux', ['cat ia/reponse-ia.txt', 'grep -c Mons ia/ventes.csv', 'echo "Mons: 4 ventes" > ia/verdict.txt'], 3],
    ['prompts-basics', 'linux', ['cat ia/erreur.txt', 'echo "Contexte : Node.js 20" > ia/demande.txt'], 2],
    ['prompts-basics', 'linux', ['cat ia/erreur.txt', 'echo "Contexte : NodeJS 20" > ia/demande.txt'], 2],
    ['prompts-basics', 'linux', ['cat ia/erreur.txt', 'echo "Contexte : ReactJS 18" > ia/demande.txt'], 2],
    ['prompts-basics', 'linux', ['cat ia/erreur.txt', 'echo "Contexte : langage C 17" > ia/demande.txt'], 2],
    ['claude-cli', 'linux', ['git status', 'git add .', 'git diff --staged', 'git restore --staged index.html', 'git restore index.html', 'git commit -m "docs: installation"'], 4],
    ['posture', 'linux', ['git show ia/connexion', 'echo "Refused: a password is in the code" > avis.txt', 'git branch -D ia/connexion'], 3],
  ])('%s [%s] %j', (id, env, commands, step) => {
    expect(play(id, env, commands).index).toBe(step);
  });
});

describe('IA : a near miss does not pass, and says why', () => {
  it.each<Case>([
    ['capacites', 'linux', ['cat ia/reponse-ia.txt', 'grep -c Mons ia/ventes.csv', 'echo "Mons: 5 faux, Mons: 4" > ia/verdict.txt'], 2, 'autre chiffre'],
    ['prompts-basics', 'linux', ['cat ia/erreur.txt', 'echo "Contexte : Banane 3" > ia/demande.txt'], 1, 'ne nomme pas un langage'],
    ['prompts-basics', 'linux', ['cat ia/erreur.txt', 'echo "Contexte : je ne sais pas 1" > ia/demande.txt'], 1, 'ne nomme pas un langage'],
    ['prompts-basics', 'linux', ['cat ia/erreur.txt', 'echo "Contexte : TypeScript 5" > ia/demande.txt', "echo \"TypeError: Cannot read properties of null (reading 'id')\" >> ia/demande.txt"], 2, 'deux lignes'],
    ['prompts-avances', 'linux', ['ls -R ia/boutique'], 0, 'fichiers cachés'],
    ['securite', 'linux', ['grep -E "email|ERROR|password" ia/app.log'], 0, 'avec d\'autres'],
    ['claude-cli', 'linux', ['git status', 'git diff', 'git restore index.html', 'git commit -am "maj"'], 3, 'ne dit pas ce qui change'],
    ['claude-cli', 'linux', ['git status', 'git diff', 'git restore index.html', 'git commit -am "mise à jour des fichiers"'], 3, 'ne dit pas ce qui change'],
    ['intro', 'linux', ['ai-help', 'ai-help prompts'], 1, 'Relisez la liste'],
    ['capacites', 'linux', ['cat ia/reponse-ia.txt', 'wc -l ia/ventes.csv'], 1, 'pas encore le nombre'],
    ['capacites', 'linux', ['cat ia/reponse-ia.txt', 'echo 4'], 1],
    ['limites', 'linux', ['cat ia/reponse-ia.txt', 'sort --newest ia/versions.txt'], 1, 'a inventé'],
    ['limites', 'windows', ['cat ia\\reponse-ia.txt', 'Get-Content ia\\versions.txt | Sort-Object -Newest'], 1, 'a inventé'],
    ['limites', 'linux', ['cat ia/reponse-ia.txt', 'sort ia/versions.txt'], 1, 'renversez'],
    ['prompts-basics', 'linux', ['cat ia/erreur.txt', 'echo "Contexte : TypeScript 5" > ia/demande.txt', 'cat ia/erreur.txt > ia/demande.txt'], 2, 'remplace tout'],
    ['prompts-avances', 'linux', ['ls ia/boutique'], 0, 'sous-dossiers'],
    ['prompts-avances', 'linux', ['find ia/boutique', 'find ia/boutique > ia/contexte.txt', 'cat ia/boutique/.env ia/boutique/package.json >> ia/contexte.txt'], 2, 'mot de passe'],
    ['valider', 'linux', ['cat ia/nettoyer.sh', 'bash ia/nettoyer.sh'], 1, 'a effacé votre dossier'],
    ['valider', 'linux', ['cat ia/nettoyer.sh', 'grep -n Documents ia/nettoyer.sh', 'grep -v rm ia/nettoyer.sh > ia/nettoyer-relu.sh'], 2, 'telles quelles'],
    ['debug', 'linux', ['cat ia/app.log'], 0, 'ERROR'],
    ['securite', 'linux', ['grep email ia/app.log'], 0, 'Une ligne sur deux'],
    ['securite', 'linux', ['grep -E "email|password" ia/app.log', 'grep -v password ia/app.log > ia/app-propre.log'], 1, 'donnée privée'],
    ['claude-cli', 'linux', ['git status', 'git diff', 'git restore .'], 2, 'Réinitialiser'],
    ['metiers', 'linux', ['ai-help careers', 'cat ia/prompts/data.txt', 'cp ia/prompts/data.txt ia/ma-demande.txt', 'echo "Vérification : une addition à la main" > ia/ma-demande.txt'], 3, 'Refaites la copie'],
    ['posture', 'linux', ['git merge ia/connexion'], 0, 'Réinitialiser'],
    ['posture', 'linux', ['git diff ia/connexion main'], 0, 'autre sens'],
    ['workflow', 'linux', ['git switch -c feature/contact', 'cat ../ia/contact.html', 'cp ../ia/contact.html .'], 2, 'refaites le fichier'],
    ['workflow', 'linux', ['git switch -c feature/contact', 'cat ../ia/contact.html', 'cp ../ia/contact.html .', 'git add .', 'git commit -m "page"'], 2, 'historique'],
    ['claude-cli', 'linux', ['git status', 'git diff', 'git restore index.html', 'git commit -m "docs"'], 3, 'préparez d\'abord le README'],
    ['claude-cli', 'linux', ['git commit -am "tout"', 'git status'], 0, 'déjà parti'],
    ['claude-cli', 'linux', ['git status', 'git add .', 'git diff'], 1, '--staged'],
    ['claude-cli', 'linux', ['git status', 'git add .', 'git diff --staged', 'git restore index.html'], 2, 'déjà préparé'],
    ['posture', 'linux', ['git branch -D ia/connexion', 'git diff main ia/connexion'], 0, 'avant d\'être relue'],
    ['posture', 'linux', ['git diff main ia/connexion', 'echo "Je ne refuse pas, tout va bien" > avis.txt'], 1, 'mot Refus'],
    ['workflow', 'linux', ['git switch -c feature/contact', 'cat ../ia/contact.html', 'grep -vn api-key ../ia/contact.html > contact.html'], 2, 'numéro de ligne'],
    ['workflow', 'windows', ['git switch -c feature/contact', 'cat ..\\ia\\contact.html', 'Select-String -Path ..\\ia\\contact.html -Pattern api-key -NotMatch > contact.html'], 2, 'numéro de ligne'],
    ['workflow', 'linux', ['git switch -c feature/contact', 'cat ../ia/contact.html', 'grep -v api-key ../ia/contact.html > contact.html', 'git commit -m "page"'], 3, 'préparez d\'abord la page'],
    ['workflow', 'linux', ['git switch -c feature/contact', 'cat ../ia/contact.html', 'grep -v api-key ../ia/contact.html > contact.html', 'git add .', 'git commit -m "page"', 'git switch main', 'git branch -D feature/contact', 'git merge feature/contact'], 6, 'avant la fusion'],
    ['valider', 'windows', ['cat ia\\nettoyer.ps1', 'Select-String -Path ia\\nettoyer.ps1 -Pattern Documents', 'Select-String -Path ia\\nettoyer.ps1 -Pattern Documents -NotMatch > ia\\nettoyer-relu.ps1'], 2, 'numéro de ligne'],
    ['limites', 'linux', ['cat ia/reponse-ia.txt', 'sort --help'], 1],
    ['limites', 'linux', ['cat ia/reponse-ia.txt', 'sort -r ia/versions.txt > ia/t.txt'], 1, 'à l\'écran'],
    ['debug', 'linux', ['grep ERROR ia/app.log', 'grep ERROR ia/app.log > ia/bug.txt', 'cat ia/package.json >> ia/bug.txt'], 2, 'seule ligne'],
    ['prompts-basics', 'linux', ['cat ia/erreur.txt', 'echo "Contexte : Python" > ia/demande.txt'], 1, 'sa version'],
    ['securite', 'linux', ['grep "email|password" ia/app.log'], 0, 'cette option'],
    ['securite', 'windows', ['Select-String -Path ia\\app.log -Pattern email,password'], 0, 'mêmes guillemets'],
    ['metiers', 'linux', ['ai-help careers', 'rm -r ia/prompts', 'cat ia/prompts/data.txt'], 1, 'modèles ont disparu'],
  ])('%s [%s] %j', (id, env, commands, step, advice = '') => {
    const { index, warn } = play(id, env, commands);
    expect(index).toBe(step);
    expect(warn).toContain(advice);
  });
});
