import { useEffect, useEffectEvent, useRef, useState } from 'react';
// oxlint-disable-next-line no-restricted-imports -- this is the wrapper the restriction points to
import { useOverlayPosition as useAriaOverlayPosition } from 'react-aria';

import { useLayoutEffect } from './use-layout-effect';

import type { CSSProperties, RefObject } from 'react';
import type { AriaPositionProps, PositionAria } from 'react-aria';

/**
 * The trigger's horizontal place an open overlay was last positioned against,
 * and the trigger's own place and width when it was measured.
 */
interface HorizontalAnchor {
  left: number;
  width: number;
  triggerLeft: number;
  triggerWidth: number;
}

export interface OverlayPositionProps extends AriaPositionProps {
  /**
   * The overlay is a tooltip: the caller mounts and unmounts with it, and its
   * arrow points at the trigger.
   */
  isTooltip?: boolean;
  /**
   * Where the overlay goes when it fits on neither side of its trigger, for a
   * `placement` on the left or the right.
   */
  fallback?: Pick<AriaPositionProps, 'placement' | 'offset' | 'crossOffset'>;
}

/** React Aria's default space between an overlay and the viewport's edges. */
export const DEFAULT_CONTAINER_PADDING = 12;

/** Transitions that move a box without changing the layout around it. */
const MOVING_PROPERTY = /^(transform|translate|scale|rotate)$/;

/**
 * React Aria's `useOverlayPosition`, with a fix for an overlay opened again,
 * three for an overlay that stays open while something changes size or moves,
 * and a place to go when neither side has room.
 *
 * **The overlay opens again.** It starts every opening unplaced, as React Aria
 * starts the first one: pinned to the corner of the screen until React Aria
 * places it, normally in the same commit. React Aria keeps the place it
 * computed until it computes the next, and a kit trigger outlives its overlay,
 * so each later opening started at the place the last one ended at. A control
 * inside that focuses itself as it mounts (a native `autoFocus`) does so
 * before the overlay is placed: at the old place, off a window that has
 * narrowed since, the browser scrolled the page to show it, and React Aria
 * closed the overlay on that scroll.
 *
 * **The overlay grows.** It is re-placed whenever it changes size while open:
 * a menu that gains an item, a list that filters, a calendar that shows a
 * sixth week. React Aria does observe the overlay's size, but it attaches that
 * observer only once, when the hook first runs, and only if the overlay is
 * already in the DOM then. A trigger that outlives its overlay (every kit
 * overlay but the tooltip) runs the hook before the overlay exists, so no
 * observer attached, and an open overlay that grew kept its old place, past
 * the edge of the screen. This observer attaches on every opening instead.
 *
 * **The trigger changes width.** An overlay placed above or below its trigger
 * keeps its horizontal place while the trigger resizes in place. A picker's
 * trigger shows its value, so picking inside the overlay resizes the trigger,
 * and React Aria re-places the overlay on every trigger resize: it slid
 * sideways under the pointer, and the next pick landed on whatever had slid
 * there. See `keepHorizontalPlace` for when the overlay still follows its
 * trigger. Every opening anchors to the trigger as it is then. An overlay
 * placed beside its trigger still moves, so a wider trigger does not cover it.
 *
 * **A surface around the trigger moves.** A tray slides up, a modal drops in,
 * a popover scales in: a trigger inside moves without a scroll or a resize,
 * which is all React Aria listens for. An overlay opened from it meanwhile kept
 * the place its trigger had then, off screen for a tray that had not risen
 * yet. It is re-placed when a moving transition ends on a box around the
 * trigger, anchored to the trigger as it is then: a trigger that scaled with
 * the surface also changed width.
 *
 * **Neither side has room.** React Aria flips an overlay only to the opposite
 * side, so on a narrow screen one placed beside its trigger was cut by the
 * screen's edge. With a `fallback`, it goes there instead, and stays there
 * until it closes. A size change after that moves nothing.
 *
 * **A tooltip** (`isTooltip`) goes without two of these. For an overlay that
 * grows, React Aria's own size observer attaches, since a tooltip's caller
 * mounts with its overlay. A second one on the same element reports a
 * ResizeObserver loop: React Aria lifts the overlay's `max-height` to measure
 * it, and the browser notes that height for the second observer. And when the
 * trigger changes width, a tooltip follows it, since its arrow points at it.
 *
 * It also writes React Aria's `triggerAnchorPoint`, where the trigger meets
 * the overlay in the overlay's own coordinates, into the overlay's style as
 * `--trigger-anchor-point`, as React Aria Components do. A popover's
 * `transformOrigin` reads it, so it grows out of its trigger: from the corner
 * it is aligned to, or from the middle of the side it is centered on. It
 * follows a flip and a shift that keeps the overlay on screen.
 */
