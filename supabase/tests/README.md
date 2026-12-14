# Tests SQL des migrations

Rejoue toutes les migrations sur un Postgres 16 local jetable, puis exécute
les fichiers `*.test.sql`. Chaque vérification lève une exception en cas
d'échec : `run.sh` affiche `PASS` ou `FAIL` par fichier et sort en erreur au
premier fichier rouge.

```bash
# Postgres local lancé par exemple sur le socket /tmp/pgt, port 5544
PGHOST=/tmp/pgt PGPORT=5544 supabase/tests/run.sh
```

`stub.sql` imite le strict nécessaire de Supabase (schémas `auth` et
`storage`, rôles `anon`, `authenticated`, `service_role`, `auth.uid()` lu
dans le GUC `request.jwt.claim.sub`). Ce n'est pas une copie fidèle : ces
tests vérifient la logique de nos fonctions et de nos politiques RLS, pas le
comportement de Supabase lui-même. Les migrations de comptes de test (006,
022b) et deux migrations à `ASSERT` de premier niveau (011, 012) sont sautées.

Pour simuler un utilisateur dans un test : `set role authenticated;` puis
`select set_config('request.jwt.claim.sub', '<uuid>', false);`.
