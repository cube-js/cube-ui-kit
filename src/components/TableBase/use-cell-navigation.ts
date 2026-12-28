import { getInteractionModality } from '@react-aria/interactions';
import { useLayoutEffect, useRef, useState } from 'react';

import { isMenuKey, takeMenuKey } from '../Menu/context-menu-keys';

import {
  heightOf,
  isMoveUnsettled,
  pinnedColumnsRevealOffset,
  pinnedRowsBeside,
  revealAroundTable,
  rowRevealOffset,
  settlingOffsets,
} from './row-reveal';
import { spanOver } from './row-spans';
import { useScrollToCell } from './use-scroll-to-cell';

import type { Key } from '@react-types/shared';
import type { VirtualItem, Virtualizer } from '@tanstack/react-virtual';
import type {
  FocusEvent as ReactFocusEvent,
  KeyboardEvent as ReactKeyboardEvent,
  Ref,
  RefObject,
} from 'react';
import type { CubeDataTableApi } from '../DataTable/types';
import type { SettlingOffsets } from './row-reveal';
import type { RowSpans } from './row-spans';
import type { CubeResolvedColumn, CubeTableColumnLayout } from './types';
import type { useCellSelection } from './use-cell-selection';
import type { TablePaging } from './use-scroll-to-cell';

/**
 * A position in the grid's keyboard order: a body or pinned row's cell, keyed
 * by its range identity (`selectionRowKey`), or a leaf header cell, whose
 * `rowKey` is `null`. A tree's body row itself, at the row level, has a `null`
 * `columnKey`. On a full-width row, whose one cell spans every column,
 * `columnKey` is the column focus came from, so leaving the row returns to it.
 * On a wide cell it can be a column the cell covers, for the same reason.
 */
interface CubeTableNavCell {
  rowKey: Key | null;
  columnKey: string | null;
}

/**
 * The active cell, with its last position on screen: when its row or column
 * goes, the cell now at that position takes over. `columnIndex` is -1 on a
 * tree row.
 */
interface CubeTableActiveCell extends CubeTableNavCell {
  rowIndex: number;
  columnIndex: number;
}

interface UseCellNavigationOptions<T> {
  /**
   * The row order and columns navigation moves through, shared with the
   * range so the two never disagree. Navigation moves through every row on
   * screen (`displayRowKeys`), full-width rows included, which the range's
   * own order leaves out (`fullWidthRows`), and `displayRowIndices` maps the
   * order back to the page's rows. Navigation is on while cell selection is,
   * or while a cell menu needs a keyboard path to it.
   */
  cellSelection: ReturnType<typeof useCellSelection<T>> | null | undefined;
  /** The body rows' wide cells, which take the place of those they cover. */
  rowSpans?: RowSpans;
  /** A cell menu: navigation without selection, so Shift+F10 reaches it. */
  hasCellMenu: boolean;
  /**
   * Body rows are tree rows: each is a position of its own before its cells,
   * where the tree's own keys (in `TreeGridTable`) expand, collapse and move
   * between rows.
   */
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
  /** Sets the column window to where the scroller stands now. */
  resetColumnRange: () => void;
  scrollerRef: RefObject<HTMLDivElement | null>;
  bodyRef: RefObject<HTMLTableSectionElement | null>;
  /** `scrollToCell`, which reveals a cell with navigation on or off. */
  apiRef?: Ref<CubeDataTableApi>;
  paging?: TablePaging;
  /** The width the columns are laid out for. */
  viewportWidth?: number | null;
}

const NO_KEYS: readonly Key[] = [];
const NO_INDICES: readonly number[] = [];
const NO_POSITIONS: ReadonlySet<number> = new Set();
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

/**
 * Keyboard navigation between cells: the ARIA grid pattern's one roving tab
 * stop across body and leaf header cells, arrow keys, Home/End, Ctrl+Home/End
 * and Page Up/Down, with the cell selection following the active cell.
 *
 * The active cell is logical, not a DOM node: it is keyed by row and column
 * identity, so it survives the row and column windows unmounting it, and a
 * move onto a cell that is not mounted scrolls it in and focuses it once it
 * mounts — the same shape `TableView`'s flat row focus has.
 *
 * A full-width row's one cell takes focus as any other does, but holds no
 * values: the range and its Shift moves step over it. In a tree, a body row is
 * a position of its own, the treegrid pattern's row focus, and this hook
 * focuses it as it does a cell: windows that unmount it park focus, and a
 * removed row hands focus on. Where a key pressed on a row goes is the tree's
 * to decide (`TreeGridTable`, through `treeRows`).
 */
