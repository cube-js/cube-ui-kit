import { Pressable } from '@react-aria/interactions';
import { isMac } from '@react-aria/utils';
import { useIsMobileDevice } from '@react-spectrum/utils';
import { tasty } from '@tenphi/tasty';
import {
  ComponentProps,
  ComponentType,
  createRef,
  MouseEvent,
  PointerEvent,
  ReactElement,
  RefObject,
  useEffect,
  useMemo,
  useRef,
  useState,
} from 'react';
import { VisuallyHidden } from 'react-aria';
import { createPortal } from 'react-dom';

import { useEvent } from '../../hooks/use-event';
import { usePopoverSync } from '../../hooks/use-popover-sync';
import { useI18n } from '../../i18n/use-i18n';
import { mergeProps } from '../../utils/merge-props';
import { generateRandomId } from '../../utils/random';

import { bindMenuKeys } from './context-menu-keys';
import {
  clearContextClickWord,
  CONTEXT_MENU_TARGET_ATTRIBUTE,
  ContextPress,
  declinesLongPress,
  keepsBrowserMenu,
  NO_LONG_PRESS,
  noteContextPress,
} from './context-menu-target';
import { MenuTrigger } from './MenuTrigger';
import { bindTouchContextMenu, isTouchContextMenu } from './touch-context-menu';

/**
 * A touch long press opens the menu centred above the finger, which would
 * cover a menu opened at the touch point as a right-click's is. It flips below
 * when there is no room above. The gap is about a fingertip.
 */
const TOUCH_PLACEMENT = 'top';
const TOUCH_OFFSET = 24;

// A zero-size `fixed` host, so the anchor's coordinates are viewport ones.
const ContextMenuHostElement = tasty({
  qa: 'ContextMenuHost',
  styles: {
    position: 'fixed',
    inset: '0 auto auto 0',
    width: 0,
    height: 0,
  },
});

// Invisible anchor at the pointer's coordinates.
const ContextMenuAnchorElement = tasty({
  as: 'span',
  qa: 'ContextMenuAnchor',
  styles: {
    position: 'absolute',
    inset: '$anchor-y top, $anchor-x left',
    width: 0,
    height: 0,
    lineHeight: 0,
    pointerEvents: 'none',
    visibility: 'hidden',
  },
});

type NativeMouseEvent = globalThis.MouseEvent;
type NativePointerEvent = globalThis.PointerEvent;

/**
 * Where a menu opens: a pointer event's point, or an element the menu anchors
 * to (a keyboard opening, a button).
 */
export type ContextMenuOrigin =
  NativeMouseEvent | NativePointerEvent | MouseEvent | PointerEvent | Element;

/**
 * A point in viewport coordinates, or an element the menu anchors to. A point
 * a touch long press placed has the finger on it.
 */
type Anchor = { x: number; y: number; isTouch: boolean } | { element: Element };

/** `getMenuProps` gave no menu: the browser's own shows. */
const NO_MENU = Symbol('no menu');

export interface UseContextMenuOptions<P> {
  /**
   * Gives each element inside the target its own menu, so one hook serves a
   * whole list or grid. Called on a right-click, a touch long press, and
   * Shift+F10 or the Menu key, with the element pressed or focused. Returns
   * the props to open the menu with (merged over `defaultMenuProps`), or `null`
   * for no menu here: the browser's own shows, or the menu of a target around
   * this one. For a menu key it runs before the page's own handlers have had
   * their say, so it can run for a key a component then takes: keep anything
   * else it does safe to repeat.
   */
  getMenuProps?: (target: Element) => P | null;
  /**
   * Where the menu opens when it anchors to an element: on Shift+F10 or the
   * Menu key, or from `open()` with an element. A right-click and a long press
   * keep their own placement at the point. It wins over a `placement` in
   * `defaultTriggerProps`, and one passed to `open()` wins over it.
   */
  elementPlacement?: ComponentProps<typeof MenuTrigger>['placement'];
  /**
   * `false` leaves a touch long press anywhere inside the target to the
   * browser: text selection and iOS's callout, and no menu, even inside an
   * outer target that has its own. A right-click and the menu keys still open
   * the menu. Keep another way to the actions on touch screens, such as a `⋯`
   * button.
   * @default true
   */
  longPress?: boolean;
  /**
   * `true` closes the open menu on a primary press inside the target, as a
   * press outside it does, for a grid or list that is one target with a menu
   * per item. The element pressed still gets the press. A right-click,
   * Ctrl+click on a Mac, a touch long press and the menu keys still move the
   * menu, a press inside the menu never closes it, and neither does a press
   * on an element inside the target marked `data-popover-keep`, such as a `⋯`
   * that opens the menu itself.
   * @default false
   */
  closeOnTargetPress?: boolean;
}

