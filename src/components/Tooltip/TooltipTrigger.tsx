import { FocusableProvider } from '@react-aria/focus';
import {
  getInteractionModality,
  getPointerType,
} from '@react-aria/interactions';
import {
  Children,
  ContextType,
  createContext,
  FocusEvent,
  HTMLAttributes,
  isValidElement,
  ReactElement,
  ReactNode,
  PointerEvent as ReactPointerEvent,
  RefObject,
  useContext,
  useEffectEvent,
  useRef,
  useState,
} from 'react';
import { Placement, TooltipTriggerProps, useTooltipTrigger } from 'react-aria';
import { useTooltipTriggerState } from 'react-stately';

import { useEvent } from '../../hooks/use-event';
import { useLayoutEffect } from '../../hooks/use-layout-effect';
import { useOverlayPosition } from '../../hooks/use-overlay-position';
import { resolveMobile } from '../../hooks/use-scheme';
import { isDevEnv } from '../../utils/is-dev-env';
import { isFocusRestoration } from '../../utils/programmatic-focus';
import { ActiveZone } from '../ActiveZone/ActiveZone';
import { Block } from '../Block/Block';
import {
  DisplayTransition,
  DisplayTransitionProps,
} from '../DisplayTransition/DisplayTransition';
import { Portal } from '../Portal/Portal';

import { CubeTooltipProps, Tooltip } from './Tooltip';
import { TooltipContext } from './TooltipContext';
import { TapTooltipGuardElement } from './use-tap-tooltip';

type TooltipPositionOptions = Pick<
  Parameters<typeof useOverlayPosition>[0],
  | 'placement'
  | 'targetRef'
  | 'overlayRef'
  | 'offset'
  | 'crossOffset'
  | 'isOpen'
  | 'shouldFlip'
> & {
  onClose: () => void;
  fallsBelow: boolean | undefined;
  anchor: CubeTooltipTriggerProps['anchor'];
  /** The consumer's own placement, not a component's default one. */
  ownPlacement: Placement | undefined;
};

// DisplayTransition preserves its last shown render prop during exit. Position
// subscriptions must still see the current target, configuration and open state.
const TooltipPositionContext = createContext<TooltipPositionOptions>(null!);

function TooltipTransition(
  props: Pick<DisplayTransitionProps, 'children' | 'isShown'>,
) {
  const [hasShown, setHasShown] = useState(props.isShown);

  // Once opened, retain the transition owner through closing and reopening.
  // A never-opened tooltip has no animation resources to maintain.
  if (props.isShown && !hasShown) setHasShown(true);
  if (!hasShown && !props.isShown) return null;

  return <DisplayTransition {...props} />;
}

/** Where a list item's tooltip goes with no room on either side of the item. */
const BELOW = { placement: 'bottom' } as const;

type Box = Pick<DOMRect, 'top' | 'right' | 'bottom' | 'left'>;

function overlaps(a: Box, b: Box) {
  return (
    a.bottom > b.top && a.top < b.bottom && a.right > b.left && a.left < b.right
  );
}

/**
 * Whether the trigger is still visible after `scrolled` scrolled: it overlaps
 * the viewport and, when an element scrolled, that element's box.
 */
function isInView(trigger: Element, scrolled: EventTarget | null) {
  const rect = trigger.getBoundingClientRect();
  const viewport = {
    top: 0,
    left: 0,
    bottom: window.innerHeight,
    right: window.innerWidth,
  };

  return (
    overlaps(rect, viewport) &&
    (!(scrolled instanceof Element) ||
      overlaps(rect, scrolled.getBoundingClientRect()))
  );
}

/**
 * An item, by what its element already renders: a list option, a menu item, or
 * an `Item` of the default `type`, such as a tree row, an `ItemButton` or the
 * wrapper around that button and its actions. A picker's trigger, a tag and a
 * badge render an `Item` of another `type`. A table header and a chip tab
 * render one of this `type`, and are no items.
 */
const ITEM_SELECTOR =
  '[data-listboxitem], [data-menuitem], [data-type="item"]:not([role="columnheader"] *, [data-type="chip"] > *)';

/**
 * A ref to the nearest item around a tooltip's trigger, or `null` with none.
 * Neither the trigger nor the wrapper of its own actions counts.
 */
