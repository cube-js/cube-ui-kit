import type { Key } from '@react-types/shared';
import type { Virtualizer } from '@tanstack/react-virtual';

/**
 * Where a focused row or cell comes to rest. Shared by the cell navigation
 * hook and `TableView`'s row focus, so a row reaches the same place whichever
 * of them owns focus.
 */

/**
 * The width, in px, of the fade on a side the table can scroll to
 * (`ScrollFadeStart` and `ScrollFadeEnd` in `styled.ts`). Focus comes to rest
 * clear of it.
 */
export const SCROLL_FADE_WIDTH = 32;

export function heightOf(elements: Iterable<Element>) {
  let height = 0;

  for (const element of elements)
    height += element.getBoundingClientRect().height;

  return height;
}

/**
 * The pinned rows at `edge`, or at both: they sit beside the body, in the
 * `<tbody>` that sticks to their edge, so walking the body never finds them.
 */
export function pinnedRowsBeside(body: HTMLElement, edge?: 'top' | 'bottom') {
  const group = edge ? `tbody[data-pinned="${edge}"]` : 'tbody[data-pinned]';

  return body.parentElement?.querySelectorAll(`:scope > ${group} > tr`) ?? [];
}

/**
 * How far to scroll `scroller` down (negative: up) to bring `element`, a row
 * or one of its cells, clear of everything stuck over the scrolling area: the
 * sticky header and the pinned rows. Sticky rows never leave the viewport, so
 * a pinned row, or a header row under a sticky header, needs none.
 */
export function rowRevealOffset(
  element: HTMLElement,
  scroller: HTMLElement,
  isHeaderSticky: boolean,
) {
  const row = element.tagName === 'TR' ? element : element.parentElement;
  const section = row?.parentElement;

  if (!row || !section) return 0;

  const isBody = section.tagName === 'TBODY';

  if (isBody ? row.hasAttribute('data-pinned') : isHeaderSticky) return 0;

  const top = scroller.getBoundingClientRect().top + scroller.clientTop;
  const head =
    isBody && isHeaderSticky
      ? (row.closest('table')?.tHead?.getBoundingClientRect().height ?? 0)
      : 0;
  const start =
    top + head + (isBody ? heightOf(pinnedRowsBeside(section, 'top')) : 0);
  const end =
    top +
    scroller.clientHeight -
    (isBody ? heightOf(pinnedRowsBeside(section, 'bottom')) : 0);
  const bounds = element.getBoundingClientRect();

  if (bounds.top < start || bounds.height > end - start)
    return bounds.top - start;

  return bounds.bottom > end ? bounds.bottom - end : 0;
}

/**
 * A scroll fade's width beside the pinned columns: none where the room between
 * them can't hold the fades of both sides, which would then cover all of it,
 * and the pinned columns too in less than one fade's width.
 */
export function scrollFadeWidth(room: number) {
  return room < 2 * SCROLL_FADE_WIDTH ? 0 : SCROLL_FADE_WIDTH;
}

/**
 * How far to scroll `scroller` along the inline axis (as a `scrollLeft` delta)
 * to bring `element`, in a column that scrolls, clear of the columns pinned to
 * either side and of the scroll fades beside them. It moves by the least
 * distance. An element too wide to clear both fades gets an even share of the
 * room that is left, and one wider than the room has its left edge clear.
 *
 * An end of the scroll has no fade, and the scroller stops there by itself. A
 * table that hides its fades for another reason, such as group rows, keeps the
 * same clearance.
 *
 * `bounds` is the part to bring clear, of a cell too wide to show whole.
 */
export function pinnedColumnsRevealOffset(
  element: Element,
  scroller: HTMLElement,
  pinnedStartWidth: number,
  pinnedEndWidth: number,
  bounds = element.getBoundingClientRect(),
) {
  const rtl = getComputedStyle(scroller).direction === 'rtl';
  const left = scroller.getBoundingClientRect().left + scroller.clientLeft;
  const room = scroller.clientWidth - pinnedStartWidth - pinnedEndWidth;
  const spare = room - bounds.width;
  const fade = scrollFadeWidth(room);
  const clearance = spare < 0 ? fade : Math.min(fade, spare / 2);
  const start = left + (rtl ? pinnedEndWidth : pinnedStartWidth) + clearance;
  const end = start + room - 2 * clearance;

  if (spare < 0 || bounds.left < start) return bounds.left - start;

  return bounds.right > end ? bounds.right - end : 0;
}

/**
 * Scrolls whatever holds the table, by the least distance, to show `element`:
 * the focus scroll that `preventScroll` turns off, which is all that scrolls
 * when the table has no height and so never overflows its own scroller. It
 * scrolls that scroller too, blind to the sticky header and pinned rows and
 * columns, so call it before clearing them there. That clearing moves the
 * element away from the scroller's edges, so it stays in view outside, unless
 * the page or panel cuts the table inside its sticky header or pinned rows.
 */
export function revealAroundTable(
  element: HTMLElement,
  behavior?: ScrollBehavior,
) {
  // jsdom, where consumers' tests focus rows and cells too, has none.
  element.scrollIntoView?.({
    block: 'nearest',
    inline: 'nearest',
    behavior,
  });
}

/**
 * The body row `key` names, while it is mounted. Only a row directly in the
 * body: a cell can hold a table whose rows have the same keys.
 */
export function findMountedRow(body: HTMLElement | null, key: Key) {
  return Array.from(
    body?.querySelectorAll<HTMLTableRowElement>(
      'tr[data-element="Row"][data-key]',
    ) ?? [],
  ).find(
    (element) =>
      element.dataset.key === String(key) && element.parentElement === body,
  );
}

/**
 * The two offsets a move to a row or cell goes through while the row window
 * lags behind the scroller: the one the window was picked for, and the one the
 * move left the scroller at.
 */
export type SettlingOffsets = readonly (number | null | undefined)[];

/**
 * Whether the row window was picked for another offset than the scroller's.
 * Rows measured as they mount move the scroller at once, but the virtualizer
 * reads its offset on the scroll event that follows. Until then it can unmount
 * the very rows on screen.
 */
export function isRowWindowBehind(
  virtualizer: Virtualizer<HTMLDivElement, Element>,
  scroller: HTMLElement | null,
) {
  return virtualizer.scrollOffset !== scroller?.scrollTop;
}

/** The offsets of a move that leaves the scroller where it stands now. */
export function moveOffsets(
  virtualizer: Virtualizer<HTMLDivElement, Element>,
  scroller: HTMLElement | null,
): SettlingOffsets {
  return [virtualizer.scrollOffset, scroller?.scrollTop];
}

/**
 * What to keep of a move once its row or cell has focus: the offsets it went
 * through while a render can still unmount it, or `null` when it is over.
 */
export function settlingOffsets(
  virtualizer: Virtualizer<HTMLDivElement, Element>,
  scroller: HTMLElement | null,
): SettlingOffsets | null {
  return isRowWindowBehind(virtualizer, scroller)
    ? moveOffsets(virtualizer, scroller)
    : null;
}

/**
 * Whether a move is to be repeated. Rows measured since can have moved the
 * scroller on, so a window still behind repeats it. At an offset the move did
 * not go through, the user has scrolled, and the scroll stays.
 */
export function isMoveUnsettled(
  offsets: SettlingOffsets | null,
  virtualizer: Virtualizer<HTMLDivElement, Element>,
  scroller: HTMLElement | null,
) {
  return (
    !!offsets?.includes(virtualizer.scrollOffset) &&
    isRowWindowBehind(virtualizer, scroller)
  );
}
