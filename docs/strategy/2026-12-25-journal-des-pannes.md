# Journal des pannes (25 décembre 2026)

**Demande de Thierry :** voir dans son espace admin les erreurs que tout le monde rencontre avec Python et la future machine Linux, dans une page facile à lire, avec un export pour Claude.

**Pourquoi pas Sentry seul :** ces pannes n'y arrivaient pas, le terminal les rattrape pour afficher un message à l'élève. Les y envoyer était simple, mais il aurait fallu les lire en anglais sur un autre site, ou confier un secret de plus au serveur pour les ramener ici. Sentry garde les erreurs du site lui-même.

**Choix :**

- Une table de compteurs (`failure_reports`, migration 063), pas un journal d'événements : un jour, un système, un code, une page, un navigateur, un nom d'erreur, un nombre. Ni compte, ni adresse IP, ni commande tapée. Pas d'heure non plus : rapprochée de la progression d'un compte, elle pourrait désigner un élève. Toutes les valeurs viennent de listes fermées, sauf la page.
- L'écriture est ouverte aux visiteurs sans compte. Contrepartie : n'importe qui peut fausser un compteur. La limite d'environ 60 lignes par jour et par code empêche de remplir la base, et l'espace admin prévient quand elle est atteinte. Une page que le site ne connaît pas n'est ni affichée ni exportée, pour qu'on ne puisse pas y glisser un message destiné à Claude.
- Lecture par `super_admin` seulement. 30 jours affichés, 90 jours gardés.
- Rien n'est envoyé depuis une preview, un test ou un poste local (`src/lib/failures/report.ts`).

**Ajouter une panne :** un code en `[a-z_]` passé à `reportFailure`, et ses mots en français et en anglais dans `src/app/i18n/failures.ts`. Un nouveau code, navigateur ou nom d'erreur demande aussi une migration ; un test compare les listes.

**Limite :** une panne causée par une coupure de réseau ne remonte pas, puisque le réseau manque aussi pour la signaler.
