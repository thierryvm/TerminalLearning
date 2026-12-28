/**
 * Terminal Learning in the real Safari of an iPhone simulator (docs/ios-simulator.md).
 * Not named *.test.ts: Playwright would collect it with its own suites.
 * One Safari for the whole file: opening a session is the slow part.
 */
import assert from 'node:assert/strict';
import { after, before, describe, it, type TestContext } from 'node:test';
import { openSafari, Phone } from './device.ts';

const PAGES = [
  '/', '/en', '/parcours', '/et-apres', '/app', '/app/reference', '/app/settings',
  '/app/learn/navigation/pwd', '/en/app/learn/navigation/pwd',
  '/bd', '/en/bd',
];
const LESSON = '/app/learn/navigation/ls-la';
const SHOW_TERMINAL = 'Afficher le terminal interactif';
const INPUT = 'Commande terminal';

let phone: Phone;

/**
 * A test that leaves a screenshot and the iOS view tree behind when it fails.
 * A shared Mac loses a gesture now and then, so a failed test gets one more try from a
 * freshly loaded page, and says so. A real fault of the site fails both times.
 */
function check(name: string, slug: string, body: (t: TestContext) => Promise<void>) {
  it(name, { timeout: 600_000 }, async (t) => {
    const attempt = async (proof: string) => {
      try {
        await body(t);
      } catch (error) {
        await phone.evidence(proof).catch(() => undefined);
        throw error;
      }
    };
    try {
      await attempt(`essai-1-${slug}`);
    } catch (error) {
      t.diagnostic(`FIRST TRY FAILED, trying once more: ${error instanceof Error ? error.message : String(error)}`);
      await attempt(`echec-${slug}`);
    }
  });
}

const value = () => phone.read(() => document.querySelector<HTMLInputElement>('input[aria-label="Commande terminal"]')?.value ?? '');
const inputFocused = () => phone.read(() => document.activeElement?.getAttribute('aria-label') === 'Commande terminal');
const output = () => phone.read(() => document.querySelector('[role="log"]')?.textContent ?? '');

async function openTerminal(path = LESSON) {
  // One Safari for the whole file, and a lesson keeps its terminal as long as the tab lives:
  // each check starts as a learner who has typed nothing yet.
  await phone.read(() => sessionStorage.clear());
  await phone.open(path);
  await phone.tap(SHOW_TERMINAL);
  // On an iPhone SE the command line starts just below the fold: a person scrolls or taps the text.
  await phone.read(() => { const log = document.querySelector('[role="log"]'); if (log) log.scrollTop = log.scrollHeight; });
  await phone.tap(INPUT, ['TextField']);
  // Two separate steps, to know which one failed: the tap reaches the field, then iOS brings its
  // keyboard, which takes a while the very first time on a brand new iPhone.
  await phone.until('the tap puts the cursor in the command line', inputFocused);
  await phone.until('the keyboard opens', async () => (await phone.keyboard()) !== null, 60_000);
  await phone.dismissTips();
}

/** The special keys on the bar, in order: [accessible name, text inserted]. */
const specialKeys = () => phone.read(() =>
  [...document.querySelectorAll<HTMLElement>('[role="toolbar"] button')]
    .slice(3)
    .map((b) => [b.getAttribute('aria-label') ?? '', b.textContent ?? ''] as [string, string]));

const bringKeyIntoView = (name: string) => phone.read((label: string) => {
  const bar = document.querySelector<HTMLElement>('[role="toolbar"]');
  const key = [...(bar?.querySelectorAll<HTMLElement>('button') ?? [])].find((b) => b.getAttribute('aria-label') === label);
  if (bar && key) bar.scrollLeft = key.offsetLeft - bar.clientWidth / 2;
}, name);

const pressKey = async (name: string) => { await bringKeyIntoView(name); await phone.tap(name); };

/** Open Safari and get past the first-launch bubbles. */
async function prepare() {
  const opened = new Phone(await openSafari());
  try {
    await opened.open('/');
    // Every module open: the tests go straight to the lesson they need.
    await opened.read(() => { localStorage.setItem('tl-free-access', '1'); localStorage.setItem('tl-environment', 'linux'); });
    await opened.dismissTips();
    return opened;
  } catch (error) {
    await opened.evidence('echec-ouverture').catch(() => undefined);
    await opened.browser.deleteSession().catch(() => undefined);
    throw error;
  }
}

