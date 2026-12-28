/** The least margin a list defaults to, in pixels, when it is short. */
const MIN_MARGIN = 200;

export interface WatchListEndOptions {
  /** The element that scrolls. */
  scroller: HTMLElement;
  /** An element at the end of the list. */
  sentinel: HTMLElement;
  /** How far before the end to ask, in pixels. By default, one screen. */
  margin?: number;
  /**
   * Whether the rows shown now were already asked to continue. It outlives a
   * watch, so the caller owns it, and clears it when the loaded rows change.
   */
  isHeldRef: { current: boolean };
  /**
   * Whether the list is told when a page loads. If not, a request may still be
   * on its way at any time, so a scroll never repeats it.
   */
  isLoadShown: boolean;
  /** Asks for the next page. */
  onReach: () => void;
}

/**
 * Asks for the next page of an infinite list once its end comes in range.
 * Watch again when a load ends or rows arrive, and stop while one loads.
 *
 * An observer reports the end as soon as it is armed, so a page that failed
 * would be asked for again at once, for as long as it fails. So the rows are
 * asked to continue once, and again only when the user reaches the end anew:
 * it left the range and came back, or a scroll moved towards it.
 */
export function watchListEnd({
  scroller,
  sentinel,
  margin,
  isHeldRef,
  isLoadShown,
  onReach,
}: WatchListEndOptions): (() => void) | undefined {
  // jsdom, where consumers run tests, has no observer: the list then loads
  // nothing rather than throw.
  if (typeof IntersectionObserver === 'undefined') return;

  let lastScrollTop = 0;
  // False after a request until the user scrolls back: it may be about to show
  // as loading, and more of the same scroll must not repeat it. One the caller
  // ignored never shows, so scrolling back and on again repeats that one.
  let canRetry = false;

  const ask = () => {
    isHeldRef.current = true;
    canRetry = false;
    onReach();
  };

  const stopListening = () => scroller.removeEventListener('scroll', onScroll);

  // Listens only while the end is in range and its request is held back. Rows
  // that go away can move the list up, never towards its end.
  const onScroll = () => {
    const { scrollTop } = scroller;

    if (scrollTop < lastScrollTop) canRetry = true;
    else if (scrollTop > lastScrollTop && canRetry) ask();

    lastScrollTop = scrollTop;
  };

  // One screen ahead by default: the page is asked for while a viewport of
  // rows is left to read, so a fast scroll doesn't reach the end before it
  // arrives. Read when armed, not tracked: a resize leaves it slightly stale.
  const range = margin ?? Math.max(scroller.clientHeight, MIN_MARGIN);

  const observer = new IntersectionObserver(
    (entries) => {
      for (const { isIntersecting } of entries) {
        stopListening();

        if (!isIntersecting) {
          isHeldRef.current = false;
          continue;
        }

        // Held by an earlier watch: that load is over, and brought nothing.
        if (isHeldRef.current) canRetry = true;
        else ask();

        if (isLoadShown) {
          lastScrollTop = scroller.scrollTop;
          scroller.addEventListener('scroll', onScroll, { passive: true });
        }
      }
    },
    { root: scroller, rootMargin: `0px 0px ${range}px 0px` },
  );

  observer.observe(sentinel);

  return () => {
    observer.disconnect();
    stopListening();
  };
}
