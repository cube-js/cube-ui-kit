import { getOwnerWindow, nodeContains } from '@react-aria/utils';
import { useEffect, useEffectEvent } from 'react';

import type { RefObject } from 'react';

/** Open overlays that use this hook, in the order they opened. */
const openOverlays: RefObject<Element | null>[] = [];

export interface FrameFocusDismissOptions {
  /** The overlay's element: a frame inside it never closes it. */
  ref: RefObject<Element | null>;
  isOpen?: boolean;
  /** Whether the overlay closes on an outside press. As in React Aria, it doesn't by default. */
  isDismissable?: boolean;
  onClose?: () => void;
  /** Asked with the `<iframe>`, as React Aria asks it with an element pressed outside. */
  shouldCloseOnInteractOutside?: (element: Element) => boolean;
}

/**
 * Closes an open overlay when the user presses inside an `<iframe>` outside it,
 * as a press anywhere else on the page does.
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
 * menu: those stay open, as they would for a press inside them.
 */
export function useFrameFocusDismiss({
  ref,
  isOpen,
  isDismissable = false,
  onClose,
  shouldCloseOnInteractOutside,
}: FrameFocusDismissOptions) {
  const isActive = Boolean(isOpen && isDismissable && onClose);

  const onFrameFocus = useEffectEvent((frame: HTMLIFrameElement) => {
    const index = openOverlays.indexOf(ref);
    const ownsFrame = openOverlays
      .slice(index)
      .some((overlay) => nodeContains(overlay.current, frame));

    if (ownsFrame) return;
    if (shouldCloseOnInteractOutside && !shouldCloseOnInteractOutside(frame)) {
      return;
    }

    onClose?.();
  });

  useEffect(() => {
    if (!isActive) return;

    const win = getOwnerWindow(ref.current);
    const onBlur = () => {
      const focused = win.document.activeElement;

      if (focused instanceof win.HTMLIFrameElement) onFrameFocus(focused);
    };

    openOverlays.push(ref);
    win.addEventListener('blur', onBlur);

    return () => {
      win.removeEventListener('blur', onBlur);
      openOverlays.splice(openOverlays.indexOf(ref), 1);
    };
  }, [isActive, ref]);
}
