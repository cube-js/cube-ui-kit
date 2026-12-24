import { getFocusableTreeWalker } from '@react-aria/focus';
import { PressResponder } from '@react-aria/interactions';
import { useObjectRef } from '@react-aria/utils';
import { tasty } from '@tenphi/tasty';
import {
  ComponentProps,
  forwardRef,
  Fragment,
  MutableRefObject,
  ReactElement,
  KeyboardEvent as ReactKeyboardEvent,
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
  useFocusManager,
  useMenuTrigger,
} from 'react-aria';
import { MenuTriggerState, useMenuTriggerState } from 'react-stately';

import { useEvent } from '../../hooks/use-event';
import { useLayoutEffect } from '../../hooks/use-layout-effect';
import { useOpenKey } from '../../hooks/use-open-key';
import { useOverlayPosition } from '../../hooks/use-overlay-position';
import {
  getOpenPopoverTrigger,
  usePopoverSync,
} from '../../hooks/use-popover-sync';
import { SlotProvider } from '../../providers/SlotProvider';
import { isOwnActionsPress } from '../../utils/actions-run';
import { generateRandomId } from '../../utils/random';
import { Popover } from '../Modal/Popover';
import { Tray } from '../Modal/Tray';

import { CONTEXT_MENU_TARGET_ATTRIBUTE } from './context-menu-target';
import { MenuContext, MenuContextValue, useMenuContext } from './MenuContext';
import { useIsMenuTray } from './use-is-menu-tray';

export type { AriaMenuTriggerProps };

// Takes no box of its own: it only hears the focus events of the menu and of
// its sub-menus, whose portals React bubbles through it. It still sits in the
// DOM between the overlay and the menu, so it passes the overlay's max-height
// on to a menu that inherits it, as a tray menu does.
const FocusAreaElement = tasty({
  styles: { display: 'contents', height: 'max inherit' },
});

// `FocusScope`'s `restoreFocus` also takes the Tab that leaves the scope and
// sends it past the trigger. A tray keeps Tab inside, so it goes without, and
// gives focus back here when its contents unmount.
function MenuFocusScope({ restoreFocus, ...props }: FocusScopeProps) {
  const isTray = !!useMenuContext().mods?.tray;
  const openedFromRef = useRef<Element | null>(null);

  // In a layout effect: the menu takes focus in a later one.
  useLayoutEffect(() => {
    if (!isTray || !restoreFocus) return;

    if (!openedFromRef.current) openedFromRef.current = document.activeElement;

    return () => {
      requestAnimationFrame(() => {
        const element = openedFromRef.current;

        // Anywhere but on the page itself, focus was moved on purpose.
        if (document.activeElement !== document.body) return;
        if (element instanceof HTMLElement) element.focus();
      });
    };
  }, [isTray, restoreFocus]);

  return <FocusScope {...props} restoreFocus={!isTray && restoreFocus} />;
}

// Tab goes around in a tray, as the page behind it is covered. Only Tab, not
// `FocusScope`'s `contain`: that also takes back, and so blurs, what an action
// focuses while the tray is still open, such as an inline editor.
function MenuFocusArea(props: ComponentProps<typeof FocusAreaElement>) {
  const { mods } = useMenuContext();
  const focusManager = useFocusManager();

  const onKeyDown = (e: ReactKeyboardEvent) => {
    if (!mods?.tray || e.key !== 'Tab' || e.defaultPrevented) return;
    if (e.altKey || e.ctrlKey || e.metaKey || e.nativeEvent.isComposing) return;
    // Focus in a submenu, or in an overlay opened from the tray, isn't ours.
    if (!e.currentTarget.contains(document.activeElement)) return;

    e.preventDefault();

    const options = { tabbable: true, wrap: true };

    if (e.shiftKey) focusManager?.focusPrevious(options);
    else focusManager?.focusNext(options);
  };

  return <FocusAreaElement {...props} onKeyDown={onKeyDown} />;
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
     */
    shouldRestoreFocus?: boolean;
    /**
     * External ref to the container element, a popover's or a tray's. When
     * provided, it is aliased to the internal `menuPopoverRef`, letting
     * consumers (e.g. `useAnchoredMenu` / `useContextMenu`) feed the container
     * into their own `usePopoverSync` so the nested-popover guard can recognize
     * submenus opened inside this menu. Optional.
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

  const isTray = useIsMenuTray(mobileType);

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
  //
  // An open tray stays and takes the focus back instead. `MenuFocusArea` keeps
  // Tab inside, so that is left for a Tab from elsewhere: from a popover opened
  // in the tray's header, whose own scope sends it to the page, or from there.
  const isFocusInsideRef = useRef(false);

  const onFocusAreaFocus = () => {
    isFocusInsideRef.current = true;
  };

  const onFocusAreaBlur = () => {
    isFocusInsideRef.current = false;
  };

  const onTabbed = useEffectEvent(() => {
    if (isFocusInsideRef.current) return;

    if (!isTray) {
      state.close();
    } else if (menuPopoverRef.current) {
      const walker = getFocusableTreeWalker(menuPopoverRef.current, {
        tabbable: true,
      });

      (walker.nextNode() as HTMLElement | null)?.focus();
    }
  });

  useEffect(() => {
    if (!state.isOpen) return;

    let timeout: ReturnType<typeof setTimeout> | undefined;

    // On the window's capture phase, ahead of the `FocusScope`: it handles
    // the key on the document, moves focus there and stops the event.
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key !== 'Tab' || e.altKey || e.ctrlKey || e.metaKey) return;
      if (e.isComposing) return;
      // A press on a tray's plain content leaves focus on the page itself.
      const isOnPage = isTray && document.activeElement === document.body;

      if (!isFocusInsideRef.current && !isOnPage) return;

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
      <MenuFocusArea onFocus={onFocusAreaFocus} onBlur={onFocusAreaBlur}>
        <DismissButton onDismiss={state.close} />
        {menu}
        <DismissButton onDismiss={state.close} />
      </MenuFocusArea>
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
