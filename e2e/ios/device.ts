/**
 * A finger on the simulator's screen: taps, swipes and keystrokes go through iOS
 * (XCUITest), never through JavaScript events, so Safari reacts as on a phone.
 * JavaScript is only used to read the page.
 */
import { mkdirSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { remote } from 'webdriverio';

export const BASE_URL = process.env.BASE_URL ?? 'http://localhost:4173';
const ARTIFACTS = process.env.ARTIFACTS_DIR ?? 'artifacts';
mkdirSync(ARTIFACTS, { recursive: true });

export type Browser = Awaited<ReturnType<typeof remote>>;
export type Rect = { x: number; y: number; width: number; height: number };

export async function openSafari(): Promise<Browser> {
  const udid = process.env.SIMULATOR_UDID;
  if (!udid) throw new Error('SIMULATOR_UDID is missing: boot a simulator first (see docs/ios-simulator.md)');
  const wda = process.env.WDA_PATH;
  return remote({
    hostname: '127.0.0.1',
    port: 4723,
    logLevel: 'warn',
    connectionRetryTimeout: 600_000,
    connectionRetryCount: 0,
    capabilities: {
      platformName: 'iOS',
      browserName: 'Safari',
      'wdio:enforceWebDriverClassic': true,
      'appium:automationName': 'XCUITest',
      'appium:udid': udid,
      'appium:safariInitialUrl': `${BASE_URL}/`,
      'appium:forceSimulatorSoftwareKeyboardPresence': true,
      'appium:simulatorStartupTimeout': 300_000,
      'appium:wdaLaunchTimeout': 300_000,
      'appium:webviewConnectTimeout': 60_000,
      'appium:newCommandTimeout': 300,
      'appium:noReset': true,
      ...(wda ? { 'appium:usePreinstalledWDA': true, 'appium:prebuiltWDAPath': wda } : {}),
    },
  } as Parameters<typeof remote>[0]);
}

export class Phone {
  readonly browser: Browser;
  private webContext = '';

  constructor(browser: Browser) {
    this.browser = browser;
  }

  /** Run `work` against the screen (iOS), then come back to the page. */
  async onScreen<T>(work: () => Promise<T>): Promise<T> {
    if (!this.webContext) this.webContext = String(await this.browser.getContext());
    await this.browser.switchContext('NATIVE_APP');
    try {
      return await work();
    } finally {
      await this.browser.switchContext(this.webContext);
    }
  }

  async open(path: string): Promise<void> {
    await this.browser.url(`${BASE_URL}${path}`);
    await this.until(`${path} is rendered`, () =>
      this.read(() => document.readyState === 'complete' && (document.querySelector('#root')?.textContent ?? '').length > 200));
  }

  read<T>(script: (...args: never[]) => T, ...args: unknown[]): Promise<T> {
    return this.browser.execute(script as (...a: unknown[]) => T, ...args) as Promise<T>;
  }

  async until(what: string, check: () => Promise<boolean>, timeout = 20_000): Promise<void> {
    await this.browser.waitUntil(check, { timeout, interval: 300, timeoutMsg: `Timed out: ${what}` });
  }

  /** Close the bubbles a brand new iPhone shows (Safari's tour, the keyboard's tips). */
  async dismissTips(): Promise<void> {
    await this.onScreen(async () => {
      for (const label of ['Close', 'Continue']) {
        const tip = this.browser.$(`-ios predicate string:type == 'XCUIElementTypeButton' AND label == '${label}' AND visible == 1`);
        if (await tip.isExisting()) await tip.click();
      }
    });
  }

  /** The element iOS exposes under this name, as VoiceOver would read it. */
  private named(name: string, types: string[]) {
    const quoted = name.replaceAll('\\', '\\\\').replaceAll("'", "\\'");
    const list = types.map((t) => `'XCUIElementType${t}'`).join(', ');
    return this.browser.$(`-ios predicate string:type IN {${list}} AND (label == '${quoted}' OR name == '${quoted}')`);
  }

  async rectOf(name: string, types: string[]): Promise<Rect> {
    return this.onScreen(async () => {
      const el = this.named(name, types);
      await el.waitForExist({ timeout: 15_000, timeoutMsg: `iOS does not show « ${name} »` });
      return this.browser.getElementRect(await el.elementId);
    });
  }

  /** A pressed/unpressed button (aria-pressed) is a Switch for iOS. Tap the centre of a button, at its place on the screen. */
  async tap(name: string, types = ['Button', 'Switch']): Promise<void> {
    const r = await this.rectOf(name, types);
    await this.onScreen(() =>
      this.browser.execute('mobile: tap', { x: Math.round(r.x + r.width / 2), y: Math.round(r.y + r.height / 2) }));
  }

  async swipe(from: { x: number; y: number }, to: { x: number; y: number }): Promise<void> {
    await this.onScreen(() =>
      this.browser.execute('mobile: dragFromToForDuration', {
        duration: 0.5, fromX: from.x, fromY: from.y, toX: to.x, toY: to.y,
      }));
  }

  /** The on-screen keyboard, or null when it is closed. */
  async keyboard(): Promise<Rect | null> {
    return this.onScreen(async () => {
      const el = this.browser.$('-ios class chain:**/XCUIElementTypeKeyboard');
      if (!(await el.isExisting())) return null;
      const rect = await this.browser.getElementRect(await el.elementId);
      return rect.height > 100 ? rect : null;
    });
  }

  /** Type on the keyboard with whatever iOS does to typed text (autocorrect, smart quotes). */
  async type(text: string): Promise<void> {
    await this.onScreen(() => this.browser.execute('mobile: keys', { keys: [...text] }).catch(() => this.browser.keys([...text])));
  }

  async photo(name: string): Promise<void> {
    const png = await this.onScreen(() => this.browser.takeScreenshot());
    writeFileSync(join(ARTIFACTS, `${name}.png`), Buffer.from(png, 'base64'));
  }

  /** Everything needed to understand a failure without a Mac at hand. */
  async evidence(name: string): Promise<void> {
    const source = await this.onScreen(() => this.browser.getPageSource());
    writeFileSync(join(ARTIFACTS, `${name}.xml`), source);
    await this.photo(name);
  }
}
