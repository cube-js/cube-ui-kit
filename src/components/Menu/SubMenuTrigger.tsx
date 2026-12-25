import { getFocusableTreeWalker } from '@react-aria/focus';
import { focusSafely, getInteractionModality } from '@react-aria/interactions';
import { useSyncRef } from '@react-aria/utils';
import { tasty } from '@tenphi/tasty';
import React, {
  Key,
  ReactElement,
  ReactNode,
  useEffect,
  useMemo,
  useRef,
  useState,
} from 'react';
import {
  AriaMenuTriggerProps,
  DismissButton,
  FocusScope,
  Placement,
  useMenuTrigger,
} from 'react-aria';
import { useMenuTriggerState } from 'react-stately';

import { useEvent } from '../../hooks/use-event';
import {
  DEFAULT_CONTAINER_PADDING,
  useOverlayPosition,
} from '../../hooks/use-overlay-position';
import {
  hasOverlayOpenedFrom,
  isInsideOverlay,
  isPressOfOverlayOnTop,
  usePopoverSync,
} from '../../hooks/use-popover-sync';
import { generateRandomId } from '../../utils/random';
import { Popover } from '../Modal/Popover';

import { CONTEXT_MENU_TARGET_ATTRIBUTE } from './context-menu-target';
import { MenuContext, MenuContextValue, useMenuContext } from './MenuContext';
import { SubmenuTriggerContext } from './SubmenuTriggerContext';

import type { MenuActionDetails } from './menu-action';

// Default placement & offset for sub-menus (matches Spectrum / Aria): at the
// inline end of the item, which is its left in right-to-left text.
const DEFAULT_PLACEMENT: Placement = 'right top';
const DEFAULT_RTL_PLACEMENT: Placement = 'left top';
const DEFAULT_OFFSET = 4;
const DEFAULT_CROSS_OFFSET = -5;
const OVER_PARENT_FALLBACK = {
  placement: 'bottom start',
  offset: 0,
  crossOffset: 0,
} as const;

// Takes no box of its own: it only listens for the pointer entering and
// leaving the sub-menu.
const PointerAreaElement = tasty({ styles: { display: 'contents' } });

export interface CubeSubMenuTriggerProps extends AriaMenuTriggerProps {
  /** The preferred placement of the sub-menu relative to the trigger */
  placement?: Placement;

  /** Distance in pixels between the trigger and sub-menu */
  offset?: number;

  /** Distance in pixels along the cross axis from the default alignment */
  crossOffset?: number;

  /** Whether the sub-menu should flip to the opposite side when it would overflow */
  shouldFlip?: boolean;

  /**
   * Minimum padding in pixels between the sub-menu and viewport edges. A
   * sub-menu that does not fit beside its item with this gap to the edge
   * opens over the parent menu (see `placement`).
   * @default 12
   */
  containerPadding?: number;

  /**
   * Sub-menu trigger and the sub-menu itself. Must be exactly two React nodes.
   *
   * 1) Trigger – a `Menu.Item` with its semantic menuitem inside a list row.
   * 2) Sub-menu – a `<Menu>` element.
   */
  children: [ReactNode, ReactElement];

  /** Whether the trigger is disabled and cannot be activated */
  isDisabled?: boolean;

  /**
   * Whether pressing an item in the sub-menu closes it and the menus above
   * it. Pass `false` to keep them open while the user ticks several items of
   * a `selectionMode="multiple"` sub-menu: Escape still closes the sub-menu,
   * and a press outside or Tab closes the menu as it does without the prop.
   * Unlike on `MenuTrigger`, the default closes them on every press, in
   * multiple selection too.
   * @default true
   */
  closeOnSelect?: boolean;

  /**
   * Callback fired when an action is selected from the sub-menu.
   * Bubbles the `onAction` event from the sub-menu to parent components.
   */
  onAction?: (key: Key, details: MenuActionDetails) => void;

  /**
   * Controls focus behavior when the sub-menu opens.
   * - `true` or `'first'`: Focus the first item
   * - `'last'`: Focus the last item
   * - `false`: Don't auto-focus any item
   * @default 'first'
   */
  autoFocus?: boolean | 'first' | 'last';
}

interface InternalSubMenuTriggerProps extends CubeSubMenuTriggerProps {
  targetKey?: Key;
}

/**
 * Internal SubMenuTrigger that receives the already-rendered trigger element
 * from the collection system and wraps it with submenu behavior.
 */
