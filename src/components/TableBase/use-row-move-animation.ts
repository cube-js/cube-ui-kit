import { useLayoutEffect, useRef } from 'react';

import type { RefObject } from 'react';

/** Names a row's slide among the row's other animations. */
const ROW_MOVE_ID = 'row-move';

/** How long a slide takes, in ms. */
export const ROW_MOVE_DURATION = 200;

export interface UseRowMoveAnimationOptions<T> {
  isEnabled: boolean;
  /** Every row of the body in order, the ones a virtual window leaves out too. */
  rows: readonly T[];
  getRowKey: (row: T, index: number) => string | number;
  /** The `<tbody>` the rows live in. */
  bodyRef: RefObject<HTMLTableSectionElement | null>;
  scrollerRef: RefObject<HTMLElement | null>;
}

interface MountedRow {
  element: HTMLTableRowElement;
  top: number;
  height: number;
}

/** What a commit left on screen, for the next one to slide from. */
interface Snapshot<T> {
  rows: readonly T[];
  /** Each row's index by its key, in row order. */
  order: Map<string, number>;
  mounted: Map<string, MountedRow>;
}

/**
 * Puts a row that is still sliding at its new place, for a reveal to measure.
 * Its other animations are left alone: an endless one can't be finished.
 */
export function finishRowSlide(row: HTMLElement) {
  // jsdom has no `getAnimations`.
  for (const animation of row.getAnimations?.() ?? [])
    if (animation.id === ROW_MOVE_ID) animation.finish();
}

/** Matches `DisplayTransition`'s check, which is the kit's existing precedent. */
function prefersReducedMotion() {
  return (
    typeof window !== 'undefined' &&
    Boolean(window.matchMedia?.('(prefers-reduced-motion: reduce)')?.matches)
  );
}

function readMountedRows(body: HTMLElement) {
  const mounted = new Map<string, MountedRow>();

  for (const element of body.querySelectorAll<HTMLTableRowElement>(
    ':scope > tr[data-element="Row"][data-key]',
  )) {
    // `offsetTop`, not `getBoundingClientRect()`: it is relative to the
    // scroller's content, so scrolling does not read as movement, and a slide
    // that is still playing does not change it.
    mounted.set(element.dataset.key!, {
      element,
      top: element.offsetTop,
      height: element.offsetHeight,
    });
  }

  return mounted;
}

/** Whether any two rows both orders hold have swapped sides. */
function isReordered(before: Map<string, number>, after: Map<string, number>) {
  let last = -1;

  for (const key of after.keys()) {
    const index = before.get(key);

    if (index === undefined) continue;
    if (index < last) return true;
    last = index;
  }

  return false;
}

/**
 * Where a row is: its offset, or an infinity on the side of the virtual window
 * it is on. `undefined` for a row the data doesn't hold.
 */
function placeOf<T>(key: string, { order, mounted }: Snapshot<T>) {
  const index = order.get(key);

  if (index === undefined) return undefined;

  const [firstKey] = mounted.keys();

  return (
    mounted.get(key)?.top ??
    (index < (order.get(firstKey) ?? 0) ? -Infinity : Infinity)
  );
}

/**
 * Lays rows React has just unmounted over the table, in a copy of it that only
 * paints: nothing can focus, press or read it. The rows are copies too. Focus
 * recovery looks at whether the row that had focus is still in the document.
 */
function mountLeavingRows(
  body: HTMLTableSectionElement,
  rows: HTMLTableRowElement[],
) {
  const table = body.closest('table')!;
  const layer = table.cloneNode() as HTMLTableElement;
  const layerBody = body.cloneNode() as HTMLTableSectionElement;

  for (const columns of table.querySelectorAll(':scope > colgroup'))
    layer.append(columns.cloneNode(true));

  layer.inert = true;
  layer.ariaHidden = 'true';
  layer.style.position = 'absolute';
  layer.style.top = '0';
  layer.style.insetInlineStart = '0';
  layer.style.background = 'none';
  layerBody.append(...rows);
  layer.append(layerBody);
  table.after(layer);

  return layer;
}

/**
 * Plays every row in view from its place in one snapshot to that in the next.
 * Returns the layer the leaving rows are in, if any.
 */
