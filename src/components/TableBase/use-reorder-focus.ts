import { useEffect, useRef } from 'react';
import { isVirtualDragging } from 'react-aria/private/dnd/DragManager';

import type { Key } from '@react-types/shared';
import type { RefObject } from 'react';
import type {
  DraggableCollectionState,
  DroppableCollectionState,
} from 'react-stately';

export interface UseReorderFocusOptions {
  /** The rows' or the columns' drag, while they can be dragged. */
  dragState: DraggableCollectionState | undefined;
  dropState: DroppableCollectionState | undefined;
  scrollerRef: RefObject<HTMLElement | null>;
  /** The item's place in the order, or -1. */
  indexOf: (key: Key) => number;
  /** The item's row or header cell, while it is mounted. */
  findElement: (key: Key) => HTMLElement | null | undefined;
  /** Moves focus to the item, and brings it into view. */
  focusItem: (key: Key, index: number) => void;
  /** Scrolls to an item the virtual window hasn't mounted. */
  scrollToItem?: (index: number) => void;
  /** Leaves focus on the scroller for an item that isn't mounted. */
  parkFocus?: (key: Key, index: number) => void;
}

/**
 * Focus in a keyboard reorder. While the drag runs, React Aria focuses the drop
 * line, which this scrolls to when a key jumps past the virtual window. The
 * line unmounts with the drop, and focus with it, so this gives focus to the
 * item that was picked up.
 *
 * The new order can come with the drop or later. Until it does, focus waits on
 * the item in its old place, and follows it from there. An item the virtual
 * window let go of with the drop is not followed: focus waits on the scroller,
 * and the view stays where the drop was made.
 *
 * A pointer drag leaves focus alone, a drop onto an item leaves it on that
 * item, and on Escape React Aria puts it back on the dragged one.
 */
export function useReorderFocus({
  dragState,
  dropState,
  scrollerRef,
  indexOf,
  findElement,
  focusItem,
  scrollToItem,
  parkFocus,
}: UseReorderFocusOptions) {
  const draggedKey = dragState?.draggedKey ?? null;
  const target = dropState?.target;
  const lineKey =
    target?.type === 'item' && target.dropPosition !== 'on' ? target.key : null;
  const shownLineKey = useRef<Key | null>(null);
  const reordered = useRef<{
    key: Key;
    index: number;
    isDropped: boolean;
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
          ? { key: draggedKey, index: indexOf(draggedKey), isDropped: false }
          : null;
      return;
    }

    if (!reordered.current) return;

    const { key, index: oldIndex, isDropped } = reordered.current;
    const element = findElement(key);
    const active = document.activeElement;
    const isOnItem = element != null && element === active;
    // The table can have taken the focus the line lost to its scroller.
    const isLost =
      !active || active === document.body || active === scrollerRef.current;

    reordered.current = null;

    // After the drop's own commit, focus elsewhere is the user's.
    if (!isOnItem && (isDropped || !isLost)) return;

    const index = indexOf(key);

    if (index < 0) return;

    if (index !== oldIndex) {
      // One still sliding to its new place would be revealed at the old one.
      element?.getAnimations?.().forEach((slide) => slide.finish());
      focusItem(key, index);
    } else if (element) {
      reordered.current = { key, index, isDropped: true };
      if (!isOnItem) focusItem(key, index);
    } else {
      parkFocus?.(key, index);
    }
  });
}
