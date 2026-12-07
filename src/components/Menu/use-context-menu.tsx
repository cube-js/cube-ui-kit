import { Pressable } from '@react-aria/interactions';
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

import { MenuTrigger } from './MenuTrigger';
import {
  bindTouchContextMenu,
  isTouchContextMenu,
  TOUCH_CONTEXT_MENU_ATTRIBUTE,
} from './touch-context-menu';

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
    left: '$anchor-x',
    top: '$anchor-y',
    width: 0,
    height: 0,
    lineHeight: 0,
    pointerEvents: 'none',
    visibility: 'hidden',
  },
});

type NativeMouseEvent = globalThis.MouseEvent;
type NativePointerEvent = globalThis.PointerEvent;

export interface UseContextMenuReturn<
  E extends HTMLElement = HTMLElement,
  P extends object = {},
  T = ComponentProps<typeof MenuTrigger>,
> {
  /**
   * Container element that receives `contextmenu` events: a right-click or a
   * touch long press. Attach this ref to your target element.
   */
  targetRef: RefObject<E | null>;

  /**
   * Programmatically opens the menu at the specified coordinates or element center.
   * Runtime props are merged with the CURRENT `defaultMenuProps` on every render
   * (runtime props take precedence), so defaults that change while the menu is
   * open reach it without an `update()` call.
   *
   * @param props - Props to pass to the menu component (optional, defaults to defaultMenuProps)
   * @param triggerProps - Additional props for MenuTrigger (merged with defaultTriggerProps)
   * @param event - The pointer/mouse event containing coordinates for positioning (optional, centers on element if not provided). With no attached target, the element it landed on, or the focused element when there is no dispatched event, stands in for the target when a scroll closes the menu
   */
  open(
    props?: P,
    triggerProps?: T,
    event?: NativeMouseEvent | NativePointerEvent | MouseEvent | PointerEvent,
  ): void;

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
   * JSX element that must be rendered in your component tree.
   * Contains the MenuTrigger and positioning logic.
   * IMPORTANT: Must be placed directly inside the target container (the element with targetRef).
   */
  get rendered(): ReactElement | null;
}

