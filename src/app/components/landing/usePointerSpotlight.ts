import { useCallback, useEffect, useRef, type PointerEvent } from 'react';

/**
 * Spotlight that follows the mouse over a group of cards.
 *
 * Put the returned handler on the container's `onPointerMove`. Every element matching
 * `selector` inside it receives `--mx` / `--my`: the pointer position relative to that
 * element, so a card next to the pointer lights the edge that faces it. One listener,
 * one frame at most per move, nothing on touch screens.
 */
export function usePointerSpotlight<T extends HTMLElement>(selector: string) {
  const frame = useRef(0);

  useEffect(() => () => cancelAnimationFrame(frame.current), []);

  return useCallback(
    (event: PointerEvent<T>) => {
      if (event.pointerType !== 'mouse') return;
      const { clientX, clientY, currentTarget: container } = event;
      cancelAnimationFrame(frame.current);
      frame.current = requestAnimationFrame(() => {
        container.querySelectorAll<HTMLElement>(selector).forEach((el) => {
          const rect = el.getBoundingClientRect();
          el.style.setProperty('--mx', `${Math.round(clientX - rect.left)}px`);
          el.style.setProperty('--my', `${Math.round(clientY - rect.top)}px`);
        });
      });
    },
    [selector],
  );
}
