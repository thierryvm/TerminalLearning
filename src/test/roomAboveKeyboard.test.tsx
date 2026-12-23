import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { act, cleanup, render, screen } from '@testing-library/react';
import { useRoomAboveKeyboard } from '../app/hooks/useRoomAboveKeyboard';

/** The part of the viewport the keyboard leaves; jsdom has none. */
class FakeViewport extends EventTarget {
  height = 800;
  offsetTop = 0;
  scale = 1;
  resizeTo(height: number, scale = 1) {
    this.height = height;
    this.scale = scale;
    act(() => { this.dispatchEvent(new Event('resize')); });
  }
}

let viewport: FakeViewport;
const root = document.documentElement;
const room = () => (root.hasAttribute('data-terminal-keyboard') ? root.style.getPropertyValue('--tl-room') : null);

function Page() {
  useRoomAboveKeyboard();
  return (
    <>
      <div className="tl-app-terminal"><input aria-label="terminal" /></div>
      <input aria-label="other" />
    </>
  );
}

beforeEach(() => {
  viewport = new FakeViewport();
  vi.stubGlobal('visualViewport', viewport);
  // On an iPhone SE, innerHeight follows the visible part: it must not hide the keyboard.
  vi.stubGlobal('innerHeight', 430);
  Object.defineProperty(root, 'clientHeight', { value: 800, configurable: true });
  vi.stubGlobal('scrollTo', vi.fn());
  Element.prototype.scrollIntoView = vi.fn();
  render(<Page />);
});

afterEach(() => {
  cleanup();
  vi.unstubAllGlobals();
  Reflect.deleteProperty(root, 'clientHeight');
});

describe('useRoomAboveKeyboard', () => {
  it('gives the app the height left above the keyboard, then the whole screen back', () => {
    act(() => screen.getByLabelText('terminal').focus());
    expect(room()).toBeNull();
    viewport.offsetTop = 120;
    viewport.resizeTo(430);
    expect(room()).toBe('430px');
    expect(window.scrollTo).toHaveBeenCalledWith(0, 0);
    // iOS 26 may keep a few pixels after the keyboard closed.
    viewport.resizeTo(776);
    expect(room()).toBeNull();
  });

  it('leaves the other fields, a pinch zoom and a phone on its side to the browser', () => {
    act(() => screen.getByLabelText('other').focus());
    viewport.resizeTo(430);
    expect(room()).toBeNull();
    act(() => screen.getByLabelText('terminal').focus());
    expect(room()).toBe('430px');
    viewport.resizeTo(400, 2);
    expect(room()).toBeNull();
    viewport.resizeTo(200);
    expect(room()).toBeNull();
  });

  it('cleans up when the page goes away', () => {
    act(() => screen.getByLabelText('terminal').focus());
    viewport.resizeTo(430);
    cleanup();
    expect(room()).toBeNull();
  });
});