/**
 * Generic hook to manage a context menu component that opens at pointer coordinates.
 *
 * @param Component - A React component that represents the menu content (Menu or CommandMenu).
 * @param defaultTriggerProps - Default props to pass to the MenuTrigger.
 * @param defaultMenuProps - Default props to pass to the Menu component.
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
): UseContextMenuReturn<E, P, T> {
  const { t } = useI18n();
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
  const [anchorPosition, setAnchorPosition] = useState<{
    x: number;
    y: number;
    /** A touch long press placed it: the finger is on that point. */
    isTouch: boolean;
  } | null>(null);
  const targetRef = useRef<E>(null);
  // Moving a zero-size anchor does not fire ResizeObserver. A fresh ref for
  // each point makes MenuTrigger refresh its positioning and observation while
  // keeping the menu itself mounted, including its current focus and selection.
  const invisibleAnchorRef = useMemo(
    () => createRef<HTMLSpanElement>(),
    [anchorPosition],
  );
  const popoverRef = useRef<HTMLDivElement>(null);
  // The element the menu was opened on when no target is attached: `TableView`
  // opens one shared, target-less menu from each row's own handler. Only the
  // scroll close below reads it.
  const openedOnRef = useRef<Element | null>(null);
  const setupRef = useRef(false);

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
      setAnchorPosition(null);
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
   * Where to put the invisible anchor, in **viewport** coordinates.
   *
   * Viewport rather than container-relative on purpose. The anchor is rendered
   * into a fixed-position host pinned to the viewport origin (see
   * `renderedMenu`), so the two agree by construction. Computing coordinates
   * against the target element while the anchor's containing block was
   * whichever positioned ancestor happened to enclose `rendered` is what used
   * to open the menu one ancestor-origin away from the pointer.
   */
  const calculatePosition = (
    event?: NativeMouseEvent | NativePointerEvent | MouseEvent | PointerEvent,
  ) => {
    if (event) {
      const { clientX = 0, clientY = 0 } = event;

      return {
        x: clientX,
        y: clientY,
        isTouch: isTouchContextMenu(
          'nativeEvent' in event ? event.nativeEvent : event,
        ),
      };
    }

    // No event — a keyboard opening, which has no coordinates. Anchor on the
    // target element's centre instead.
    const container = targetRef.current;

    if (!container) return { x: 0, y: 0, isTouch: false };

    const rect = container.getBoundingClientRect();

    return {
      x: rect.left + rect.width / 2,
      y: rect.top + rect.height / 2,
      isTouch: false,
    };
  };

  // 'open' accepts props, trigger props, and optional event for positioning, then opens the menu
  const open = useEvent(
    (
      props: P = {} as P,
      triggerProps?: T,
      event?: NativeMouseEvent | NativePointerEvent | MouseEvent | PointerEvent,
    ) => {
      setupCheck();

      // Ensure the target element can serve as a positioning context for the
      // invisible target element. If the consumer hasn't explicitly set
      // `position: relative | absolute | fixed | sticky` we switch it to
      // `relative` so that absolutely-positioned children are laid out correctly.
      if (targetRef.current) {
        const computedStyle = window.getComputedStyle(targetRef.current);

        if (computedStyle.position === 'static') {
          targetRef.current.style.position = 'relative';
        }
      }

      // Prevent default context menu if it's a context menu event
      if (
        event &&
        'preventDefault' in event &&
        typeof event.preventDefault === 'function'
      ) {
        event.preventDefault();
      }

      setAnchorPosition(calculatePosition(event));
      // The element the event landed on, or the focused one for an event that
      // was never dispatched, such as the one a keyboard opening builds.
      const openedOn =
        event?.target instanceof Element
          ? event.target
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
    setAnchorPosition(null);
  });

  // Context menu event handler
  const onContextMenu = useEvent(
    (event: MouseEvent | PointerEvent | MouseEvent | PointerEvent) => {
      event.preventDefault();
      if (isOpen) {
        const pos = calculatePosition(event);
        setAnchorPosition(pos);
      } else {
        // No overrides: the defaults are merged in on every render, so
        // passing them here would freeze the version this right-click saw.
        open(undefined, undefined, event);
      }
    },
  );

  // Bind to the element `targetRef` holds after each commit, so a target
  // attached, swapped or detached later is followed: a `Tree` row attaches it
  // only while enabled, and a tab only while its menu is on. The element:
  // - opens the menu on `contextmenu`, which a touch long press fires too, on
  //   iOS as well, so a long press opens it too, clear of the finger;
  // - is marked as a popover trigger, so that other open menus' close-on-
  //   outside predicates treat clicks inside it (including programmatic open
  //   buttons rendered alongside a context-menu target) as a legitimate
  //   trigger interaction instead of a generic outside click. This mirrors
  //   the pattern in `useAnchoredMenu`.
  const boundTargetRef = useRef<{ element: E; unbind: () => void } | null>(
    null,
  );

  useEffect(() => {
    const element = targetRef.current;

    if (boundTargetRef.current?.element === element) return;

    boundTargetRef.current?.unbind();
    boundTargetRef.current = null;

    if (!element) return;

    element.dataset.popoverTrigger = '';
    element.setAttribute(TOUCH_CONTEXT_MENU_ATTRIBUTE, '');

    // First, so a long press's mark is set before `onContextMenu` reads it
    // without relying on capture listeners running first on the target itself.
    const unbindTouch = bindTouchContextMenu(element);

    element.addEventListener('contextmenu', onContextMenu as any);

    boundTargetRef.current = {
      element,
      unbind: () => {
        delete element.dataset.popoverTrigger;
        element.removeEventListener('contextmenu', onContextMenu as any);
        element.removeAttribute(TOUCH_CONTEXT_MENU_ATTRIBUTE);
        unbindTouch();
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

  // React Aria closes a popover when an element containing its anchor
  // scrolls, but this anchor sits in a fixed host in `body`, so a scroll that
  // moves the target away from the menu goes unseen. Close on a scroll of the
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
        close();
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
  }, [isOpen, close]);

  // Render the menu only when it has been opened at least once
  const renderedMenu = useMemo(() => {
    if (!runtimeProps || !anchorPosition) return null;

    // Merged here rather than at open time, so the defaults an open menu
    // renders are the CURRENT ones. Runtime props still take precedence.
    const componentProps = defaultMenuProps
      ? { ...defaultMenuProps, ...runtimeProps }
      : runtimeProps;
    // A placement or offset the caller set wins; one forwarded as `undefined`
    // still gets the default for the input that opened the menu.
    const mergedTriggerProps = mergeProps(
      defaultTriggerProps,
      triggerProps || undefined,
    ) as Partial<ComponentProps<typeof MenuTrigger>>;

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
        */}
        {createPortal(
          <ContextMenuHostElement>
            <ContextMenuAnchorElement
              ref={invisibleAnchorRef}
              tokens={{
                '$anchor-x': `${anchorPosition.x}px`,
                '$anchor-y': `${anchorPosition.y}px`,
              }}
            />
          </ContextMenuHostElement>,
          document.body,
        )}
        <MenuTrigger
          {...mergedTriggerProps}
          placement={
            mergedTriggerProps.placement ??
            (anchorPosition.isTouch ? TOUCH_PLACEMENT : 'bottom start')
          }
          offset={
            mergedTriggerProps.offset ??
            (anchorPosition.isTouch ? TOUCH_OFFSET : 0)
          }
          isDummy
          isOpen={isOpen}
          targetRef={invisibleAnchorRef}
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
    anchorPosition,
    invisibleAnchorRef,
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
