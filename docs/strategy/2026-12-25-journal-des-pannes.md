# Journal des pannes (25 décembre 2026)

**Demande de Thierry :** voir dans son espace admin les erreurs que tout le monde rencontre avec Python et la future machine Linux, dans une page facile à lire, avec un export pour Claude.

**Pourquoi pas Sentry seul :** ces pannes n'y arrivaient pas, le terminal les rattrape pour afficher un message à l'élève. Les y envoyer était simple, mais il aurait fallu les lire en anglais sur un autre site, ou confier un secret de plus au serveur pour les ramener ici. Sentry garde les erreurs du site lui-même.

**Choix :**

- Une table de compteurs (`failure_reports`, migration 063), pas un journal d'événements : un jour, un système, un code, une page, un navigateur, un nom d'erreur, un nombre. Ni compte, ni adresse IP, ni commande tapée. Aucune colonne ne peut recevoir de texte libre.
- L'écriture est ouverte aux visiteurs sans compte. Contrepartie : n'importe qui peut fausser un compteur. Le format imposé et la limite de 300 lignes par jour empêchent de remplir la base ou d'y glisser un message.
- Lecture par `super_admin` seulement. 30 jours affichés, 90 jours gardés.
- Rien n'est envoyé depuis une preview, un test ou un poste local (`src/lib/failures/report.ts`).

**Ajouter une panne :** un code en `[a-z_]` passé à `reportFailure`, et ses mots en français et en anglais dans `src/app/i18n/failures.ts`. Un nouveau système demande une migration (contrainte `system`).

**Limite :** une panne causée par une coupure de réseau ne remonte pas, puisque le réseau manque aussi pour la signaler.
