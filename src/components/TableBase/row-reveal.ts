/**
 * Where a focused row or cell comes to rest. Shared by the cell navigation
 * hook and `TableView`'s row focus, so a row reaches the same place whichever
 * of them owns focus.
 */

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
 * How far to scroll `scroller` along the inline axis (as a `scrollLeft` delta)
 * to bring `element`, in a column that scrolls, clear of the columns pinned to
 * either side: by the least distance, or, when it is wider than the room
 * between them, with its left edge at the room's left edge.
 */
export function pinnedColumnsRevealOffset(
  element: Element,
  scroller: HTMLElement,
  pinnedStartWidth: number,
  pinnedEndWidth: number,
) {
  const rtl = getComputedStyle(scroller).direction === 'rtl';
  const left = scroller.getBoundingClientRect().left + scroller.clientLeft;
  const start = left + (rtl ? pinnedEndWidth : pinnedStartWidth);
  const end =
    left + scroller.clientWidth - (rtl ? pinnedStartWidth : pinnedEndWidth);
  const bounds = element.getBoundingClientRect();

  if (bounds.left < start || bounds.width > end - start)
    return bounds.left - start;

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
export function revealAroundTable(element: HTMLElement) {
  // jsdom, where consumers' tests focus rows and cells too, has none.
  element.scrollIntoView?.({ block: 'nearest', inline: 'nearest' });
}
