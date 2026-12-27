# The virtual machine of `/app/machine`

A real Debian 12 that runs in the learner's browser ([v86](https://github.com/copy/v86)), with an outage to repair. Why, for whom and what was measured: [`docs/strategy/2026-12-25-machine-linux.md`](../docs/strategy/2026-12-25-machine-linux.md).

| Where | What |
|---|---|
| `machine/image/` | The disk: `Dockerfile`, the agent that runs the page's scripts, the two services of the exercises |
| `machine/state.mjs` | Starts the machine once and saves it awake |
| `machine/check-outages.mjs` | Opens the manuals in French and in English, tries 40 good and bad repairs in the image, on every variant of each outage, and compares the verdicts |
| `machine/build.sh` | Does all three and packs the result |
| `src/lib/machine/image.json` | Version, address and SHA-256 of the published image |
| `src/lib/machine/outages.ts` | What breaks the machine and what checks the repair |
| `src/lib/machine/player/` | The screen and the keyboard in a sandboxed frame, the emulator in a worker (`engine.ts`) |
| `scripts/build-machine.mjs` | Puts the image and the player in `public/vm/`, before `dev` and `build` |

The image is not in git: 30 MB of files that change as a whole. While `published` is `false`, nothing is downloaded and the page says it is not open yet.

## Build it

Docker, Python 3, `zstd` and Node 22.18 or later, on Linux or WSL 2:

```bash
bash machine/build.sh             # about 10 minutes; ready for `npm run dev` on this computer
SOURCES=yes bash machine/build.sh # also packs the source code of the Debian packages
```

## Publish a new image

1. Change `version` in `image.json` (today's date): the files are cached for a week, so an address never changes content.
2. `SOURCES=yes bash machine/build.sh`, then repair the three outages by hand in the page.
3. Create the release `machine-<version>` of this repository with `machine-<version>.tar` **and** `machine-<version>-sources.tar`. The GPL asks for the sources to stay beside what is published.
4. Copy the SHA-256 printed by the script into `image.json`, set `published` to `true`, open a pull request.

If GitHub Releases is down and a fix must go online, set `published` to `false`: the site builds without the machine.

The Vercel firewall allows 40 downloads of `state.bin.zst` per address and per 10 minutes (29 MB each, 100 GB a month on Hobby): [`docs/vercel-firewall.md`](../docs/vercel-firewall.md). Keep that file name, the rule looks for it.

Do it again at least every three months, for the Debian security fixes, and whenever v86 changes: a saved machine only wakes up in the version that saved it. Debian 12 for 32-bit processors gets fixes until 30 June 2028, and Debian 13 has no 32-bit kernel.

## What keeps it safe

- The frame has `sandbox="allow-scripts"` and its own policy in `vercel.json`: no origin, no cookie, no storage of the site, no web request outside this site, even if its address is opened alone.
- The emulator runs in a worker (`player/engine.ts`): no page there, so no WebRTC, no link that opens a connection, no clipboard, in any browser. It only trades bytes with the screen.
- The frame around it loses WebRTC and `execCommand` before anything starts (`player/lockDown.ts`). The `Connection-Allowlist` header, read by Chrome and Edge 152 or later, closes what a CSP does not cover, such as `<link rel=prerender>`.
- The machine has no network card. The learner is root in it, so everything it says is checked by the page and shown as text.
- What the machine prints can be hostile: one sequence of a few bytes could ask xterm for two billion lines, and an endless loop buried it. The player ignores counts larger than the screen, and the machine waits while the screen draws (`player/printer.ts`).
- A check returns one word. It gives no certificate and no progress: the learner could answer anything.
