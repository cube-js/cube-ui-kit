import { RefObject } from 'react';

import { TOUCH_CONTEXT_MENU_ATTRIBUTE } from './touch-context-menu';

/**
 * Each `useContextMenu` menu's target, keyed by the `popoverRef` the hook hands
 * its dummy `MenuTrigger`. A module map keeps the link off `MenuTrigger`'s
 * props, so it adds no public API.
 */
const targets = new WeakMap<object, RefObject<HTMLElement | null>>();

/** Links a context menu's popover ref to the target the menu belongs to. */
export function linkContextMenuTarget(
  popoverRef: object,
  targetRef: RefObject<HTMLElement | null>,
) {
  targets.set(popoverRef, targetRef);
}

/**
 * Whether `triggerEl`, the popover trigger nearest an outside press, is a
 * `useContextMenu` target other than the open menu's own.
 *
 * Such a target opens its menu only on a right-click or a long press, so an
 * ordinary press on it is a press outside. The menu's own target is not: a
 * consumer may move the open menu to a new point inside it.
 */
export function isOtherContextMenuTarget(
  triggerEl: Element,
  popoverRef: object,
): boolean {
  return (
    triggerEl.hasAttribute(TOUCH_CONTEXT_MENU_ATTRIBUTE) &&
    triggerEl !== targets.get(popoverRef)?.current
  );
}
