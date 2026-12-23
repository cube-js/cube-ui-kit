import { getScrollParent } from '@react-aria/utils';
import { ListDropTargetDelegate } from 'react-aria';

import type {
  Collection,
  DOMAttributes,
  FocusableElement,
  Node,
} from '@react-types/shared';
import type { DragEvent, RefObject } from 'react';
import type { DroppableCollectionOptions } from 'react-aria';

type DropTargetDelegate = DroppableCollectionOptions['dropTargetDelegate'];

/** How near an edge React Aria scrolls (`AUTOSCROLL_AREA_SIZE`), in pixels. */
const SCROLL_EDGE = 20;

/**
 * Where the pointer is on the page, while a `dragover` runs with a point made
 * for React Aria's scrolling. Events run one at a time, so one place holds it.
 */
let pointer: { x: number; y: number } | null = null;

/** The items on the page, in its order: a virtual window mounts only some. */
function getMountedItems(
  collection: Collection<Node<unknown>>,
  list: HTMLElement,
) {
  // The elements React Aria's delegate measures.
  const { collection: id } = list.dataset;
  const elements = list.querySelectorAll<HTMLElement>(
    id ? `[data-collection="${CSS.escape(id)}"]` : '[data-key]',
  );

  return Array.from(elements, ({ dataset: { key = '' } }) => {
    // The attribute holds text, whatever type the key is.
    return collection.getItem(key) ?? collection.getItem(Number(key));
  }).filter((item) => item != null);
}

/**
 * React Aria's search for the place under the pointer, among the mounted items
 * only. Over the whole collection it stops at the first item that a virtual
 * window left out, and walks every item on each pointer move.
 */
export function createDropTargetDelegate(
  collection: Collection<Node<unknown>>,
  listRef: RefObject<HTMLElement | null>,
  orientation: 'horizontal' | 'vertical',
): DropTargetDelegate {
  return {
    getDropTargetFromPoint(x, y, isValidDropTarget) {
      const list = listRef.current;

      if (!list) return null;

      const rect = list.getBoundingClientRect();

      return new ListDropTargetDelegate(
        getMountedItems(collection, list),
        listRef,
        { orientation },
      ).getDropTargetFromPoint(
        pointer ? pointer.x - rect.left : x,
        pointer ? pointer.y - rect.top : y,
        isValidDropTarget,
      );
    },
  };
}

/**
 * Where the part of the list on view starts and ends, in the page: the box
 * that scrolls, less what the window cuts off and what sticks over the list,
 * such as a table's header and pinned rows.
 */
function getView(list: Element, box: DOMRect, isRow: boolean) {
  const [startSide, endSide] = isRow
    ? (['left', 'right'] as const)
    : (['top', 'bottom'] as const);
  let start = Math.max(box[startSide], 0);
  let end = Math.min(
    box[endSide],
    isRow ? window.innerWidth : window.innerHeight,
  );
  let isAfterList = false;

  for (const sibling of list.parentElement?.children ?? []) {
    if (sibling === list) {
      isAfterList = true;
    } else if (getComputedStyle(sibling).position === 'sticky') {
      const rect = sibling.getBoundingClientRect();

      if (isAfterList) end = Math.min(end, rect[startSide]);
      else start = Math.max(start, rect[endSide]);
    }
  }

  return { start, end };
}

/**
 * The pointer's place on the scale React Aria compares with the box's size:
 * as far from the box's start or end as it is from the nearer end of the view.
 */
function getPlaceInBox(
  point: number,
  view: { start: number; end: number },
  size: number,
) {
  const fromStart = point - view.start;
  const fromEnd = view.end - point;

  return fromStart < fromEnd ? fromStart : size - fromEnd;
}

/** A place React Aria never scrolls from, for the axis the list doesn't use. */
function getRestPlace(size: number) {
  // In a box thinner than its two edges, every number is near one of them, and
  // React Aria would never stop. `NaN` is near none, but it is also never the
  // point of the last `dragover`, so elsewhere it would cost a search for each
  // one under a still pointer.
  return size > SCROLL_EDGE * 2 + 1 ? size / 2 : NaN;
}

/** The event with some of its properties replaced. */
function withProps<E extends DragEvent>(event: E, props: Partial<DragEvent>) {
  // Not a copy: stopping it stops the event itself.
  return new Proxy(event, {
    get: (target, name) =>
      Reflect.get(Object.hasOwn(props, name) ? props : target, name),
  });
}

/** The point to hand React Aria for a `dragover` over a list. */
function getScrollPoint(
  { clientX, clientY, currentTarget }: DragEvent,
  orientation: 'horizontal' | 'vertical',
) {
  const box = getScrollParent(currentTarget).getBoundingClientRect();
  const rect = currentTarget.getBoundingClientRect();
  const isRow = orientation === 'horizontal';
  const view = getView(currentTarget, box, isRow);
  const x = isRow
    ? getPlaceInBox(clientX, view, box.width)
    : getRestPlace(box.width);
  const y = isRow
    ? getRestPlace(box.height)
    : getPlaceInBox(clientY, view, box.height);

  // The place in the list, too small a part to matter, makes this a new point
  // when the list moves under a still pointer.
  return {
    clientX: rect.left + x + (clientX - rect.left) * 1e-6,
    clientY: rect.top + y + (clientY - rect.top) * 1e-6,
  };
}

/** Hands React Aria its scroll point, and the drop target search the real one. */
function handleDragOver(
  event: DragEvent<FocusableElement>,
  onDragOver: DOMAttributes['onDragOver'],
  orientation: 'horizontal' | 'vertical',
) {
  pointer = { x: event.clientX, y: event.clientY };

  try {
    onDragOver?.(withProps(event, getScrollPoint(event, orientation)));
  } finally {
    pointer = null;
  }
}

/**
 * React Aria's drop handlers, made to work in a list that scrolls and mounts
 * only some of its items:
 *
 * - In WebKit on a Mac, React Aria scrolls the box around the list, but
 *   compares the box's size with the pointer's place in the list. In a scrolled
 *   list that is past the end, so the list ran there.
 * - It skips a `dragover` at the point of the last one, so the drop didn't
 *   follow a scroll under a still pointer.
 * - It counts the elements the pointer is over, and one that a scroll unmounts
 *   leaves without telling the list, so the target stayed after the drag left.
 */
export function getScrolledListDropProps(
  { onDragEnter, onDragOver, onDragLeave }: DOMAttributes,
  orientation: 'horizontal' | 'vertical',
) {
  return {
    onDragEnter(event: DragEvent<FocusableElement>) {
      const { target, currentTarget } = event;

      onDragEnter?.(event);

      // Leaving the list itself has React Aria forget the unmounted elements.
      // The one just entered still counts, so the drag stays in the list.
      if (target !== currentTarget)
        onDragLeave?.(withProps(event, { target: currentTarget }));
    },
    onDragOver: (event: DragEvent<FocusableElement>) =>
      handleDragOver(event, onDragOver, orientation),
  };
}
