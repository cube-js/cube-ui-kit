import { getInteractionModality } from '@react-aria/interactions';
import { useLayoutEffect, useRef, useState } from 'react';

import { selectionRowKey } from './types';

import type { Key } from '@react-types/shared';
import type { VirtualItem, Virtualizer } from '@tanstack/react-virtual';
import type {
  FocusEvent as ReactFocusEvent,
  KeyboardEvent as ReactKeyboardEvent,
  RefObject,
} from 'react';
import type { CubeTableColumnLayout, CubeTableRowSection } from './types';
import type { useCellSelection } from './use-cell-selection';

/**
 * A cell in the grid's keyboard order: a body or pinned row's cell, keyed by
 * its range identity (`selectionRowKey`), or a leaf header cell, whose `rowKey`
 * is `null`.
 */
export interface CubeTableNavCell {
  rowKey: Key | null;
  columnKey: string;
}

export interface UseCellNavigationOptions<T> {
  /** Navigation is on while cell selection is, in a flat table. */
  cellSelection: ReturnType<typeof useCellSelection<T>> | null | undefined;
  /** Tree rows keep React Aria's row focus. */
  isTree: boolean;
  /** Columns in display order (pinned ones at the edges) and pinned widths. */
  layout: CubeTableColumnLayout<T>;
  hasHeader: boolean;
  isHeaderSticky: boolean;
  /** The body rows as rendered: empty while an error or skeleton replaces them. */
  rows: readonly T[];
  rowKeys?: readonly Key[];
  getRowKey: (row: T, index: number) => Key;
  pinnedTopRows?: readonly T[];
  pinnedBottomRows?: readonly T[];
  /** The row virtualizer and its mounted items, while it windows the body. */
  virtualizer: Virtualizer<HTMLDivElement, Element>;
  virtualItems: readonly VirtualItem[];
  isVirtualized: boolean;
  /** Virtual item index of each record, when section rows sit between them. */
  recordIndices?: readonly number[];
  /** The column window's body segments: a column, or a spacer for omitted ones. */
  columnSegments: readonly { column?: { key: string } }[];
  scrollerRef: RefObject<HTMLDivElement | null>;
  bodyRef: RefObject<HTMLTableSectionElement | null>;
}

/** The record behind a navigation row. */
export interface CubeTableNavRow<T> {
  row: T;
  rowIndex: number;
  /** The consumer's own key, not the range identity. */
  rowKey: Key;
  section: CubeTableRowSection;
}

const MOVE_KEYS = new Set([
  'ArrowUp',
  'ArrowDown',
  'ArrowLeft',
  'ArrowRight',
  'Home',
  'End',
  'PageUp',
  'PageDown',
]);

/** The first column a cell's span starts at, and how many it covers. */
function cellSpan(cell: Element) {
  const start = Number(cell.getAttribute('aria-colindex'));
  const span =
    Number(cell.getAttribute('aria-colspan')) ||
    (cell as HTMLTableCellElement).colSpan ||
    1;

  return { start, end: start + span };
}

/**
 * The cell of `row` whose span covers the column at `ariaColIndex`. Read from
 * the row's rendered cells rather than assumed one per column, so a row that
 * renders one cell across several columns is navigable too. Window spacers
 * carry no `aria-colindex` and never match.
 */
function cellCovering(row: Element, ariaColIndex: number) {
  for (const cell of Array.from(row.children)) {
    if (!cell.hasAttribute('aria-colindex')) continue;

    const { start, end } = cellSpan(cell);

    if (ariaColIndex >= start && ariaColIndex < end) return cell as HTMLElement;
  }

  return null;
}

function heightOf(elements: Iterable<Element>) {
  let height = 0;

  for (const element of elements)
    height += element.getBoundingClientRect().height;

  return height;
}

