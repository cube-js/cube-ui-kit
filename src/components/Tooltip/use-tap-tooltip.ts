import { useControlledState } from '@react-stately/utils';
import { tasty } from '@tenphi/tasty';
import { MouseEvent, PointerEvent, useRef, useState } from 'react';
import { useInteractOutside } from 'react-aria';

import { useFrameFocusDismiss } from '../../hooks/use-frame-focus-dismiss';

import type { CubeTooltipProviderProps } from './TooltipProvider';

/** The tooltip options a tap reads, from the trigger's tooltip config. */
export type TapTooltipOptions = Pick<
  CubeTooltipProviderProps,
  'isOpen' | 'defaultOpen' | 'onOpenChange' | 'isDisabled' | 'isMaterial'
>;

/**
 * The guard around a trigger and its tooltip, which `useTapTooltip`'s handlers
 * go on. React carries a tooltip's events up through its portal to the
 * trigger's parent, so the guard catches a tap on the tooltip too. `display:
 * contents` keeps it out of the layout: the trigger stays a direct flex, grid
 * or inline child of whatever contains it.
 */
export const TapTooltipGuard = tasty({
  as: 'span',
  styles: { display: 'contents' },
});

/**
 * A tap that toggles the tooltip of a trigger that is not interactive.
 *
 * React Aria opens a tooltip on mouse hover or on visible focus. A touch has no
 * hover, a trigger that is not interactive takes no focus, and a press closes
 * the tooltip, so a tap on a phone opened nothing. On an interactive trigger a
 * tap runs the action instead, so this is only for one that has none: a plain
 * `InfoBadge`, a `Tag`.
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
 */
export function useTapTooltip({
  isOpen: isOpenProp,
  defaultOpen,
  onOpenChange,
  isDisabled,
  isMaterial,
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
  // Applied on `click`, which a scroll that starts on the trigger never fires.
  // `null` for a mouse, whose hover opens the tooltip, and for a disabled
  // tooltip, which would open unseen and take the next `Escape`.
  const tapRef = useRef<boolean | null>(null);
  const guardRef = useRef<HTMLSpanElement>(null);

  // A tooltip a tap opened has no hover or focus to end, so a tap anywhere
  // else closes it.
  useInteractOutside({
    ref: guardRef,
    isDisabled: !isTapped,
    onInteractOutside: () => setOpen(false),
  });

  // ...and so does a tap inside an `<iframe>`, which React Aria never sees.
  useFrameFocusDismiss(
    { isOpen: isTapped, isDismissable: true, onClose: () => setOpen(false) },
    guardRef,
  );

  const guardProps = {
    onPointerDown: (event: PointerEvent) => {
      tapRef.current =
        event.pointerType === 'mouse' || isDisabled ? null : !isOpen;

      if (tapRef.current !== null) event.stopPropagation();
    },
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
        setOpen(tapRef.current);
        setTapped(tapRef.current);
      }

      tapRef.current = null;
    },
  };

  return {
    guardRef,
    guardProps,
    tooltipProps: {
      isOpen,
      onOpenChange: setOpen,
      // The tap that dismisses the tooltip lands on the tooltip. A material
      // tooltip takes it, so it doesn't reach what it covers, and the portal
      // carries it to the guard, whose tap closes it.
      isMaterial: isMaterial ?? isTapped,
    },
  };
}
