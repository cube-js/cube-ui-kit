import { useControlledState } from '@react-stately/utils';
import { tasty } from '@tenphi/tasty';
import { MouseEvent, PointerEvent, RefObject, useRef, useState } from 'react';
import { useInteractOutside } from 'react-aria';

import { useFrameFocusDismiss } from '../../hooks/use-frame-focus-dismiss';
import {
  CONTROL_SELECTOR,
  DISABLED_SELECTOR,
} from '../../utils/control-selector';

import type { CubeTooltipProviderProps } from './TooltipProvider';

/** The tooltip options a tap reads, from the trigger's tooltip config. */
export type TapTooltipOptions = Pick<
  CubeTooltipProviderProps,
  | 'isOpen'
  | 'defaultOpen'
  | 'onOpenChange'
  | 'isDisabled'
  | 'isMaterial'
  | 'isTapOpen'
> & {
  /**
   * Leave a tap that lands in a control (`CONTROL_SELECTOR`), the trigger or
   * one around it, to that control, unless the control is disabled and has
   * nothing to run. For a trigger that may be anything.
   */
  yieldToControls?: boolean;
  /**
   * The element a tap outside of closes the tooltip, when the handlers go on
   * the trigger rather than on a guard around it. Defaults to the returned
   * `guardRef`.
   */
  guardRef?: RefObject<HTMLElement | null>;
};

/**
 * The element `useTapTooltip`'s `guardProps` go on around a tooltip, as
 * `renderTooltip` puts it. `display: contents` keeps it out of the layout.
 */
export const TapTooltipGuardElement = tasty({
  as: 'span',
  styles: { display: 'contents' },
});

/** The nearest control an event landed in, the target itself included. */
function getControl(event: { target: EventTarget | null }): Element | null {
  // `closest` rather than an `instanceof Element` check, which fails for a node
  // from an `<iframe>`.
  const target = event.target as Partial<Element> | null;

  return target?.closest?.(CONTROL_SELECTOR) ?? null;
}

/**
 * Whether a tap ends without a `click`: a browser sends none for a natively
 * disabled control, only the pointer events before it.
 */
function isClickSwallowed(event: { target: EventTarget | null }): boolean {
  return !!getControl(event)?.matches(':disabled');
}

/** `data-tap-tooltip` marks an element whose tap toggles a tooltip. */
const TAP_TOOLTIP_SELECTOR = '[data-tap-tooltip]';

/** A `TapTooltipGuard`, which takes every tap on what it wraps. */
const TAP_TOOLTIP_OWNER_SELECTOR = '[data-tap-tooltip="owner"]';

/**
 * The guard around a trigger and its tooltip, for a component that owns every
 * tap on its trigger, such as a plain `InfoBadge` or a `Tag`. React carries a
 * tooltip's events up through its portal to the trigger's parent, so the guard
 * catches a tap on the tooltip too, and `display: contents` keeps the trigger
 * a direct flex, grid or inline child of whatever contains it. A
 * `TooltipProvider` inside leaves the tap to it rather than taking it first.
 */
export const TapTooltipGuard = tasty({
  as: 'span',
  'data-tap-tooltip': 'owner',
  styles: { display: 'contents' },
});

/**
 * A tap that toggles the tooltip of a trigger that is not interactive.
 *
 * React Aria opens a tooltip on mouse hover or on visible focus. A touch has no
 * hover, a tap gives a trigger no visible focus, and a press closes the
 * tooltip, so a tap on a phone opened nothing. On an interactive trigger a
 * tap runs the action instead, so this is only for one that has none: a plain
 * `InfoBadge`, a `Tag`, a disabled control with a tooltip of its own, or a
 * `TooltipProvider` whose tap lands in no enabled control (`yieldToControls`).
 *
 * Put `guardProps` and `guardRef` on a `TapTooltipGuard` around the trigger,
 * and `tooltipProps` over the trigger's tooltip config. The hook holds the
 * tooltip's open state; a consumer's `isOpen`, `defaultOpen` and
 * `onOpenChange` still apply. A tap and its `click` stop at the guard, so a
 * React handler or a `<label>` around the trigger never takes them as its own
 * press. That is React's `stopPropagation`: a listener added natively on an
 * ancestor, such as a data grid's row click, still sees them, so that row needs
 * its own way to skip the trigger. A mouse press passes, as before: hover opens
 * the tooltip there.
 *
 * `triggerProps` instead go on the trigger itself and let the tap through; the
 * guard then goes around the tooltip only (`renderTooltip`'s `guardProps`).
 */