/**
 * Keyboard navigation between cells: the ARIA grid pattern's one roving tab
 * stop across body and leaf header cells, arrow keys, Home/End, Ctrl+Home/End
 * and Page Up/Down, with the cell selection following the active cell.
 *
 * The active cell is logical, not a DOM node: it is keyed by row and column
 * identity, so it survives the row and column windows unmounting it, and a
 * move onto a cell that is not mounted scrolls it in and focuses it once it
 * mounts — the same shape `TableView`'s flat row focus has.
 */
export function useCellNavigation<T>({
  cellSelection,
  isTree,
  layout,
  hasHeader,
  isHeaderSticky,
  rows,
  rowKeys,
  getRowKey,
  pinnedTopRows = [],
  pinnedBottomRows = [],
  virtualizer,
  virtualItems,
  isVirtualized,
  recordIndices,
  columnSegments,
  scrollerRef,
  bodyRef,
}: UseCellNavigationOptions<T>) {
  const isEnabled = !isTree && !!cellSelection?.isEnabled;
  const { columns, pinnedStartWidth, pinnedEndWidth } = layout;
  const [activeCell, setActiveCell] = useState<CubeTableNavCell | null>(null);
  // A move whose cell was not mounted yet, completed after the windows catch up.
  const pendingRef = useRef<CubeTableNavCell | null>(null);
  // The cell this hook last focused, to notice a window unmounting it.
  const ownedRef = useRef<HTMLElement | null>(null);
  // Set while focus parks on the scroller, which must not bounce it back.
  const isParkingRef = useRef(false);

  // Structural columns are chrome a range already leaves out: the row number,
  // the checkbox and the row-menu button.
  const navColumns = columns.filter((column) => !column.isStructural);
  // Pinned rows are keyed by their section too, as the range keys them: the
  // same record is routinely pinned at both edges.
  const pinnedTopKeys = pinnedTopRows.map((row, index) =>
    selectionRowKey('pinnedTop', getRowKey(row, index)),
  );
  const pinnedBottomKeys = pinnedBottomRows.map((row, index) =>
    selectionRowKey('pinnedBottom', getRowKey(row, index)),
  );
  const pinnedTopCount = pinnedTopKeys.length;
  const bodyRowCount = rows.length;
  const rowCount = pinnedTopCount + bodyRowCount + pinnedBottomKeys.length;
  const firstRow = hasHeader ? -1 : 0;

  function bodyKeyAt(index: number) {
    return rowKeys?.[index] ?? getRowKey(rows[index], index);
  }

  function bodyIndexOf(key: Key) {
    return rowKeys
      ? rowKeys.indexOf(key)
      : rows.findIndex((row, index) => getRowKey(row, index) === key);
  }

  function isBodyRowMounted(index: number) {
    if (!isVirtualized) return true;

    const item = recordIndices?.[index] ?? index;

    return virtualItems.some((virtualItem) => virtualItem.index === item);
  }

  function isColumnMounted(columnKey: string) {
    return columnSegments.some((segment) => segment.column?.key === columnKey);
  }

  /**
   * One immediate offset, as a flat row move does: TanStack's `scrollToIndex`
   * retries every superseded destination, and the pending focus completes
   * against the latest mounted window instead.
   */
  function scrollToBodyRow(index: number) {
    if (!isVirtualized) return;

    const offset = virtualizer.getOffsetForIndex(
      recordIndices?.[index] ?? index,
      'auto',
    )?.[0];

    if (offset != null) virtualizer.scrollToOffset(offset);
  }

  /** The record behind a navigation row, by its range identity. */
  function rowAt(rowKey: Key): CubeTableNavRow<T> | null {
    const index = rowIndexOf(rowKey);

    if (index < 0) return null;
    if (index < pinnedTopCount) {
      const row = pinnedTopRows[index];

      return {
        row,
        rowIndex: index,
        rowKey: getRowKey(row, index),
        section: 'pinnedTop',
      };
    }

    const bodyIndex = index - pinnedTopCount;

    if (bodyIndex < bodyRowCount) {
      return {
        row: rows[bodyIndex],
        rowIndex: bodyIndex,
        rowKey: bodyKeyAt(bodyIndex),
        section: 'body',
      };
    }

    const bottomIndex = bodyIndex - bodyRowCount;
    const row = pinnedBottomRows[bottomIndex];

    return {
      row,
      rowIndex: bottomIndex,
      rowKey: getRowKey(row, bottomIndex),
      section: 'pinnedBottom',
    };
  }

  /** The row at a navigation index: -1 is the header row. */
  function rowKeyAt(index: number): Key | null {
    if (index < 0) return null;
    if (index < pinnedTopCount) return pinnedTopKeys[index];
    if (index < pinnedTopCount + bodyRowCount)
      return bodyKeyAt(index - pinnedTopCount);

    return pinnedBottomKeys[index - pinnedTopCount - bodyRowCount];
  }

  /** The navigation index of a row, or `-2` when it is gone. */
  function rowIndexOf(rowKey: Key | null) {
    if (rowKey == null) return hasHeader ? -1 : -2;

    const top = pinnedTopKeys.indexOf(rowKey);

    if (top >= 0) return top;

    const body = bodyIndexOf(rowKey);

    if (body >= 0) return pinnedTopCount + body;

    const bottom = pinnedBottomKeys.indexOf(rowKey);

    return bottom >= 0 ? pinnedTopCount + bodyRowCount + bottom : -2;
  }

  function columnIndexOf(columnKey: string) {
    return navColumns.findIndex((column) => column.key === columnKey);
  }

  function isValid(cell: CubeTableNavCell | null): cell is CubeTableNavCell {
    return (
      cell != null &&
      rowIndexOf(cell.rowKey) >= firstRow &&
      columnIndexOf(cell.columnKey) >= 0
    );
  }

  // Tab enters at the last active cell, or at the first cell: the first body
  // cell, or the first header cell of a table with no rows.
  const tabStop: CubeTableNavCell | null = !isEnabled
    ? null
    : isValid(activeCell)
      ? activeCell
      : navColumns.length && (rowCount || hasHeader)
        ? { rowKey: rowKeyAt(rowCount ? 0 : -1), columnKey: navColumns[0].key }
        : null;

  function isMounted(cell: CubeTableNavCell) {
    if (cell.rowKey == null) return true;

    const index = rowIndexOf(cell.rowKey);
    const isBody =
      index >= pinnedTopCount && index < pinnedTopCount + bodyRowCount;

    return (
      (!isBody || isBodyRowMounted(index - pinnedTopCount)) &&
      isColumnMounted(cell.columnKey)
    );
  }

  /**
   * The scroller stands in as the tab stop while the windows have unmounted
   * the active cell, and forwards focus to it.
   */
  const isScrollerTabStop = tabStop != null && !isMounted(tabStop);

  function isTabStop(rowKey: Key | null, columnKey: string) {
    return (
      tabStop != null &&
      !isScrollerTabStop &&
      tabStop.rowKey === rowKey &&
      tabStop.columnKey === columnKey
    );
  }

  function activate(rowKey: Key | null, columnKey: string) {
    setActiveCell((current) =>
      current?.rowKey === rowKey && current.columnKey === columnKey
        ? current
        : { rowKey, columnKey },
    );
  }

  /** Props for a cell in the keyboard order: its tab stop and focus tracking. */
  function cellProps(rowKey: Key | null, columnKey: string) {
    if (!isEnabled) return undefined;

    return {
      tabIndex: isTabStop(rowKey, columnKey) ? 0 : -1,
      // Pointer focus, Tab and a programmatic move all land here, so this is
      // what keeps the logical cell in step with the focused one.
      onFocus: (event: ReactFocusEvent<HTMLElement>) => {
        ownedRef.current = event.currentTarget;
        activate(rowKey, columnKey);
      },
    };
  }

  function findRow(rowKey: Key) {
    const body = bodyRef.current;

    if (!body) return null;

    const index = rowIndexOf(rowKey);

    if (index < 0) return null;
    if (index < pinnedTopCount)
      return body.querySelectorAll(':scope > tr[data-pinned="top"]')[index];
    if (index >= pinnedTopCount + bodyRowCount)
      return body.querySelectorAll(':scope > tr[data-pinned="bottom"]')[
        index - pinnedTopCount - bodyRowCount
      ];

    const key = String(rowKey);

    return (
      Array.from(
        body.querySelectorAll<HTMLElement>(
          ':scope > tr[data-element="Row"][data-key]',
        ),
      ).find((row) => row.dataset.key === key) ?? null
    );
  }

  function findCell(cell: CubeTableNavCell): HTMLElement | null {
    if (cell.rowKey == null) {
      return (
        Array.from(
          scrollerRef.current?.querySelectorAll<HTMLElement>(
            'thead th[data-element="HeaderCell"]',
          ) ?? [],
        ).find((element) => element.dataset.key === cell.columnKey) ?? null
      );
    }

    const column = navColumns[columnIndexOf(cell.columnKey)];
    const row = findRow(cell.rowKey);

    return column && row ? cellCovering(row, column.ariaColIndex) : null;
  }

  function isRtl(scroller: HTMLElement) {
    return getComputedStyle(scroller).direction === 'rtl';
  }

  /**
   * Scrolls a mounted cell clear of everything that sits over the scrolling
   * area: the sticky header, pinned rows and pinned columns.
   */
  function reveal(cell: HTMLElement) {
    const scroller = scrollerRef.current;

    if (!scroller) return;

    const viewport = scroller.getBoundingClientRect();
    const bounds = cell.getBoundingClientRect();
    const rtl = isRtl(scroller);
    const left = viewport.left + scroller.clientLeft;
    const top = viewport.top + scroller.clientTop;
    let dx = 0;
    let dy = 0;

    if (!cell.hasAttribute('data-pin')) {
      const start = left + (rtl ? pinnedEndWidth : pinnedStartWidth);
      const end =
        left + scroller.clientWidth - (rtl ? pinnedStartWidth : pinnedEndWidth);

      if (bounds.left < start || bounds.width > end - start)
        dx = bounds.left - start;
      else if (bounds.right > end) dx = bounds.right - end;
    }

    const row = cell.parentElement;
    const section = row?.parentElement;
    const isBody = section?.tagName === 'TBODY';
    // Sticky rows never leave the viewport: pinned rows, and a sticky header.
    const isSticky = isBody ? row!.hasAttribute('data-pinned') : isHeaderSticky;

    if (section && !isSticky) {
      const head =
        isBody && isHeaderSticky
          ? (row!.closest('table')?.tHead?.getBoundingClientRect().height ?? 0)
          : 0;
      const start =
        top +
        head +
        (isBody
          ? heightOf(section.querySelectorAll(':scope > tr[data-pinned="top"]'))
          : 0);
      const end =
        top +
        scroller.clientHeight -
        (isBody
          ? heightOf(
              section.querySelectorAll(':scope > tr[data-pinned="bottom"]'),
            )
          : 0);

      if (bounds.top < start || bounds.height > end - start)
        dy = bounds.top - start;
      else if (bounds.bottom > end) dy = bounds.bottom - end;
    }

    if (dx || dy) scroller.scrollBy({ left: dx, top: dy });
  }

  /**
   * Scrolls a column the column window has not mounted into view, from the
   * resolved widths, so the window mounts it on the scroll that follows.
   */
  function revealColumn(columnKey: string) {
    const scroller = scrollerRef.current;
    const index = columns.findIndex((column) => column.key === columnKey);
    const column = columns[index];

    if (!scroller || !column || column.pin || column.width == null) return;

    let start = 0;

    for (let i = 0; i < index; i++) start += columns[i].width ?? 0;

    const end = start + column.width;
    const rtl = isRtl(scroller);
    const offset = Math.abs(scroller.scrollLeft);
    let next = offset;

    if (start < offset + pinnedStartWidth) next = start - pinnedStartWidth;
    else if (end > offset + scroller.clientWidth - pinnedEndWidth)
      next = end - scroller.clientWidth + pinnedEndWidth;

    if (next !== offset) scroller.scrollLeft = rtl ? -next : next;
  }

  /** Parks focus on the scroller without scrolling or bouncing it back. */
  function park() {
    ownedRef.current = null;
    isParkingRef.current = true;
    scrollerRef.current?.focus({ preventScroll: true });
    isParkingRef.current = false;
  }

  function focusCell(cell: CubeTableNavCell) {
    const element = findCell(cell);

    if (element && isMounted(cell)) {
      pendingRef.current = null;
      ownedRef.current = element;
      element.focus({ preventScroll: true });
      reveal(element);

      return;
    }

    pendingRef.current = cell;

    const index = rowIndexOf(cell.rowKey);

    if (index >= pinnedTopCount && index < pinnedTopCount + bodyRowCount) {
      scrollToBodyRow(index - pinnedTopCount);
    }

    if (cell.rowKey != null) revealColumn(cell.columnKey);
  }

  /** Moves the active cell, the selection with it, and focus after both. */
  function moveTo(
    from: CubeTableNavCell,
    next: CubeTableNavCell,
    extend: boolean,
  ) {
    activate(next.rowKey, next.columnKey);

    if (next.rowKey != null && cellSelection) {
      if (extend && cellSelection.mode === 'range') {
        // Nothing selected yet: the range grows from the cell Shift left.
        if (!cellSelection.range && from.rowKey != null) {
          cellSelection.select(from.rowKey, from.columnKey);
        }
        cellSelection.extendTo(next.rowKey, next.columnKey);
      } else if (cellSelection.canSelectCell(next.rowKey, next.columnKey)) {
        cellSelection.select(next.rowKey, next.columnKey);
      } else {
        // A vetoed cell takes focus but no selection; a range left behind it
        // would no longer follow the active cell.
        cellSelection.clear();
      }
    }

    focusCell(next);
  }

  /** Rows a Page Up or Page Down moves: as many as the body shows. */
  function pageSize(current: HTMLElement | null) {
    const scroller = scrollerRef.current;
    const body = bodyRef.current;

    if (!scroller || !body) return 1;

    const head = scroller.querySelector('thead')?.getBoundingClientRect();
    const pinned = heightOf(body.querySelectorAll(':scope > tr[data-pinned]'));
    const rowHeight =
      current?.closest('tr')?.getBoundingClientRect().height ||
      body.querySelector(':scope > tr')?.getBoundingClientRect().height ||
      1;

    return Math.max(
      1,
      Math.floor(
        (scroller.clientHeight - (head?.height ?? 0) - pinned) / rowHeight,
      ),
    );
  }

  /**
   * Handles a navigation key from a cell, or from the scroller while focus is
   * parked there. Returns whether it moved. Keys from a control inside a cell
   * (a resize handle, a link, a field) stay with that control.
   */
  function handleKeyDown(event: ReactKeyboardEvent): boolean {
    if (!isEnabled || !tabStop || event.defaultPrevented) return false;
    if (!MOVE_KEYS.has(event.key) || event.altKey) return false;

    const target = event.target as HTMLElement;
    const scroller = scrollerRef.current;

    if (
      target !== scroller &&
      target.tagName !== 'TD' &&
      target.tagName !== 'TH'
    )
      return false;

    const isMod = event.ctrlKey || event.metaKey;

    if (isMod && event.key !== 'Home' && event.key !== 'End') return false;

    const current = tabStop;
    const row = rowIndexOf(current.rowKey);
    const column = columnIndexOf(current.columnKey);
    const lastRow = rowCount - 1;
    const lastColumn = navColumns.length - 1;
    const element = findCell(current);
    const rtl = scroller ? isRtl(scroller) : false;
    let nextRow = row;
    let nextColumn = column;

    // Horizontal steps start past the focused cell's whole span.
    const span = element
      ? cellSpan(element)
      : {
          start: navColumns[column].ariaColIndex,
          end: navColumns[column].ariaColIndex + 1,
        };
    const after = navColumns.findIndex(
      (candidate) => candidate.ariaColIndex >= span.end,
    );
    const before = navColumns.findLastIndex(
      (candidate) => candidate.ariaColIndex < span.start,
    );

    switch (event.key) {
      case 'ArrowDown':
        nextRow = Math.min(row + 1, lastRow);
        break;
      case 'ArrowUp':
        nextRow = Math.max(row - 1, firstRow);
        break;
      case 'ArrowRight':
      case 'ArrowLeft': {
        const isForward = (event.key === 'ArrowRight') !== rtl;
        const step = isForward ? after : before;

        if (step >= 0) nextColumn = step;
        break;
      }
      case 'Home':
        nextColumn = 0;
        if (isMod && rowCount) nextRow = 0;
        break;
      case 'End':
        nextColumn = lastColumn;
        if (isMod && rowCount) nextRow = lastRow;
        break;
      case 'PageDown':
        nextRow = Math.min(Math.max(row, 0) + pageSize(element), lastRow);
        break;
      case 'PageUp':
        nextRow = row < 0 ? row : Math.max(row - pageSize(element), 0);
        break;
    }

    // Keep the grid's own keys from scrolling the page or the scroller.
    event.preventDefault();

    if (nextRow === row && nextColumn === column) {
      // Re-focus a parked cell even when the move hits an edge.
      if (target === scroller) focusCell(current);

      return true;
    }

    moveTo(
      current,
      { rowKey: rowKeyAt(nextRow), columnKey: navColumns[nextColumn].key },
      event.shiftKey,
    );

    return true;
  }

  /**
   * The scroller is focused. Tab reaching it while it stands in for an
   * unmounted active cell forwards focus to that cell; a pointer press on the
   * scroller and focus parked there stay put.
   */
  function handleScrollerFocus(event: ReactFocusEvent) {
    // Only a scroller that stands in for the tab stop can be reached by Tab;
    // any other focus on it is a park or a caller's own.
    if (!isEnabled || !tabStop || !isScrollerTabStop) return;
    if (event.target !== event.currentTarget || isParkingRef.current) return;
    if (getInteractionModality() !== 'keyboard') return;

    focusCell(tabStop);
  }

  /** Focuses the active cell, for a menu that closes or a caller that needs it. */
  function focusActive() {
    if (tabStop) focusCell(tabStop);
  }

  // Complete a move once its cell mounts, and park focus when a window
  // unmounts the focused cell. Focus that moved outside the table always wins
  // over the delayed work.
  useLayoutEffect(() => {
    if (!isEnabled) {
      pendingRef.current = null;
      return;
    }

    const scroller = scrollerRef.current;
    const active = document.activeElement;

    if (active && active !== document.body && !scroller?.contains(active)) {
      pendingRef.current = null;
      return;
    }

    const pending = pendingRef.current;

    if (pending == null) {
      const owned = ownedRef.current;

      // A window unmounted the focused cell without removing it: park focus
      // where keys still reach the grid, and leave a pointer scroll where it is.
      if (owned && !owned.isConnected && (!active || active === document.body))
        park();

      return;
    }

    if (!isValid(pending)) {
      pendingRef.current = null;
      return;
    }

    focusCell(pending);
  });

  return {
    isEnabled,
    /** The cell that holds the tab stop, logical or mounted. */
    activeCell: tabStop,
    isScrollerTabStop,
    cellProps,
    activate,
    findCell,
    focusActive,
    handleKeyDown,
    handleScrollerFocus,
    park,
    rowAt,
  };
}
