# Safari on the iPhone simulator

`.github/workflows/ios-simulator.yml` builds the app and drives it in the real Safari of Apple's iOS Simulator, on a macOS machine lent by GitHub. Taps, swipes and keystrokes go through iOS itself (Appium + XCUITest), not through JavaScript events.

## When it runs

- On a pull request to `main` that touches the app, once it is **ready for review**, and on each push after that. Drafts are skipped, unless they carry the `test-iphone` label.
- By hand: Actions → *iPhone Simulator* → *Run workflow*.

It takes about half an hour for both iPhones (14 and SE), one after the other on a single machine. GitHub is short of Apple silicon Macs: a job that waits 15 minutes without getting one is dropped and shows as cancelled. Re-run it; it says nothing about the app. The Intel Macs are easier to get, but so slow that taps get lost.

A pull request in conflict with `main` runs no check at all: merge `main` first.

Screenshots of every page and of the terminal are attached to each run, for 7 days. A failed check adds `echec-*.png` and the iOS view tree (`.xml`).

The Macs are shared and sometimes lose a swipe or a keystroke. A failed check is therefore tried once more, on a freshly loaded page (Playwright does the same on CI, twice). The run then prints `FIRST TRY FAILED` with the reason, and keeps `essai-1-*.png`. Read those lines even when the run is green: a check that often needs its second try deserves a look. A real fault of the site fails both times.

## Cost

Zero. [Standard GitHub-hosted runners are free on public repositories](https://docs.github.com/en/actions/concepts/billing-and-usage), macOS included. Two things would change that: a `-large` or `-xlarge` runner label (always billed), or making the repository private.

## What it does not cover

A simulator runs the real iOS Safari on a Mac's hardware. It says nothing about speed, heat or battery, vibration, a real finger's precision, the app installed on the home screen, Google or GitHub sign-in, or third-party keyboards. Android is not covered either.

## Run it on a Mac

```bash
npm ci --legacy-peer-deps && npm run build
cd e2e/ios && npm ci --ignore-scripts
npm run install --prefix node_modules/appium-xcuitest-driver/node_modules/@appium/coresim
npm run serve & npm run appium &
SIMULATOR_UDID=<udid from `xcrun simctl list`> npm test
```

The tools live in `e2e/ios/package.json`, apart from the app's dependencies: nothing here reaches the site.
