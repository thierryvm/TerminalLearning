# The test stack

A complete copy of Terminal Learning in Docker: the site, its own Supabase (database, sign-in, files, emails) and one test account per role. It starts from nothing in a few minutes, by the same steps each time, and never reaches production: no key, no password and no data of the real site. The only outside request is a script of Vercel Analytics, which in development writes to the console and sends nothing.

Needed: Docker Engine 28 or later (Docker Desktop on Windows and macOS; before 28, a neighbour on the network could reach a port meant for this computer only) and Node 22 or later. No `npm install`.

```bash
node docker/stack.mjs up        # create or update, then print the address and the accounts
node docker/stack.mjs test      # run the *.integration.test.ts files on it
node docker/stack.mjs accounts  # print the address and the accounts again
node docker/stack.mjs status    # its containers and their ports
node docker/stack.mjs stop      # stop, keep the data (not the emails received)
node docker/stack.mjs reset     # erase the data and start again from nothing
node docker/stack.mjs remove    # erase its containers, its data and the image of the site
```

| Address | What |
|---|---|
| http://localhost:15320 | The site |
| http://localhost:15324 | Every email the site sends (nothing leaves the computer) |

## How it works

- `compose.yml` lists the services. The site passes `/auth/v1`, `/rest/v1` and `/storage/v1` on to Supabase, so the browser only knows one address.
- `up` copies the working folder into an image, uncommitted changes included. After a change in the code, run `up` again: only the last layers are rebuilt.
- The migrations of `supabase/migrations/` are replayed in order, and a new one is applied by the next `up`. A migration that changed after it was applied asks for a `reset`.
- 011 and 012 hold an `ASSERT` outside any block, which Postgres refuses. `stack.mjs` wraps it when it replays them; the files stay as they are.
- The accounts are those of migrations 006 and 022b. Their shared password is drawn at random on the first `up` and written in `docker/.tmp/` (ignored by git), with the keys of this Supabase, also drawn at random. They open nothing on the real site.
- `/api/verify-lesson` runs for real: a lesson or an épreuve is replayed by the server, signed, and saved.
- `remove` leaves the public images and Docker's build cache, which other projects may share.
- Everything is named `terminal-learning-test`, and the script touches nothing else in Docker. It reads no `.env` file of the repository.

## Limits

- Not included: Moodle, Sentry, the report email to the administrator (`/api/` answers 501), sign-in with GitHub or Google.
- The site runs with Vite's development server: the headers and the redirects of `vercel.json` do not apply. Check those on a Vercel preview.
- `supportScreenshotUrlConstraint.integration.test.ts` is left out: it needs the `https` address of a hosted project. For the same reason, a report with a screenshot is refused here.
- Sign-in limits are higher than in production, so that tests can sign in often.
- Two ports are open, on this computer only (`127.0.0.1`). The database has none: `docker exec -it terminal-learning-test-db-1 psql -U postgres -h 127.0.0.1`. The stack is not built to be opened to a network.
- The versions of Supabase are pinned in `compose.yml`: those of the Supabase CLI 3.8.0. The major version of Postgres (17) is supposed to be that of production.
