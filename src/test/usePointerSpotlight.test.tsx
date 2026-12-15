import { render, fireEvent, screen } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { usePointerSpotlight } from '../app/components/landing/usePointerSpotlight';

function Grid() {
  const onPointerMove = usePointerSpotlight<HTMLDivElement>('.card');
  return (
    <div data-testid="grid" onPointerMove={onPointerMove}>
      <a className="card" href="#a">A</a>
      <a className="card" href="#b">B</a>
      <span>not a card</span>
    </div>
  );
}

function rect(left: number, top: number): DOMRect {
  return { left, top, right: left + 100, bottom: top + 50, width: 100, height: 50, x: left, y: top, toJSON: () => ({}) };
}

describe('usePointerSpotlight', () => {
  let frames: FrameRequestCallback[] = [];

  beforeEach(() => {
    frames = [];
    vi.stubGlobal('requestAnimationFrame', (cb: FrameRequestCallback) => frames.push(cb));
    vi.stubGlobal('cancelAnimationFrame', (id: number) => { frames[id - 1] = () => {}; });
  });
  afterEach(() => vi.unstubAllGlobals());

  const flush = () => frames.splice(0).forEach((cb) => cb(0));

  it('gives every card the mouse position relative to itself', () => {
    render(<Grid />);
    const [a, b] = screen.getAllByRole('link');
    a.getBoundingClientRect = () => rect(10, 20);
    b.getBoundingClientRect = () => rect(130, 20);
    fireEvent.pointerMove(screen.getByTestId('grid'), { pointerType: 'mouse', clientX: 60, clientY: 45 });
    flush();
    expect(a.style.getPropertyValue('--mx')).toBe('50px');
    expect(a.style.getPropertyValue('--my')).toBe('25px');
    // The neighbour gets a position outside its box: its edge facing the pointer lights up.
    expect(b.style.getPropertyValue('--mx')).toBe('-70px');
    expect(b.style.getPropertyValue('--my')).toBe('25px');
  });

  it('keeps one update per frame: the last move wins', () => {
    render(<Grid />);
    const [a] = screen.getAllByRole('link');
    const measure = vi.fn(() => rect(0, 0));
    a.getBoundingClientRect = measure;
    const grid = screen.getByTestId('grid');
    fireEvent.pointerMove(grid, { pointerType: 'mouse', clientX: 10, clientY: 10 });
    fireEvent.pointerMove(grid, { pointerType: 'mouse', clientX: 80, clientY: 30 });
    flush();
    // The first frame was cancelled: the card is measured once, for the last position.
    expect(measure).toHaveBeenCalledTimes(1);
    expect(a.style.getPropertyValue('--mx')).toBe('80px');
    expect(a.style.getPropertyValue('--my')).toBe('30px');
  });

  it('does nothing for a finger or a pen', () => {
    render(<Grid />);
    const [a] = screen.getAllByRole('link');
    const grid = screen.getByTestId('grid');
    fireEvent.pointerMove(grid, { pointerType: 'touch', clientX: 60, clientY: 45 });
    fireEvent.pointerMove(grid, { pointerType: 'pen', clientX: 60, clientY: 45 });
    expect(frames).toHaveLength(0);
    flush();
    expect(a.style.getPropertyValue('--mx')).toBe('');
  });

  it('cancels the pending frame when the group goes away', () => {
    const { unmount } = render(<Grid />);
    const [a] = screen.getAllByRole('link');
    const measure = vi.fn(() => rect(0, 0));
    a.getBoundingClientRect = measure;
    fireEvent.pointerMove(screen.getByTestId('grid'), { pointerType: 'mouse', clientX: 10, clientY: 10 });
    unmount();
    flush();
    expect(measure).not.toHaveBeenCalled();
  });
});