function findItemRef(trigger: Element | null): RefObject<HTMLElement> | null {
  const own = trigger?.matches('[data-inside-wrapper]')
    ? trigger.parentElement
    : trigger;
  const item = own?.parentElement?.closest<HTMLElement>(ITEM_SELECTOR);

  return item ? { current: item } : null;
}

function PositionedTooltip({
  tooltip,
  contextValue,
}: {
  tooltip: ReactElement;
  contextValue: ContextType<typeof TooltipContext>;
}) {
  const { onClose, anchor, ownPlacement, ...triggerOptions } = useContext(
    TooltipPositionContext,
  );
  // Read as the tooltip opens: this mounts with it.
  const [{ isMobile, itemRef }] = useState(() => ({
    isMobile: resolveMobile(),
    itemRef:
      anchor === 'item' ? findItemRef(triggerOptions.targetRef.current) : null,
  }));
  const { fallsBelow, ...ownOptions } = itemRef
    ? {
        ...triggerOptions,
        targetRef: itemRef,
        placement: ownPlacement ?? ('right' as const),
        fallsBelow: !ownPlacement,
      }
    : triggerOptions;
  const options =
    fallsBelow && isMobile ? { ...ownOptions, ...BELOW } : ownOptions;
  const { overlayProps, arrowProps, placement, updatePosition } =
    useOverlayPosition({
      ...options,
      isTooltip: true,
      fallback: fallsBelow && !isMobile ? BELOW : undefined,
    });

  // A scroll of the page or of an element that contains the trigger moves the
  // trigger. The tooltip follows it while it stays in view, and closes once it
  // is scrolled out. Closing on any scroll, as a popover does, would close the
  // tooltip a keyboard user just opened: focus scrolls a trigger into view —
  // the browser at once, a list a frame later — and the scroll is reported
  // after the tooltip opened.
  const onScroll = useEffectEvent((event: Event) => {
    const trigger = options.targetRef.current;
    const { target } = event;

    if (
      !trigger ||
      (target instanceof Node && !target.contains(trigger)) ||
      // A text field scrolls its own text to keep the caret in view.
      target instanceof HTMLInputElement ||
      target instanceof HTMLTextAreaElement
    ) {
      return;
    }

    if (isInView(trigger, target)) {
      updatePosition();
    } else {
      onClose();
    }
  });

  // Subscribed at commit, with the positioning, so a scroll reported on the
  // next frame is never missed.
  useLayoutEffect(() => {
    if (!options.isOpen) return;

    const listener = (event: Event) => onScroll(event);

    window.addEventListener('scroll', listener, true);

    return () => window.removeEventListener('scroll', listener, true);
  }, [options.isOpen]);

  return (
    <TooltipContext.Provider
      value={{
        ...contextValue,
        placement: placement || options.placement || 'top',
        overlayProps,
        arrowProps,
        updatePosition,
      }}
    >
      {tooltip}
    </TooltipContext.Provider>
  );
}

const DEFAULT_OFFSET = 8; // Offset needed to reach 4px/5px (med/large) distance between tooltip and trigger button
const DEFAULT_CROSS_OFFSET = 0;

// Type guards
function isTriggerFunction(value: unknown): value is TooltipTriggerFunction {
  return typeof value === 'function';
}

function isReactElement<P = unknown>(value: unknown): value is ReactElement<P> {
  return isValidElement(value);
}

/**
 * Whether a `Tooltip` has nothing to show. The docs turn a tooltip off with
 * `title={null}`, and opening it anyway drew an empty bubble and described the
 * trigger by it. Only a `Tooltip` is inspected: another component may render
 * content of its own.
 */
export function isEmptyTooltip(
  tooltip: ReactElement<CubeTooltipProps>,
): boolean {
  return (
    tooltip.type === Tooltip &&
    Children.toArray(tooltip.props.children).every((child) => child === '')
  );
}

export type TooltipTriggerFunction = (
  triggerProps: HTMLAttributes<HTMLElement>,
  ref: RefObject<HTMLElement>,
) => ReactNode;

