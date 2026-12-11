import { RefObject, useEffect } from 'react';

// `WheelEvent.DOM_DELTA_*`, which jsdom may not define.
const DOM_DELTA_LINE = 1;
const DOM_DELTA_PAGE = 2;
const LINE_HEIGHT = 16;

/**
 * Turn a vertical mouse wheel over a horizontal tab strip into a sideways
 * scroll. The strip hides its scrollbar, so otherwise only a trackpad's
 * sideways swipe moves it. The wheel stays with the page while the strip
 * can't move further that way, so a strip without overflow never traps it.
 */
export function useWheelScrollStrip(
  stripRef: RefObject<HTMLElement | null>,
  isEnabled: boolean,
) {
  useEffect(() => {
    const strip = stripRef.current;

    if (!strip || !isEnabled) return;

    const handleWheel = (event: WheelEvent) => {
      // Shift+wheel already scrolls sideways, and Ctrl+wheel is a pinch zoom.
      if (event.shiftKey || event.ctrlKey) return;
      if (Math.abs(event.deltaY) <= Math.abs(event.deltaX)) return;

      const maxScroll = strip.scrollWidth - strip.clientWidth;
      const canMove =
        event.deltaY < 0
          ? strip.scrollLeft > 0
          : strip.scrollLeft < maxScroll - 1;

      if (!canMove) return;

      const unit =
        event.deltaMode === DOM_DELTA_LINE
          ? LINE_HEIGHT
          : event.deltaMode === DOM_DELTA_PAGE
            ? strip.clientWidth
            : 1;

      event.preventDefault();
      strip.scrollLeft += event.deltaY * unit;
    };

    // Not passive: the page must not scroll while the strip does.
    strip.addEventListener('wheel', handleWheel, { passive: false });

    return () => strip.removeEventListener('wheel', handleWheel);
  }, [stripRef, isEnabled]);
}
