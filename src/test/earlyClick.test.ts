import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { afterEach, beforeEach, expect, it, vi } from 'vitest';
import { repeatEarlyClick } from '../app/lib/earlyClick';

const SCRIPT = readFileSync(resolve(__dirname, '../../public/early-click.js'), 'utf8');
const PAGE = '<button>Linux</button><button aria-label="Se connecter"><svg></svg></button><button>Voir</button><button>Voir</button><p>Texte</p>';

let root: HTMLElement;
let pressed: string[];

/** What React does: other elements, the same page. */
function render() {
  root.innerHTML = PAGE;
  root.querySelectorAll('button').forEach((button, index) => {
    button.addEventListener('click', () => pressed.push(`${index}:${button.getAttribute('aria-label') ?? button.textContent}`));
  });
}

beforeEach(() => {
  vi.useFakeTimers({ toFake: ['requestAnimationFrame', 'performance'] });
  document.body.innerHTML = `<div id="root">${PAGE}</div>`;
  root = document.getElementById('root')!;
  pressed = [];
  // The real script, run as the browser runs it: its function is a global one.
  window.tlEarlyClick = new Function(`${SCRIPT}; return tlEarlyClick;`)() as Window['tlEarlyClick'];
});
afterEach(() => {
  document.removeEventListener('click', window.tlEarlyClick!, true);
  delete window.tlEarlyClick;
  vi.useRealTimers();
});

function start() {
  const repeat = repeatEarlyClick(root);
  render();
  repeat();
  vi.advanceTimersByTime(2000);
}

it('index.html loads the script', () => {
  expect(readFileSync(resolve(__dirname, '../../index.html'), 'utf8')).toContain('<script async src="/early-click.js"></script>');
});

it('a button pressed on the served page is pressed once on the new one, even through its icon', () => {
  root.querySelector('svg')!.dispatchEvent(new MouseEvent('click', { bubbles: true }));
  start();
  expect(pressed).toEqual(['1:Se connecter']);
});

it('a button pressed while React builds the new page is pressed too', () => {
  const repeat = repeatEarlyClick(root);
  repeat();
  vi.advanceTimersByTime(50);
  root.querySelectorAll('button')[1].click();
  render();
  vi.advanceTimersByTime(2000);
  expect(pressed).toEqual(['1:Se connecter']);
});

it('a button of the new page is pressed once, by the visitor alone', () => {
  const repeat = repeatEarlyClick(root);
  render();
  repeat();
  root.querySelectorAll('button')[1].click();
  vi.advanceTimersByTime(2000);
  expect(pressed).toEqual(['1:Se connecter']);
});

it('two buttons with the same name are told apart', () => {
  root.querySelectorAll('button')[3].click();
  start();
  expect(pressed).toEqual(['3:Voir']);
});

it('nothing is pressed without a click, after a later click elsewhere, or when the click is old', () => {
  start();
  expect(pressed).toEqual([]);

  document.addEventListener('click', window.tlEarlyClick!, true);
  root.innerHTML = PAGE;
  root.querySelector('button')!.click();
  root.querySelector('p')!.click();
  start();
  expect(pressed).toEqual([]);

  document.addEventListener('click', window.tlEarlyClick!, true);
  root.innerHTML = PAGE;
  root.querySelector('button')!.click();
  window.tlEarlyClick!.at = performance.now() - 6000;
  start();
  expect(pressed).toEqual([]);
});

it('nothing is pressed for a visitor who has an account open, or who has read on', () => {
  localStorage.setItem('sb-test-auth-token', '{}');
  root.querySelector('svg')!.dispatchEvent(new MouseEvent('click', { bubbles: true }));
  start();
  expect(pressed).toEqual([]);
  localStorage.clear();

  document.addEventListener('click', window.tlEarlyClick!, true);
  root.innerHTML = PAGE;
  root.querySelector('button')!.click();
  vi.stubGlobal('scrollY', 2500);
  start();
  vi.unstubAllGlobals();
  expect(pressed).toEqual([]);
});
