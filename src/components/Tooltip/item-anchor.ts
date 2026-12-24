import type { RefObject } from 'react';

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
export function findItemRef(
  trigger: Element | null,
): RefObject<HTMLElement> | null {
  const own = trigger?.matches('[data-inside-wrapper]')
    ? trigger.parentElement
    : trigger;
  const item = own?.parentElement?.closest<HTMLElement>(ITEM_SELECTOR);

  return item ? { current: item } : null;
}
