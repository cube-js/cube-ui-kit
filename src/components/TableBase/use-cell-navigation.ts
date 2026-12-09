import { getInteractionModality } from '@react-aria/interactions';
import { useLayoutEffect, useRef, useState } from 'react';

import { isMenuKey, takeMenuKey } from '../Menu/context-menu-keys';

import type { Key } from '@react-types/shared';
import type { VirtualItem, Virtualizer } from '@tanstack/react-virtual';
import type {
  FocusEvent as ReactFocusEvent,
  KeyboardEvent as ReactKeyboardEvent,
  RefObject,
} from 'react';
import type { CubeTableColumnLayout } from './types';
import type { useCellSelection } from './use-cell-selection';

/**
 * A cell in the grid's keyboard order: a body or pinned row's cell, keyed by
 * its range identity (`selectionRowKey`), or a leaf header cell, whose `rowKey`
 * is `null`.
 */
interface CubeTableNavCell {
  rowKey: Key | null;
  columnKey: string;
}

/**
 * The active cell, with its last position on screen: when its row or column
 * goes, the cell now at that position takes over.
 */
interface CubeTableActiveCell extends CubeTableNavCell {
  rowIndex: number;
  columnIndex: number;
}

interface UseCellNavigationOptions<T> {
  /**
   * The row order and columns navigation moves through, shared with the
   * range so the two never disagree: a full-width row is in neither, so the
   * active cell steps over it, and `rowIndices` maps the order back to the
   * page's rows. Navigation is on in a flat table while cell selection is, or
   * while a cell menu needs a keyboard path to it.
   */
  cellSelection: ReturnType<typeof useCellSelection<T>> | null | undefined;
  /** A cell menu: navigation without selection, so Shift+F10 reaches it. */
  hasCellMenu: boolean;
  /** Tree rows keep React Aria's row focus. */
  isTree: boolean;
  /** Columns in display order (pinned ones at the edges) and pinned widths. */
  layout: CubeTableColumnLayout<T>;
  hasHeader: boolean;
  isHeaderSticky: boolean;
  /** Rows pinned above and below the body, at the ends of the row order. */
  pinnedTopCount: number;
  pinnedBottomCount: number;
  /** An error, the skeleton or a blank body stands in for the body rows. */
  isBodyReplaced: boolean;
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

const NO_KEYS: readonly Key[] = [];
const NO_INDICES: readonly number[] = [];
const NO_COLUMNS: readonly never[] = [];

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

/**
 * The cell of `row` in the column at `ariaColIndex`. Matched by its
 * `aria-colindex`, not its position: the column window replaces omitted cells
 * with a spacer, which carries none.
 */
function cellAt(row: Element, ariaColIndex: number) {
  return row.querySelector<HTMLElement>(
    `:scope > [aria-colindex="${ariaColIndex}"]`,
  );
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
  hasCellMenu,
  isTree,
  layout,
  hasHeader,
  isHeaderSticky,
  pinnedTopCount,
  pinnedBottomCount,
  isBodyReplaced,
  virtualizer,
  virtualItems,
  isVirtualized,
  recordIndices,
  columnSegments,
  scrollerRef,
  bodyRef,
}: UseCellNavigationOptions<T>) {
  const isEnabled =
    !isTree && !!cellSelection && (cellSelection.isEnabled || hasCellMenu);
  const { columns, pinnedStartWidth, pinnedEndWidth } = layout;
  const [activeCell, setActiveCell] = useState<CubeTableActiveCell | null>(
    null,
  );
  // A move whose cell was not mounted yet, completed after the windows catch up.
  const pendingRef = useRef<CubeTableNavCell | null>(null);
  // The cell this hook last focused, to notice a window unmounting it.
  const ownedRef = useRef<HTMLElement | null>(null);
  // Set while this hook moves focus itself: a park must not bounce back off
  // the scroller, and a cell it focuses is revealed once, by the move.
  const isMovingRef = useRef(false);

  // The range's own row order and columns, never a second derivation: rows in
  // display order with pinned ones at the ends, keyed by section as the
  // renderer stamps them, full-width rows left out, and the columns a range
  // can reach (structural ones, the row number, checkbox and row-menu button,
  // left out). `rowIndices` holds each body row's index in the page's rows.
  const selectionKeys = cellSelection?.rowKeys ?? NO_KEYS;
  const rowIndices = cellSelection?.rowIndices ?? NO_INDICES;
  const navColumns = cellSelection?.selectableColumns ?? NO_COLUMNS;
  const allBodyCount =
    selectionKeys.length - pinnedTopCount - pinnedBottomCount;
  // Body rows an error or skeleton replaces are not on screen, so the row order
  // skips them.
  const hiddenRowCount = isBodyReplaced ? allBodyCount : 0;
  const bodyRowCount = allBodyCount - hiddenRowCount;
  const rowCount = selectionKeys.length - hiddenRowCount;
  const firstRow = hasHeader ? -1 : 0;

  /**
   * The virtual item of the body row at `index` in the row order: its index in
   * the page's rows, past the full-width rows the order leaves out, then past
   * any section captions between records.
   */
  function virtualIndexOf(index: number) {
    const rowIndex = rowIndices[pinnedTopCount + index];

    return recordIndices?.[rowIndex] ?? rowIndex;
  }

  /**
   * The line on screen of the row at a navigation index, counting the
   * full-width rows the row order leaves out, so a page moves as many rows as
   * the body shows.
   */
  function screenRowOf(index: number) {
    if (index < pinnedTopCount || !bodyRowCount) return index;

    // A pinned bottom row follows the last body row.
    const bodyIndex = Math.min(index, pinnedTopCount + bodyRowCount - 1);

    return pinnedTopCount + rowIndices[bodyIndex] + index - bodyIndex;
  }

  function isBodyRowMounted(index: number) {
    if (!isVirtualized) return true;

    const item = virtualIndexOf(index);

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
      virtualIndexOf(index),
      'auto',
    )?.[0];

    if (offset != null) virtualizer.scrollToOffset(offset);
  }

  /** The row at a navigation index: -1 is the header row. */
  function rowKeyAt(index: number): Key | null {
    if (index < 0) return null;

    const past = index >= pinnedTopCount + bodyRowCount ? hiddenRowCount : 0;

    return selectionKeys[index + past] ?? null;
  }

  /** The navigation index of a row, or `-2` when it is gone. */
  function rowIndexOf(rowKey: Key | null) {
    if (rowKey == null) return hasHeader ? -1 : -2;

    const index = selectionKeys.indexOf(rowKey);

    if (index < 0) return -2;
    if (index < pinnedTopCount) return index;
    if (index < pinnedTopCount + allBodyCount)
      return isBodyReplaced ? -2 : index;

    return index - hiddenRowCount;
  }

  function columnIndexOf(columnKey: string) {
    return navColumns.findIndex((column) => column.key === columnKey);
  }

  function isValid<C extends CubeTableNavCell>(cell: C | null): cell is C {
    return (
      cell != null &&
      rowIndexOf(cell.rowKey) >= firstRow &&
      columnIndexOf(cell.columnKey) >= 0
    );
  }

  /**
   * The cell at the active cell's last position on screen, clamped to the
   * rows and columns left, as a removed row hands its focus on. Before any
   * cell was active, the first cell: the first body cell, or the first header
   * cell of a table with no rows.
   */
  function cellNear(cell: CubeTableActiveCell | null): CubeTableNavCell | null {
    if (!navColumns.length || (!rowCount && !hasHeader)) return null;

    let row = rowCount ? 0 : -1;
    let column = 0;

    if (cell) {
      const rowIndex = rowIndexOf(cell.rowKey);
      const columnIndex = columnIndexOf(cell.columnKey);

      row =
        rowIndex >= firstRow
          ? rowIndex
          : Math.max(Math.min(cell.rowIndex, rowCount - 1), firstRow);
      column =
        columnIndex >= 0
          ? columnIndex
          : Math.max(Math.min(cell.columnIndex, navColumns.length - 1), 0);
    }

    return { rowKey: rowKeyAt(row), columnKey: navColumns[column].key };
  }

  // While an error or the skeleton stands in for the body, an active body or
  // pinned cell that is not on screen keeps its place: the scroller holds the
  // tab stop, the keys wait, and the rows settle it when they come back.
  const isHeld =
    isBodyReplaced && activeCell?.rowKey != null && !isValid(activeCell);

  // The active cell follows the rows and columns while it is on screen. Its
  // position moves with those added or removed before it, and when its row or
  // column goes, the cell now in its place becomes the active cell, so later
  // changes follow that one by identity. Adjusted during render, as React
  // stores information from previous renders.
  if (isValid(activeCell)) {
    const rowIndex = rowIndexOf(activeCell.rowKey);
    const columnIndex = columnIndexOf(activeCell.columnKey);

    if (
      rowIndex !== activeCell.rowIndex ||
      columnIndex !== activeCell.columnIndex
    ) {
      setActiveCell({ ...activeCell, rowIndex, columnIndex });
    }
  } else if (activeCell && !isHeld) {
    const next = cellNear(activeCell);

    setActiveCell(
      next && {
        ...next,
        rowIndex: rowIndexOf(next.rowKey),
        columnIndex: columnIndexOf(next.columnKey),
      },
    );
  }

  // Tab enters at the active cell, or at the first cell before there is one.
  const tabStop: CubeTableNavCell | null = !isEnabled
    ? null
    : isValid(activeCell) || isHeld
      ? activeCell
      : cellNear(activeCell);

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
   * The scroller stands in as the tab stop while the active cell is off
   * screen: unmounted by a window, when it forwards focus to the cell, or held
   * while the body is replaced.
   */
  const isScrollerTabStop = tabStop != null && (isHeld || !isMounted(tabStop));

  function isTabStop(rowKey: Key | null, columnKey: string) {
    return (
      tabStop != null &&
      !isScrollerTabStop &&
      tabStop.rowKey === rowKey &&
      tabStop.columnKey === columnKey
    );
  }

  function activate(rowKey: Key | null, columnKey: string) {
    const rowIndex = rowIndexOf(rowKey);
    const columnIndex = columnIndexOf(columnKey);

    setActiveCell((current) =>
      current?.rowKey === rowKey &&
      current.columnKey === columnKey &&
      current.rowIndex === rowIndex &&
      current.columnIndex === columnIndex
        ? current
        : { rowKey, columnKey, rowIndex, columnIndex },
    );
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

    return column && row ? cellAt(row, column.ariaColIndex) : null;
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

    // Added to the offsets rather than `scrollBy`, the same move: jsdom, where
    // consumers' tests focus cells too, has no `scrollBy`.
    if (dx) scroller.scrollLeft += dx;
    if (dy) scroller.scrollTop += dy;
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

        // Tab scrolls only as far as the scrollport, so a cell under the
        // sticky header or a pinned column comes clear here. A pointer press
        // leaves its cell where it is, as flat row focus does, and a move of
        // this hook's own reveals its cell itself.
        if (
          event.target === event.currentTarget &&
          !isMovingRef.current &&
          getInteractionModality() !== 'pointer'
        ) {
          reveal(event.currentTarget);
        }
      },
    };
  }

  /** Parks focus on the scroller without scrolling or bouncing it back. */
  function park() {
    ownedRef.current = null;
    isMovingRef.current = true;
    scrollerRef.current?.focus({ preventScroll: true });
    isMovingRef.current = false;
  }

  function focusCell(cell: CubeTableNavCell) {
    const element = findCell(cell);

    if (element && isMounted(cell)) {
      pendingRef.current = null;
      ownedRef.current = element;
      isMovingRef.current = true;
      element.focus({ preventScroll: true });
      isMovingRef.current = false;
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

  /**
   * Puts focus back in the grid once the cell that had it left the DOM: on
   * the active cell, which is the cell now in its place when its row or
   * column went. While a window has unmounted it, or an error or the skeleton
   * holds it, focus parks on the scroller and the place comes back with the
   * row, as flat row focus keeps its row.
   */
  function restore() {
    if (tabStop && !isScrollerTabStop) focusCell(tabStop);
    else park();
  }

  /**
   * Focuses a cell again where it is, as a closing menu hands focus back:
   * the cell's own focus handler does not scroll it into view either.
   */
  function refocus(element: HTMLElement) {
    isMovingRef.current = true;
    element.focus({ preventScroll: true });
    isMovingRef.current = false;
  }

  /** Moves the active cell, the selection with it, and focus after both. */
  function moveTo(
    from: CubeTableNavCell,
    next: CubeTableNavCell,
    extend: boolean,
  ) {
    activate(next.rowKey, next.columnKey);

    // Without selection (a cell menu's keyboard path), focus moves alone.
    if (next.rowKey != null && cellSelection?.isEnabled) {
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
   * The row a Page Down from `row` lands on: the last one within `size` lines
   * on screen, full-width rows counted, and at least the next row.
   */
  function pageDownFrom(row: number, size: number) {
    const target = screenRowOf(row) + size;
    let next = row + 1;

    while (next + 1 < rowCount && screenRowOf(next + 1) <= target) next++;

    return Math.min(next, rowCount - 1);
  }

  /** As `pageDownFrom`, upwards, stopping at the first row. */
  function pageUpFrom(row: number, size: number) {
    const target = screenRowOf(row) - size;
    let next = row - 1;

    while (next > 0 && screenRowOf(next - 1) >= target) next--;

    return Math.max(next, 0);
  }

  /**
   * Handles a navigation key from a cell, or a navigation or menu key from
   * the scroller while focus is parked there. Returns whether it took the
   * key. Keys from a control inside a cell (a resize handle, a link, a field)
   * stay with that control.
   */
  function handleKeyDown(event: ReactKeyboardEvent): boolean {
    if (!isEnabled || !tabStop || event.defaultPrevented) return false;

    const target = event.target as HTMLElement;
    const scroller = scrollerRef.current;

    // Focus parked on the scroller has no cell to open a menu on: the menu
    // key brings it back to the active cell, scrolled into view, where the
    // next press opens the cell's menu. On a cell, the key is the menu's.
    if (isMenuKey(event)) {
      if (!hasCellMenu || target !== scroller) return false;

      takeMenuKey(event);
      if (!isHeld) focusCell(tabStop);

      return true;
    }

    const isSpace = event.key === ' ';

    if ((!isSpace && !MOVE_KEYS.has(event.key)) || event.altKey) return false;

    const current = tabStop;
    const element = findCell(current);

    // Only the active cell (or the one still focused while a move onto an
    // unmounted cell is pending), or the scroller while focus is parked there.
    // A cell outside the keyboard order (a group or row-number header) and a
    // control inside a cell keep their own keys.
    const isCellTarget = target === element || target === ownedRef.current;

    if (!isCellTarget && (isSpace || target !== scroller)) return false;

    // Space would scroll the scroller a page, which can unmount the active
    // row; a cell has nothing of its own to do with it. While the active cell
    // is held, the other keys wait for the rows too.
    if (isSpace || isHeld) {
      event.preventDefault();

      return true;
    }

    const isMod = event.ctrlKey || event.metaKey;

    if (isMod && event.key !== 'Home' && event.key !== 'End') return false;

    const row = rowIndexOf(current.rowKey);
    const column = columnIndexOf(current.columnKey);
    const lastRow = rowCount - 1;
    const lastColumn = navColumns.length - 1;
    const rtl = scroller ? isRtl(scroller) : false;
    let nextRow = row;
    let nextColumn = column;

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

        nextColumn = Math.min(
          Math.max(column + (isForward ? 1 : -1), 0),
          lastColumn,
        );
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
        nextRow = pageDownFrom(Math.max(row, 0), pageSize(element));
        break;
      case 'PageUp':
        nextRow = row < 0 ? row : pageUpFrom(row, pageSize(element));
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
    if (!isEnabled || !tabStop || !isScrollerTabStop || isHeld) return;
    if (event.target !== event.currentTarget || isMovingRef.current) return;
    if (getInteractionModality() !== 'keyboard') return;

    focusCell(tabStop);
  }

  /**
   * Focus left the grid while the owned cell is still mounted: give up
   * ownership, so a window unmounting it later does not pull focus back.
   * Checked after the blur settles, because a cell the window removes can
   * blur on its way out, and that one must still park.
   */
  function handleScrollerBlur(event: ReactFocusEvent) {
    const owned = ownedRef.current;

    // Focus can leave from a control inside the cell, a link say.
    if (!owned || !owned.contains(event.target as Node)) return;

    queueMicrotask(() => {
      if (
        ownedRef.current === owned &&
        owned.isConnected &&
        !scrollerRef.current?.contains(document.activeElement)
      ) {
        ownedRef.current = null;
      }
    });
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

      // The focused cell left the DOM and took focus with it. A window that
      // unmounted it parks focus where keys still reach the grid, leaving a
      // pointer scroll where it is; a removed row hands focus on to the cell
      // now in its place.
      if (owned && !owned.isConnected && (!active || active === document.body))
        restore();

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
    /** The scroller's part: forwarding Tab, and ownership. */
    scrollerProps: {
      onFocus: handleScrollerFocus,
      onBlur: handleScrollerBlur,
    },
    cellProps,
    handleKeyDown,
    restore,
    refocus,
  };
}
