# Guide : démarrer avec le Tuteur IA

> **Public** : tout apprenant qui ouvre le Tuteur IA pour la première fois.
> **Temps de lecture** : ~5 minutes.
> **Prérequis** : un navigateur récent, et **18 ans ou plus** : OpenRouter, le fournisseur conseillé, l'exige. Plus jeune, tu gardes toutes les leçons, tous les exercices et le terminal, sans le tuteur.

Le Tuteur IA de Terminal Learning t'aide à comprendre une commande, déboguer un message d'erreur, ou trouver l'idée derrière un exercice — **sans jamais te donner la réponse à la place**. Il pose des questions guidantes pour que tu apprennes en réfléchissant.

---

## 1. C'est quoi une clé API ?

Imagine une **carte de bibliothèque** :

- Tu n'as pas de carte → tu peux entrer dans le hall, mais pas emprunter.
- Tu présentes ta carte → la bibliothécaire vérifie qu'elle est valide, puis te laisse emprunter.

Une **clé API** marche pareil. C'est un long code secret qui dit au fournisseur d'IA (OpenRouter ou Anthropic) : *« cette personne a le droit de me poser des questions »*. Sans clé, l'IA ne te répond pas.

**Important** : la clé est **personnelle**. Si quelqu'un la copie, il peut s'en servir à ta place. Garde-la pour toi, comme un mot de passe.

---

## 2. Quel fournisseur choisir ?

| Fournisseur | Format de la clé | Modèles proposés (prix par million de tokens, entrée / sortie) | Pour qui |
|---|---|---|---|
| **OpenRouter** | `sk-or-v1-…` | Claude Sonnet 5.6 (par défaut, 2 $ / 10 $), Claude Haiku 5.5 (0,10 $ / 0,50 $), GPT-6.2 Sol, Mistral 5 Flash, DeepSeek V4.1 Flash, Claude Opus 5.6 (4 $ / 20 $) | **Le plus simple pour débuter** : une seule clé, un crédit que tu fixes toi-même |
| **Anthropic** | `sk-ant-…` | Les mêmes modèles Claude, au même prix | Si tu as déjà un compte Anthropic |

Prix relevés le 21 décembre 2026 sur les pages des fournisseurs : vérifie-les avant de créditer ton compte. Un token est un morceau de mot ; une question avec sa réponse en utilise quelques milliers, soit souvent quelques centimes au plus.

**Pour dépenser le moins possible** : choisis **Claude Haiku 5.5** dans `Paramètres IA` (`/app/settings`). Il est environ 20 fois moins cher que Sonnet et suffit pour les questions simples.

Nous avons comparé ces modèles, sauf Opus, sur de vraies questions d'élèves le 25 décembre 2026 : [les réponses et les coûts](../strategy/2026-12-25-modeles-du-tuteur.md).

Une clé OpenAI directe n'est pas proposée : son API refuse les appels faits depuis un navigateur. Gemini ne l'est plus : Google interdit son service sur un site que des mineurs peuvent fréquenter.


## 3. Comment obtenir une clé OpenRouter

OpenRouter regroupe plusieurs fournisseurs d'IA derrière une seule clé.