export interface CubeTooltipTriggerProps extends TooltipTriggerProps {
  children: [ReactElement | string | TooltipTriggerFunction, ReactElement];
  crossOffset?: number;
  offset?: number;
  placement?: Placement;
  /**
   * `"item"` places the tooltip against the item its trigger sits in: a list
   * option, a menu item, a tree row or a row such as `ItemButton`. Only the
   * trigger opens it, as without `anchor`. It opens on the side of the item,
   * and below on mobile or with no room on either side. A `placement` passed
   * with it wins. Outside an item, nothing changes.
   */
  anchor?: 'item';
  isMaterial?: boolean;
  isLight?: boolean;
  /**
   * @deprecated Use function-as-first-child pattern instead.
   * Whether the trigger should have an ActiveZone wrap to make sure it's focusable and hoverable.
   * Otherwise, tooltip won't work.
   */
  activeWrap?: boolean;
  /**
   * External ref to use instead of internal ref (optional).
   */
  targetRef?: RefObject<HTMLElement>;
  isOpen?: boolean;
  onOpenChange?: (isOpen: boolean) => void;
  defaultOpen?: boolean;
  /**
   * Whether the tooltip should be disabled, independent of the trigger.
   */
  isDisabled?: boolean;
  /**
   * The delay time for the tooltip to show up.
   * @default 250
   */
  delay?: number;
  /**
   * The delay time for the tooltip to close.
   * @default 500
   */
  closeDelay?: number;
  /**
   * By default, opens for both focus and hover. Can be made to open only for focus.
   */
  trigger?: 'focus';
  /**
   * When true, FocusableProvider won't be applied to the trigger.
   * Useful when trigger already handles focus or uses render props pattern.
   */
  disableFocusableProvider?: boolean;
  /**
   * @private
   * Whether a tap opened the tooltip. `useTapTooltip` sets it with `isOpen`, so
   * that React Stately closes any other open tooltip, and this one later.
   */
  isTapOpen?: boolean;
}

/** The `TooltipTrigger` options `useTooltipTriggerBinding` reads. */
export type TooltipTriggerBindingProps = Omit<
  CubeTooltipTriggerProps,
  'children' | 'activeWrap' | 'disableFocusableProvider'
> & {
  /**
   * The tooltip is a list item's, on its default side: on mobile, or when
   * neither side of the item has room, it opens below the item instead, and
   * above it when there is no room below.
   */
  fallsBelow?: boolean;
};

export interface TooltipTriggerBinding {
  /** Spread on the trigger element. */
  triggerProps: HTMLAttributes<HTMLElement>;
  /** Attached to the trigger element; the tooltip is positioned against it. */
  triggerRef: RefObject<HTMLElement>;
  /**
   * The positioned tooltip, rendered beside the trigger: it portals out, and
   * mounts nothing until the tooltip first opens. `guardProps` go on a
   * `display: contents` element around the tooltip, inside the portal, so its
   * events can be stopped before React carries them to the trigger's parent.
   */
  renderTooltip: (
    placement?: Placement,
    guardProps?: HTMLAttributes<HTMLElement>,
  ) => ReactNode;
  /**
   * Opens the tooltip, after the usual delay, when the user is hovering the
   * trigger already, and closes it when that pointer leaves. React Aria's hover
   * starts on `pointerenter`, so a tooltip that turns on under a resting
   * pointer would otherwise wait for it to leave and come back. Returns the
   * cleanup, or nothing when there is nothing to open.
   */
  openUnderPointer: () => (() => void) | undefined;
}

/**
 * Whether the user is hovering the element. As React Aria's own hover, only
 * while the last interaction was a pointer one: a pointer left resting while
 * the user types or tabs is not a hover, and a tooltip it opened would take
 * their next `Escape`. A tap leaves `:hover` on the element, and React Aria
 * shows no hover tooltip for touch, so a touch pointer never counts, on a
 * touchscreen laptop either.
 */
function isUnderHoveringPointer(element: HTMLElement): boolean {
  return (
    getInteractionModality() === 'pointer' &&
    getPointerType() !== 'touch' &&
    element.matches(':hover')
  );
}

/**
 * The returns from a nested trigger that a trigger has answered. The event
 * bubbles on, and one further out must not take the tooltip over.
 */
const answeredReturns = new WeakSet<Event>();

/**
 * Whether the pointer goes from a trigger nested in this one, whose tooltip is
 * open, to the rest of this one. An open tooltip describes its trigger. One the
 * user dismissed doesn't, and then nothing comes back. Nor does the automatic
 * one of a cut-off label, so nothing comes back from that either.
 */
