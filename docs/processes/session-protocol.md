# Début et fin de session

> Détail des règles résumées dans `CLAUDE.md`. Créé le 22 décembre 2026 à partir de l'ancien `CLAUDE.md`.

Les outils complets n'existent que sur le PC de Thierry : la mémoire de Claude Code (`session_startup_process.md`, `session_shutdown_process.md`), le skill `/obsidian-session-sync` et le coffre Athenaeum. Une session cloud suit la méthode légère.

## Début

**Sur le PC**, en parallèle :

1. agent `session-orchestrator`, mode `startup` : état du projet, santé de la production, bandeaux, rapport go/no-go. Il ne peut pas lancer d'autres agents : il recommande, la session principale lance ;
2. skill `/obsidian-session-sync`, mode startup : note du jour, sources de vérité, passages de relais.

Puis `linear-sync`, et corriger les statuts signalés.

**Méthode légère** (cloud, ou outils absents) :

1. `git status`, `git log --oneline -5`, PR ouvertes ;
2. quatre pages de production en HTTP 200 et les trois derniers runs de CI sur `main` ;
3. lignes 1 à 5 de `docs/plan.md` et de `docs/ROADMAP.md` ;
4. l'issue Linear active, avant d'écrire la première ligne ;
5. si le coffre est accessible : la note du jour et le dossier du projet.

Dans le cloud, `gh pr` est refusé : `gh api "repos/thierryvm/TerminalLearning/pulls?state=open"`.

## Fin

**Sur le PC**, en parallèle : `session-orchestrator` et `/obsidian-session-sync`, mode `shutdown`.

**Dans tous les cas** :

1. `git status` propre, ou raison notée ;
2. lister **toutes** les PR ouvertes du dépôt, pas seulement celles de la session ;
3. pour chaque PR de plus de 7 jours : date, état de la CI, de Sourcery et de Vercel, action attendue ;
4. séparer dans le récapitulatif : PR livrées, PR externes en attente, branches orphelines ;
5. ne pas écrire « rien d'orphelin » sans l'étape 2.

## Statuts Linear à corriger dès qu'on les voit

| Situation | Statut juste |
|---|---|
| Done, mais PR non mergée | In Review |
| In Progress, avec une PR ouverte | In Review |
| In Review, avec la PR mergée | Done |