before(async () => {
  // The first contact is the fragile part on a shared Mac: one more try. The runner
  // keeps the error of a failed `before` to itself, so it is printed here.
  const said = (what: string) => (error: unknown) => { console.error(`${what}:`, error); throw error; };
  phone = await prepare().catch(said('Safari is not ready, second try')).catch(prepare).catch(said('Safari is not ready'));
}, { timeout: 1_200_000 });

after(async () => { await phone?.browser.deleteSession(); });

describe('Safari on the iPhone simulator', () => {
  check('really is Safari on an iPhone', 'safari', async (t) => {
    const ua = await phone.read(() => navigator.userAgent);
    t.diagnostic(ua);
    assert.match(ua, /iPhone.*Version\/[\d.]+.*Safari/);
    assert.ok(await phone.read(() => matchMedia('(hover: none) and (pointer: coarse)').matches), 'touch screen');
  });

  for (const path of PAGES) {
    const slug = path.replaceAll('/', '-').slice(1) || 'accueil';
    check(`${path} fits the screen`, `page-${slug}`, async () => {
      await phone.open(path);
      const page = await phone.read(() => ({
        overflow: document.documentElement.scrollWidth - document.documentElement.clientWidth,
        zoom: window.visualViewport?.scale,
      }));
      await phone.photo(`page-${slug}`);
      assert.deepEqual(page, { overflow: 0, zoom: 1 });
    });
  }

  check('neither the keyboard nor the bars of Safari cover the command line or the special keys', 'clavier', async (t) => {
    await openTerminal();
    const covers = await phone.covers();
    await phone.photo('terminal-clavier-ouvert');
    t.diagnostic(JSON.stringify({ covers, page: await phone.read(() => ({
      innerHeight, clientHeight: document.documentElement.clientHeight, room: document.documentElement.style.getPropertyValue('--tl-room'), scrollY, height: visualViewport?.height, offsetTop: visualViewport?.offsetTop, pageTop: visualViewport?.pageTop,
    })) }));
    assert.equal(await phone.read(() => window.visualViewport?.scale), 1, 'Safari zoomed on the input');
    const line = await phone.rectOf(INPUT, ['TextField']);
    const top = Math.min(...covers.map((c) => c.y));
    assert.ok(line.y >= 0 && line.y + line.height <= top, `command line at ${line.y}, covered from ${top}`);
    const [first] = await specialKeys();
    const key = await phone.rectOf(first[0], ['Button']);
    assert.ok(key.y + key.height <= top, `special keys at ${key.y}, covered from ${top}`);
  });

  check('every special key types its character and keeps the keyboard open', 'touches', async (t) => {
    await openTerminal();
    const keys = await specialKeys();
    t.diagnostic(`${keys.length} keys: ${keys.map(([, text]) => text).join(' ')}`);
    assert.ok(keys.length > 10);
    let expected = '';
    for (const [name, text] of keys) {
      await pressKey(name);
      expected += text;
      await phone.until(`« ${text} » is typed`, async () => (await value()) === expected, 5_000)
        .catch(async () => assert.equal(await value(), expected, `after tapping « ${text} »`));
    }
    assert.ok(await inputFocused(), 'the command line lost the focus');
    assert.ok(await phone.keyboard(), 'the keyboard closed');
    await phone.photo('terminal-touches');
  });

  check('a swipe scrolls the special keys without closing the keyboard', 'glisser', async () => {
    await openTerminal();
    const [, second] = await specialKeys(); // the last one that is whole before the bar scrolls
    const from = await phone.rectOf(second[0], ['Button']);
    await phone.swipe({ x: from.x + 20, y: from.y + 20 }, { x: 40, y: from.y + 20 });
    await phone.until('the bar scrolled', () => phone.read(() => (document.querySelector('[role="toolbar"]')?.scrollLeft ?? 0) > 20), 5_000);
    assert.equal(await value(), '', 'the swipe typed something');
    assert.ok(await phone.keyboard(), 'the keyboard closed');
  });

  check('iOS leaves quotes, dashes and lower case as typed', 'ponctuation', async () => {
    await openTerminal();
    const typed = `echo "it's" --all teh`;
    await phone.type(typed);
    await phone.until('the text is typed', async () => (await value()).length >= typed.length, 10_000).catch(() => undefined);
    assert.equal(await value(), typed);
  });

  check('the terminal is as it was after a visit to another page', 'retour', async () => {
    await openTerminal();
    await phone.type('echo bonjour\n');
    await phone.until('the command answers', async () => (await output()).includes('bonjour'), 10_000);
    await phone.type('cd Doc');
    await phone.until('the line is typed', async () => (await value()) === 'cd Doc', 10_000);
    await phone.open('/app/reference');
    await phone.open(LESSON);
    await phone.tap(SHOW_TERMINAL);
    assert.equal(await value(), 'cd Doc', 'the line being typed is lost');
    assert.ok((await output()).includes('bonjour'), 'the screen is lost');
  });

  check('an exercise can be done with the thumbs', 'exercice', async () => {
    await openTerminal();
    await phone.type('ls ');
    const dash = (await specialKeys()).find(([, text]) => text === '-');
    assert.ok(dash);
    await pressKey(dash[0]);
    await phone.type('la projets\n');
    await phone.until('the exercise is passed', async () => (await output()).includes('Exercice réussi'));
    await phone.photo('terminal-exercice-reussi');

    await pressKey('commande précédente');
    await phone.until('the previous command is back', async () => (await value()) === 'ls -la projets', 5_000);
  });

  check('a real Python program runs in the page', 'python', async () => {
    await openTerminal('/app/learn/donnees/python');
    await phone.type('python3 pieces.py\n');
    // The first program brings Python with it: about 6 MB.
    await phone.until('the program answers', async () => (await output()).includes('Somme : 52'), 120_000);
    await phone.photo('terminal-python');
  });

  check('the real Linux machine starts and answers', 'machine', async () => {
    await phone.open('/app/machine');
    await phone.read(() => document.querySelector<HTMLButtonElement>('button[aria-label^="Démarrer la machine"]')?.click());
    const button = () => phone.read(() => {
      const found = [...document.querySelectorAll('button')].find((b) => b.textContent === 'Vérifier la réparation');
      return found && !found.disabled ? 'ready' : document.querySelector('[role="alert"]')?.textContent ?? '';
    });
    // 28 MB from this same Mac, then a Debian that wakes up.
    await phone.until('the machine starts or says why not', async () => (await button()) !== '', 180_000);
    assert.equal(await button(), 'ready');
    await phone.read(() => [...document.querySelectorAll('button')].find((b) => b.textContent === 'Vérifier la réparation')?.click());
    await phone.until('the machine answers', () => phone.read(() => document.body.textContent?.includes('Le service nginx ne tourne toujours pas.') ?? false), 60_000);
    await phone.photo('machine-linux');
  });

  check('an enlarged picture of the comic closes, by its button and by a tap on it', 'bd-zoom', async () => {
    await phone.open('/bd');
    const zoomed = () => phone.read(() => document.querySelector<HTMLDialogElement>('.bd-zoom')?.open ?? false);
    const name = await phone.read(() => {
      const picture = document.querySelector<HTMLElement>('.bd-zoomable');
      picture?.scrollIntoView({ block: 'center' });
      return picture?.getAttribute('aria-label') ?? '';
    });
    const place = await phone.read(() => scrollY);
    await phone.tap(name);
    await phone.until('the picture opens', zoomed);
    await phone.photo('bd-zoom');
    await phone.tap('Réduire');
    await phone.until('the button closes it', async () => !(await zoomed()));
    assert.ok(Math.abs(await phone.read(() => scrollY) - place) < 5, 'the page moved behind the picture');

    await phone.tap(name);
    await phone.until('the picture opens again', zoomed);
    // Away from the button: the picture itself, in the upper half of the screen.
    const middle = await phone.read(() => ({ x: innerWidth / 2, y: innerHeight / 3 }));
    await phone.onScreen(() => phone.browser.execute('mobile: tap', middle));
    await phone.until('a tap on it closes it', async () => !(await zoomed()));
  });

  check('the comic resumes at the plate where the reader stopped', 'bd-reprise', async () => {
    await phone.read(() => localStorage.setItem('tl-comic-plate', '40'));
    await phone.open('/bd');
    await phone.tap('Reprendre à la planche 40');
    const place = () => phone.read(() => ({
      plate: Math.round(document.getElementById('planche-40')?.getBoundingClientRect().top ?? -1),
      bar: Math.round(document.querySelector('.bd-sticky')?.getBoundingClientRect().bottom ?? -1),
    }));
    await phone.until('plate 40 is on screen', async () => Math.abs((await place()).plate) < 200);
    await phone.photo('bd-reprise');
    const { plate, bar } = await place();
    assert.ok(plate >= bar - 1, `plate at ${plate}, bar down to ${bar}`);
  });

  check('the completion key finishes a folder name', 'completion', async () => {
    await openTerminal();
    await phone.type('cd Doc');
    await pressKey('autocomplétion (Tab)');
    await phone.until('the name is completed', async () => /^cd Documents\/?$/.test(await value()), 5_000);
  });
});