export function useCellNavigation<T>({
  cellSelection,
  rowSpans,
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
  resetColumnRange,
  scrollerRef,
  bodyRef,
  apiRef,
  paging,
  viewportWidth,
}: UseCellNavigationOptions<T>) {
  const isEnabled = !!cellSelection && (cellSelection.isEnabled || hasCellMenu);
  const { columns, pinnedStartWidth, pinnedEndWidth } = layout;
  const [activeCell, setActiveCell] = useState<CubeTableActiveCell | null>(
    null,
  );
  // A move whose cell was not mounted yet, completed after the windows catch up.
  const pendingRef = useRef<CubeTableNavCell | null>(null);
  // Set while a move's cell has focus but the next render can still unmount it.
  const settlingRef = useRef<SettlingOffsets | null>(null);
  // The cell or tree row this hook last focused, to notice a window unmounting
  // it or its row going.
  const ownedRef = useRef<HTMLElement | null>(null);
  // Set while this hook moves focus itself: a park must not bounce back off
  // the scroller, and a cell it focuses is revealed once, by the move.
  const isMovingRef = useRef(false);
  const scrollCall = useScrollToCell({
    apiRef,
    paging,
    viewportWidth,
    isBodyReplaced,
    virtualizer,
    isVirtualized,
    scrollerRef,
    resetColumnRange,
    hasColumn: (columnKey) => columnIndexOf(columnKey) >= 0,
    hasRow: (rowKey) => rowIndexOf(rowKey) >= 0,
    findMountedCell,
    bringIn,
    endMove,
  });

  // The range's own derivation, never a second one: every row on screen in
  // display order, with pinned ones at the ends, keyed by section as the
  // renderer stamps them, the positions of the full-width rows the range
  // leaves out, and the columns a range can reach (structural ones, the row
  // number, checkbox and row-menu button, left out). `rowIndices` holds each
  // body row's index in the page's rows.
  const selectionKeys = cellSelection?.displayRowKeys ?? NO_KEYS;
  const rowIndices = cellSelection?.displayRowIndices ?? NO_INDICES;
  const fullWidthRows = cellSelection?.fullWidthRows ?? NO_POSITIONS;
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
   * the page's rows, then past any section captions between records.
   */
  function virtualIndexOf(index: number) {
    const rowIndex = rowIndices[pinnedTopCount + index];

    return recordIndices?.[rowIndex] ?? rowIndex;
  }

  function isBodyRow(index: number) {
    return index >= pinnedTopCount && index < pinnedTopCount + bodyRowCount;
  }

  /** Whether the row at a navigation index spans the table with one cell. */
  function isFullWidth(index: number) {
    return isBodyRow(index) && fullWidthRows.has(index);
  }

  /** Whether the row at a navigation index takes focus itself: a tree row. */
  function hasRowLevel(index: number) {
    return isTree && isBodyRow(index);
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

  /** The column's index in the keyboard order, or -1 for a tree row. */
  function columnIndexOf(columnKey: string | null) {
    if (columnKey == null) return -1;

    return navColumns.findIndex((column) => column.key === columnKey);
  }

  /**
   * The first and the last column, in the keyboard order, of the cell shown at
   * a position: the same one, unless a wide cell takes its place.
   */
  function reachOf(row: number, column: number): readonly [number, number] {
    const span =
      rowSpans && column >= 0 && isBodyRow(row)
        ? spanOver(rowSpans.at(rowIndices[row]), navColumns[column].index)
        : undefined;

    if (!span) return [column, column];

    // The data columns sit side by side, so both orders differ by one offset.
    const offset = column - navColumns[column].index;

    return [span[0] + offset, span[1] + offset];
  }

  /** The position of the cell shown there: a wide cell's own column. */
  function shownAt<C extends CubeTableNavCell>(cell: C): C {
    if (!rowSpans || cell.rowKey == null || cell.columnKey == null) return cell;

    const column = columnIndexOf(cell.columnKey);
    const [first] = reachOf(rowIndexOf(cell.rowKey), column);

    return first === column
      ? cell
      : { ...cell, columnKey: navColumns[first].key };
  }

  function isValid<C extends CubeTableNavCell>(cell: C | null): cell is C {
    if (cell == null) return false;

    const rowIndex = rowIndexOf(cell.rowKey);

    return (
      rowIndex >= firstRow &&
      (cell.columnKey == null
        ? hasRowLevel(rowIndex)
        : columnIndexOf(cell.columnKey) >= 0)
    );
  }

  /**
   * The cell at the active cell's last position on screen, clamped to the
   * rows and columns left, as a removed row hands its focus on. Before any
   * cell was active, the first position: the first body row of a tree, the
   * first body cell otherwise, or the first header cell of a table with no
   * rows.
   */
  function cellNear(cell: CubeTableActiveCell | null): CubeTableNavCell | null {
    if (!navColumns.length || (!rowCount && !hasHeader)) return null;

    let row = rowCount ? 0 : -1;
    let column = 0;
    let isRowLevel = true;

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
      isRowLevel = cell.columnKey == null;
    }

    return {
      rowKey: rowKeyAt(row),
      columnKey: isRowLevel && hasRowLevel(row) ? null : navColumns[column].key,
    };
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

  // Tab enters at the active cell, or at the first position before there is
  // one.
  const tabStop: CubeTableNavCell | null = !isEnabled
    ? null
    : isValid(activeCell) || isHeld
      ? activeCell
      : cellNear(activeCell);

  function isMounted(position: CubeTableNavCell) {
    const cell = shownAt(position);

    if (cell.rowKey == null) return true;

    const index = rowIndexOf(cell.rowKey);

    if (isBodyRow(index) && !isBodyRowMounted(index - pinnedTopCount))
      return false;

    // A tree row and a full-width row's one cell are never windowed out.
    return (
      cell.columnKey == null ||
      isFullWidth(index) ||
      isColumnMounted(cell.columnKey)
    );
  }

  /**
   * The scroller stands in as the tab stop while the active cell is off
   * screen: unmounted by a window, when it forwards focus to the cell, or held
   * while the body is replaced.
   */
  const isScrollerTabStop = tabStop != null && (isHeld || !isMounted(tabStop));

  /** The position that takes Tab, while it is on screen to take it. */
  const mountedTabStop = isScrollerTabStop ? null : tabStop && shownAt(tabStop);

  function activate(rowKey: Key | null, columnKey: string | null) {
    setActiveCell((current) => nextActiveCell(current, rowKey, columnKey));
  }

  /** The active cell at a position: the same object while nothing changed. */
  function nextActiveCell(
    current: CubeTableActiveCell | null,
    rowKey: Key | null,
    columnKey: string | null,
  ) {
    const rowIndex = rowIndexOf(rowKey);
    const columnIndex = columnIndexOf(columnKey);

    return current?.rowKey === rowKey &&
      current.columnKey === columnKey &&
      current.rowIndex === rowIndex &&
      current.columnIndex === columnIndex
      ? current
      : { rowKey, columnKey, rowIndex, columnIndex };
  }

  function findRow(rowKey: Key) {
    const body = bodyRef.current;

    if (!body) return null;

    const index = rowIndexOf(rowKey);

    if (index < 0) return null;
    if (index < pinnedTopCount) return pinnedRowsBeside(body, 'top')[index];
    if (index >= pinnedTopCount + bodyRowCount)
      return pinnedRowsBeside(body, 'bottom')[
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

  /** The element a position focuses: a cell, or a tree row. */
  function findCell(position: CubeTableNavCell): HTMLElement | null {
    const cell = shownAt(position);

    if (cell.rowKey == null) {
      return (
        Array.from(
          scrollerRef.current?.querySelectorAll<HTMLElement>(
            'thead th[data-element="HeaderCell"]',
          ) ?? [],
        ).find((element) => element.dataset.key === cell.columnKey) ?? null
      );
    }

    const row = findRow(cell.rowKey);

    if (!(row instanceof HTMLElement)) return null;
    if (cell.columnKey == null) return row;
    if (isFullWidth(rowIndexOf(cell.rowKey)))
      return row.querySelector<HTMLElement>(':scope > [data-full-width]');

    const column = navColumns[columnIndexOf(cell.columnKey)];

    return column ? cellAt(row, column.ariaColIndex) : null;
  }

  function isRtl(scroller: HTMLElement) {
    return getComputedStyle(scroller).direction === 'rtl';
  }

  /** The width of the columns before the one at `index`. */
  function widthBefore(index: number) {
    let width = 0;

    for (let i = 0; i < index; i++) width += columns[i].width ?? 0;

    return width;
  }

  /**
   * The column to bring into view in place of the wide cell at a position, when
   * the room between the pinned columns can't hold all of that cell.
   */
  function partToReveal(cell: CubeTableNavCell, scroller: HTMLElement) {
    const column = columnIndexOf(cell.columnKey);
    const [first, last] = reachOf(rowIndexOf(cell.rowKey), column);

    if (first === last || navColumns[column].pin) return null;

    const width =
      widthBefore(navColumns[last].index + 1) -
      widthBefore(navColumns[first].index);
    const room = scroller.clientWidth - pinnedStartWidth - pinnedEndWidth;

    return width > room ? navColumns[column] : null;
  }

  /** Where a column's part of a mounted wide cell is on screen. */
  function boundsWithin(
    element: HTMLElement,
    column: CubeResolvedColumn<T>,
    scroller: HTMLElement,
  ) {
    const { left, right, top, height } = element.getBoundingClientRect();
    const width = column.width ?? 0;
    const before =
      widthBefore(column.index) -
      widthBefore(Number(element.getAttribute('aria-colindex')) - 1);

    return new DOMRect(
      isRtl(scroller) ? right - before - width : left + before,
      top,
      width,
      height,
    );
  }

  /**
   * Scrolls a mounted cell or tree row into the page or panel around the
   * table, then clear of everything that sits over the scrolling area: the
   * sticky header, pinned rows and pinned columns. A row, and a full-width
   * cell, whose label sticks to the start of the scrollport, scroll vertically
   * only. A wide cell with no room to show whole shows the column of `cell`, or
   * Up and Down through a group row would scroll the table sideways.
   */
  function reveal(
    cell: CubeTableNavCell,
    element: HTMLElement,
    behavior?: ScrollBehavior,
  ) {
    const scroller = scrollerRef.current;

    if (!scroller) return;

    const { scrollLeft } = scroller;

    // First, so the clearing below has the last word in the table's scroller.
    revealAroundTable(element, behavior);

    const part = partToReveal(cell, scroller);

    if (part) scroller.scrollLeft = scrollLeft;

    const dx =
      element.tagName === 'TR' ||
      element.hasAttribute('data-pin') ||
      element.hasAttribute('data-full-width')
        ? 0
        : pinnedColumnsRevealOffset(
            element,
            scroller,
            pinnedStartWidth,
            pinnedEndWidth,
            part ? boundsWithin(element, part, scroller) : undefined,
          );
    const dy = rowRevealOffset(element, scroller, isHeaderSticky);

    // Added to the offsets rather than `scrollBy`, the same move: jsdom, where
    // consumers' tests focus cells too, has no `scrollBy`.
    if (dx) scroller.scrollLeft += dx;
    if (dy) scroller.scrollTop += dy;
  }

  /**
   * Scrolls a column the column window has not mounted into view, from the
   * resolved widths, so the window mounts it on the scroll that follows. The
   * columns of a wide cell come with it, as in `reveal`.
   */
  function revealColumn(cell: CubeTableNavCell) {
    const scroller = scrollerRef.current;

    if (!scroller) return;

    const part = partToReveal(cell, scroller);
    const [column, last] = reachOf(
      rowIndexOf(cell.rowKey),
      columnIndexOf(cell.columnKey),
    ).map((index) => part ?? navColumns[index]);

    if (!column || column.pin || column.width == null) return;

    const start = widthBefore(column.index);
    const end = widthBefore(last.index + 1);
    const rtl = isRtl(scroller);
    const offset = Math.abs(scroller.scrollLeft);
    let next = offset;

    if (start < offset + pinnedStartWidth) next = start - pinnedStartWidth;
    else if (end > offset + scroller.clientWidth - pinnedEndWidth)
      next = end - scroller.clientWidth + pinnedEndWidth;

    if (next !== offset) scroller.scrollLeft = rtl ? -next : next;
  }

  /**
   * Tab scrolls only as far as the scrollport, so a cell under the sticky
   * header or a pinned column comes clear when it takes focus. A pointer
   * press leaves its cell where it is, as flat row focus does, and a move of
   * this hook's own reveals its cell itself.
   */
  function revealOnFocus(
    event: ReactFocusEvent<HTMLElement>,
    cell: CubeTableNavCell,
  ) {
    if (
      event.target === event.currentTarget &&
      !isMovingRef.current &&
      getInteractionModality() !== 'pointer'
    ) {
      reveal(cell, event.currentTarget);
    }
  }

  /**
   * A cell in the keyboard order has focus. Pointer focus, Tab and a
   * programmatic move all land here, so this is what keeps the logical cell in
   * step with the focused one.
   */
  function handleCellFocus(
    event: ReactFocusEvent<HTMLElement>,
    rowKey: Key | null,
    columnKey: string,
  ) {
    ownedRef.current = event.currentTarget;
    // Focus on a wide cell keeps the column it came from, as on a full-width
    // row, so Up and Down return to that column.
    setActiveCell((current) =>
      nextActiveCell(
        current,
        rowKey,
        current?.rowKey === rowKey && shownAt(current).columnKey === columnKey
          ? current.columnKey
          : columnKey,
      ),
    );
    revealOnFocus(
      event,
      activeCell?.rowKey === rowKey &&
        shownAt(activeCell).columnKey === columnKey
        ? activeCell
        : { rowKey, columnKey },
    );
  }

  /** Props for a leaf header cell: its tab stop and focus tracking. */
  function headerCellProps(columnKey: string) {
    if (!isEnabled) return undefined;

    return {
      tabIndex:
        mountedTabStop?.rowKey === null &&
        mountedTabStop.columnKey === columnKey
          ? 0
          : -1,
      onFocus: (event: ReactFocusEvent<HTMLElement>) =>
        handleCellFocus(event, null, columnKey),
    };
  }

  /**
   * A full-width row's one cell has focus. Focus on it keeps the column it
   * came from, so Up and Down return to that column, or takes the first one
   * when it came from nowhere in particular.
   */
  function handleFullWidthCellFocus(
    event: ReactFocusEvent<HTMLElement>,
    rowKey: Key,
  ) {
    if (event.target !== event.currentTarget) return;

    ownedRef.current = event.currentTarget;
    setActiveCell((current) =>
      nextActiveCell(current, rowKey, current?.columnKey ?? navColumns[0].key),
    );
    revealOnFocus(event, { rowKey, columnKey: null });
  }

  /**
   * A tree's body row has focus: the row itself, as focus within it belongs to
   * its cells.
   */
  function handleRowFocus(event: ReactFocusEvent<HTMLElement>, rowKey: Key) {
    if (event.target !== event.currentTarget) return;

    ownedRef.current = event.currentTarget;
    activate(rowKey, null);
    revealOnFocus(event, { rowKey, columnKey: null });
  }

  /** Gives up a move under way, leaving focus and the scroll where they are. */
  function endMove() {
    pendingRef.current = null;
    settlingRef.current = null;
  }

  /** Parks focus on the scroller without scrolling or bouncing it back. */
  function park() {
    ownedRef.current = null;
    isMovingRef.current = true;
    scrollerRef.current?.focus({ preventScroll: true });
    isMovingRef.current = false;
  }

  /** The element a position focuses, once the windows have mounted it. */
  function findMountedCell(cell: CubeTableNavCell) {
    const element = findCell(cell);

    return element && isMounted(cell) ? element : null;
  }

  /**
   * Brings a position into view and leaves focus alone: `element`, its
   * `findMountedCell`, clear of what sits over the scrolling area, or, before
   * the windows have mounted it, the windows to where they mount it.
   */
  function bringIn(
    cell: CubeTableNavCell,
    element: HTMLElement | null,
    behavior?: ScrollBehavior,
  ) {
    if (element) {
      reveal(cell, element, behavior);

      return;
    }

    const index = rowIndexOf(cell.rowKey);

    if (isBodyRow(index)) scrollToBodyRow(index - pinnedTopCount);

    if (cell.rowKey != null && cell.columnKey != null && !isFullWidth(index)) {
      revealColumn(cell);
    }
  }

  function focusCell(cell: CubeTableNavCell) {
    const element = findMountedCell(cell);

    if (!element) {
      pendingRef.current = cell;
      bringIn(cell, null);

      return;
    }

    pendingRef.current = null;
    ownedRef.current = element;
    isMovingRef.current = true;
    element.focus({ preventScroll: true });
    isMovingRef.current = false;
    bringIn(cell, element);
    // A scroll event's columns render after it. When this move scrolled
    // back before they did, they would unmount the cell just focused.
    resetColumnRange();
    settlingRef.current = isVirtualized
      ? settlingOffsets(virtualizer, scrollerRef.current)
      : null;
  }

  /** Moves focus for the user, whose move ends a `scrollToCell` under way. */
  function moveFocus(cell: CubeTableNavCell) {
    scrollCall.end();
    focusCell(cell);
  }

  /**
   * Puts focus back in the grid once the cell or tree row that had it left the
   * DOM: on the active cell, which is the cell (or row) now in its place when
   * its row or column went. While a window has unmounted it, or an error or
   * the skeleton holds it, focus parks on the scroller and the place comes
   * back with the row, as flat row focus keeps its row.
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
    if (
      next.rowKey != null &&
      next.columnKey != null &&
      cellSelection?.isEnabled
    ) {
      const isFromFullWidth =
        from.rowKey != null && isFullWidth(rowIndexOf(from.rowKey));

      if (isFullWidth(rowIndexOf(next.rowKey))) {
        // A full-width cell takes focus but holds no values, as a vetoed cell
        // does; a range left behind it would no longer follow the active cell.
        cellSelection.clear();
      } else if (extend && cellSelection.mode === 'range') {
        // Shift from a full-width cell has no cell to grow a range from.
        if (isFromFullWidth) cellSelection.clear();
        else {
          // Nothing selected yet: the range grows from the cell Shift left.
          if (
            !cellSelection.range &&
            from.rowKey != null &&
            from.columnKey != null
          ) {
            cellSelection.select(from.rowKey, shownAt(from).columnKey!);
          }
          cellSelection.extendTo(next.rowKey, next.columnKey);
        }
      } else {
        const columnKey = shownAt(next).columnKey!;

        // A vetoed cell takes focus but no selection; a range left behind it
        // would no longer follow the active cell.
        if (cellSelection.canSelectCell(next.rowKey, columnKey))
          cellSelection.select(next.rowKey, columnKey);
        else cellSelection.clear();
      }
    }

    moveFocus(next);
  }

  /**
   * Onto a tree row, where the tree's row keys send focus: scrolled in and
   * focused once it mounts, as a cell is.
   */
  function focusRow(rowKey: Key) {
    activate(rowKey, null);
    moveFocus({ rowKey, columnKey: null });
  }

  /** From a tree row into its first cell, the cell selection with it. */
  function enterRow(rowKey: Key) {
    if (!navColumns.length) return;

    moveTo(
      { rowKey, columnKey: null },
      { rowKey, columnKey: navColumns[0].key },
      false,
    );
  }

  /** Rows a Page Up or Page Down moves: as many as the body shows. */
  function pageSize(current: HTMLElement | null) {
    const scroller = scrollerRef.current;
    const body = bodyRef.current;

    if (!scroller || !body) return 1;

    const head = scroller.querySelector('thead')?.getBoundingClientRect();
    const pinned = heightOf(pinnedRowsBeside(body));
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
   * The nearest row to `index` a range can reach, looking `step` rows on
   * first, then back: Shift moves a range over data rows only.
   */
  function dataRowNear(index: number, step: 1 | -1) {
    for (let row = index; row >= firstRow && row < rowCount; row += step)
      if (!isFullWidth(row)) return row;
    for (let row = index - step; row >= firstRow && row < rowCount; row -= step)
      if (!isFullWidth(row)) return row;

    return index;
  }

  /**
   * Handles a navigation key from a cell, or a navigation or menu key from
   * the scroller while focus is parked there. Returns whether it took the
   * key. Keys from a control inside a cell (a resize handle, a link, a field)
   * stay with that control, and keys from a tree row are the tree's.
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
      if (!isHeld) moveFocus(tabStop);

      return true;
    }

    const isSpace = event.key === ' ';

    if ((!isSpace && !MOVE_KEYS.has(event.key)) || event.altKey) return false;

    const current = tabStop;
    const isRowLevel = current.columnKey == null;
    const element = findCell(current);

    // Only the active cell (or the one still focused while a move onto an
    // unmounted cell is pending), or the scroller while focus is parked there.
    // A cell outside the keyboard order (a group or row-number header), a
    // control inside a cell and a tree row keep their own keys.
    const isCellTarget =
      !isRowLevel && (target === element || target === ownedRef.current);

    if (!isCellTarget && (isSpace || target !== scroller)) return false;

    // Space would scroll the scroller a page, which can unmount the active
    // row; a cell has nothing of its own to do with it. While the active cell
    // is held, the other keys wait for the rows too.
    if (isSpace || isHeld) {
      event.preventDefault();

      return true;
    }

    // Parked with a tree row as the tab stop: the key brings focus back to
    // the row, scrolled in, whose own keys (the tree's) then move on.
    if (isRowLevel) {
      event.preventDefault();
      moveFocus(current);

      return true;
    }

    if (
      (event.ctrlKey || event.metaKey) &&
      event.key !== 'Home' &&
      event.key !== 'End'
    ) {
      return false;
    }

    const isParked = target === scroller;
    const { row, column, nextRow, nextColumn, isToRow } = destinationOf(
      event,
      current,
      element,
      isParked,
    );

    // Keep the grid's own keys from scrolling the page or the scroller.
    event.preventDefault();

    if (isToRow) {
      activate(current.rowKey, null);
      moveFocus({ rowKey: current.rowKey, columnKey: null });

      return true;
    }

    if (nextRow === row && nextColumn === column) {
      // Re-focus a parked cell even when the move hits an edge.
      if (isParked) moveFocus(current);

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
   * The column Left or Right goes to, from the ends of a wide cell. Back onto
   * one, that is its own column, not its last. With no column past the cell,
   * Shift still takes a range to its end.
   */
  function columnBeside(
    row: number,
    column: number,
    isForward: boolean,
    isShift: boolean,
  ) {
    const [start, end] = reachOf(row, column);

    if (isForward && end < navColumns.length - 1) return end + 1;
    if (!isForward && start > 0) return reachOf(row, start - 1)[0];
    if (!isShift || cellSelection?.mode !== 'range') return column;

    return isForward ? end : start;
  }

  /**
   * Where a move key takes the active cell from `current`, a cell: the row
   * position and column it lands on, or `isToRow` when Left hands a tree
   * row's first cell (or its one spanning cell) back to the row. Parked on
   * the scroller, a move to the row only re-focuses the cell.
   */
  function destinationOf(
    event: ReactKeyboardEvent,
    current: CubeTableNavCell,
    element: HTMLElement | null,
    isParked: boolean,
  ) {
    const isMod = event.ctrlKey || event.metaKey;
    const scroller = scrollerRef.current;
    const row = rowIndexOf(current.rowKey);
    const column = columnIndexOf(current.columnKey);
    // A full-width row's one cell has no column to move to across the row.
    const isSpanning = isFullWidth(row);
    const lastRow = rowCount - 1;
    const lastColumn = navColumns.length - 1;
    const rtl = scroller ? isRtl(scroller) : false;
    let nextRow = row;
    let nextColumn = column;
    let isToRow = false;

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

        // Back from a tree row's first cell, or its one spanning cell, to the
        // row itself. Shift extends a range, which has no row to reach.
        if (
          !isForward &&
          !event.shiftKey &&
          hasRowLevel(row) &&
          (isSpanning || reachOf(row, column)[0] === 0)
        ) {
          isToRow = !isParked;
        } else if (!isSpanning) {
          nextColumn = columnBeside(row, column, isForward, event.shiftKey);
        }
        break;
      }
      case 'Home':
        if (!isSpanning || isMod) nextColumn = 0;
        if (isMod && rowCount) nextRow = 0;
        break;
      case 'End':
        if (!isSpanning || isMod) nextColumn = lastColumn;
        if (isMod && rowCount) nextRow = lastRow;
        break;
      case 'PageDown':
        nextRow = Math.min(Math.max(row, 0) + pageSize(element), lastRow);
        break;
      case 'PageUp':
        nextRow = row < 0 ? row : Math.max(row - pageSize(element), 0);
        break;
    }

    // A range grows over data rows only. An arrow steps on past full-width
    // rows; a page or a jump to an end stops short of them, so it never moves
    // further than asked.
    if (event.shiftKey && !isSpanning && nextRow !== row) {
      const away = nextRow > row ? 1 : -1;
      const isStep = event.key === 'ArrowDown' || event.key === 'ArrowUp';

      nextRow = dataRowNear(nextRow, isStep ? away : (-away as 1 | -1));
    }

    return { row, column, nextRow, nextColumn, isToRow };
  }

  /**
   * The scroller is focused. Tab reaching it while it stands in for an
   * unmounted active cell forwards focus to that cell; a pointer press on the
   * scroller and focus parked there stay put.
   */
  function handleScrollerFocus(event: ReactFocusEvent) {
    // Focus this hook did not move, on anything in the table, ends its move.
    if (!isMovingRef.current) endMove();

    // Only a scroller that stands in for the tab stop can be reached by Tab;
    // any other focus on it is a park or a caller's own.
    if (!isEnabled || !tabStop || !isScrollerTabStop || isHeld) return;
    if (event.target !== event.currentTarget || isMovingRef.current) return;
    if (getInteractionModality() !== 'keyboard') return;

    moveFocus(tabStop);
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

  /**
   * Completes a move once its cell mounts, repeats it while the row window lags
   * behind the scroller, and parks focus when a window unmounts the focused
   * cell after that. Focus that moved outside the table always wins over the
   * delayed work.
   */
  function completeMove() {
    if (!isEnabled) {
      endMove();
      return;
    }

    const scroller = scrollerRef.current;
    const active = document.activeElement;

    if (active && active !== document.body && !scroller?.contains(active)) {
      endMove();
      return;
    }

    const isUnsettled = isMoveUnsettled(
      settlingRef.current,
      virtualizer,
      scroller,
    );
    const pending = pendingRef.current ?? (isUnsettled ? tabStop : null);

    settlingRef.current = null;

    if (pending != null) {
      if (isValid(pending)) focusCell(pending);
      else pendingRef.current = null;
    }

    const owned = ownedRef.current;

    // The focused cell or tree row left the DOM and took focus with it. A
    // window that unmounted it parks focus where keys still reach the grid,
    // leaving a pointer scroll where it is, also while a move's cell is still
    // to mount; a removed row hands focus on to the cell, or the row, now in
    // its place.
    if (owned && !owned.isConnected && (!active || active === document.body))
      restore();
  }

  // A call last: it may have to scroll on from where `restore` put focus.
  useLayoutEffect(() => {
    completeMove();
    scrollCall.advance();
  });

  return {
    isEnabled,
    /** The cell that holds the tab stop, logical or mounted. */
    activeCell: tabStop && shownAt(tabStop),
    /** The same, or `null` while the scroller stands in for it. */
    mountedTabStop,
    isScrollerTabStop,
    /** The scroller's part: forwarding Tab, and ownership. */
    scrollerProps: {
      onFocus: handleScrollerFocus,
      onBlur: handleScrollerBlur,
    },
    headerCellProps,
    /** Makes a cell the active one, without moving focus. */
    activate,
    handleCellFocus,
    handleFullWidthCellFocus,
    handleRowFocus,
    /**
     * What a tree's row keys need, while the tab stop can rest on a row: the
     * row that holds it (`null` while a cell does), and the moves onto a row
     * and from a row into its cells.
     */
    treeRows:
      isEnabled && isTree && tabStop
        ? {
            activeRowKey: tabStop.columnKey == null ? tabStop.rowKey : null,
            focusRow,
            enterRow,
          }
        : undefined,
    /** Also a tree's page keys without cell navigation. */
    pageSize,
    handleKeyDown,
    restore,
    refocus,
  };
}
