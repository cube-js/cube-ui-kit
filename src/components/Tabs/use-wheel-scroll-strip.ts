import { RefObject, useEffect } from 'react';

// `WheelEvent.DOM_DELTA_*`, which jsdom may not define.
const DOM_DELTA_LINE = 1;
const DOM_DELTA_PAGE = 2;
// Firefox reports a wheel notch as 3 lines; 40px each matches Chrome's ~100px.
const LINE_HEIGHT = 40;

/**
 * Turn a vertical mouse wheel over a horizontal tab strip into a sideways
 * scroll. The strip hides its scrollbar, so otherwise only a trackpad's
 * sideways swipe moves it. The wheel stays with the page whenever the strip
 * doesn't move: no overflow, already at that end, or not a scroll container.
 */
export function useWheelScrollStrip(
  stripRef: RefObject<HTMLElement | null>,
  isEnabled: boolean,
) {
  useEffect(() => {
    const strip = stripRef.current;

    if (!strip || !isEnabled) return;

    const handleWheel = (event: WheelEvent) => {
      // A wheel gesture that started over the page stays the page's: the
      // browser no longer lets it be cancelled.
      if (!event.cancelable || event.defaultPrevented) return;
      // Shift+wheel already scrolls sideways, and Ctrl+wheel is a pinch zoom.
      if (event.shiftKey || event.ctrlKey) return;
      if (Math.abs(event.deltaY) <= Math.abs(event.deltaX)) return;

      const unit =
        event.deltaMode === DOM_DELTA_LINE
          ? LINE_HEIGHT
          : event.deltaMode === DOM_DELTA_PAGE
            ? strip.clientWidth
            : 1;
      // Wheel down moves towards the strip's end, which is on the left in RTL.
      const direction = getComputedStyle(strip).direction === 'rtl' ? -1 : 1;
      const before = strip.scrollLeft;

      // Not `scrollBy`, which jsdom lacks and consumers' tests still run.
      strip.scrollLeft = before + event.deltaY * unit * direction;

      // Only a strip that actually moved keeps the wheel from the page.
      if (strip.scrollLeft !== before) event.preventDefault();
    };

    // Not passive, so it can keep the page still while the strip scrolls.
    strip.addEventListener('wheel', handleWheel, { passive: false });

    return () => strip.removeEventListener('wheel', handleWheel);
  }, [stripRef, isEnabled]);
}