function slideRows<T>(
  body: HTMLTableSectionElement,
  scroller: HTMLElement,
  before: Snapshot<T>,
  after: Snapshot<T>,
) {
  // The part of the scroller the window shows: a table with no height of its
  // own never scrolls, and all its rows are mounted.
  const { top } = scroller.getBoundingClientRect();
  const viewTop = scroller.scrollTop + Math.max(0, -top);
  const viewBottom =
    scroller.scrollTop + Math.min(scroller.clientHeight, innerHeight - top);
  const slides: {
    element: HTMLTableRowElement;
    from: number;
    to: number;
    isLeaving: boolean;
  }[] = [];

  for (const [key, { element, height }] of new Map([
    ...before.mounted,
    ...after.mounted,
  ])) {
    const from = placeOf(key, before);
    const to = placeOf(key, after);

    if (from === undefined || to === undefined || from === to) continue;

    const clamp = (place: number) =>
      Math.min(Math.max(place, viewTop - height), viewBottom);
    const isInView = (place: number) =>
      place > viewTop - height && place < viewBottom;

    if (!isInView(from) && !isInView(to)) continue;

    const isLeaving = !after.mounted.has(key);

    slides.push({
      element: isLeaving
        ? (element.cloneNode(true) as HTMLTableRowElement)
        : element,
      from: clamp(from),
      to: clamp(to),
      isLeaving,
    });
  }

  const leaving = slides.filter(({ isLeaving }) => isLeaving);
  const layer = leaving.length
    ? mountLeavingRows(
        body,
        leaving.map(({ element }) => element),
      )
    : null;

  // Read together, before the first animation starts, and only now: a leaving
  // row's own place is the one it has in the layer.
  const offsets = slides.map(({ element }) => element.offsetTop);

  slides.forEach(({ element, from, to, isLeaving }, index) => {
    const slide = element.animate(
      [from, to].map((place, step) => ({
        transform: `translateY(${place - offsets[index]}px)`,
        // The leaving rows are on top, so they clear the way for the others.
        ...(isLeaving && { opacity: 1 - step }),
      })),
      { id: ROW_MOVE_ID, duration: ROW_MOVE_DURATION, easing: 'ease-out' },
    );

    // They all end together, and before the frame that would paint them back.
    if (isLeaving) slide.onfinish = () => layer?.remove();
  });

  return layer;
}

/**
 * Slides rows to their new places when their order changes.
 *
 * FLIP: each row plays from the place the previous commit left it at to its
 * place in this one. The DOM is already correct the whole time, only the paint
 * is behind, so a test or a screen reader sees the new order immediately, and
 * nothing has to be delayed or double-rendered.
 *
 * Sorting a table otherwise teleports every row at once, and the eye has no way
 * to follow a particular one to where it went. The whole value is in tracking
 * one row, which is why this animates positions rather than cross-fading.
 *
 * **Only a reorder.** Positions shift for all sorts of reasons that are not a
 * row moving: the column widths resolving after the first measure, the
 * virtualizer measuring, a scrollbar appearing, a filter, a page turn. The rows
 * that were there before and still are keep their relative order through all of
 * them, and a sort does not.
 *
 * **Only what is in view.** Both places are clamped to just outside the visible
 * part of the scroller, so a row that comes from further away, or that the
 * virtual window had not mounted, slides in from the edge it was beyond, and
 * one that goes there slides out. A virtual window shares few rows with the one
 * before a sort, often none, so without the rows it unmounts the old ones would
 * be gone at once and the new ones would slide over an empty table.
 *
 * Web Animations rather than inline styles: a render while the rows slide
 * leaves them alone, and an animation that ends leaves nothing behind.
 */
export function useRowMoveAnimation<T>({
  isEnabled,
  rows,
  getRowKey,
  bodyRef,
  scrollerRef,
}: UseRowMoveAnimationOptions<T>) {
  const snapshotRef = useRef<Snapshot<T> | null>(null);
  const layerRef = useRef<HTMLElement | null>(null);

  // No dependency array: positions are captured after every enabled commit,
  // because any of them may be the one a reorder starts from.
  useLayoutEffect(() => {
    const body = bodyRef.current;
    const scroller = scrollerRef.current;

    // jsdom, where consumers' tests sort tables too, has no `animate`.
    if (!isEnabled || !body?.animate || !scroller || prefersReducedMotion()) {
      // Enabling starts a fresh snapshot; disabled frames need no geometry.
      snapshotRef.current = null;
      return;
    }

    const before = snapshotRef.current;
    const after: Snapshot<T> = {
      rows,
      order:
        before?.rows === rows
          ? before.order
          : new Map(
              rows.map((row, index) => [String(getRowKey(row, index)), index]),
            ),
      mounted: readMountedRows(body),
    };

    snapshotRef.current = after;

    // No rows on one side is a load's skeleton or an empty table.
    if (
      before?.mounted.size &&
      after.mounted.size &&
      before.rows !== rows &&
      isReordered(before.order, after.order)
    ) {
      layerRef.current?.remove();
      layerRef.current = slideRows(body, scroller, before, after);
    }
  });
}
