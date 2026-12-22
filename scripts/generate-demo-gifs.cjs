/**
 * generate-demo-gifs.cjs — the two GIFs of the README.
 *
 * Opens a real lesson page, types the commands of `demo-scenes.json` in its
 * terminal and films it. Nothing is drawn or simulated here: a GIF shows what
 * a learner sees. The script stops if the terminal does not print the output
 * the scene expects; `src/test/demoScenes.test.ts` checks the same outputs in
 * CI, so a GIF can't fall behind the terminal in silence.
 *
 *   npm run generate-demo                                   films the live site
 *   DEMO_URL=http://localhost:5173 npm run generate-demo    films a local build
 *
 * DEMO_BROWSER points to a Chromium when Playwright has not downloaded its own.
 * DEMO_WIDTH (default 1200) and DEMO_HEIGHT (default 640) set the size.
 */

'use strict';

const fs = require('fs');
const path = require('path');
const { chromium } = require('playwright');
const GIFEncoder = require('gif-encoder-2');
const { PNG } = require('pngjs');
const scenes = require('./demo-scenes.json');

const URL = process.env.DEMO_URL || 'https://terminallearning.dev';
const WIDTH = parseInt(process.env.DEMO_WIDTH || '1200', 10);
const HEIGHT = parseInt(process.env.DEMO_HEIGHT || '640', 10);

/** Frame durations, in milliseconds. */
const TIMING = { keys: 130, beforeEnter: 350, afterCommand: 800, newTerminal: 900, end: 2600 };

/** Every line the terminal has printed so far. */
const TERMINAL_LOG = '[role="log"]';
const INPUT = 'input[aria-label="Terminal command"]';

async function film(browser, scene) {
  const page = await browser.newPage({
    viewport: { width: WIDTH, height: HEIGHT },
    reducedMotion: 'reduce',
  });
  const frames = [];
  const shoot = async (delay) => {
    frames.push({ data: PNG.sync.read(await page.screenshot()).data, delay });
  };

  await page.goto(URL + scene.page, { waitUntil: 'load', timeout: 30_000 });
  await page.waitForSelector(INPUT, { timeout: 15_000 });
  await page.evaluate(() => document.fonts.ready);
  await page.waitForTimeout(800);

  for (const { env, tab, commands } of scene.terminals) {
    await page.getByRole('button', { name: tab, exact: true }).first().click();
    await page.waitForTimeout(500);
    await page.focus(INPUT);
    await shoot(TIMING.newTerminal);

    for (const { input, output } of commands) {
      // Two characters per frame: half the weight, and it still reads as typing.
      for (let i = 0; i < input.length; i += 2) {
        await page.keyboard.type(input.slice(i, i + 2));
        await shoot(i + 2 >= input.length ? TIMING.beforeEnter : TIMING.keys);
      }
      await page.keyboard.press('Enter');
      await page.waitForTimeout(400);
      const log = await page.locator(TERMINAL_LOG).innerText();
      const printed = log.slice(log.lastIndexOf(input) + input.length);
      for (const line of output) {
        if (!printed.includes(line)) {
          throw new Error(`${scene.output}, ${env}: "${input}" printed ${JSON.stringify(printed)}, expected "${line}"`);
        }
      }
      await shoot(TIMING.afterCommand);
    }
    frames[frames.length - 1].delay = TIMING.end;
  }

  await page.close();
  return frames;
}

function encode(frames, file) {
  const encoder = new GIFEncoder(WIDTH, HEIGHT, 'octree', true, frames.length);
  encoder.setRepeat(0);
  encoder.setThreshold(0);
  encoder.start();
  for (const { data, delay } of frames) {
    encoder.setDelay(delay);
    encoder.addFrame(data);
  }
  encoder.finish();
  const buffer = encoder.out.getData();
  fs.writeFileSync(path.join(__dirname, '..', file), buffer);
  console.log(`${file}: ${frames.length} frames, ${(buffer.length / 1024 / 1024).toFixed(2)} MB`);
}

async function main() {
  const browser = await chromium.launch({ executablePath: process.env.DEMO_BROWSER || undefined });
  try {
    for (const scene of scenes) encode(await film(browser, scene), scene.output);
  } finally {
    await browser.close();
  }
}

main().catch((err) => {
  console.error(err.message);
  process.exit(1);
});
