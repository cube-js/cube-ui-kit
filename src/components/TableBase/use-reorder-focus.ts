import { useEffect, useRef } from 'react';
import { isVirtualDragging } from 'react-aria/private/dnd/DragManager';

import { finishRowSlide } from './use-row-move-animation';

import type { Key } from '@react-types/shared';
import type { RefObject } from 'react';
import type {
  DraggableCollectionState,
  DroppableCollectionState,
} from 'react-stately';

export interface UseReorderFocusOptions<E extends HTMLElement> {
  /** The rows' or the columns' drag, while they can be dragged. */
  dragState: DraggableCollectionState | undefined;
  dropState: DroppableCollectionState | undefined;
  scrollerRef: RefObject<HTMLElement | null>;
  /** The item's place in the order, or -1. */
  indexOf: (key: Key) => number;
  /** The item's row or header cell, while it is mounted. */
  findElement: (key: Key) => E | null | undefined;
  /** Moves focus to the item, and brings it into view. */
  focusItem: (key: Key, index: number) => void;
  /** Brings into view the item that has focus, rendering nothing for it. */
  revealItem: (element: E) => void;
  /** Scrolls to an item the virtual window hasn't mounted. */
  scrollToItem?: (index: number) => void;
}

/** How far the scroller and all that is around it are scrolled. */
function scrolledBy(scroller: HTMLElement | null) {
  let left = 0;
  let top = 0;

  for (let element = scroller; element; element = element.parentElement) {
    left += element.scrollLeft;
    top += element.scrollTop;
  }

  return `${left},${top}`;
}

/**
 * Focus in a keyboard reorder. While the drag runs, React Aria focuses the drop
 * line, which this scrolls to when a key jumps past the virtual window. The
 * line unmounts with the drop, and focus with it, so this gives focus to the
 * item that was picked up.
 *
 * The new order can come with the drop or later. Until it does, focus waits on
 * the item in its old place, and the view follows it from there, unless the
 * user has moved focus or scrolled meanwhile. An item the virtual
 * window let go of with the drop is not followed: focus waits on the scroller,
 * and the view stays where the drop was made.
 *
 * A pointer drag leaves focus alone, a drop onto an item leaves it on that
 * item, and on Escape React Aria puts it back on the dragged one.
 */
export function useReorderFocus<E extends HTMLElement>({
  dragState,
  dropState,
  scrollerRef,
  indexOf,
  findElement,
  focusItem,
  revealItem,
  scrollToItem,
}: UseReorderFocusOptions<E>) {
  const draggedKey = dragState?.draggedKey ?? null;
  const target = dropState?.target;
  const lineKey =
    target?.type === 'item' && target.dropPosition !== 'on' ? target.key : null;
  const shownLineKey = useRef<Key | null>(null);
  const reordered = useRef<{
    key: Key;
    index: number;
    /** Set once the item waits for a later order: the scroll it waits at. */
    scrolled?: string;
  } | null>(null);

  useEffect(() => {
    if (lineKey === shownLineKey.current) return;
    shownLineKey.current = lineKey;

    if (lineKey != null && isVirtualDragging() && !findElement(lineKey))
      scrollToItem?.(indexOf(lineKey));
  });

  useEffect(() => {
    if (draggedKey != null) {
      reordered.current =
        lineKey != null && isVirtualDragging()
          ? { key: draggedKey, index: indexOf(draggedKey) }
          : null;
      return;
    }

    if (!reordered.current) return;

    const { key, index: oldIndex, scrolled } = reordered.current;
    const element = findElement(key);
    const scroller = scrollerRef.current;
    const active = document.activeElement;
    // The table can have taken the focus the line lost to its scroller. On
    // Escape, and after the drop, focus that is elsewhere stays there.
    const isOurs =
      scrolled == null
        ? !active || active === document.body || active === scroller
        : active === element && scrolled === scrolledBy(scroller);
    const index = indexOf(key);

    reordered.current = null;
    if (!isOurs || index < 0) return;

    if (index !== oldIndex) {
      if (scrolled != null && element) {
        finishRowSlide(element);
        revealItem(element);
      } else {
        focusItem(key, index);
      }
    } else if (element) {
      if (scrolled == null) focusItem(key, index);
      reordered.current = {
        key,
        index,
        scrolled: scrolled ?? scrolledBy(scroller),
      };
    } else {
      scroller?.focus({ preventScroll: true });
    }
  });
}