function InternalSubMenuTrigger(props: InternalSubMenuTriggerProps) {
  // Where the consumer placed the submenu, it stays; otherwise it may open
  // over the parent when there is no room beside it.
  const isPlacedByConsumer =
    props.placement !== undefined || props.offset !== undefined;
  const {
    children,
    placement: placementProp,
    offset = DEFAULT_OFFSET,
    crossOffset = DEFAULT_CROSS_OFFSET,
    shouldFlip = true,
    containerPadding = DEFAULT_CONTAINER_PADDING,
    isDisabled,
    closeOnSelect = true,
    autoFocus = 'first',
    onAction,
    targetKey,
    ...overlayProps
  } = props;

  // Children: [menuTrigger (already rendered MenuItem), menu (Menu component)]
  const [menuTrigger, menu] = React.Children.toArray(children) as [
    ReactElement,
    ReactElement,
  ];

  const state = useMenuTriggerState(props as AriaMenuTriggerProps);

  // Generate a unique ID for this submenu instance
  const submenuId = useMemo(() => generateRandomId(), []);

  // Refs – trigger (MenuItem <li>) and overlay (<div> from Popover)
  const domTriggerRef = useRef<HTMLElement>(null);
  const popoverRef = useRef<HTMLDivElement>(null);
  const menuRef = useRef<HTMLUListElement>(null);

  // Get parent context to check if parent menu is closing
  const parentContext = useMenuContext();

  const focusTrigger = (options?: FocusOptions) => {
    (
      domTriggerRef.current?.querySelector<HTMLElement>(
        '[data-menu-native-primary]',
      ) ?? domTriggerRef.current
    )?.focus(options);
  };

  // Closes the submenu without dropping focus on the page: focus inside, or in
  // an overlay opened from here that closes with it, goes to the item first.
  // Focus anywhere else, such as in a `DialogContainer` dialog, stays there. It
  // never scrolls to the item: the mouse may have left as the page scrolled.
  const closeSubmenu = () => {
    if (isInsideOverlay(document.activeElement, popoverRef.current)) {
      focusTrigger({ preventScroll: true });
    }
    state.close();
  };

  usePopoverSync({
    menuId: submenuId,
    // Open only while its `Popover` is: a closing menu's submenu leaves the
    // sync with its menu, as `MenuTrigger` does. One a hover opens during the
    // exit then closes no popover the menu's action just opened.
    isOpen: state.isOpen && !parentContext.isClosing,
    onClose: closeSubmenu,
    triggerRef: domTriggerRef,
    containerRef: popoverRef,
  });

  // Strip keyboard/press handlers that we will implement ourselves
  const { menuTriggerProps: rawTriggerProps, menuProps } = useMenuTrigger(
    { type: 'menu', isDisabled },
    state,
    domTriggerRef,
  );

  // Remove default onKeyDown/onPress handlers from trigger props – we implement custom ones
  const {
    onKeyDown: _mtOnKeyDown,
    onPress: _mtOnPress,
    onPressStart: _mtOnPressStart,
    onKeyUp: _mtOnKeyUp,
    ...menuTriggerProps
  } = rawTriggerProps;

  // A hover opens the submenu without moving focus, as React Aria's does: the
  // user only moved the pointer. A key on the trigger moves focus in.
  const [isOpenedByHover, setIsOpenedByHover] = useState(false);

  if (isOpenedByHover && !state.isOpen) setIsOpenedByHover(false);

  const submenuAutoFocus = isOpenedByHover ? false : autoFocus;

  // The reading direction at the trigger, read when the submenu opens, as
  // `Menu` reads it for inline actions: it picks the side the submenu opens
  // on, and the keys that open and close it.
  const [isRtl, setIsRtl] = useState(false);
  const placement =
    placementProp ?? (isRtl ? DEFAULT_RTL_PLACEMENT : DEFAULT_PLACEMENT);

  const openSubmenu = (byHover: boolean) => {
    // Opening it ends a hover's delay, as React Aria's does: the pointer
    // starts one on its way to a click, and left running it reopened a
    // submenu closed before the delay was up.
    cancelHoverOpen();
    // One that closed under the pointer, as after a press in it, never heard
    // the pointer leave.
    isHoveringSubmenuRef.current = false;
    setIsOpenedByHover(byHover);
    setIsRtl(isRightToLeft(domTriggerRef.current));
    state.open();
  };

  const { overlayProps: positionProps, placement: resolvedPlacement } =
    useOverlayPosition({
      targetRef: domTriggerRef,
      overlayRef: popoverRef,
      scrollRef: menuRef,
      placement,
      offset,
      crossOffset,
      // With no room beside its item on either side, as on a phone, the submenu
      // opens over the parent menu: flush below the item, or above it when
      // there is no room below.
      fallback: isPlacedByConsumer ? undefined : OVER_PARENT_FALLBACK,
      shouldFlip,
      containerPadding,
      isOpen: state.isOpen,
      // Never closes on a scroll around the trigger, as React Aria's submenus
      // do not: a menu can scroll its own list a few pixels as the submenu
      // takes focus, which closed a submenu right after the click opened it.
      // `null`, not `undefined`, which falls back to another close handler.
      onClose: null,
    });

  /**
   * Build a MenuContext for the nested menu so it behaves just like a regular
   * popover-based Menu (selection handling, focus management, etc.).
   */
  // The submenu is named after its trigger, unless it has a name of its own:
  // `aria-labelledby` would outrank its `aria-label`.
  const hasOwnName =
    (menu.props as { 'aria-label'?: string })['aria-label'] != null ||
    (menu.props as { 'aria-labelledby'?: string })['aria-labelledby'] != null;
  // The trigger item keeps an `id` of the consumer's; the submenu then points
  // at that one instead of the id React Aria generated.
  const triggerId = (
    menuTrigger.props as { item?: { props?: { id?: string } } }
  ).item?.props?.id;
  const nestedMenuContext = useMemo(() => {
    const ctx: MenuContextValue = {
      ...menuProps,
      'aria-labelledby': hasOwnName
        ? undefined
        : (triggerId ?? menuProps['aria-labelledby']),
      ref: menuRef,
      // Pass the parent's onClose to close the entire menu hierarchy
      onClose: () => {
        // An inline menu stays, so focus goes back to its item. Any other
        // closes too, and gives focus back itself.
        if (parentContext.onClose) {
          state.close();
          parentContext.onClose();
        } else {
          closeSubmenu();
        }
      },
      closeOnSelect,
      autoFocus: submenuAutoFocus,
      mods: {
        popover: true,
      },
      // Propagate closing state from parent
      isClosing: parentContext.isClosing || !state.isOpen,
      isSubmenu: true,
      closesOnTab: parentContext.closesOnTab,
    };

    return ctx;
  }, [
    menuProps,
    hasOwnName,
    triggerId,
    closeOnSelect,
    submenuAutoFocus,
    state,
    parentContext.onClose,
    parentContext.isClosing,
    parentContext.closesOnTab,
  ]);

  // Sync the parent selection manager focus with DOM ref (for virtual focus scenarios)
  useSyncRef(parentContext, domTriggerRef);

  // Cleanup hover timers and reset refs on unmount
  useEffect(() => {
    return () => {
      if (hoverOpenTimerRef.current) {
        clearTimeout(hoverOpenTimerRef.current);
      }
      if (hoverCloseTimerRef.current) {
        clearTimeout(hoverCloseTimerRef.current);
      }
      isHoveringRef.current = false;
      isHoveringSubmenuRef.current = false;
    };
  }, []);

  // ----- Render -----

  // Opens the submenu from a key, or moves focus into one a hover opened.
  const openFromKeyboard = () => {
    if (state.isOpen) {
      if (menuRef.current) focusSafely(menuRef.current);
    } else {
      openSubmenu(false);
    }
  };

  // Handle keyboard navigation
  const handleKeyDown = (e: React.KeyboardEvent) => {
    if (isDisabled) return;

    // The key toward the inline end opens the submenu, the other closes it.
    const [openKey, closeKey] = isRightToLeft(e.currentTarget)
      ? ['ArrowLeft', 'ArrowRight']
      : ['ArrowRight', 'ArrowLeft'];

    if (e.key === openKey) {
      e.preventDefault();
      e.stopPropagation();
      openFromKeyboard();
    }
    // Enter or Space opens submenu. Preventing the default keeps `MenuItem`
    // from passing the key on to React Aria's item handler, which would click
    // the item and run its action as well.
    else if (e.key === 'Enter' || e.key === ' ') {
      e.preventDefault();
      e.stopPropagation();
      // Stop immediate propagation to prevent React Aria's handlers from running
      e.nativeEvent.stopImmediatePropagation();
      openFromKeyboard();
    }
    // The key back toward the start closes the submenu, and so does Escape:
    // after a hover open focus is still here, and the parent menu doesn't get
    // it, as the submenu's popover is the topmost overlay.
    else if ((e.key === closeKey || e.key === 'Escape') && state.isOpen) {
      e.preventDefault();
      e.stopPropagation();
      state.close();
    }
    // Tab leaves the menu from here, past a submenu that opened without taking
    // focus (its list is no Tab stop): close it, which a menu outside a popover
    // needs.
    else if (e.key === 'Tab' && state.isOpen) {
      state.close();
    }
  };

  // Use refs to store timer IDs
  const hoverOpenTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const hoverCloseTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  // Track if mouse is over trigger or submenu
  const isHoveringRef = useRef(false);
  const isHoveringSubmenuRef = useRef(false);

  const cancelHoverOpen = () => {
    if (hoverOpenTimerRef.current) {
      clearTimeout(hoverOpenTimerRef.current);
      hoverOpenTimerRef.current = null;
    }
  };

  // The mouse is over neither the trigger nor the submenu, and no overlay
  // opened from the submenu, such as a dialog, would close with it.
  const canCloseOnLeave = () =>
    !isHoveringRef.current &&
    !isHoveringSubmenuRef.current &&
    !hasOverlayOpenedFrom(popoverRef.current);

  const checkShouldClose = () => {
    if (canCloseOnLeave()) {
      hoverCloseTimerRef.current = setTimeout(() => {
        // Double check before closing
        if (canCloseOnLeave()) closeSubmenu();
      }, 300);
    }
  };

  // Only a mouse hovers: a finger or a pen leaves as it lifts, right before
  // the click that opens the submenu. Pointer events, as the mouse events that
  // Chromium sends after a touch don't say that they come from one.
  const handlePointerEnter = (e: React.PointerEvent) => {
    if (isDisabled || e.pointerType !== 'mouse') return;

    isHoveringRef.current = true;

    // Clear any pending close timer
    if (hoverCloseTimerRef.current) {
      clearTimeout(hoverCloseTimerRef.current);
      hoverCloseTimerRef.current = null;
    }

    // Use a small delay to prevent accidental opens
    if (!state.isOpen) {
      hoverOpenTimerRef.current = setTimeout(() => {
        if (isHoveringRef.current) {
          openSubmenu(true);
        }
      }, 200);
    }
  };

  const handlePointerLeave = (e: React.PointerEvent) => {
    if (e.pointerType !== 'mouse') return;

    isHoveringRef.current = false;
    cancelHoverOpen();

    // Check if we should close
    checkShouldClose();
  };

  // A key that moves focus from the trigger to another item of the parent
  // menu closes the submenu, as React Aria's does. After a hover open, focus
  // is still on the trigger, and the submenu would otherwise stay open on top
  // of the overlays, where it takes the parent menu's Escape. A pointer
  // crossing another item on its way to the submenu leaves it to the hover
  // timers.
  const handleBlur = (e: React.FocusEvent) => {
    const next = e.relatedTarget as Node | null;

    if (
      state.isOpen &&
      next &&
      getInteractionModality() === 'keyboard' &&
      !popoverRef.current?.contains(next) &&
      domTriggerRef.current?.closest('[role="menu"]')?.contains(next)
    ) {
      state.close();
    }
  };

  // The same on the submenu popover
  const handlePopoverPointerEnter = (e: React.PointerEvent) => {
    if (e.pointerType !== 'mouse') return;

    isHoveringSubmenuRef.current = true;

    // Clear any pending close timer when entering submenu
    if (hoverCloseTimerRef.current) {
      clearTimeout(hoverCloseTimerRef.current);
      hoverCloseTimerRef.current = null;
    }
  };

  const handlePopoverPointerLeave = (e: React.PointerEvent) => {
    if (e.pointerType !== 'mouse') return;

    isHoveringSubmenuRef.current = false;

    // Check if we should close
    checkShouldClose();
  };

  // Tab out of the submenu of a menu that stays (see `closesOnTab`): from the
  // end of the page, where the submenu is, it would go nowhere useful. So it
  // closes the submenu and gives focus to its item first, and the same key then
  // moves on from there. The key of a nested submenu bubbles here next, with
  // focus on its item, and closes this one too.
  const handlePopoverKeyDown = (e: React.KeyboardEvent) => {
    if (parentContext.closesOnTab || e.key !== 'Tab') return;
    if (e.altKey || e.ctrlKey || e.metaKey || e.nativeEvent.isComposing) return;
    // A control in the submenu, such as a code editor, used the key itself.
    if (e.defaultPrevented) return;

    const popover = popoverRef.current;
    const focused = document.activeElement;

    // Focus in an overlay opened from here, such as a dialog, isn't ours.
    if (!popover?.contains(focused)) return;

    // A control in the submenu's header or footer is a Tab stop inside it.
    if (popover.contains(e.target as Node)) {
      const walker = getFocusableTreeWalker(popover, { tabbable: true });

      walker.currentNode = focused!;
      if (e.shiftKey ? walker.previousNode() : walker.nextNode()) return;
    }

    closeSubmenu();
  };

  // Merge event handlers
  const mergeHandler = (handler1: any, handler2: any) => {
    return (...args: any[]) => {
      handler1?.(...args);
      handler2?.(...args);
    };
  };

  // Outside-click handling for the nested submenu Popover.
  //
  // React Aria's `useOverlay` keeps a module-level `visibleOverlays` stack and
  // only invokes `onClose` for the topmost overlay (`onHide` gates on the
  // stack tail). With root + N nested submenus open, a single outside click
  // would otherwise only close the deepest submenu. Scheduling
  // `parentContext.onClose()` here propagates the close upward; the existing
  // `parentContext.isClosing` cascade (see `nestedMenuContext.isClosing` and
  // the Popover's `isOpen={!parentContext.isClosing}`) collapses every
  // intermediate submenu visually.
  //
  // Mirrors `MenuTrigger`'s predicate so clicks on `[data-popover-trigger]`
  // and `[data-popover-dismiss]` elements behave consistently across nesting
  // levels.
  const shouldCloseOnInteractOutside = useEvent((el: Element) => {
    if (!state.isOpen) return false;

    // As in `MenuTrigger`: a press in an overlay opened from this submenu.
    if (isInsideOverlay(el, popoverRef.current)) return false;

    // With such an overlay on top, a press outside is that overlay's alone.
    if (isPressOfOverlayOnTop(el, popoverRef.current)) return false;

    // Collapse the chain after the press, so the pressed control gets it
    // first. An inline root menu (no `MenuTrigger`) has no close of its own,
    // so the top submenu closes itself.
    const closeAfterPress = () => {
      setTimeout(() => {
        if (parentContext.onClose) parentContext.onClose();
        else closeSubmenu();
      }, 0);
    };

    const menuTriggerEl = el.closest('[data-popover-trigger]');
    if (!menuTriggerEl) {
      if (el.closest('[data-popover-keep]')) return false;
      if (el.closest('[data-popover-dismiss]')) {
        closeAfterPress();
        return false;
      }
      // True outside click: schedule parent close so the entire hierarchy
      // cascades. `useOverlay`'s own `onHide` will close this submenu via the
      // topmost-overlay rule.
      setTimeout(() => parentContext.onClose?.(), 0);
      return true;
    }
    // An ordinary press inside a `useContextMenu` target opens no popover,
    // so nothing would close an inline menu's submenu. Under a `MenuTrigger`
    // or a context menu, the root menu's own predicate decides.
    if (
      !parentContext.onClose &&
      menuTriggerEl.hasAttribute(CONTEXT_MENU_TARGET_ATTRIBUTE) &&
      !el.closest('[data-popover-keep]')
    ) {
      closeAfterPress();
      return false;
    }
    // Click landed on a popover trigger (parent menu item, sibling submenu
    // trigger, or a different menu's button). Don't close ourselves here —
    // either the trigger handles it or `usePopoverSync` closes us via
    // `popover:open`.
    return false;
  });

  // Provide context to the trigger element (already rendered MenuItem)
  const triggerContextValue = useMemo(
    () => ({
      triggerRef: domTriggerRef,
      triggerProps: menuTriggerProps,
      isOpen: state.isOpen,
      isDisabled,
      onPointerEnter: handlePointerEnter,
      onPointerLeave: handlePointerLeave,
      onBlur: handleBlur,
      onKeyDown: handleKeyDown,
      onAction: isDisabled
        ? undefined
        : () => {
            // A pointer press: Enter and Space open the submenu in
            // `handleKeyDown` and never reach the item's action.
            openSubmenu(false);
          },
    }),
    [
      state,
      isDisabled,
      handlePointerEnter,
      handlePointerLeave,
      handleBlur,
      handleKeyDown,
      menuTriggerProps,
    ],
  );

  return (
    <>
      <SubmenuTriggerContext.Provider value={triggerContextValue}>
        {menuTrigger}
      </SubmenuTriggerContext.Provider>
      {state.isOpen && (
        <Popover
          ref={popoverRef}
          hideArrow
          isNonModal
          isOpen={!parentContext.isClosing}
          // oxlint-disable-next-line tasty/no-style-prop -- React Aria's overlay positioning computes these coordinates
          style={positionProps.style}
          placement={resolvedPlacement ?? undefined}
          shouldCloseOnInteractOutside={shouldCloseOnInteractOutside}
          onClose={closeSubmenu}
          // Spread any additional overlay props
          {...overlayProps}
        >
          {/* A scope of its own, nested in the menu's: in a popover menu,
              React Aria then sends Tab from the sub-menu past the menu's
              trigger, as from the menu, and `MenuTrigger` closes them both.
              Elsewhere, `handlePopoverKeyDown` takes the key. Its Tab stops
              would count as the menu's, so `isSubmenu` keeps its list and
              items out of the Tab order. */}
          <FocusScope>
            {/* Wrap content in a div to capture pointer events */}
            <PointerAreaElement
              onPointerEnter={handlePopoverPointerEnter}
              onPointerLeave={handlePopoverPointerLeave}
              onKeyDown={handlePopoverKeyDown}
            >
              {/* Dismiss buttons for screen reader / keyboard support */}
              <DismissButton onDismiss={closeSubmenu} />
              {/* Provide updated menu context so nested menu behaves correctly */}
              <MenuContext.Provider value={nestedMenuContext}>
                {/* Clone nested menu to inject required props */}
                {React.cloneElement(menu, {
                  ...(menu.props as any),
                  autoFocus: submenuAutoFocus,
                  onAction: (key: Key, details: MenuActionDetails) => {
                    // Call original menu onAction first
                    (menu.props as any).onAction?.(key, details);
                    onAction?.(key, details);
                    // Don't close here - MenuItem will handle it via context.onClose
                  },
                  onKeyDown: (e: React.KeyboardEvent) => {
                    // Handle keyboard navigation for closing submenu
                    // The direction read at the trigger when it opened, so
                    // the keys that open and close it can't disagree.
                    const closeKey = isRtl ? 'ArrowRight' : 'ArrowLeft';

                    if (e.key === closeKey || e.key === 'Escape') {
                      e.preventDefault();
                      e.stopPropagation();
                      state.close();
                      focusTrigger();
                    }
                    // Call original handler if exists
                    (menu.props as any).onKeyDown?.(e);
                  },
                  ref: menuRef,
                })}
              </MenuContext.Provider>
              <DismissButton onDismiss={closeSubmenu} />
            </PointerAreaElement>
          </FocusScope>
        </Popover>
      )}
    </>
  );
}

function isRightToLeft(element: Element | null) {
  return !!element && getComputedStyle(element).direction === 'rtl';
}

/**
 * Public SubMenuTrigger component that users interact with.
 * It just provides the getCollectionNode for the collection system.
 */
export function SubMenuTrigger(props: CubeSubMenuTriggerProps) {
  // This component is never actually rendered directly.
  // The collection system uses getCollectionNode to build the menu.
  return null;
}

// Allow React Stately collection builder to treat SubMenuTrigger as an Item
(SubMenuTrigger as any).getCollectionNode = function* (
  props: CubeSubMenuTriggerProps,
) {
  const [trigger, menu] = React.Children.toArray(
    props.children,
  ) as ReactElement[];

  // Yield a collection node that tells the Menu to wrap this item with InternalSubMenuTrigger
  yield {
    element: trigger,
    wrapper: (element: ReactElement) => (
      <InternalSubMenuTrigger
        key={element.key || undefined}
        targetKey={element.key || undefined}
        {...props}
      >
        {element}
        {menu}
      </InternalSubMenuTrigger>
    ),
  };
};

SubMenuTrigger.displayName = 'SubMenuTrigger';