export interface UseContextMenuReturn<
  E extends HTMLElement = HTMLElement,
  P extends object = {},
  T = ComponentProps<typeof MenuTrigger>,
> {
  /**
   * The target: the element whose right-click, touch long press, Shift+F10 and
   * Menu key open the menu. Attach this ref to it.
   */
  targetRef: RefObject<E | null>;

  /**
   * Opens the menu. Runtime props are merged with the CURRENT
   * `defaultMenuProps` on every render (runtime props take precedence), so
   * defaults that change while the menu is open reach it without an
   * `update()` call. Called again while open, it moves the open menu.
   *
   * @param props - Props to pass to the menu component (optional, defaults to defaultMenuProps)
   * @param triggerProps - Additional props for MenuTrigger (merged with defaultTriggerProps)
   * @param origin - Where to open: a pointer event opens at its point; an element anchors the menu to its box with the trigger's placement. Without one, the menu opens at the target's centre. With no attached target, the element given, the element the event landed on, or the focused element when the event was never dispatched stands in for the target when a scroll closes the menu.
   */
  open(props?: P, triggerProps?: T, origin?: ContextMenuOrigin): void;

  /**
   * Updates the RUNTIME props of the currently open menu without repositioning.
   * Props are merged over the current `defaultMenuProps`. Only needed for props
   * the caller owns — `defaultMenuProps` is re-read on every render.
   */
  update(props: P, triggerProps?: T): void;

  /** Closes the menu programmatically. */
  close(): void;

  /** Current open/closed state of the menu. */
  isOpen: boolean;

  /**
   * JSX element that must be rendered in your component tree, anywhere: the
   * menu is portaled, and its anchor sits in a fixed host in `body`.
   */
  get rendered(): ReactElement | null;
}

/**
 * Generic hook to manage a context menu component that opens at pointer coordinates.
 *
 * @param Component - A React component that represents the menu content (Menu or CommandMenu).
 * @param defaultTriggerProps - Default props to pass to the MenuTrigger.
 * @param defaultMenuProps - Default props to pass to the Menu component.
 * @param options - `getMenuProps`, for a different menu per element inside the target; `elementPlacement`, where a menu anchored to an element opens; `longPress: false`, to leave the touch long press to the browser; `closeOnTargetPress`, to close the open menu on a primary press inside the target.
 * @returns An object with `targetRef` to attach to the container element, `open` function to open the menu at event coordinates, `close` function to close the menu, and `rendered` JSX element to include in your component tree.
 */
export function useContextMenu<
  E extends HTMLElement = HTMLElement,
  P extends object = {},
  T = ComponentProps<typeof MenuTrigger>,
