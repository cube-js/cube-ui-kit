import { getOwnerWindow, nodeContains } from '@react-aria/utils';
import { useEffect, useEffectEvent } from 'react';

import type { RefObject } from 'react';
import type { AriaOverlayProps } from 'react-aria';

interface OpenOverlay {
  ref: RefObject<Element | null>;
  coversPage: boolean;
}

/** Open overlays that use this hook, in the order they opened. */
const openOverlays: OpenOverlay[] = [];

/**
 * How long after a Tab a frame that takes focus was tabbed into. Focus lands
 * in a frame within a few milliseconds of the Tab, a little later when the
 * frame runs in another process. A press this soon after a Tab reads as Tab.
 */
const TAB_FOCUS_MS = 250;

export interface FrameFocusDismissProps extends Pick<
  AriaOverlayProps,
  | 'isOpen'
  | 'isDismissable'
  | 'onClose'
  | 'shouldCloseOnBlur'
  | 'shouldCloseOnInteractOutside'
> {
  /** The overlay covers the rest of the page, as a modal or a tray does. */
  coversPage?: boolean;
}

/**
 * Closes an open overlay when the user presses inside an `<iframe>` outside it,
 * as a press anywhere else on the page does. Takes the options the overlay
 * gives React Aria's `useOverlay`, which mean the same here.
 *
 * React Aria never sees that press: it happens in the frame's own document,
 * and `useInteractOutside` listens only on the overlay's. Its blur check can't
 * stand in either, because focus moving into a frame gives `relatedTarget:
 * null`, which `useOverlay` ignores. What the page does get is one `blur` on
 * its window, with the frame as `document.activeElement`. It gets it once:
 * further presses while the frame keeps focus send nothing.
 *
 * Since that one signal must do, every overlay the frame doesn't belong to
 * closes, not only the topmost one. A frame belongs to an overlay when it sits
 * in that overlay or in one opened after it, such as a popover opened from a
 * menu: those stay open, as they would for a press inside them. So every open
 * overlay joins the stack, one that never closes on an outside press included.
 *
 * The same `blur` comes from focus that no press moved:
 * - A frame behind an overlay that covers the page can't be pressed, so it
 *   closes nothing: it focused itself by script.
 * - Tab into a frame moves focus without a press, so it closes only an overlay
 *   that closes when focus leaves it (`shouldCloseOnBlur`), as Tab to a button
 *   does. React Aria's blur check misses that frame as well.
 */
export function useFrameFocusDismiss(
  {
    isOpen,
    isDismissable = false,
    onClose,
    shouldCloseOnBlur,
    shouldCloseOnInteractOutside,
    coversPage = false,
  }: FrameFocusDismissProps,
  ref: RefObject<Element | null>,
) {
  const onFrameFocus = useEffectEvent(
    (frame: HTMLIFrameElement, byTab: boolean) => {
      if (!isDismissable || !onClose) return;
      if (byTab && !shouldCloseOnBlur) return;
      // React Aria ignores a press in the top layer too: a notification, or an
      // overlay that is fading out.
      if (frame.closest('[data-react-aria-top-layer]')) return;

      const owner = openOverlays.findLastIndex((overlay) =>
        nodeContains(overlay.ref.current, frame),
      );
      const cover = openOverlays.findLastIndex((overlay) => overlay.coversPage);
      const index = openOverlays.findIndex((overlay) => overlay.ref === ref);

      // Behind the cover, or in this overlay or one opened after it.
      if (owner < cover || owner >= index) return;
      if (
        shouldCloseOnInteractOutside &&
        !shouldCloseOnInteractOutside(frame)
      ) {
        return;
      }

      onClose();
    },
  );

  useEffect(() => {
    if (!isOpen) return;

    const win = getOwnerWindow(ref.current);
    const overlay = { ref, coversPage };
    let tabAt = -Infinity;
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Tab') tabAt = win.performance.now();
    };
    const onBlur = () => {
      const focused = win.document.activeElement;
      const byTab = win.performance.now() - tabAt < TAB_FOCUS_MS;

      if (focused instanceof win.HTMLIFrameElement) {
        onFrameFocus(focused, byTab);
      }
    };

    openOverlays.push(overlay);
    win.addEventListener('keydown', onKeyDown, true);
    win.addEventListener('blur', onBlur);

    return () => {
      win.removeEventListener('keydown', onKeyDown, true);
      win.removeEventListener('blur', onBlur);
      openOverlays.splice(openOverlays.indexOf(overlay), 1);
    };
  }, [isOpen, ref, coversPage]);
}