export function useOverlayPosition({
  isTooltip = false,
  fallback,
  isOpen = true,
  ...ownProps
}: OverlayPositionProps): PositionAria {
  const [isFallenBack, setIsFallenBack] = useState(false);

  if (isFallenBack && !isOpen) setIsFallenBack(false);

  const props = { ...ownProps, isOpen, ...(isFallenBack ? fallback : null) };
  const {
    overlayRef,
    targetRef,
    placement = 'bottom',
    offset = 0,
    containerPadding = DEFAULT_CONTAINER_PADDING,
    getTargetRect,
  } = props;
  const anchorRef = useRef<HorizontalAnchor | null>(null);
  const keepsHorizontalPlace = !isTooltip && /^(top|bottom)/.test(placement);

  const position = useAriaOverlayPosition({
    ...props,
    getTargetRect: keepsHorizontalPlace
      ? (target) => keepHorizontalPlace(target, anchorRef, getTargetRect)
      : getTargetRect,
  });

  // The place React Aria held when the overlay last closed. React Aria makes a
  // new object for every place it computes, an equal one too, so while it
  // still holds this one, the opening is unplaced.
  const [closedAt, setClosedAt] = useState(position.triggerAnchorPoint);

  if (!isOpen && position.triggerAnchorPoint !== closedAt) {
    setClosedAt(position.triggerAnchorPoint);
  }

  const isUnplaced =
    isOpen && closedAt != null && position.triggerAnchorPoint === closedAt;

  const updatePosition = useEffectEvent(() => {
    position.updatePosition();
  });

  const checkRoomBeside = useEffectEvent(() => {
    if (!isOpen || !fallback || isFallenBack) return;

    const trigger = targetRef.current;
    // The layout width, as React Aria sizes the overlay: the rect is scaled
    // down while the overlay scales in, and read then it fit an overlay up to a
    // tenth too wide for the room.
    const width = (overlayRef.current as HTMLElement | null)?.offsetWidth;

    // An overlay that mounts hidden for its enter transition has no width yet.
    if (!trigger || !width) return;

    const { left, right } = trigger.getBoundingClientRect();
    const viewport = trigger.ownerDocument.documentElement.clientWidth;
    const room = Math.max(viewport - right, left) - offset - containerPadding;

    if (width > room) setIsFallenBack(true);
  });

  // After every placement, which covers a trigger that moved or an overlay that
  // grew, and before paint, so the overlay is never seen beside its trigger.
  useLayoutEffect(() => {
    checkRoomBeside();
  }, [isOpen, position.triggerAnchorPoint]);

  // Forget the place on close, so the next opening anchors afresh.
  useEffect(() => {
    if (!isOpen) anchorRef.current = null;
  }, [isOpen]);

  // The overlay mounts in the commit that opens it, so it is in the ref by
  // the time this runs.
  useEffect(() => {
    const overlay = overlayRef.current;

    if (
      !isOpen ||
      isTooltip ||
      !overlay ||
      typeof ResizeObserver === 'undefined'
    ) {
      return;
    }

    let observed: Element = overlay;
    let frame = 0;

    // Re-placing the overlay changes its size again, and changing an observed
    // size inside the observer's callback reports a ResizeObserver loop as a
    // window error. So re-place on the next frame, once per frame.
    const observer = new ResizeObserver(() => {
      checkRoomBeside();
      cancelAnimationFrame(frame);
      frame = requestAnimationFrame(() => {
        const current = overlayRef.current;

        // A `Portal` renders inline until its own effect finds its root, then
        // moves the overlay there as a new element (removing the old one
        // fires this observer): follow the element the ref holds now.
        if (current && current !== observed) {
          observer.unobserve(observed);
          observer.observe(current);
          observed = current;
        }

        updatePosition();
      });
    });

    observer.observe(overlay);

    return () => {
      cancelAnimationFrame(frame);
      observer.disconnect();
    };
  }, [isOpen, isTooltip, overlayRef]);

  // On the document, in the capture phase, so no handler between the surface
  // and the document can stop it.
  useEffect(() => {
    if (!isOpen) return;

    const onTransitionEnd = (event: TransitionEvent) => {
      if (!MOVING_PROPERTY.test(event.propertyName)) return;

      const trigger = targetRef.current;
      const box = event.target;

      if (!trigger || !(box instanceof Node) || !box.contains(trigger)) return;

      // The trigger moved with the surface, and changed width if it scaled:
      // anchor to it as it is now, not to its place while it moved.
      if (box !== trigger) anchorRef.current = null;

      updatePosition();
    };

    document.addEventListener('transitionend', onTransitionEnd, true);

    return () =>
      document.removeEventListener('transitionend', onTransitionEnd, true);
  }, [isOpen, targetRef]);

  // What React Aria returns for an overlay it has not placed yet.
  if (isUnplaced) {
    return {
      ...position,
      overlayProps: {
        style: {
          ...position.overlayProps.style,
          position: 'fixed',
          top: 0,
          left: 0,
          right: undefined,
          bottom: undefined,
          maxHeight: '100vh',
        },
      },
      placement: null,
      triggerAnchorPoint: null,
    };
  }

  const { triggerAnchorPoint: anchor } = position;

  if (!anchor) return position;

  return {
    ...position,
    overlayProps: {
      ...position.overlayProps,
      style: {
        ...position.overlayProps.style,
        '--trigger-anchor-point': `${anchor.x}px ${anchor.y}px`,
      } as CSSProperties,
    },
  };
}

