import { PressResponder } from '@react-aria/interactions';
import { useObjectRef } from '@react-aria/utils';
import { useIsMobileDevice } from '@react-spectrum/utils';
import { tasty } from '@tenphi/tasty';
import {
  forwardRef,
  Fragment,
  MutableRefObject,
  ReactElement,
  Ref,
  RefObject,
  useEffect,
  useEffectEvent,
  useMemo,
  useRef,
} from 'react';
import {
  AriaMenuTriggerProps,
  DismissButton,
  FocusScope,
  FocusScopeProps,
  Placement,
  PositionProps,
  useMenuTrigger,
} from 'react-aria';
import { MenuTriggerState, useMenuTriggerState } from 'react-stately';

import { useEvent } from '../../hooks/use-event';
import { useOpenKey } from '../../hooks/use-open-key';
import { useOverlayPosition } from '../../hooks/use-overlay-position';
import {
  getOpenPopoverTrigger,
  isInsideOverlay,
  isPressOfOverlayOnTop,
  usePopoverSync,
} from '../../hooks/use-popover-sync';
import { SlotProvider } from '../../providers/SlotProvider';
import { isOwnActionsPress } from '../../utils/actions-run';
import { generateRandomId } from '../../utils/random';
import { Popover } from '../Modal/Popover';
import { Tray } from '../Modal/Tray';

import { CONTEXT_MENU_TARGET_ATTRIBUTE } from './context-menu-target';
import { MenuContext, MenuContextValue, useMenuContext } from './MenuContext';

export type { AriaMenuTriggerProps };

// Takes no box of its own: it only hears the focus events of the menu and of
// its sub-menus, whose portals React bubbles through it. It still sits in the
// DOM between the overlay and the menu, so it passes the overlay's max-height
// on to a menu that inherits it, as a tray menu does.
const FocusAreaElement = tasty({
  styles: { display: 'contents', height: 'max inherit' },
});

// An open tray is modal and contains focus, as React Aria's trays do; a popover
// menu closes on Tab instead. It reads the context, not props: a closing overlay
// plays its exit with the contents it closed with, and would hold focus until
// the exit ends.
function MenuFocusScope(props: FocusScopeProps) {
  const { mods, isClosing } = useMenuContext();

  return <FocusScope {...props} contain={!!mods?.tray && !isClosing} />;
}

export type CubeMenuTriggerProps = Omit<AriaMenuTriggerProps, 'children'> &
  PositionProps & {
    isDisabled?: boolean;
    defaultOpen?: boolean;
    onOpenChange?: (isOpen: boolean) => void;
    targetRef?: RefObject<HTMLElement | null>;
    children: [
      ReactElement | ((state: MenuTriggerState) => ReactElement),
      ReactElement,
    ];

    closeOnSelect?: boolean;
    isDummy?: boolean;
    /**
     * Whether focus returns to the trigger when the menu closes. Defaults to
     * `true`.
     *
     * The restore is skipped automatically whenever the action that closed the
     * menu has already moved focus somewhere else, so an item that opens a
     * panel/dialog/inline editor and focuses it needs nothing here. Pass
     * `false` for the remaining case: a surface that claims focus *later* than
     * the menu's own restore (after an async load, an entry animation, or a
     * `requestAnimationFrame`), where the trigger would otherwise take focus
     * first and produce a visible flash.
     *
     * A tray (`mobileType="tray"`) holds focus until it closes: its item
     * focuses what it opens as that mounts or in a `setTimeout`, not in the
     * action itself.
     */
    shouldRestoreFocus?: boolean;
    /**
     * External ref to the popover or tray container element. When provided, it
     * is aliased to the internal `menuPopoverRef`, letting consumers (e.g.
     * `useAnchoredMenu` / `useContextMenu`) feed the container into their own
     * `usePopoverSync` so the nested-popover guard can recognize submenus
     * opened inside this menu. Optional.
     */
    popoverRef?: MutableRefObject<HTMLDivElement | null>;
    /**
     * Overlay variant to use on mobile screens. Defaults to `'popover'`, which
     * keeps the desktop overlay even on small viewports. Pass `'tray'` to opt
     * into the bottom-sheet `Tray` overlay on mobile (the previous implicit
     * default). Mirrors the `mobileType` API on `DialogTrigger`.
     */
    mobileType?: 'popover' | 'tray';
  };

