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

const ENTITIES: Record<string, string> = { quot: '"', apos: "'", '#39': "'", lt: '<', gt: '>', amp: '&' };
const decode = (text: string) => text.replace(/&(quot|apos|#39|lt|gt|amp);/g, (_, entity: string) => ENTITIES[entity]);

export class Phone {
  readonly browser: Browser;
  private webContext = '';
  private way = '';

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
      this.read(() => document.readyState === 'complete' && (document.querySelector('#root')?.textContent ?? '').length > 200), 60_000);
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

  /** What iOS lays over the bottom of the page while typing: the keyboard, Safari's ∧ ∨ ✓ bar and its address. */
  async covers(): Promise<(Rect & { name: string })[]> {
    const shown = (await this.elements()).filter((e) => e.height > 0 && e.y > 200 && (
      e.type === 'Keyboard' || e.type === 'Toolbar' || e.name.startsWith('CapsuleNavigationBar')));
    if (!shown.some((e) => e.type === 'Keyboard')) throw new Error('the keyboard is closed');
    return shown.map(({ type, name, x, y, width, height }) => ({ name: name.split('?')[0] || type, x, y, width, height }));
  }

  /** Every element iOS shows, read in one go: one request per key would take minutes. */
  private async elements(): Promise<(Rect & { type: string; name: string })[]> {
    const source = await this.onScreen(() => this.browser.getPageSource());
    return [...source.matchAll(/<XCUIElementType(\w+) ([^>]*)>/g)].map(([, type, attributes]) => {
      const attribute = (key: string) => attributes.match(new RegExp(`(?:^| )${key}="([^"]*)"`))?.[1] ?? '';
      const [x, y, width, height] = ['x', 'y', 'width', 'height'].map((key) => Number(attribute(key)));
      return { type, name: decode(attribute('name')), x, y, width, height };
    });
  }

  /** Type on the on-screen keyboard, key by key, so that autocorrect and smart quotes have their say. */
  async type(text: string): Promise<void> {
    let keys = new Map<string, Rect>();
    const readKeys = async () => {
      keys = new Map((await this.elements())
        .filter((e) => (e.type === 'Key' || e.name === 'Return' || e.name === 'shift') && e.width > 0)
        .map((e) => [e.name, e]));
    };
    const written = () => this.read(() => (document.activeElement as HTMLInputElement | null)?.value ?? '');
    const press = async (key: string) => {
      const r = keys.get(key);
      if (!r) throw new Error(`no « ${key} » key among: ${[...keys.keys()].join(' ')}`);
      const x = Math.round(r.x + r.width / 2);
      const y = Math.round(r.y + r.height / 2);
      const element = () => this.browser.$(`-ios predicate string:type IN {'XCUIElementTypeKey', 'XCUIElementTypeButton'} AND name == '${key}'`);
      const ways: Record<string, () => Promise<unknown>> = {
        tap: () => this.browser.execute('mobile: tap', { x, y }),
        click: () => element().click(),
        hold: () => this.browser.execute('mobile: touchAndHold', { x, y, duration: 0.15 }),
        pointer: () => this.browser.action('pointer', { parameters: { pointerType: 'touch' } }).move({ x, y }).down().pause(120).up().perform(),
        key: () => element().addValue(key),
      };
      if (this.way) return void await this.onScreen(ways[this.way]);
      for (const way of Object.keys(ways)) {
        await this.onScreen(ways[way]).catch((e: unknown) => console.error(`TEMPORARY ${way}: ${String(e).slice(0, 200)}`));
        await this.browser.pause(1500);
        const now = await written();
        console.error(`TEMPORARY typing « ${key} » by ${way}: « ${now} »`);
        if (now) { this.way = way; return; }
      }
      throw new Error('no way to type on the keyboard');
    };
    await readKeys();
    for (const char of text) {
      const key = { ' ': 'space', '\n': 'Return' }[char] ?? char;
      for (let tries = 0; !keys.has(key) && tries < 4; tries++) {
        // Capitals are one shift away from the letters; `more` goes from letters to digits and signs, and back.
        if (tries > 0) await press(/[A-Z]/.test(key) && keys.has(key.toLowerCase()) ? 'shift' : 'more');
        // The keyboard takes a moment to redraw on a slow Mac.
        await this.browser.pause(700);
        await readKeys();
      }
      const before = await written();
      await press(key);
      // Watch the text while typing, as a person does. Return empties the line.
      if (char !== '\n') {
        await this.until(`« ${char} » shows after « ${before} »`, async () => (await written()) !== before, 8_000);
      }
      // iOS goes back to the letters by itself after some signs.
      if (!/[a-z]/.test(char)) await readKeys();
    }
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