1. Va sur [openrouter.ai/keys](https://openrouter.ai/keys).
2. Crée un compte (mail + mot de passe, ou Google/GitHub).
3. Ajoute un petit crédit sur [openrouter.ai/credits](https://openrouter.ai/credits). Sans crédit, le tuteur répond « Crédit ou quota épuisé ».
4. Une fois connecté·e, clique sur **"Create Key"**.
5. Donne-lui un nom (par ex. `terminal-learning`).
6. Copie la clé (elle commence par `sk-or-v1-…`). **Tu ne pourras plus la revoir après**, donc stocke-la quelque part en attendant de la coller dans Terminal Learning.

> Tu préfères une autre IA ?
> Anthropic ([console.anthropic.com](https://console.anthropic.com/)) → clé `sk-ant-…`

---

## 4. Premier exemple

1. Sur [terminallearning.dev](https://terminallearning.dev/), clique l'icône **✨ Sparkles** en bas à droite (ou `Ctrl+I` / `Cmd+I`).
2. Lis les trois points, coche « J'ai lu et compris » et « J'ai 18 ans ou plus », puis clique **« Accepter et utiliser le tuteur IA »**.
3. Sélectionne le bon fournisseur (OpenRouter par défaut).
4. Colle ta clé. Le format est vérifié immédiatement — tu sais tout de suite si tu t'es trompé·e de provider.
5. Clique **"Enregistrer"**.
6. Touche une des questions proposées, ou écris la tienne. Par exemple :

   > *« Pourquoi `ls -la` montre des fichiers commençant par un point que `ls` cache ? »*

Le tuteur va te répondre par 1 ou 2 questions guidantes plutôt que la réponse directe. C'est voulu : tu apprends en réfléchissant.

---

## 5. Que faire si l'IA me répond mal ?

### Elle me pose toujours des questions, je veux une explication !

Par défaut, le tuteur te guide par des questions. Après deux réponses pleines de questions, il te propose une explication directe : clique **« Oui, juste cette fois »**.

### Elle refuse de me donner la commande de l'exercice

C'est voulu. Le tuteur lit la leçon ouverte et l'énoncé, mais il ne donne jamais la commande qui résout l'exercice, ni la solution d'une épreuve. Montre-lui ce que **tu** as tapé : il te dira où est l'erreur. L'exercice a aussi ses propres aides, qui arrivent après quelques essais.

### Elle a dit n'importe quoi (hallucination)

Les IA peuvent inventer des choses qui semblent correctes mais ne le sont pas. Croise toujours sa réponse avec :

- La leçon en cours (la documentation officielle est dans `/app`)
- `man <commande>` dans un vrai terminal
- La référence intégrée [terminallearning.dev/app/reference](https://terminallearning.dev/app/reference)

### Elle a inclus une commande dangereuse (`rm -rf /`, etc.)

Le tuteur strippe automatiquement les commandes destructives connues (`rm -rf /`, `dd`, fork bomb, `mkfs`) **avant** de te les afficher. Tu vois `[unsafe-command-removed]` à la place. Si tu vois un message d'avertissement orange, c'est qu'une commande a été retirée — ne tente pas de la reconstruire.

### Le panel affiche un avertissement jaune "clé exposée"

Le tuteur a détecté que la réponse de l'IA contenait quelque chose qui ressemblait à une clé API et l'a **automatiquement masquée**. Par précaution, **révoque cette clé** chez ton provider (la même page où tu l'as créée propose un bouton "Revoke"), puis crée-en une nouvelle.

### « Le fournisseur a bloqué cette question »

Un filtre de sécurité du fournisseur a arrêté la question, souvent sur un sujet de piratage. Ta clé n'est pas en cause : reformule, ou choisis un autre modèle dans `Paramètres IA`.

### Erreur "invalid_key"

Ta clé est rejetée par le provider. Vérifie :

- Que tu as bien copié la clé entière (sans espace en début/fin)
- Que la clé n'est pas expirée ou révoquée
- Que tu es sur le bon fournisseur (une clé Anthropic dans « Anthropic », etc.)

---

## 6. Sécurité de ma clé

### Où est stockée ma clé ?

**Dans ton navigateur uniquement**, sur ce poste. Aucun serveur Terminal Learning ne la voit jamais. C'est le principe **BYOK** ("Bring Your Own Key") : tu paies ton propre quota IA, en échange d'une vie privée totale.

Concrètement :

- par défaut, elle est dans le `localStorage` du navigateur, en clair ;
- si tu coches « Chiffrer cette clé avec une passphrase », elle est chiffrée (AES-GCM) et ta passphrase est demandée à chaque ouverture. Conseillé pour une clé payante.

### Qui peut voir ma clé ?

- ✅ Toi, sur ce navigateur (DevTools → Application → Local Storage).
- ❌ Personne d'autre par défaut — pas Terminal Learning, pas Vercel, pas Sentry (un scrubber retire toute clé qui apparaîtrait dans un log d'erreur).
- ⚠️ **Une extension de navigateur malveillante** peut techniquement lire le `localStorage` de tous les sites visités. C'est une limite du navigateur, pas du tuteur. Si tu n'es pas sûr·e des extensions installées, chiffre ta clé et fixe-lui une limite de dépense chez ton fournisseur.

### Comment supprimer ma clé ?

Dans le panneau, ouvre les réglages (en haut à droite) puis clique **« Oublier ma clé »**. Ça la retire du `localStorage` immédiatement. Tu peux ensuite la révoquer chez ton provider pour être sûr·e qu'elle ne servira plus.

### Qu'est-ce qui est envoyé avec ma question ?

Ta question, le texte de la leçon ouverte (public) et une présentation du site. Jamais ce que tu tapes dans le terminal, ni ton profil, ni ta progression.

### Mes questions sont-elles enregistrées ?

**Non**. Le fil de conversation reste en mémoire de la page tant que le panel est ouvert. Dès que tu rafraîchis ou ferme l'onglet, tout est perdu — voulu, par souci de RGPD et de simplicité.

OpenRouter, l'hébergeur du modèle et Anthropic, eux, peuvent garder un journal côté serveur selon leurs propres conditions générales. Lis-les si c'est important pour toi.

---

## En résumé

| Question | Réponse courte |
|---|---|
| Coût ? | Tu paies le fournisseur à l'usage, souvent quelques centimes. Claude Haiku 5.5 est le plus économique. |
| Mes données partent-elles à un serveur Terminal Learning ? | **Non**. Direct au provider, jamais chez nous. |
| Si je perds ma clé ? | Je la révoque chez le provider et j'en crée une nouvelle. |
| Si l'IA donne une mauvaise réponse ? | Je vérifie avec `man <cmd>` ou la référence intégrée. |
| Comment ouvrir le tuteur ? | Icône ✨ en bas à droite, ou `Ctrl+I` / `Cmd+I`. |
| Comment fermer ? | Croix en haut à droite, ou `Échap`. |

Bonne pratique. Si tu rencontres un bug ou une question pas couverte, [ouvre une issue GitHub](https://github.com/thierryvm/TerminalLearning/issues) — c'est utile à toute la communauté.