function MenuTrigger(props: CubeMenuTriggerProps, ref: Ref<HTMLElement>) {
  const internalPopoverRef = useRef<HTMLDivElement>(null);
  const menuPopoverRef = props.popoverRef ?? internalPopoverRef;
  const triggerRef = useRef<HTMLElement>(null);
  const domRef = useObjectRef(ref);
  const menuTriggerRef = props.targetRef || domRef || triggerRef;
  const menuRef = useRef<HTMLUListElement>(null);
  const wasOpenRef = useRef(false);
  const {
    children,
    shouldFlip = true,
    closeOnSelect,
    trigger = 'press',
    isDisabled,
    isDummy,
    mobileType = 'popover',
    shouldRestoreFocus = true,
  } = props;

  // Generate a unique ID for this menu instance
  const menuId = useMemo(() => generateRandomId(), []);

  if (!Array.isArray(children) || children.length > 2) {
    throw new Error('MenuTrigger must have exactly 2 children');
  }

  let [menuTrigger, menu] = children;
  const state: MenuTriggerState = useMenuTriggerState(props);

  // Tray rendering is now opt-in via `mobileType="tray"` (matches DialogTrigger).
  // Without that opt-in, MenuTrigger always renders a Popover so that environments
  // like jsdom (where `window.screen.width === 0` makes useIsMobileDevice() true)
  // don't accidentally swap in the tray overlay.
  const isMobileDevice = useIsMobileDevice();
  const isTray = mobileType === 'tray' && isMobileDevice;

  usePopoverSync({
    menuId,
    isOpen: state.isOpen,
    onClose: () => state.close(),
    enabled: !isDummy,
    triggerRef: menuTriggerRef,
    containerRef: menuPopoverRef,
    dismissOnInnerButtonPress: !isTray,
  });

  if (typeof menuTrigger === 'function') {
    menuTrigger = menuTrigger(state);
  }

  const { menuTriggerProps, menuProps } = useMenuTrigger(
    { isDisabled },
    state,
    menuTriggerRef,
  );

  let initialPlacement: Placement = props.placement ?? 'bottom start';

  const { overlayProps: positionProps, placement } = useOverlayPosition({
    targetRef: menuTriggerRef,
    overlayRef: menuPopoverRef,
    scrollRef: menuRef,
    placement: initialPlacement,
    shouldFlip: shouldFlip,
    isOpen: state.isOpen && !isTray,
    onClose: state.close,
    containerPadding: props.containerPadding,
    offset: props.offset ?? 8,
    crossOffset: props.crossOffset ?? 0,
  });

  // Whether focus has been claimed by something outside the closing menu —
  // the signal that a menu action handed focus off and the trigger must not
  // take it back.
  //
  // Focus still inside the menu overlay means nobody claimed it: the pressed
  // item keeps focus while the popover plays its ~350ms exit animation. Focus
  // on `<body>` (or on a detached element) means the focused node went away
  // with the menu. Both are cases where the trigger is where focus belongs.
  const hasFocusMovedOutsideMenu = useEvent(() => {
    const activeElement = document.activeElement;

    if (!activeElement || activeElement === document.body) return false;
    if (!activeElement.isConnected) return false;

    return !(
      menuPopoverRef.current?.contains(activeElement) ||
      menuRef.current?.contains(activeElement) ||
      menuTriggerRef.current?.contains(activeElement)
    );
  });

  // Restore focus manually when the menu closes
  useEffect(() => {
    if (!state.isOpen && wasOpenRef.current && !isDummy) {
      wasOpenRef.current = false;

      if (!shouldRestoreFocus) return;

      // Use setTimeout to ensure focus restoration happens after any animations
      setTimeout(() => {
        // Opened again before this ran: focus belongs to that opening.
        if (wasOpenRef.current) return;

        // An action that opened a panel, a dialog or an inline editor has
        // already focused it by now — taking focus back to the trigger would
        // undo the hand-off, which consumers previously had to out-race by
        // re-focusing on every animation frame (CUB-3962).
        if (hasFocusMovedOutsideMenu()) return;

        menuTriggerRef.current?.focus();
      }, 0);
    } else if (state.isOpen) {
      wasOpenRef.current = true;
    }
  }, [
    state.isOpen,
    menuTriggerRef,
    isDummy,
    shouldRestoreFocus,
    hasFocusMovedOutsideMenu,
  ]);

  // Tab and Shift+Tab out of an open popover menu close it. The `FocusScope`
  // below sends Tab from the menu, or from one of its sub-menus, past the
  // trigger; without `restoreFocus` the browser moves focus on. Once the key
  // has moved focus, focus that is no longer inside closes the menu. Inside
  // is the menu's own tree: a sub-menu is portalled, but React bubbles its
  // focus events through the menu, so it counts, and so does a control in
  // the menu's header or footer. Only Tab closes it: an action, a script or a
  // screen reader that moves focus out leaves the menu open (a dialog the
  // action opens, say), and a press outside stays
  // `shouldCloseOnInteractOutside`'s to judge.
  const isFocusInsideRef = useRef(false);

  const onFocusAreaFocus = () => {
    isFocusInsideRef.current = true;
  };

  const onFocusAreaBlur = () => {
    isFocusInsideRef.current = false;
  };

  const onTabbed = useEffectEvent(() => {
    if (!isFocusInsideRef.current) state.close();
  });

  useEffect(() => {
    if (!state.isOpen || isTray) return;

    let timeout: ReturnType<typeof setTimeout> | undefined;

    // On the window's capture phase, ahead of the `FocusScope`: it handles
    // the key on the document, moves focus there and stops the event.
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key !== 'Tab' || e.altKey || e.ctrlKey || e.metaKey) return;
      if (e.isComposing || !isFocusInsideRef.current) return;

      clearTimeout(timeout);
      timeout = setTimeout(() => onTabbed(), 0);
    };

    window.addEventListener('keydown', onKeyDown, true);

    // Runs when the menu closes. The effect reads no ref: a `ref` passed anew
    // on each render would rerun it and forget the focus inside.
    return () => {
      window.removeEventListener('keydown', onKeyDown, true);
      clearTimeout(timeout);
      // A focused item removed with the menu fires no `blur`.
      isFocusInsideRef.current = false;
    };
  }, [state.isOpen, isTray]);

  const menuContext = {
    ...menuProps,
    // React Aria names the menu after its trigger, and a dummy one is never on
    // the page. A broken reference would also hide React Aria's warning about a
    // menu without a name.
    'aria-labelledby': isDummy ? undefined : menuProps['aria-labelledby'],
    ref: menuRef,
    onClose: state.close,
    closeOnSelect,
    closesOnTab: !isTray,
    autoFocus: (state.focusStrategy as any) ?? 'first',
    mods: {
      popover: !isTray,
      tray: isTray,
    },
    isClosing: !state.isOpen,
  } as MenuContextValue;

  // Wrap in a FocusScope so the menu popover registers as a child of any
  // outer contained FocusScope (e.g. a parent Dialog/Popover). Without this,
  // when the menu opens inside an outer contained FocusScope, the outer
  // scope rejects focus moving into the menu items (which live in a portal
  // and would otherwise belong to no scope) and yanks focus back to the
  // menu trigger.
  //
  // `restoreFocus` follows `shouldRestoreFocus`, so opting out silences the
  // scope's own unmount restore too. Scope registration (and therefore the
  // guarantee above) is unaffected — `FocusScope` joins the tree and tracks
  // the active scope regardless of `restoreFocus`.
  //
  // Keyed per opening, so a menu reopened while it still plays its exit mounts
  // afresh and its `autoFocus` puts focus inside it again — see `useOpenKey`.
  const openKey = useOpenKey(state.isOpen);
  const contents = (
    <MenuFocusScope key={openKey} restoreFocus={shouldRestoreFocus}>
      <FocusAreaElement onFocus={onFocusAreaFocus} onBlur={onFocusAreaBlur}>
        <DismissButton onDismiss={state.close} />
        {menu}
        <DismissButton onDismiss={state.close} />
      </FocusAreaElement>
    </MenuFocusScope>
  );

  // Shared between the Popover and Tray branches so both react-aria
  // `useOverlay` calls see the same predicate. Without this, the Tray branch
  // falls back to unconditional dismiss-on-outside-interaction, which
  // `useOverlay` translates into stopPropagation/preventDefault in the
  // capture phase — that swallows clicks on sibling triggers (see Menu
  // rapid-open test).
  //
  // `useEvent` gives us a single stable callback reference for the lifetime
  // of the component while always reading the latest closure values. This
  // matters because `useMenuTriggerState` returns a fresh `state` object on
  // every render, so a vanilla `useCallback([..., state])` would produce a
  // new function every render and defeat any stability guarantees consumers
  // rely on.
  const shouldCloseOnInteractOutside = useEvent((el: Element) => {
    // While `Popover` is animating out, `useInteractOutside`'s capture-phase
    // listener is still attached (jsdom 29+ uses pointerdown/click capture).
    // The animation lasts ~350ms; without this guard, clicks on a sibling
    // trigger during the exit window get stopPropagation()'d and the
    // sibling's `onClick` never runs — breaking rapid-open and "open menu
    // again with new props" flows. Reading `state.isOpen` directly is safe
    // because `useEvent` always sees the latest closure.
    if (!state.isOpen) return false;

    // React Aria asks every open overlay about a press, not only the topmost.
    // One in a sub-menu or a dialog opened from this menu isn't outside it.
    if (isInsideOverlay(el, menuPopoverRef.current)) return false;

    // With such a dialog on top, a press outside is that dialog's alone. A
    // sub-menu closes together with the menu, so it doesn't count.
    if (isPressOfOverlayOnTop(el, menuPopoverRef.current)) return false;

    // A press on our OWN trigger's actions run — an `ItemButton` row's
    // `actions` — is not a press outside. The run is rendered as a sibling of
    // the trigger (see `ItemActionsWrapper`), so the checks below cannot
    // recognise it and we closed instead, which cost the action its press: the
    // first press on it while the menu was open only closed the menu.
    if (isOwnActionsPress(el, menuTriggerRef.current)) return false;

    const menuTriggerEl = el.closest('[data-popover-trigger]');
    if (!menuTriggerEl) {
      if (el.closest('[data-popover-keep]')) return false;
      // Plain interactive controls (Button, ItemButton) opt in via
      // `data-popover-dismiss`. We schedule the close via setTimeout(0) so
      // it lands AFTER the click event finishes — the button's onPress
      // fires first, then the popover closes. Without this, useOverlay
      // would stopPropagation() the click and the user would need a second
      // click to actually press the button.
      if (el.closest('[data-popover-dismiss]')) {
        setTimeout(() => state.close(), 0);
        return false;
      }
      return true;
    }
    // An ordinary press on another context-menu target, such as the next row
    // of a list, dismisses like `data-popover-dismiss` does: after the press,
    // so the target still gets it. A right-click never reaches this predicate,
    // and a long press there opens that target's menu, which closes this one.
    // The menu's own target (its registered trigger) keeps it open, so a
    // consumer can move the menu to a new point inside it.
    if (
      menuTriggerEl.hasAttribute(CONTEXT_MENU_TARGET_ATTRIBUTE) &&
      menuTriggerEl !== getOpenPopoverTrigger(menuPopoverRef.current)
    ) {
      setTimeout(() => state.close(), 0);
      return false;
    }
    if (
      isDummy &&
      (menuTriggerEl === menuTriggerRef.current ||
        menuTriggerRef.current?.contains(el))
    ) {
      return true;
    }
    if (menuTriggerEl === menuTriggerRef.current) return true;
    return false;
  });

  let overlay;
  if (isTray) {
    overlay = (
      <Tray
        ref={menuPopoverRef}
        isOpen={state.isOpen}
        shouldCloseOnInteractOutside={shouldCloseOnInteractOutside}
        onClose={state.close}
      >
        {contents}
      </Tray>
    );
  } else {
    overlay = (
      <Popover
        ref={menuPopoverRef}
        hideArrow
        isNonModal
        isOpen={state.isOpen}
        // oxlint-disable-next-line tasty/no-style-prop -- React Aria's overlay positioning computes these coordinates
        style={positionProps.style}
        placement={placement ?? undefined}
        shouldCloseOnInteractOutside={shouldCloseOnInteractOutside}
        onClose={state.close}
      >
        {contents}
      </Popover>
    );
  }

  return (
    <Fragment>
      <SlotProvider
        slots={{ actionButton: { holdAffordance: trigger === 'longPress' } }}
      >
        {!isDummy ? (
          <PressResponder
            {...menuTriggerProps}
            ref={menuTriggerRef}
            data-popover-trigger
            isPressed={state.isOpen}
          >
            {menuTrigger}
          </PressResponder>
        ) : null}
      </SlotProvider>
      <MenuContext.Provider value={menuContext}>{overlay}</MenuContext.Provider>
    </Fragment>
  );
}

/**
 * The MenuTrigger serves as a wrapper around a Menu and its associated trigger,
 * linking the Menu's open state with the trigger's press state.
 */
let _MenuTrigger = forwardRef(MenuTrigger);

_MenuTrigger.displayName = 'MenuTrigger';

export { _MenuTrigger as MenuTrigger };