export function useTapTooltip({
  isOpen: isOpenProp,
  defaultOpen,
  onOpenChange,
  isDisabled,
  isMaterial,
  isTapOpen,
  yieldToControls,
  guardRef: externalGuardRef,
}: TapTooltipOptions) {
  const [isOpen, setOpen] = useControlledState(
    isOpenProp,
    defaultOpen ?? false,
    onOpenChange,
  );

  // Whether a tap opened the tooltip, rather than hover or the consumer. Only
  // such a tooltip stays open until it is dismissed. Any close ends it, the
  // consumer's own included.
  const [isTapped, setTapped] = useState(false);

  if (!isOpen && isTapped) setTapped(false);

  // What a tap does to the tooltip, decided on `pointerdown` from the state
  // this render shows: React Aria's own `pointerdown` on the trigger has
  // already asked to close it, but that close lands on the next render.
  // Applied on `click`, which a scroll that starts on the trigger never fires,
  // or on `pointerup` where no `click` follows (`isClickSwallowed`).
  // `null` for a mouse, whose hover opens the tooltip, and for a disabled
  // tooltip, which would open unseen and take the next `Escape`.
  const tapRef = useRef<boolean | null>(null);
  const ownGuardRef = useRef<HTMLSpanElement>(null);
  const guardRef = externalGuardRef ?? ownGuardRef;

  // A tooltip a tap opened has no hover or focus to end, so a tap anywhere
  // else closes it.
  useInteractOutside({
    ref: guardRef,
    isDisabled: !isTapped,
    // `onInteractOutside` waits for a `click` that such a tap never sends.
    onInteractOutsideStart: (event) => {
      if (isClickSwallowed(event)) setOpen(false);
    },
    onInteractOutside: () => setOpen(false),
  });

  // ...and so does a tap inside an `<iframe>`, which React Aria never sees.
  useFrameFocusDismiss(
    { isOpen: isTapped, isDismissable: true, onClose: () => setOpen(false) },
    guardRef,
  );

  // `null` for a press the tooltip leaves alone.
  const decideTap = (event: PointerEvent) =>
    event.pointerType === 'mouse' ||
    isDisabled ||
    (yieldToControls && getControl(event)?.matches(DISABLED_SELECTOR) === false)
      ? null
      : !isOpen;

  const applyTap = () => {
    if (tapRef.current !== null) {
      setOpen(tapRef.current);
      setTapped(tapRef.current);
    }

    tapRef.current = null;
  };

  // A scroll ends in `pointercancel`, not here.
  const applySwallowedTap = (event: PointerEvent) => {
    if (isClickSwallowed(event)) applyTap();
  };

  const guardProps = {
    onPointerDown: (event: PointerEvent) => {
      tapRef.current = decideTap(event);

      if (tapRef.current !== null) event.stopPropagation();
    },
    onPointerUp: applySwallowedTap,
    // The mouse events a browser fires after a tap.
    onMouseDown: (event: MouseEvent) => {
      if (tapRef.current !== null) event.stopPropagation();
    },
    onClick: (event: MouseEvent) => {
      if (tapRef.current !== null) {
        // `preventDefault` stops an enclosing `<label>` from passing the tap
        // on to its control: `stopPropagation` alone can't.
        event.preventDefault();
        event.stopPropagation();
      }

      applyTap();
    },
  };

  // For handlers on a trigger that may carry an action of its own, or sit in
  // a row or header that does. They toggle the tooltip and stop nothing, so
  // the tap still runs those actions. Capture-phase names, so a consumer's own
  // `onClick` and the trigger's are never spread over each other.
  const triggerProps = {
    'data-tap-tooltip': isDisabled ? undefined : '',
    onPointerDownCapture: (event: PointerEvent) => {
      const target = event.target as Partial<Element> | null;
      const trigger = event.currentTarget;

      // Capture runs outside in, so a tap on a tooltip trigger nested in this
      // one, or on content portaled from inside it, would toggle this tooltip
      // too: only the innermost trigger in the DOM takes it. Inside a
      // `TapTooltipGuard`, the guard takes it.
      tapRef.current =
        target?.closest?.(TAP_TOOLTIP_SELECTOR) === trigger &&
        !trigger.parentElement?.closest(TAP_TOOLTIP_OWNER_SELECTOR)
          ? decideTap(event)
          : null;
    },
    onPointerUpCapture: applySwallowedTap,
    // A touch that turns into a scroll fires no `click` on the trigger.
    onPointerCancelCapture: () => {
      tapRef.current = null;
    },
    onClickCapture: (event: MouseEvent) => {
      // A `click` from the keyboard or a script follows no `pointerdown`.
      if (event.detail === 0) tapRef.current = null;

      applyTap();
    },
  };

  return {
    guardRef,
    guardProps,
    triggerProps,
    tooltipProps: {
      isOpen,
      onOpenChange: setOpen,
      // The tap that dismisses the tooltip lands on the tooltip. A material
      // tooltip takes it, so it doesn't reach what it covers, and the portal
      // carries it to the guard, whose tap closes it.
      isMaterial: isMaterial ?? isTapped,
      // One a tap on an outer guard opened passes through here: an `InfoBadge`
      // renders a `TooltipProvider`, which runs this hook again.
      isTapOpen: isTapOpen || isTapped,
    },
  };
}
