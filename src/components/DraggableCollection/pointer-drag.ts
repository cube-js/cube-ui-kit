import { getScrollParent } from '@react-aria/utils';
import { ListDropTargetDelegate } from 'react-aria';
import { isIOS, isWebKit } from 'react-aria/private/utils/platform';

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

/** The item whose key reads `key`: an attribute and an order hold only text. */
export function getItemByText(
  collection: Collection<Node<unknown>>,
  key: string,
) {
  return collection.getItem(key) ?? collection.getItem(Number(key));
}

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

  return Array.from(elements, ({ dataset: { key = '' } }) =>
    getItemByText(collection, key),
  ).filter((item) => item != null);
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
 * that scrolls, less what the window cuts off and what comes before the list and
 * sticks over it, such as a table's header. A table's pinned columns are in the
 * list, so they count as on view.
 */
function getView(list: Element, box: DOMRect, isRow: boolean) {
  let start = Math.max(isRow ? box.left : box.top, 0);
  let before = list.previousElementSibling;

  while (before) {
    if (getComputedStyle(before).position === 'sticky') {
      const rect = before.getBoundingClientRect();

      start = Math.max(start, isRow ? rect.right : rect.bottom);
    }

    before = before.previousElementSibling;
  }

  return {
    start,
    end: isRow
      ? Math.min(box.right, window.innerWidth)
      : Math.min(box.bottom, window.innerHeight),
  };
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
  // whenever the list moves under the pointer, also when something around the
  // box scrolls and moves both.
  return {
    clientX: rect.left + x + (clientX - rect.left) * 1e-6,
    clientY: rect.top + y + (clientY - rect.top) * 1e-6,
  };
}

/** How far a place in the box is into the scroll area at an edge, or 0. */
function getScrollStep(place: number, size: number) {
  if (place < SCROLL_EDGE) return place - SCROLL_EDGE;

  return Math.max(place - (size - SCROLL_EDGE), 0);
}

/**
 * Scrolls the box one step while the pointer is near its edge, as far as React
 * Aria does in a frame. For a `dragover` that nothing takes: React Aria stops
 * scrolling there, and WebKit on a Mac is where the browser doesn't scroll
 * either.
 */
function scrollWhereRefused(
  list: Element,
  { clientX, clientY }: { clientX: number; clientY: number },
  orientation: 'horizontal' | 'vertical',
) {
  if (!isWebKit() || isIOS()) return;

  const box = getScrollParent(list);
  const isRow = orientation === 'horizontal';
  const { overflowX, overflowY } = getComputedStyle(box);

  // As React Aria: not the page, nor a box that scrolls only the other way.
  if (!/auto|scroll/.test(isRow ? overflowX : overflowY)) return;

  const { width, height } = box.getBoundingClientRect();
  const rect = list.getBoundingClientRect();

  if (isRow) box.scrollLeft += getScrollStep(clientX - rect.left, width);
  else box.scrollTop += getScrollStep(clientY - rect.top, height);
}

/**
 * Hands React Aria its scroll point, and the drop target search the real one,
 * and scrolls where React Aria doesn't.
 */
function handleDragOver(
  event: DragEvent<FocusableElement>,
  onDragOver: DOMAttributes['onDragOver'],
  orientation: 'horizontal' | 'vertical',
) {
  pointer = { x: event.clientX, y: event.clientY };

  try {
    const point = getScrollPoint(event, orientation);

    onDragOver?.(withProps(event, point));

    if (event.dataTransfer.dropEffect === 'none')
      scrollWhereRefused(event.currentTarget, point, orientation);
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
 *   list that is past the end, so the list ran there. And it scrolls only while
 *   the item under the pointer takes the drop, so a target out of view could
 *   not be reached.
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