function isLeavingNestedTooltip({
  currentTarget: trigger,
  target,
  relatedTarget,
}: ReactPointerEvent<HTMLElement>): boolean {
  const to = relatedTarget as Node | null;

  if (!to || !trigger.contains(to)) return false;

  let element = target as Element | null;

  // Up to this trigger, or out of the page from a portal inside it.
  while (element && element !== trigger) {
    if (isDescribedByTooltip(element)) {
      return trigger.contains(element) && !element.contains(to);
    }

    element = element.parentElement;
  }

  return false;
}

function isDescribedByTooltip(element: Element): boolean {
  const ids = element.getAttribute('aria-describedby')?.split(' ') ?? [];

  return ids.some(
    (id) =>
      element.ownerDocument.getElementById(id)?.getAttribute('role') ===
      'tooltip',
  );
}

/**
 * Everything `TooltipTrigger` does except render the trigger: the open state,
 * the trigger's props and ref, and the positioned tooltip.
 *
 * A component that renders its own trigger and turns its tooltip on and off
 * calls this directly and renders the tooltip beside the trigger. Wrapping the
 * trigger in `TooltipTrigger` only while a tooltip exists changes the element
 * type above the trigger, so React remounts it: the node is replaced and its
 * focus drops to the page.
 *
 * `tooltip` is the second child `TooltipTrigger` would get: the `Tooltip` to
 * show, or a placeholder while `isDisabled`.
 */