/**
 * The trigger's rect for React Aria to place the overlay against: the
 * trigger's live vertical place, and a horizontal place that depends on how
 * the trigger changed since the last placement.
 *
 * - **Moved without resizing** (a reflow, a scroll with `keepOpenOnScroll`,
 *   CommandTextArea's zero-width caret anchor on every keystroke): the place
 *   moves by the same distance. Within half a pixel counts as the same width:
 *   a scaled ancestor gives a moved trigger's width float noise.
 * - **Resized in place**, with its start edge, end edge or middle still lined
 *   up with the place, as content that grew or shrank leaves it: the place
 *   stays. A layout change that resizes a trigger in place (a fluid field on a
 *   window resize) keeps it too, until the next opening or until a surface
 *   around it stops moving: geometry alone cannot tell the two apart.
 * - **Resized and moved at once** (a reflow of a fluid field): the place
 *   anchors to the trigger as it is now.
 */
function keepHorizontalPlace(
  target: Element,
  anchorRef: RefObject<HorizontalAnchor | null>,
  getTargetRect: AriaPositionProps['getTargetRect'],
): DOMRect {
  const trigger = getTargetRect?.(target) ?? target.getBoundingClientRect();
  const last = anchorRef.current;
  let left = trigger.left;
  let width = trigger.width;

  if (last && Math.abs(trigger.width - last.triggerWidth) < 0.5) {
    left = last.left + trigger.left - last.triggerLeft;
    width = last.width;
  } else if (last && linesUpWithPlace(trigger, last)) {
    left = last.left;
    width = last.width;
  }

  anchorRef.current = {
    left,
    width,
    triggerLeft: trigger.left,
    triggerWidth: trigger.width,
  };

  return new DOMRect(left, trigger.top, width, trigger.height);
}

/**
 * Whether the trigger's start edge, end edge or middle is within a pixel of
 * the place's. Measured against the place, not the trigger's last rect, so a
 * reflow in sub-pixel steps cannot creep away from it.
 */
function linesUpWithPlace(
  trigger: { left: number; width: number },
  place: HorizontalAnchor,
): boolean {
  const gap = (ratio: number) =>
    Math.abs(
      trigger.left + trigger.width * ratio - (place.left + place.width * ratio),
    );

  return gap(0) <= 1 || gap(1) <= 1 || gap(0.5) <= 1;
}
