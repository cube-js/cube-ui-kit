import { useLayoutEffect, useState } from 'react';

export interface CubeScrollability {
  x: boolean;
  y: boolean;
  /**
   * The content ends short of the scroller's bottom: the rows stop above the
   * frame or the footer, which then no longer closes the grid.
   */
  endsShortY: boolean;
}

const NONE: CubeScrollability = { x: false, y: false, endsShortY: false };

/**
 * Marks the table's root while its scroller has more to scroll to on a side:
 * the `more-start` and `more-end` states of the scroll fades. Set on the
 * element, not through React, since they change during a scroll, where a render
 * of the whole table would drop frames.
 */
function markScrollEdges(scroller: HTMLElement) {
  // Runs from 0 down in RTL.
  const scrolled = Math.abs(scroller.scrollLeft);
  // `offsetWidth`, so the room a scrollbar takes never counts as more to see:
  // headless Chromium stops that much short of `scrollWidth - clientWidth`.
  const left = scroller.scrollWidth - scroller.offsetWidth - scrolled;

  const root = scroller.parentElement;

  root?.toggleAttribute('data-more-start', scrolled > 1);
  root?.toggleAttribute('data-more-end', left > 1);
}

/**
 * Whether the scroller can actually scroll, per axis.
 *
 * This exists for `overscroll-behavior`. `contain` is what stops a horizontal
 * swipe at the scroll edge from triggering browser back-navigation, but Chrome
 * applies it to any element with `overflow: auto` — including one whose content
 * fits. The wheel event is then swallowed by a scroller with nothing to scroll,
 * and the page behind it will not move. So the containment has to be scoped to
 * the axis that is genuinely scrollable, which means measuring.
 *
 * Both the scroller and its content are observed: the scroller's own box does
 * not change when rows are added, so observing it alone would miss a table that
 * grew past its container.
 *
 * It also marks the table's root with the sides that have more to scroll to
 * (`markScrollEdges`).
 */
export function useScrollability(
  element: HTMLElement | null,
): CubeScrollability {
  const [state, setState] = useState<CubeScrollability>(NONE);

  useLayoutEffect(() => {
    // Matches `useContainerWidth`: a scroller handed over by a callback ref can
    // be null, and `observe` throws on anything that is not an Element.
    if (!element || !(element instanceof Element)) {
      setState(NONE);

      return;
    }

    let observed: Element | null = null;
    const markEdges = () => markScrollEdges(element);
    const measure = () => {
      markEdges();

      // Read on every pass: a tree toggle and the first columns after a
      // skeleton swap the content inside the same scroller. The one that goes
      // resizes to nothing, which brings the observer here (unless it had no
      // size to lose).
      const content = element.firstElementChild;

      if (content !== observed) {
        if (observed) observer.unobserve(observed);
        // Set first: a test's `ResizeObserver` stub may call back at once.
        observed = content;
        if (content) observer.observe(content);
      }

      // A 1px tolerance: sub-pixel layout regularly leaves `scrollHeight` a
      // fraction above `clientHeight` on a table that visibly does not scroll,
      // and trapping the wheel over that fraction is the exact bug this avoids.
      const next = {
        x: element.scrollWidth - element.clientWidth > 1,
        y: element.scrollHeight - element.clientHeight > 1,
        endsShortY:
          content instanceof HTMLElement &&
          element.clientHeight - content.offsetHeight > 1,
      };

      setState((current) =>
        current.x === next.x &&
        current.y === next.y &&
        current.endsShortY === next.endsShortY
          ? current
          : next,
      );
    };

    const observer = new ResizeObserver(measure);

    observer.observe(element);
    measure();

    element.addEventListener('scroll', markEdges, { passive: true });

    return () => {
      observer.disconnect();
      element.removeEventListener('scroll', markEdges);
    };
  }, [element]);

  return state;
}