export function useTooltipTriggerBinding(
  props: TooltipTriggerBindingProps,
  tooltip: ReactElement<CubeTooltipProps>,
): TooltipTriggerBinding {
  const {
    targetRef: externalRef,
    crossOffset = DEFAULT_CROSS_OFFSET,
    isDisabled,
    isMaterial,
    isLight,
    offset = DEFAULT_OFFSET,
    trigger: triggerAction,
    delay = 250,
    shouldCloseOnPress,
    isOpen,
    onOpenChange,
    defaultOpen,
    fallsBelow,
    isTapOpen,
    anchor,
    placement: ownPlacement,
  } = props;

  let internalRef = useRef<HTMLElement>(null!);
  let tooltipTriggerRef = externalRef ?? internalRef;
  let overlayRef = useRef<HTMLDivElement>(null);

  // Whether React Stately closed the tooltip, rather than what set `isOpen`.
  const isClosedByStateRef = useRef(false);

  let state = useTooltipTriggerState({
    delay,
    ...props,
    onOpenChange: (isNowOpen) => {
      if (!isNowOpen) isClosedByStateRef.current = true;

      onOpenChange?.(isNowOpen);
    },
  });

  // React Stately keeps one tooltip open at a time, but knows only of those its
  // own `open()` opened, and a tap sets `isOpen` instead.
  const claimTap = useEffectEvent(() => {
    isClosedByStateRef.current = false;
    state.open(true);
  });
  // It must hear of the close too, or the next hover would show its tooltip
  // with no delay. Not of its own, though: `close()` cancels the open another
  // trigger has scheduled, which is what closed this one.
  //
  // Still open here means the trigger unmounts: the delayed close is then
  // cancelled with it, so `onOpenChange` isn't called, as for a tooltip opened
  // by hover.
  const releaseTap = useEffectEvent(() => {
    if (!isClosedByStateRef.current) state.close(!state.isOpen);
  });

  useLayoutEffect(() => {
    if (!isTapOpen) return;

    claimTap();

    return () => releaseTap();
  }, [isTapOpen]);

  // A tooltip with nothing to show is a disabled one.
  const isTooltipDisabled = isDisabled || isEmptyTooltip(tooltip);

  let { triggerProps: rawTriggerProps, tooltipProps } = useTooltipTrigger(
    {
      // Without it a disabled tooltip still opened — invisibly, since nothing
      // renders it — and while open React Aria's document-level listener eats
      // every `Escape`, so a Dialog under the pointer would not close.
      isDisabled: isTooltipDisabled,
      trigger: triggerAction,
      delay,
      isOpen,
      onOpenChange,
      defaultOpen,
      shouldCloseOnPress,
    },
    state,
    tooltipTriggerRef,
  );

  // A tooltip answers a user arriving at the trigger. Focus handed back by a
  // component — a popup returning it to the trigger it came from — is not that
  // arrival, but the DOM event is identical and the modality is still
  // "keyboard", so React Aria would show the tooltip anyway. It then absorbs
  // the user's next `Escape` from its own document-level listener, which is
  // how a Dialog ended up needing two presses to close (CUB-4839).
  //
  // Dropping the focus handler rather than closing after the fact: React Aria
  // decides to show inside it, so this never starts and nothing flashes.
  //
  // Covers both restore paths — ours and a `FocusScope`'s — see
  // `programmatic-focus`.
  const onFocus = useEvent((event: FocusEvent<HTMLElement>) => {
    if (isFocusRestoration()) return;

    rawTriggerProps.onFocus?.(event);
  });

  // Set while a pointer rests on the trigger that React Aria didn't see arrive.
  const stopWatchingLeaveRef = useRef<(() => void) | null>(null);

  // Opens the tooltip where React Aria started no hover, or may have started
  // none: its leave would not close it, so the leave is caught here. On
  // `pointerout` at the trigger, not `pointerleave`: React handles the next
  // element's `pointerenter`, from that same `pointerout`, at its root, after
  // this listener. React Stately keeps one pending open for all tooltips, so a
  // later close would cancel the one the next element's hover had just
  // scheduled.
  const openUntilLeave = (trigger: HTMLElement, isImmediate: boolean) => {
    const stopWatchingLeave = () => {
      trigger.removeEventListener('pointerout', onLeave);
      stopWatchingLeaveRef.current = null;
    };
    const onLeave = (event: PointerEvent) => {
      if (trigger.contains(event.relatedTarget as Node | null)) return;

      stopWatchingLeave();
      state.close();
    };

    stopWatchingLeaveRef.current?.();
    state.open(isImmediate);
    trigger.addEventListener('pointerout', onLeave);
    stopWatchingLeaveRef.current = stopWatchingLeave;
  };

  // Back from a trigger nested in this one, such as a badge in an item, whose
  // tooltip closed this one. The pointer never left this trigger, so React Aria
  // starts no hover here.
  const onPointerOut = (event: ReactPointerEvent<HTMLElement>) => {
    if (
      !isTooltipDisabled &&
      triggerAction !== 'focus' &&
      event.pointerType !== 'touch' &&
      isLeavingNestedTooltip(event) &&
      !answeredReturns.has(event.nativeEvent)
    ) {
      const trigger = event.currentTarget;

      answeredReturns.add(event.nativeEvent);
      // At once, as between any two tooltips, but after the nested trigger has
      // closed its own, which it does right after this. Its close would cancel
      // a scheduled open, and end the time tooltips stay instant while this one
      // is open.
      queueMicrotask(() => openUntilLeave(trigger, true));
    }
  };

  const triggerProps = {
    ...rawTriggerProps,
    onFocus,
    onPointerOut,
    // A controlled `isOpen` still opens a disabled tooltip's state, and nothing
    // is rendered to describe the trigger by.
    'aria-describedby': isTooltipDisabled
      ? undefined
      : rawTriggerProps['aria-describedby'],
  };

  const tooltipContextValue = {
    state,
    ref: overlayRef,
    isMaterial,
    isLight,
    ...tooltipProps,
  };

  // Closed triggers retain their interaction state, but positioning resources
  // belong to the overlay's visible/closing lifetime rather than every label.
  const renderTooltip = (
    placement?: Placement,
    guardProps?: HTMLAttributes<HTMLElement>,
  ) => {
    const positionOptions: TooltipPositionOptions = {
      placement: placement || 'top',
      targetRef: tooltipTriggerRef,
      overlayRef,
      offset,
      crossOffset,
      isOpen: state.isOpen,
      // Documented on `Tooltip`, which renders inside the positioned layer, so
      // it is read from the element here.
      shouldFlip: tooltip.props.shouldFlip,
      // Called once a scroll carries the trigger out of view.
      onClose: () => state.close(true),
      fallsBelow,
      anchor,
      ownPlacement,
    };

    return (
      <TooltipPositionContext.Provider value={positionOptions}>
        <TooltipTransition isShown={state.isOpen && !isTooltipDisabled}>
          {({ phase, isShown, ref: transitionRef }) => {
            const positionedTooltip = (
              <PositionedTooltip
                tooltip={tooltip}
                contextValue={{
                  ...tooltipContextValue,
                  phase,
                  isShown,
                  ref: overlayRef,
                  transitionRef,
                }}
              />
            );

            return (
              <Portal>
                {guardProps ? (
                  <TapTooltipGuardElement {...guardProps}>
                    {positionedTooltip}
                  </TapTooltipGuardElement>
                ) : (
                  positionedTooltip
                )}
              </Portal>
            );
          }}
        </TooltipTransition>
      </TooltipPositionContext.Provider>
    );
  };

  const openUnderPointer = () => {
    const trigger = tooltipTriggerRef.current;

    if (
      !trigger ||
      isTooltipDisabled ||
      triggerAction === 'focus' ||
      !isUnderHoveringPointer(trigger)
    ) {
      return undefined;
    }

    openUntilLeave(trigger, false);

    return () => {
      if (!stopWatchingLeaveRef.current) return;

      stopWatchingLeaveRef.current();
      // Gone under the pointer before the delay ran out: the pending open
      // would still warm every tooltip on the page up.
      state.close(true);
    };
  };

  return {
    triggerProps,
    triggerRef: tooltipTriggerRef,
    renderTooltip,
    openUnderPointer,
  };
}