>(
  Component: ComponentType<P>,
  defaultTriggerProps?: Omit<
    ComponentProps<typeof MenuTrigger>,
    'children' | 'isOpen' | 'onOpenChange' | 'targetRef'
  >,
  defaultMenuProps?: P,
  options?: UseContextMenuOptions<P>,
): UseContextMenuReturn<E, P, T> {
  const { t } = useI18n();
  const {
    elementPlacement,
    longPress = true,
    closeOnTargetPress = false,
  } = options ?? {};
  const [isOpen, setIsOpen] = useState(false);
  /**
   * The props the CALLER passed to `open()`/`update()`, on their own — never
   * pre-merged with `defaultMenuProps`.
   *
   * Merging at open time snapshotted the defaults, so a consumer that keeps its
   * menu content IN the defaults (`Tree`'s row menu does: `children` is part of
   * the third argument) had a menu that was frozen the moment it opened. Items
   * appearing, disappearing or flipping `isDisabled` while it was open stayed
   * invisible until it was closed and reopened, and the only workaround was to
   * mirror every render into an `update()` call. Keeping the overrides alone
   * lets the merge happen at RENDER time, against the current defaults, while
   * runtime props still win.
   */
  const [runtimeProps, setRuntimeProps] = useState<P | null>(null);
  const [triggerProps, setTriggerProps] = useState<T | null>(null);
  const [anchor, setAnchor] = useState<Anchor | null>(null);
  const targetRef = useRef<E>(null);
  // Moving a zero-size anchor does not fire ResizeObserver. A fresh ref for
  // each anchor makes MenuTrigger refresh its positioning and observation while
  // keeping the menu itself mounted, including its current focus and selection.
  // An element anchor is the element itself.
  const anchorRef = useMemo(
    () =>
      anchor && 'element' in anchor
        ? ({ current: anchor.element } as RefObject<HTMLElement | null>)
        : createRef<HTMLElement>(),
    [anchor],
  );
  const popoverRef = useRef<HTMLDivElement>(null);
  // The element the menu was opened on when no target is attached: `TableView`
  // opens one shared, target-less menu from each row's own handler. Only the
  // scroll close below reads it.
  const openedOnRef = useRef<Element | null>(null);
  const setupRef = useRef(false);
  // Whether the pressed element held selected text when the press began. A
  // context click on macOS selects the word under the pointer before its
  // `contextmenu` fires, so reading the selection then would find text there
  // on every right-click.
  const pressRef = useRef<ContextPress | null>(null);
  // With `closeOnTargetPress`: whether the press under way is a primary press
  // that began inside the target while the menu was open, so its `click`
  // closes the menu.
  const closingPressRef = useRef(false);

  // Generate a unique ID for this menu instance
  const menuId = useMemo(() => generateRandomId(), []);

  // Feed both the context-menu target (`triggerRef`) and the popover
  // container (`containerRef`) into the sync. The container ref is shared with
  // the rendered `MenuTrigger` via its `popoverRef` prop — the dummy
  // `MenuTrigger` opts out of `usePopoverSync` (`enabled: !isDummy`), so
  // without this the nested-popover guard would have no container to match
  // against and a `SubMenuTrigger` opened inside this menu would close the
  // whole menu.
  usePopoverSync({
    menuId,
    isOpen,
    onClose: () => {
      setIsOpen(false);
      setAnchor(null);
    },
    triggerRef: targetRef as RefObject<HTMLElement | null>,
    containerRef: popoverRef,
  });

  function setupCheck() {
    if (!setupRef.current) {
      throw new Error(
        'useContextMenu: MenuTrigger must be rendered. Use `rendered` property to include it in your component tree.',
      );
    }
  }

  /**
   * Where to anchor the menu. A point is in **viewport** coordinates: the
   * anchor is rendered into a fixed-position host pinned to the viewport
   * origin (see `renderedMenu`), so the two agree by construction.
   */
  const anchorOf = (origin?: ContextMenuOrigin): Anchor => {
    if (origin instanceof Element) return { element: origin };

    if (origin) {
      const { clientX = 0, clientY = 0 } = origin;

      return {
        x: clientX,
        y: clientY,
        isTouch: isTouchContextMenu(
          'nativeEvent' in origin ? origin.nativeEvent : origin,
        ),
      };
    }

    // No origin: anchor on the target element's centre.
    const container = targetRef.current;

    if (!container) return { x: 0, y: 0, isTouch: false };

    const rect = container.getBoundingClientRect();

    return {
      x: rect.left + rect.width / 2,
      y: rect.top + rect.height / 2,
      isTouch: false,
    };
  };

  // 'open' accepts props, trigger props, and an optional origin, then opens the menu
  const open = useEvent(
    (props: P = {} as P, triggerProps?: T, origin?: ContextMenuOrigin) => {
      setupCheck();

      // Prevent the browser's context menu for a context menu event
      if (
        origin &&
        !(origin instanceof Element) &&
        typeof origin.preventDefault === 'function'
      ) {
        origin.preventDefault();
      }

      setAnchor(anchorOf(origin));
      // The element given, the one the event landed on, or the focused one for
      // an event that was never dispatched, such as the one a keyboard opening
      // builds.
      const openedOn =
        origin instanceof Element
          ? origin
          : origin?.target instanceof Element
            ? origin.target
            : document.activeElement;
      openedOnRef.current =
        openedOn instanceof Element && openedOn !== document.body
          ? openedOn
          : null;

      // Overrides only — `defaultMenuProps` is merged in on render.
      setRuntimeProps(props);
      setTriggerProps(triggerProps ?? null);
      setIsOpen(true);
    },
  );

  const update = useEvent((props: P, triggerProps?: T) => {
    setupCheck();

    setRuntimeProps(props);
    setTriggerProps(triggerProps ?? null);
  });

  const close = useEvent(() => {
    setIsOpen(false);
    setAnchor(null);
  });

  /**
   * The menu for `origin`: the props `getMenuProps` gives (`NO_MENU` for
   * none), or `undefined` for the defaults when there is no `getMenuProps`.
   */
  const menuPropsFor = (origin: Element): P | undefined | typeof NO_MENU => {
    if (!options?.getMenuProps) return undefined;

    return options.getMenuProps(origin) ?? NO_MENU;
  };

  // A right-click, a touch long press, or Android's own long-press event.
  const onContextMenu = useEvent((event: NativeMouseEvent) => {
    const target = targetRef.current;
    const origin = event.target instanceof Element ? event.target : null;
    const press = pressRef.current;

    pressRef.current = null;
    // A press that ends in a `contextmenu`, a touch long press or Ctrl+click
    // on a Mac, moves the menu rather than closing it on its `click`.
    closingPressRef.current = false;

    if (!target || !origin) return;
    // Android's own long-press `contextmenu` where the long press is the
    // browser's (`longPress: false`, here or on a target around `origin`).
    if (press?.isTouch && press.origin === origin && declinesLongPress(origin))
      return;

    const props = keepsBrowserMenu(origin, target, press)
      ? NO_MENU
      : menuPropsFor(origin);

    // The browser's own menu: close ours rather than leave it under that one.
    if (props === NO_MENU) {
      if (isOpen) close();

      return;
    }

    clearContextClickWord(origin, press);

    if (isOpen && !options?.getMenuProps) {
      // Move the open menu. No overrides: the defaults are merged in on every
      // render, so passing them here would freeze the version this right-click
      // saw.
      event.preventDefault();
      setAnchor(anchorOf(event));

      return;
    }

    open(props, undefined, event);
  });

  // Shift+F10 or the Menu key with focus inside the target: the opener, which
  // `bindMenuKeys` runs once the page's own handlers left the key alone, or
  // `null` where the browser's menu belongs or there is no menu.
  const onMenuKey = useEvent((event: KeyboardEvent) => {
    const target = targetRef.current;
    const origin = event.target instanceof Element ? event.target : null;

    // The `contextmenu` a browser sends for the key is no press's: a Ctrl+click
    // or a tap that opened nothing leaves a record it must not read.
    pressRef.current = null;

    if (!target || !origin || keepsBrowserMenu(origin, target, null)) {
      return null;
    }

    const props = menuPropsFor(origin);

    if (props === NO_MENU) return null;

    return () => {
      if (origin.isConnected) open(props, undefined, origin);
    };
  });

  // A press on the target. A secondary one: note the selection before a
  // context click changes it. A primary one while the menu is open, with
  // `closeOnTargetPress`: its `click` closes the menu. Ctrl+click on a Mac is
  // a context click.
  const onPointerDown = useEvent((event: NativePointerEvent) => {
    pressRef.current = noteContextPress(event);
    closingPressRef.current =
      closeOnTargetPress &&
      isOpen &&
      event.button === 0 &&
      !(event.ctrlKey && isMac());
  });

  // With `closeOnTargetPress`, the `click` of a primary press inside the
  // target closes the menu, as a press outside does. A press in the menu never
  // gets here: the menu is portalled, and a DOM listener, unlike a React
  // handler, doesn't hear what React bubbles through the target.
  const onClick = useEvent((event: NativeMouseEvent) => {
    const target = targetRef.current;
    const origin = event.target instanceof Element ? event.target : null;
    const isClosingPress = closingPressRef.current;

    closingPressRef.current = false;

    if (!isClosingPress || !isOpen || !target || !origin) return;
    // Another popover trigger inside the target decides, as it does for any
    // open menu: a nested target closes this menu, a `⋯` opens its own.
    if (origin.closest('[data-popover-trigger]') !== target) return;

    // A control that opens the menu itself, such as a `⋯`.
    const keep = origin.closest('[data-popover-keep]');

    if (keep && target.contains(keep)) return;

    // After the click, as `MenuTrigger` dismisses on a `data-popover-dismiss`
    // press: React Aria runs the element's `onPress` on this `click`, after
    // this listener, and it still finds the menu open. So a `⋯` that toggles
    // the menu closes it rather than opening it again.
    setTimeout(close, 0);
  });

  // Bind to the element `targetRef` holds after each commit, so a target
  // attached, swapped or detached later is followed: a `Tree` row attaches it
  // only while enabled, and a tab only while its menu is on. The element:
  // - opens the menu on `contextmenu`, which a touch long press fires too, on
  //   iOS as well, so a long press opens it too, clear of the finger;
  // - opens it on Shift+F10 and the Menu key;
  // - with `closeOnTargetPress`, closes it on a primary press;
  // - is marked as a popover trigger, so that other open menus' close-on-
  //   outside predicates treat clicks inside it (including programmatic open
  //   buttons rendered alongside a context-menu target) as a legitimate
  //   trigger interaction instead of a generic outside click. This mirrors
  //   the pattern in `useAnchoredMenu`.
  // `longPress: false` marks the target so, and binds no long press; without
  // `closeOnTargetPress`, no `click` is bound.
  const boundTargetRef = useRef<{
    element: E;
    longPress: boolean;
    closeOnTargetPress: boolean;
    unbind: () => void;
  } | null>(null);

  useEffect(() => {
    const element = targetRef.current;
    const bound = boundTargetRef.current;

    if (
      bound?.element === element &&
      bound.longPress === longPress &&
      bound.closeOnTargetPress === closeOnTargetPress
    ) {
      return;
    }

    boundTargetRef.current?.unbind();
    boundTargetRef.current = null;

    if (!element) return;

    element.dataset.popoverTrigger = '';
    element.addEventListener('pointerdown', onPointerDown, true);
    element.setAttribute(
      CONTEXT_MENU_TARGET_ATTRIBUTE,
      longPress ? '' : NO_LONG_PRESS,
    );

    // First, so a long press's mark is set before `onContextMenu` reads it
    // without relying on capture listeners running first on the target itself.
    const unbindTouch = longPress ? bindTouchContextMenu(element) : () => {};
    const unbindKeys = bindMenuKeys(element, onMenuKey);

    element.addEventListener('contextmenu', onContextMenu as any);
    if (closeOnTargetPress) element.addEventListener('click', onClick);

    boundTargetRef.current = {
      element,
      longPress,
      closeOnTargetPress,
      unbind: () => {
        delete element.dataset.popoverTrigger;
        element.removeEventListener('pointerdown', onPointerDown, true);
        element.removeEventListener('contextmenu', onContextMenu as any);
        element.removeEventListener('click', onClick);
        element.removeAttribute(CONTEXT_MENU_TARGET_ATTRIBUTE);
        unbindTouch();
        unbindKeys();
      },
    };
  });

  useEffect(
    () => () => {
      boundTargetRef.current?.unbind();
      boundTargetRef.current = null;
    },
    [],
  );

  // A tray stands at the bottom of the screen, not beside the target, so no
  // scroll moves the two apart: it stays open, as `MenuTrigger`'s own does.
  const isMobileDevice = useIsMobileDevice();
  const closeOnScroll = useEvent(() => {
    const openedWith = triggerProps as Partial<
      ComponentProps<typeof MenuTrigger>
    > | null;
    const mobileType =
      openedWith?.mobileType ?? defaultTriggerProps?.mobileType;

    if (mobileType !== 'tray' || !isMobileDevice) close();
  });

  // React Aria closes a popover when an element containing its anchor
  // scrolls, but a point's anchor sits in a fixed host in `body`, so a scroll
  // that moves the target away from the menu goes unseen. Close on a scroll of the
  // target, of an element inside it, or of any ancestor of it, but never on a
  // scroll inside the menu itself, or of a text field keeping its caret in
  // view (React Aria skips those too).
  useEffect(() => {
    if (!isOpen) return;

    const onScroll = (event: Event) => {
      const target = targetRef.current ?? openedOnRef.current;
      // `document` for a page scroll, which contains every target.
      const scrolled = event.target;

      if (
        target &&
        scrolled instanceof Node &&
        !(scrolled instanceof HTMLInputElement) &&
        !(scrolled instanceof HTMLTextAreaElement) &&
        !popoverRef.current?.contains(scrolled) &&
        (scrolled.contains(target) || target.contains(scrolled))
      ) {
        closeOnScroll();
      }
    };

    // Listen from the next frame on. As the menu opens, a list may scroll the
    // row the press focused into view (`Tree`'s virtualizer does, from a layout
    // effect). The browser reports that scroll on the next frame, before
    // animation frame callbacks run, so a listener added in the first callback
    // misses it. That scroll must not close the menu it opened.
    const frame = requestAnimationFrame(() => {
      window.addEventListener('scroll', onScroll, {
        capture: true,
        passive: true,
      });
    });

    return () => {
      cancelAnimationFrame(frame);
      window.removeEventListener('scroll', onScroll, true);
      // Don't hold a row that a virtualized list may since have dropped.
      openedOnRef.current = null;
    };
  }, [isOpen, closeOnScroll]);

  // Render the menu only when it has been opened at least once
  const renderedMenu = useMemo(() => {
    if (!runtimeProps || !anchor) return null;

    // Merged here rather than at open time, so the defaults an open menu
    // renders are the CURRENT ones. Runtime props still take precedence.
    const componentProps = defaultMenuProps
      ? { ...defaultMenuProps, ...runtimeProps }
      : runtimeProps;
    const point = 'element' in anchor ? null : anchor;
    // A placement or offset the caller set wins; one forwarded as `undefined`
    // still gets the default for the input that opened the menu.
    const mergedTriggerProps = mergeProps(
      defaultTriggerProps,
      triggerProps || undefined,
    ) as Partial<ComponentProps<typeof MenuTrigger>>;
    // `open()`'s own placement, then `elementPlacement` for an element, then
    // the default trigger props.
    const placement =
      (triggerProps as Partial<ComponentProps<typeof MenuTrigger>> | null)
        ?.placement ??
      (point ? undefined : elementPlacement) ??
      mergedTriggerProps.placement;

    return (
      <>
        {/*
          Invisible anchor at the click coordinates.

          Two things make those coordinates mean what they say:

          1. A `fixed` host, so the containing block's origin is the viewport
             rather than whichever positioned ancestor encloses `rendered` — the
             table root, the tree row — which is what used to open the menu one
             ancestor-origin away from the pointer.
          2. A portal to `body`, because `position: fixed` is captured by any
             ancestor carrying a transform, filter or `will-change`. A
             virtualized row is usually translated, so the `fixed` host alone
             would still be anchored to the row.

          An element anchor needs neither: the menu is placed against the
          element, and React Aria closes it when an ancestor of it scrolls.
        */}
        {point
          ? createPortal(
              <ContextMenuHostElement>
                <ContextMenuAnchorElement
                  ref={anchorRef}
                  tokens={{
                    '$anchor-x': `${point.x}px`,
                    '$anchor-y': `${point.y}px`,
                  }}
                />
              </ContextMenuHostElement>,
              document.body,
            )
          : null}
        <MenuTrigger
          {...mergedTriggerProps}
          placement={
            placement ?? (point?.isTouch ? TOUCH_PLACEMENT : 'bottom start')
          }
          // A point needs no gap, or a fingertip's above a long press; an
          // element gets MenuTrigger's own.
          offset={
            mergedTriggerProps.offset ??
            (point ? (point.isTouch ? TOUCH_OFFSET : 0) : undefined)
          }
          isDummy
          isOpen={isOpen}
          targetRef={anchorRef}
          popoverRef={popoverRef}
          onOpenChange={setIsOpen}
        >
          <VisuallyHidden>
            <Pressable>
              <button
                aria-label={t(
                  'contextMenu.openContextMenu',
                  'Open context menu',
                )}
              />
            </Pressable>
          </VisuallyHidden>
          <Component {...componentProps} />
        </MenuTrigger>
      </>
    );
  }, [
    runtimeProps,
    defaultMenuProps,
    triggerProps,
    isOpen,
    defaultTriggerProps,
    elementPlacement,
    anchor,
    anchorRef,
    t,
  ]);

  return {
    targetRef,
    open,
    update,
    close,
    isOpen,
    get rendered() {
      setupRef.current = true;

      return renderedMenu;
    },
  };
}
