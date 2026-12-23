# Safari on the iPhone simulator

`.github/workflows/ios-simulator.yml` builds the app and drives it in the real Safari of Apple's iOS Simulator, on a macOS machine lent by GitHub. Taps, swipes and keystrokes go through iOS itself (Appium + XCUITest), not through JavaScript events.

## When it runs

- On a pull request to `main` that touches the app, once it is **ready for review**, and on each push after that. Drafts are skipped, unless they carry the `test-iphone` label.
- By hand: Actions → *iPhone Simulator* → *Run workflow*.

It takes 20 to 40 minutes: the Intel Macs GitHub lends are slow, but the Apple silicon ones were out of stock when this was set up (a job gives up after 15 minutes in the queue). A run that fails before the first check, while installing or opening Safari, is a machine problem: re-run it once.

Screenshots of every page and of the terminal are attached to each run, for 7 days. A failed check adds `echec-*.png` and the iOS view tree (`.xml`).

## Cost

Zero. [Standard GitHub-hosted runners are free on public repositories](https://docs.github.com/en/actions/concepts/billing-and-usage), macOS included. Two things would change that: a `-large` or `-xlarge` runner label (always billed), or making the repository private.

## What it does not cover

A simulator runs the real iOS Safari on a Mac's hardware. It says nothing about speed, heat or battery, vibration, a real finger's precision, the app installed on the home screen, Google or GitHub sign-in, or third-party keyboards. Android is not covered either.

## Run it on a Mac

```bash
npm ci --legacy-peer-deps && npm run build
cd e2e/ios && npm ci --ignore-scripts
npm run install --prefix node_modules/appium-xcuitest-driver/node_modules/@appium/coresim  # Intel Macs only
npm run serve & npm run appium &
SIMULATOR_UDID=<udid from `xcrun simctl list`> npm test
```

The tools live in `e2e/ios/package.json`, apart from the app's dependencies: nothing here reaches the site.