/**
 * TooltipTrigger wraps around a trigger element and a Tooltip. It handles opening and closing
 * the Tooltip when the user hovers over or focuses the trigger, and positioning the Tooltip
 * relative to the trigger.
 */
export function TooltipTrigger(props: CubeTooltipTriggerProps) {
  const { children, activeWrap, disableFocusableProvider } = props;

  // Extract both children without using React.Children.toArray so we don't lose
  // function-as-child (render-prop) which React.Children filters out.
  const rawChildrenArray = Array.isArray(children)
    ? (children as unknown[])
    : ([children] as unknown[]);

  const [trigger, tooltip] = rawChildrenArray;

  // Type guard the tooltip
  if (!isReactElement<CubeTooltipProps>(tooltip)) {
    throw new Error(
      'CubeUIKit: TooltipTrigger expects the second child to be a valid React element (Tooltip component).',
    );
  }

  // Type guard the trigger
  if (
    !isTriggerFunction(trigger) &&
    !isReactElement(trigger) &&
    typeof trigger !== 'string'
  ) {
    throw new Error(
      'CubeUIKit: TooltipTrigger expects the first child to be a function, React element, or string.',
    );
  }

  // Show deprecation warning for activeWrap
  if (activeWrap && isDevEnv()) {
    console.warn(
      'CubeUIKit: The `activeWrap` prop is deprecated. Use function-as-first-child pattern instead.',
    );
  }

  const {
    triggerProps,
    triggerRef: tooltipTriggerRef,
    renderTooltip,
  } = useTooltipTriggerBinding(props, tooltip);

  const tooltipContent = renderTooltip(props.placement);

  // Function trigger pattern (new)
  if (isTriggerFunction(trigger)) {
    return (
      <>
        {trigger(triggerProps, tooltipTriggerRef)}
        {tooltipContent}
      </>
    );
  }

  // Legacy element/string trigger pattern
  if (!activeWrap && typeof trigger === 'string') {
    console.warn(
      'CubeUIKit: Tooltips are only supported on elements that are both focusable and hoverable. To solve this issue you can: 1) Use active element as a trigger (`Button`, `Link`, etc); 2) Use function-as-first-child pattern to manually apply trigger props; 3) Use `ActiveZone` component to manually wrap the content.',
    );

    return <Block>{trigger}</Block>;
  }

  function onClick(e) {
    e?.currentTarget?.parentNode.click();
  }

  const triggerContent = (
    <>
      {activeWrap ? (
        <ActiveZone onClick={onClick}>{trigger}</ActiveZone>
      ) : (
        trigger
      )}
      {tooltipContent}
    </>
  );

  if (disableFocusableProvider) {
    return triggerContent;
  }

  return (
    <FocusableProvider {...triggerProps} ref={tooltipTriggerRef}>
      {triggerContent}
    </FocusableProvider>
  );
}
